import {existsSync,readFileSync,writeFileSync,mkdirSync,renameSync,realpathSync,readdirSync} from 'node:fs'
import {join,resolve,relative,isAbsolute,dirname} from 'node:path'
import {createHash} from 'node:crypto'
import {validatePipelineDecisions} from './pipeline-contract.ts'
import {validateVisualComparison} from './visual-review-contract.ts'

export const TRACE_FILE='GENERATION-TRACE.json'
export const REFERENCE_PACKET='REFERENCE-PACKET.json'
export const sha256=(value:string|Buffer)=>createHash('sha256').update(value).digest('hex')
export type ReferenceCapture={path:string;sha256:string;width:number;height:number;region:string;pixelWidth?:number;pixelHeight?:number}
export type VisualReference={
 version:1;id:string;name:string;url:string;categories:string[];techniques:string[];areas:string[];
 sections:string[];availability:'available'|'blocked'|'unverified';
 rights:{status:'permitted'|'metadata-only';source:string;scope:string;checkedAt:string};
 captures:ReferenceCapture[];observation:{status:'pending'|'visual';observer?:string;at?:string;notes:string[];limitations:string[]};
 updatedAt:string;history:{at:string;event:string}[]
}
export type ReferenceQuery={studio?:boolean;area?:string;areas?:string[];techniques?:string[];categories?:string[];limit?:number;contextSeed?:string}
export type ReferencePacket={version:1;query:ReferenceQuery;retrievedAt:string;catalogHash:string;references:VisualReference[]}
export type GenerationTrace={version:1;packetHash:string;consultedIds:string[];selectedIds:string[];decisions:{id?:string;referenceId:string;technique:string;region:string;decision:string;fit:string;notCopied:string;spatialApplication?:string;transformation?:string;verification?:string}[];structure:{hero:string;services:string;images:string;professional:string;contact:string;sequence:string[];cta:string};method:string}
const read=(p:string)=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''))
const validId=(s:string)=>/^[a-z0-9][a-z0-9-]{1,79}$/.test(s)
const canonical=(url:string)=>{const u=new URL(url);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)throw Error('URL de referência inválida.');u.hash='';u.search='';return u.toString().replace(/\/$/,'')}
export class ReferenceRepository {
 constructor(readonly root:string){}
 private catalog(){const p=join(this.root,'catalog.json');if(!existsSync(p))throw Error('Acervo indisponível: catalog.json ausente.');const c=read(p);if(c.version!==1||!Array.isArray(c.references))throw Error('Acervo inválido.');return c as {version:1;references:VisualReference[]}}
 all(){return this.catalog().references}
 get(id:string){const r=this.all().find(r=>r.id===id);if(!r)throw Error('Referência inexistente: '+id);return r}
 upsert(record:VisualReference){
  if(!validId(record.id)||record.version!==1)throw Error('Identificador de referência inválido.')
  if(typeof record.name!=='string'||record.name.trim().length<2||['categories','techniques','areas','sections'].some(k=>!Array.isArray((record as any)[k])||(record as any)[k].some((v:any)=>typeof v!=='string'||!v.trim()))||!['available','blocked','unverified'].includes(record.availability)||!['permitted','metadata-only'].includes(record.rights?.status)||!record.rights.source||!record.rights.scope||!Number.isFinite(Date.parse(record.rights.checkedAt))||!Array.isArray(record.captures)||!['pending','visual'].includes(record.observation?.status)||!Array.isArray(record.observation.notes)||!Array.isArray(record.observation.limitations)||!Number.isFinite(Date.parse(record.updatedAt)))throw Error('Metadados de referência inválidos/incompletos.')
  for(const c of record.captures)if(typeof c.path!=='string'||!c.path||!Number.isFinite(c.width)||!Number.isFinite(c.height)||c.width<1||c.height<1||!c.region||!/^[a-f0-9]{64}$/.test(c.sha256))throw Error('Dimensões/hash de captura inválidos.')
  const url=canonical(record.url),records=existsSync(join(this.root,'catalog.json'))?this.all():[]
  if(records.some(r=>r.id!==record.id&&canonical(r.url)===url))throw Error('URL duplicada no acervo.')
  if(record.rights.status!=='permitted'&&record.captures.length)throw Error('Captura sem permissão não pode ser armazenada.')
  if(record.observation.status==='visual'&&!record.captures.length)throw Error('Análise visual exige captura verificável.')
  for(const c of record.captures)this.capture(c)
  const prior=records.find(r=>r.id===record.id)
  record={...record,url,history:[...(prior?.history||[]),{at:new Date().toISOString(),event:prior?'updated':'created'}]}
  const next=records.filter(r=>r.id!==record.id).concat(record).sort((a,b)=>a.id.localeCompare(b.id))
  mkdirSync(this.root,{recursive:true});const temp=join(this.root,'catalog.json.tmp');writeFileSync(temp,JSON.stringify({version:1,references:next},null,2)+'\n');renameSync(temp,join(this.root,'catalog.json'))
  return record
 }
 capture(c:ReferenceCapture){
  const target=resolve(this.root,c.path),rel=relative(resolve(this.root),target)
  if(rel.startsWith('..')||isAbsolute(rel)||!existsSync(target))throw Error('Captura ausente/fora do acervo.')
  const realRel=relative(realpathSync(this.root),realpathSync(target));if(realRel.startsWith('..')||isAbsolute(realRel)||sha256(readFileSync(target))!==c.sha256)throw Error('Captura alterada/fora do acervo.')
  return target
 }
 eligible(r:VisualReference){if(r.availability!=='available'||r.rights.status!=='permitted'||r.observation.status!=='visual'||!r.observation.notes.length||!r.captures.some(c=>c.width>=1000&&c.region==='opening')||!r.captures.some(c=>c.width<=500&&c.region==='opening'))return false;for(const c of r.captures)this.capture(c);return true}
 search(query:ReferenceQuery,visualOnly=false){return this.all().filter(r=>(!visualOnly||this.eligible(r))&&(!query.area||r.areas.includes(query.area)||r.areas.includes('all'))&&(!query.techniques?.length||query.techniques.some(t=>r.techniques.includes(t)))&&(!query.categories?.length||query.categories.some(t=>r.categories.includes(t))))}
 retrieve(query:ReferenceQuery):ReferencePacket {
  if(query.contextSeed){
   if(!/^[a-f0-9]{64}$/.test(query.contextSeed)||!Array.isArray(query.areas)||query.areas.some(a=>typeof a!=='string')||!query.techniques?.length||!Number.isInteger(query.limit)||query.limit!<2||query.limit!>8)throw Error('Consulta contextual inválida.')
   // Studio borrows transferable techniques across industries, never unlicensed assets.
   const candidates=this.all().filter(r=>this.eligible(r)&&(query.studio
    ?r.techniques.some(t=>query.techniques!.includes(t))
    :!query.areas!.length||r.areas.includes('all')||query.areas!.some(a=>r.areas.includes(a))))
   const chosen:VisualReference[]=[],domains=new Set<string>(),covered=new Set<string>()
   while(chosen.length<(query.limit||3)){
    const ranked=candidates.flatMap(r=>{
     const matched=r.techniques.filter(t=>query.techniques!.includes(t))
     const complementary=matched.filter(t=>!covered.has(t)).length
     if(chosen.includes(r)||domains.has(new URL(r.url).hostname)&&!(query.studio&&complementary))return []
     const affinity=query.areas!.reduce((v,a,i)=>v+(r.areas.includes(a)?8/(i+1):0),0)
     const score=affinity+matched.length*4+r.techniques.filter(t=>!covered.has(t)).length+
      (query.studio?12*complementary:0)
     return [{r,score,tie:sha256(query.contextSeed+'|'+r.id)}]
    }).sort((a,b)=>b.score-a.score||a.tie.localeCompare(b.tie))
    if(!ranked.length)break;const next=ranked[0].r;chosen.push(next);domains.add(new URL(next.url).hostname);next.techniques.forEach(t=>covered.add(t))
   }
   if(chosen.length<2||!chosen.some(r=>query.techniques!.some(t=>r.techniques.includes(t))))throw Error('Recuperação contextual insuficiente; não usar fallback alfabético silencioso.')
   return {version:1,query,retrievedAt:new Date().toISOString(),catalogHash:sha256(readFileSync(join(this.root,'catalog.json'))),references:chosen}
  }
  if((query.area!==undefined&&typeof query.area!=='string')||[query.techniques,query.categories].some(a=>a!==undefined&&(!Array.isArray(a)||a.some(v=>typeof v!=='string'||!v.trim())))||(query.limit!==undefined&&(!Number.isInteger(query.limit)||query.limit<2||query.limit>8)))throw Error('Consulta de referências inválida; limite inteiro de 2–8.')
  const candidates=this.search({...query,techniques:undefined},true).sort((a,b)=>{
   const score=(r:VisualReference)=>(r.areas.includes(query.area||'')?4:0)+(query.techniques||[]).filter(t=>r.techniques.includes(t)).length*5
   return score(b)-score(a)||a.id.localeCompare(b.id)
  })
  if(query.techniques?.length&&!candidates.some(r=>query.techniques!.some(t=>r.techniques.includes(t))))throw Error('Nenhuma técnica solicitada disponível no acervo visual.')
  const chosen:VisualReference[]=[];const domains=new Set<string>();const limit=Math.max(2,Math.min(query.limit||4,8))
  for(const r of candidates){const domain=new URL(r.url).hostname;if(!domains.has(domain)){chosen.push(r);domains.add(domain)}if(chosen.length===limit)break}
  if(chosen.length<2)throw Error('Recuperação insuficiente: são necessárias duas referências visuais complementares e verificáveis.')
  return {version:1,query,retrievedAt:new Date().toISOString(),catalogHash:sha256(readFileSync(join(this.root,'catalog.json'))),references:chosen}
 }
}
export function planReferenceContext(repository:ReferenceRepository,query:ReferenceQuery,clientContext:unknown=null){
 const packet=repository.retrieve(query)
 return {packet,brief:{clientContext,instruction:'Planejar página inteira antes de React; abstrair princípios observados, sem copiar identidade, código ou assets. Preencher GENERATION-TRACE.json antes do build.',references:packet.references.map(r=>({id:r.id,url:r.url,techniques:r.techniques,observed:r.observation.notes,captureHashes:r.captures.map(c=>c.sha256)})),coverage:['hero','services','professional','contact','map','footer','responsive'],avoid:'Mesma topologia de abertura, serviços e contato com outra geração; sem quota de efeitos.'}}
}
export function validateReferenceUsage(directory:string){
 for(const file of [REFERENCE_PACKET,TRACE_FILE])if(!existsSync(join(directory,file)))throw Error('Arquivo obrigatório de referências ausente: '+file)
 const packet=read(join(directory,REFERENCE_PACKET)) as ReferencePacket,trace=read(join(directory,TRACE_FILE)) as GenerationTrace,state=read(join(directory,'factory.json'))
 if(state.referencePlanHash&&sha256(readFileSync(join(directory,'REFERENCE-PLAN-BRIEF.json')))!==state.referencePlanHash)throw Error('Briefing de referências alterado.')
 if(packet.version!==1||!Array.isArray(packet.references)||packet.references.length<2||sha256(readFileSync(join(directory,REFERENCE_PACKET)))!==state.referencePacketHash)throw Error('Pacote de referências ausente/alterado.')
 const ids=packet.references.map(r=>r.id);if(new Set(ids).size!==ids.length)throw Error('Referências duplicadas.')
 if(trace.version!==1||trace.packetHash!==state.referencePacketHash||JSON.stringify([...trace.consultedIds].sort())!==JSON.stringify([...ids].sort()))throw Error('Manifesto não corresponde às referências consultadas.')
 if(!Array.isArray(trace.selectedIds)||new Set(trace.selectedIds).size<2||trace.selectedIds.some(id=>!ids.includes(id)))throw Error('Referência selecionada inexistente/insuficiente.')
 if(!trace.decisions?.length||trace.decisions.some(d=>!trace.selectedIds.includes(d.referenceId)||!packet.references.find(r=>r.id===d.referenceId)?.techniques.includes(d.technique)||!d.region?.trim()||[...(state.pipelineVersion===3?[]:[d.region]),d.decision,d.fit,d.notCopied].some(v=>typeof v!=='string'||v.trim().length<12)))throw Error('Decisão sem referência/técnica válida ou justificativa concreta.')
 for(const id of trace.selectedIds)if(!trace.decisions.some(d=>d.referenceId===id))throw Error('Referência selecionada sem aplicação declarada.')
 for(const key of ['hero','services','images','professional','contact','cta'] as const)if(typeof trace.structure?.[key]!=='string'||trace.structure[key].trim().length<12)throw Error('Estrutura visual incompleta: '+key)
 if(!Array.isArray(trace.structure.sequence)||trace.structure.sequence.length<2)throw Error('Sequência visual incompleta.')
 const art=read(join(directory,'ART-DIRECTION.json'));for(const id of trace.selectedIds)if(!art.references?.some((r:any)=>r.source===packet.references.find(r=>r.id===id)?.url))throw Error('Direção não registra referência selecionada: '+id)
 validatePipelineDecisions(directory)
 return {result:'PASS',scope:'reference-provenance-and-declarations-only',visualInfluence:'requires-screenshot-review',traceHash:sha256(readFileSync(join(directory,TRACE_FILE)))}
}
export function compareStructures(a:GenerationTrace,b:GenerationTrace){const keys=['hero','services','images','professional','contact','cta'] as const;const shared=keys.filter(k=>a.structure[k]===b.structure[k]);const sameSequence=JSON.stringify(a.structure.sequence)===JSON.stringify(b.structure.sequence);return {shared,sameSequence,requiresReview:shared.length>=3||(shared.includes('hero')&&shared.includes('services')),limitation:'Descrições declaradas não substituem comparação de capturas; características comuns não são rejeição automática.'}}
export function persistReferencePlan(directory:string,context:ReturnType<typeof planReferenceContext>){mkdirSync(directory,{recursive:true});writeFileSync(join(directory,REFERENCE_PACKET),JSON.stringify(context.packet,null,2)+'\n');writeFileSync(join(directory,'REFERENCE-PLAN-BRIEF.json'),JSON.stringify(context.brief,null,2)+'\n');return sha256(readFileSync(join(directory,REFERENCE_PACKET)))}
function recentVisualRecords(root:string){
 const folder=join(root,'clients','_visual-history')
 if(!existsSync(folder))return []
 return readdirSync(folder).filter(file=>/^[a-f0-9]{64}\.json$/.test(file)).flatMap(file=>{
  try{
   const record=read(join(folder,file))
   if(typeof record?.run!=='string'||typeof record.at!=='string')return []
   const path=relative(resolve(root),resolve(record.run))
   if(path.startsWith('..')||isAbsolute(path))return []
   return [record]
  }catch{return []}
 }).sort((a,b)=>b.at.localeCompare(a.at)).slice(0,12)
}
export function visualHistory(root:string){return recentVisualRecords(root).map(r=>{const stateFile=join(r.run,'factory.json');if(!existsSync(stateFile))return {...r,availability:'run-unavailable'};const s=read(stateFile),report=s.qa?.hash===r.hash&&s.qa?.report?join(r.run,s.qa.report):null;return {...r,composition:report&&existsSync(report)?read(report).views?.map((v:any)=>v.composition).filter(Boolean):null}})}
export function recentVisualMedia(root:string):string[]{
 const knownRuns=new Set<string>()
 return recentVisualRecords(root).flatMap(record=>{
  try{
   const run=realpathSync(record.run),path=relative(realpathSync(root),run)
   if(path.startsWith('..')||isAbsolute(path)||knownRuns.has(run))return []
   const state=read(join(run,'factory.json')),usage=read(join(run,'ASSET-USAGE.json'))
   if(state.qa?.status!=='PASS'||state.qa.hash!==record.hash||usage.hash!==record.hash||usage.qa!==state.qa.report)return []
   knownRuns.add(run)
   return [...new Set<string>(usage.assets.filter((asset:any)=>/^[a-f0-9]{64}$/.test(asset.sha256)&&asset.viewports?.length).map((asset:any)=>asset.sha256))].slice(0,12)
  }catch{return []}
 })
}
export function recordVisualHistory(root:string,directory:string,hash:string){
 const state=read(join(directory,'factory.json'))
 if(!state.referenceRequired)return
 const lite=state.mode==='factory-lite'
 if(lite&&(state.qa?.status!=='PASS'||state.qa.hash!==hash))return
 const trace=lite?null:read(join(directory,TRACE_FILE))
 const folder=join(root,'clients','_visual-history')
 mkdirSync(folder,{recursive:true})
 const file=join(folder,hash+'.json')
 const observation=lite?{mode:state.mode,qa:state.qa.report}:
  {selectedIds:trace.selectedIds,structure:trace.structure,qa:'not-implied-by-build'}
 if(!existsSync(file))writeFileSync(file,JSON.stringify({hash,at:new Date().toISOString(),run:directory,
  ...observation,visualApproval:'pending-human-review'},null,2)+'\n',{flag:'wx'})
}
export const VISUAL_REGIONS=['header','hero','services','professional','institutional','contact','map','footer'] as const
export function validateReferenceCritique(directory:string,record:any,currentHash:string){
 const state=read(join(directory,'factory.json'))
 if(!/^qa\/[a-z0-9-]+\/report\.json$/.test(state.qa?.report||'')||!existsSync(join(directory,state.qa.report)))throw Error('Crítica exige relatório QA atual disponível.')
 const qa=read(join(directory,state.qa.report))
 if(!state.referenceRequired)throw Error('Execução histórica não exige nova crítica de referências.')
 validateReferenceUsage(directory)
 if(!validId(record.id||'')||record.hash!==currentHash||qa.hash!==currentHash||state.qa.hash!==currentHash||record.traceHash!==sha256(readFileSync(join(directory,TRACE_FILE)))||record.actor!=='agent'||record.humanApproval!=='pending'||!record.reviewer||!['fix','ship'].includes(record.disposition))throw Error('Crítica exige evidência atual, agente identificado e aprovação humana pendente.')
 const valid=new Set<string>();for(const width of [1440,768,390])for(const kind of ['opening','full'])valid.add(dirname(state.qa.report).replaceAll('\\','/')+`/${width}-${kind}.png`)
 if(!Array.isArray(record.captures)||record.captures.length!==6)throw Error('Crítica exige seis capturas atuais.')
 for(const p of valid){const c=record.captures.find((c:any)=>c.path===p);if(!c||c.sha256!==sha256(readFileSync(join(directory,p))))throw Error('Captura de crítica ausente/alterada.')}
 const trace=read(join(directory,TRACE_FILE))
 for(const region of VISUAL_REGIONS){const r=record.regions?.[region];if(!r||!['pass','fix','omitted'].includes(r.status)||typeof r.observation!=='string'||r.observation.length<24||!r.captures?.length||r.captures.some((p:string)=>!valid.has(p))||!Array.isArray(r.referenceIds)||r.referenceIds.some((id:string)=>!trace.selectedIds.includes(id)))throw Error('Análise regional incompleta: '+region)}
 if(!Array.isArray(record.findings)||!Array.isArray(record.limitations)||!record.limitations.length||!Number.isInteger(record.refinementCycle)||record.refinementCycle<0||record.refinementCycle>3)throw Error('Crítica exige achados, limites e até três ciclos.')
 if(record.disposition==='ship'&&(record.findings.length||VISUAL_REGIONS.some(r=>record.regions[r].status==='fix')))throw Error('Achados abertos impedem disposição ship.')
 if(state.pipelineVersion>=2)validateVisualComparison(directory,record,currentHash)
 return {result:'PASS',scope:'critique-evidence-shape-only',humanApproval:'pending'}
}
export function recordReferenceCritique(directory:string,record:any,currentHash:string){validateReferenceCritique(directory,record,currentHash);const folder=join(directory,'visual-critiques');mkdirSync(folder,{recursive:true});writeFileSync(join(folder,record.id+'.json'),JSON.stringify({...record,recordedAt:new Date().toISOString()},null,2)+'\n',{flag:'wx'});const state=read(join(directory,'factory.json'));state.referenceCritique={path:`visual-critiques/${record.id}.json`,hash:currentHash,disposition:record.disposition};writeFileSync(join(directory,'factory.json'),JSON.stringify(state,null,2)+'\n')}
export function requireReferenceCritique(directory:string,currentHash:string){const state=read(join(directory,'factory.json'));if(!state.referenceRequired)return;if(state.referenceCritique?.hash!==currentHash||state.referenceCritique.disposition!=='ship'||!/^visual-critiques\/[a-z0-9-]+\.json$/.test(state.referenceCritique.path||''))throw Error('Crítica regional com referências e capturas atuais é obrigatória.');validateReferenceCritique(directory,read(join(directory,state.referenceCritique.path)),currentHash)}
