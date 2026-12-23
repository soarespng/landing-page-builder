import {createHash} from 'node:crypto'
import {catalogRasterDimensions,inspectVisualAsset,type AssetInput,type VisualAsset} from './visual-assets.ts'
import {ReferenceRepository} from './visual-references.ts'

const weight=(s:string)=>s==='record-confirmed'||s==='responsible-confirmed'?4:s==='source-declared'||s==='corroborated'?3:1
const seedNumber=(s:string)=>parseInt(createHash('sha256').update(s).digest('hex').slice(0,8),16)
export function demoVisualContext(proposal:any,repository:ReferenceRepository){
 const areas=[...proposal.practiceAreas].sort((a:any,b:any)=>weight(b.status)-weight(a.status)),primary=areas[0]
 const available=[...new Set(repository.all().filter(r=>repository.eligible(r)&&(!areas.length||r.areas.includes('all')||areas.some((a:any)=>r.areas.includes(a.key)))).flatMap(r=>r.techniques))]
 const groups=[{purpose:'hierarchy and editorial narrative',match:/type|hierarchy|editorial/},{purpose:'spatial composition across the page',match:/asym|layer|split|overlap|grid|stage|rail/},{purpose:'meaningful visual medium, not mandatory imagery',match:/photo|image|curved|geometric|field|line|depth/}]
 const fields=proposal.confirmedProfessionalFacts.fields
 const directionContext=proposal.commercialEditorial?{
  segment:primary?.key??'advocacia geral',
  audience:fields.audience?.value??proposal.editorial.audienceHypothesis,
  positioning:fields.positioning?.value??proposal.commercialEditorial.direction,
  personality:fields.visualPreferences?.value??'Propor personalidade compatível com o público, a matéria e as imagens elegíveis.',
  identity:fields.professionalName?.value??proposal.facts.find((fact:any)=>fact.kind==='identity')?.value,
 }:undefined
 const seed=digestSeed(proposal),techniques=groups.flatMap(g=>{
  const options=available.filter(t=>g.match.test(t))
  const choices=directionContext?options:options.length?[options[seedNumber(seed+g.purpose)%options.length]]:[]
  return choices.map(technique=>({technique,reason:g.purpose+'; context '+(primary?.key||'generic legal institutional')+'; original spatial application decided by designer'}))
 })
 if(!techniques.length)throw Error('Acervo sem técnicas adequadas ao contexto jurídico disponível.')
 return {version:1,visualContext:{areas:areas.map((a:any)=>({key:a.key,status:a.status,sourceIds:a.sourceIds})),primaryArea:primary?.key||null,confidence:primary?.status||'generic',reason:primary?'Contexto visual/editorial utiliza indicação ou declaração sem promover habilitação/serviços a confirmação.':'Área desconhecida: contexto institucional jurídico genérico explicitamente registrado; nenhuma especialidade inventada.',directionContext},confirmedProfessionalFacts:proposal.confirmedProfessionalFacts,techniqueChoices:techniques,query:{areas:areas.map((a:any)=>a.key),techniques:[...new Set(techniques.map(t=>t.technique))],limit:3,contextSeed:seed},genericFallback:!primary}
}
function digestSeed(proposal:any){return createHash('sha256').update(proposal.businessId+'|'+proposal.practiceAreas.map((a:any)=>a.key).join('|')+'|'+proposal.proposedTopics.map((t:any)=>t.id).join('|')).digest('hex')}
type CatalogCandidate=VisualAsset&{areas:string[];generic?:boolean;region?:string;fallback?:string;restrictions?:string[];
 moments?:Array<'opening'|'middle'|'support'>;subject?:string;series?:string;crop?:string;fit?:'narrative'|'concept-only'}
export function planDemoAssets(context:any,supplied?:AssetInput,catalog?:{version:1;candidates:CatalogCandidate[]},qualityVersion=4,root=process.cwd(),automaticLimit=2,recentMedia?:readonly string[],directory?:string,studio=false){
 if(catalog&&(catalog.version!==1||!Array.isArray(catalog.candidates)||catalog.candidates.length>100))throw Error('Catálogo de assets inválido.')
 const rejected:Array<{target:string;reason:string}>=[],areas=context.visualContext.areas as Array<{key:string;status:string}>
 const uses=new Map<string,number>()
 for(const hash of recentMedia??[])uses.set(hash,(uses.get(hash)??0)+1)
 const theme=(item:CatalogCandidate)=>{
  const text=(item.subject||item.alt||'').toLowerCase()
  return /document|assinatura/.test(text)?'documentos':/conversa|diálogo|reunião|discussão/.test(text)?'diálogo':
   /escada|arquitet|janela/.test(text)?'arquitetura':item.series||text
 }
 const ranked=(supplied?[]:catalog?.candidates??[]).flatMap(asset=>{
  try{
   if(!Array.isArray(asset.areas))throw Error('Contexto de segmento ausente.')
   const matches=areas.filter(area=>asset.areas.includes(area.key))
   if(!matches.length&&!asset.areas.includes('all')&&!(areas.length===0&&asset.generic===true))
    throw Error('Segmento incompatível com o briefing.')
   if(studio&&asset.fit==='concept-only'&&asset.alt?.trim()){
    asset={...asset,subject:asset.subject||asset.alt,crop:asset.crop||'Recorte condicionado ao conceito, sem atribuir identidade ou sede.',moments:asset.moments??['support']}
   }
   if(!(studio&&asset.fit==='concept-only')&&asset.fit!=='narrative'||!asset.subject?.trim()||!asset.crop?.trim()||!asset.moments?.length)
    throw Error('Uso decorativo ou dependente de conceito; falta função narrativa comprovável no briefing.')
   const file=inspectVisualAsset(root,asset),resolution=catalogRasterDimensions(file.bytes,file.ext)
   if(!resolution||Math.min(resolution.width,resolution.height)<640||Math.max(resolution.width,resolution.height)<1200)
    throw Error('Raster ilegível ou resolução insuficiente para curadoria automática.')
   const orientation=resolution.width===resolution.height?'square':resolution.width>resolution.height?'landscape':'portrait'
   const score=matches.reduce((total,area)=>total+weight(area.status),0)+
    Number(asset.moments.includes('middle'))+Number(orientation==='landscape'&&asset.moments.includes('opening'))
   return [{...asset,resolution,orientation,score,sha256:file.sha256,recentUses:uses.get(file.sha256)??0}]
  }catch(error){
   const diagnostic=error as NodeJS.ErrnoException
   rejected.push({target:asset?.target??'(sem destino)',reason:diagnostic.code?'Arquivo local indisponível.':diagnostic.message})
   return []
  }
 }).sort((a,b)=>b.score-a.score||a.recentUses-b.recentUses||a.target.localeCompare(b.target))
 const hashes=new Set<string>(),subjects=new Set<string>()
 const candidates=ranked.filter(asset=>{
  const subject=asset.series??asset.subject!
  if(hashes.has(asset.sha256)||subjects.has(subject)){
   rejected.push({target:asset.target,reason:'Imagem ou série redundante.'});return false
  }
  hashes.add(asset.sha256);subjects.add(subject);return true
 })
 if(studio){
  for(let i=0;i<Math.min(automaticLimit,candidates.length);i++){
   const prior=candidates.slice(0,i)
   const score=(a:typeof candidates[number])=>a.score+Number(a.resolution.width>=1800)
    -Math.min(20,a.recentUses*4)-prior.filter(b=>theme(a)===theme(b)).length*6
    -Number(prior.some(b=>b.orientation===a.orientation))*2-Number(prior.some(b=>b.crop===a.crop))
   const next=candidates.slice(i).sort((a,b)=>score(b)-score(a))[0]
   candidates.splice(candidates.indexOf(next),1)
   candidates.splice(i,0,next)
  }
 }
 if(automaticLimit===6){
  for(let i=1;i<Math.min(automaticLimit,candidates.length);i++){
   const selected=candidates.slice(0,i)
   const rank=(a:typeof candidates[number])=>a.score+
    Number(!selected.some(b=>b.orientation===a.orientation))+
    Number(!selected.some(b=>b.crop===a.crop))+
    Number(!selected.some(b=>b.subject===a.subject))
   const next=candidates.slice(i).sort((a,b)=>rank(b)-rank(a))[0]
   candidates.splice(candidates.indexOf(next),1)
   candidates.splice(i,0,next)
  }
 }
 candidates.length=Math.min(candidates.length,automaticLimit)
 const input=supplied||{version:1 as const,assets:candidates}
 if(input.assets.length>12)throw Error('Preparação aceita no máximo 12 assets locais por demonstração.')
 return {input:input.assets.length?input:undefined,plan:{version:1,mode:input.assets.length?'licensed-local-candidates':'authored-css-svg',
  context:context.visualContext,curation:{qualityVersion,automaticLimit,
   ...(studio?{limited:input.assets.filter(a=>a.kind!=='font').length<6,goal:'6–8 opções elegíveis, sem preencher com mídia incompatível'}:{}),status:supplied?'operator-supplied':!catalog?'catalog-unavailable':candidates.length?'selected':'no-eligible-media',rejected},
  selection:input.assets.map(a=>{
   const candidate=candidates.find(item=>item.target===a.target)
   const suppliedHash=recentMedia&&supplied&&a.kind!=='font'?inspectVisualAsset(root,a,directory).sha256:undefined
   return {target:a.target,source:a.sourceUrl,license:a.license,usage:a.usage,subject:candidate?.subject,...(studio?{fit:candidate?.fit,theme:candidate&&theme(candidate)}:{}),
    moments:candidate?.moments,orientation:candidate?.orientation,recentUses:recentMedia?(candidate?.recentUses??(suppliedHash?uses.get(suppliedHash)??0:undefined)):undefined,suggestedRegion:candidate?.region||'Designer chooses region by concept',
    restrictions:candidate?.restrictions||['Contextual; never actual professional/team/premises'],
    fallback:candidate?.fallback||'Deliberate authored graphic/typographic composition; no broken image',
    resolution:candidate?.resolution||'Verify actual media in browser',crop:candidate?.crop||'Designer documents crop and mobile behavior in ART-DIRECTION'}
  }),decision:recentMedia?'Cumpra o mínimo V6. Compare assunto, região, coerência cromática, orientação e recorte em desktop e mobile. Entre alternativas igualmente pertinentes, priorize a menos reutilizada e justifique se a imagem recorrente servir melhor.':input.assets.length?'Considere candidatos pelo papel no hero, no meio e nos detalhes. Registre recorte e motivo de uso ou rejeição; não há quota.':'Nenhuma fotografia local elegível. Planeje recurso original em CSS/SVG/tipografia, com função distinta na abertura e no meio; não reduzir ambição pelo briefing curto.',
  source:'Supplied manifest or bounded local licensed catalog; no reference images reused; no unverifiable external download'}}
}
