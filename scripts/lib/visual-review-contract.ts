import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {V4_CRITERIA,validateV4Quality} from './visual-quality-v4.ts'
import {V5_CRITERIA} from './visual-quality-v5.ts'

export const REVIEW_REGIONS=['header','hero','intermediate','services','professional','institutional','images','graphics','contact','map','footer','responsive','identity']
export const DEMO_CRITERIA=['firstImpression','sophistication','hierarchy','originality','identity','legalCoherence','imagery','depth','sectionComposition','legibility','mobile','contactJourney','repetition','referenceConsistency']
export function demoQualityCriteria(state:{visualQualityVersion?:number;commercialStrategyVersion?:number}){
 const criteria=state.visualQualityVersion===5?V5_CRITERIA:(state.visualQualityVersion??0)>=4?V4_CRITERIA:DEMO_CRITERIA
 return state.commercialStrategyVersion?[...criteria,'commercialStrategy']:criteria
}
export const digest=(b:string|Buffer)=>createHash('sha256').update(b).digest('hex')
export const load=(p:string)=>JSON.parse(readFileSync(p,'utf8'))
export function pngSize(bytes:Buffer){
 if(bytes.length<24||!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error('Revisão exige captura PNG real.')
 return {width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)}
}
export function currentCaptures(directory:string,currentHash:string){
 const state=load(join(directory,'factory.json'))
 if(state.qa?.status!=='PASS'||state.qa.hash!==currentHash||state.build?.hash!==currentHash||!/^qa\/[a-z0-9-]+\/report\.json$/.test(state.qa.report||''))throw Error('Revisão exige build/QA atuais.')
 const qa=load(join(directory,state.qa.report)),captures:any[]=[]
 if(qa.result!=='PASS'||qa.hash!==currentHash||qa.captureSource!=='playwright-browser')throw Error('Revisão exige capturas de navegador real.')
 for(const width of [1440,768,390])for(const kind of ['opening','full']){
  const path=state.qa.report.replace('report.json',`${width}-${kind}.png`),bytes=readFileSync(join(directory,path)),size=pngSize(bytes)
  const c=qa.captures?.find((c:any)=>c.path===path)
  if(size.width!==width||size.height<1||!c||c.sha256!==digest(bytes)||c.height!==size.height)throw Error('Captura real ausente, alterada ou dimensão divergente.')
  captures.push({path,sha256:digest(bytes),...size,kind})
 }
 return captures
}
export function reviewPacket(directory:string,id:string,currentHash:string){
 if(!/^[a-z0-9-]+$/.test(id||''))throw Error('ID de pacote inválido.')
 const path=join(directory,'visual-review-packets',id+'.json');if(!existsSync(path))throw Error('Pacote de revisão ausente.')
 const state=load(join(directory,'factory.json'));if(state.reviewPackets?.[id]!==digest(readFileSync(path)))throw Error('Pacote de revisão alterado.')
 const packet=load(path),captures=currentCaptures(directory,currentHash)
 if(packet.hash!==currentHash||packet.directionHash!==digest(readFileSync(join(directory,'ART-DIRECTION.json')))||packet.traceHash!==digest(readFileSync(join(directory,'GENERATION-TRACE.json')))||JSON.stringify(captures)!==JSON.stringify(packet.captures))throw Error('Pacote de revisão desatualizado.')
 if(packet.qaReport!==state.qa.report||digest(readFileSync(join(directory,packet.qaReport)))!==packet.qaHash)throw Error('Relatório do pacote alterado.')
 return packet
}
const substantial=(s:unknown)=>typeof s==='string'&&s.trim().length>=24
export function validateVisualComparison(directory:string,record:any,currentHash:string){
 const packet=reviewPacket(directory,record.packetId,currentHash),state=load(join(directory,'factory.json'))
 const started=Date.parse(record.startedAt),finished=Date.parse(record.finishedAt)
 if(record.inspected!==true||record.packetHash!==digest(readFileSync(join(directory,'visual-review-packets',record.packetId+'.json')))||!Number.isFinite(started)||!Number.isFinite(finished)||finished<started||started<Date.parse(packet.createdAt)||finished>Date.now()+5000||finished-started>state.stageLimits.reviewMs)throw Error('Inspeção exige sessão declarada atual dentro do orçamento e pacote íntegro.')
 const structuralQA=load(join(directory,packet.qaReport))
 if(record.disposition==='ship'&&structuralQA.structuralRefinement?.commercial?.status==='failed')
   throw Error('Refinamento perdeu funções comerciais; ship exige correção e QA atual.')
 const valid=new Set(packet.captures.map((c:any)=>c.path))
 const trace=load(join(directory,'GENERATION-TRACE.json')),checks=record.decisionChecks
 if(!Array.isArray(checks)||checks.length!==trace.decisions.length||new Set(checks.map((c:any)=>c.decisionId)).size!==checks.length)throw Error('Compare cada decisão planejada com as capturas.')
 for(const d of trace.decisions){const c=checks.find((c:any)=>c.decisionId===d.id)
  if(!c||!['visible','diverged','not-applicable'].includes(c.status)||!substantial(c.observed)||!Array.isArray(c.captures)||!c.captures.length||c.captures.some((p:any)=>!valid.has(p))||!substantial(c.action))throw Error('Comparação visual incompleta: '+d.id)
  if(record.disposition==='ship'&&c.status==='diverged')throw Error('Divergência planejada impede ship.')
  if(c.status==='diverged'&&!record.findings.some((f:any)=>f.decisionId===d.id))throw Error('Divergência precisa gerar achado localizado.')
 }
 const direction=load(join(directory,'ART-DIRECTION.json')),directionChecks=record.directionChecks
 if(!Array.isArray(directionChecks)||directionChecks.length!==direction.composition.regions.length||new Set(directionChecks.map((c:any)=>c.regionIndex)).size!==directionChecks.length)throw Error('Compare cada região da direção com a implementação renderizada.')
 for(const [index] of direction.composition.regions.entries()){
  const c=directionChecks.find((c:any)=>c.regionIndex===index)
  if(!c||!['visible','diverged','not-applicable'].includes(c.status)||!substantial(c.observed)||!substantial(c.action)||!Array.isArray(c.captures)||!c.captures.length||c.captures.some((p:any)=>!valid.has(p)))throw Error('Comparação da direção incompleta.')
  if(c.status==='diverged'&&(!record.findings.some((f:any)=>f.regionIndex===index)||record.disposition==='ship'))throw Error('Divergência da direção exige achado e impede ship.')
 }
 for(const r of REVIEW_REGIONS){const region=record.regions?.[r];if(!region||!['pass','fix','omitted'].includes(region.status)||!substantial(region.observation)||!Array.isArray(region.captures)||!region.captures.length||region.captures.some((p:any)=>!valid.has(p)))throw Error('Inspecione região e omissões justificadas: '+r);if(record.disposition==='ship'&&region.status==='fix')throw Error('Região pendente impede ship.')}
 if(!Array.isArray(record.preserve)||!record.preserve.length||record.preserve.some((v:any)=>!substantial(v)))throw Error('Registre o que deve ser preservado no refinamento.')
 if(record.refinementCycle!==(state.refinement?.attempts||0))throw Error('Ciclo de refinamento divergente.')
 for(const f of record.findings){if(!Array.isArray(f.targetFiles)||!f.targetFiles.length||f.targetFiles.some((p:any)=>!packet.implementation.some((i:any)=>i.path===p))||!substantial(f.action))throw Error('Achado exige ação e arquivos relevantes do pacote.')}
 if(state.visualQualityVersion>=4){
  const qa=load(join(directory,state.qa.report))
  const contactRequired=!state.commercialStrategyVersion||!qa.views.every((v:any)=>
   v.commercial?.coverage.some((row:any)=>row.role==='contact'&&row.status==='not-applicable'))
  validateV4Quality(record,valid as Set<string>,demoQualityCriteria(state),contactRequired)
  if(qa.views.some((v:any)=>v.mapUnproven)&&record.disposition==='ship')throw Error('Mapa visível sem pintura comprovada exige correção visual ou fallback sem painel vazio.')
  if(qa.views.some((v:any)=>v.mapUnproven)&&!record.findings.some((f:any)=>f.criterion==='location'))throw Error('Mapa sem pintura comprovada exige achado location.')
 }
 else if(state.pipelineVersion===3){
  const criteria=demoQualityCriteria(state)
  if(!Array.isArray(record.quality)||record.quality.length!==criteria.length||new Set(record.quality.map((q:any)=>q.criterion)).size!==criteria.length)throw Error('Crítica V3 exige todos os critérios qualitativos com evidência.')
  for(const criterion of criteria){const q=record.quality.find((q:any)=>q.criterion===criterion);if(!q||!['pass','fix'].includes(q.status)||!substantial(q.observation))throw Error('Critério visual incompleto: '+criterion);if(q.status==='fix'&&(record.disposition==='ship'||!record.findings.length))throw Error('Qualidade pendente exige achados e impede ship.')}
 }
 if(state.visualQualityVersion===5&&(!record.refinementOutcome||![true,false,null].includes(record.refinementOutcome.improved)||!substantial(record.refinementOutcome.reason)))throw Error('V5 exige resultado de comparação ou impossibilidade explícita.')
 return packet
}
