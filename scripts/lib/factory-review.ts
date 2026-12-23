import {COMMERCIAL_PLAN} from './commercial-plan.ts'
import {saveStructuralBaseline} from './structural-evidence.ts'
import {mkdirSync,writeFileSync,readFileSync,existsSync,cpSync,openSync,closeSync,unlinkSync} from 'node:fs'
import {join,relative,resolve,isAbsolute,dirname} from 'node:path'
import {measurePerformance,writePerformanceReport} from './performance.ts'
import {read,siteHash,files,validateFactory,buildFactory} from './factory.ts'
import {qaFactory} from './factory-qa.ts'
import {validateReferenceCritique,ReferenceRepository} from './visual-references.ts'
import {currentCaptures,digest,REVIEW_REGIONS,reviewPacket} from './visual-review-contract.ts'
import {REGISTER_FILE} from './demo-content.ts'

const save=(p:string,v:any)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n')
/** Read-only input for an explicitly selected reviewer; no model or paid service is invoked. */
export function visualReviewInputs(directory:string,id:string){
 const packet=reviewPacket(directory,id,siteHash(directory))
 const repository=new ReferenceRepository(packet.referenceSources.root)
 const referenceScreenshots=packet.referenceSources.packet.references.flatMap((r:any)=>r.captures.map((c:any)=>({...c,referenceId:r.id,bytes:readFileSync(repository.capture(c))})))
 return {packet,screenshots:packet.captures.map((c:any)=>({...c,bytes:readFileSync(join(directory,c.path))})),referenceScreenshots,implementation:packet.implementation.map((f:any)=>({...f,content:readFileSync(join(directory,f.path),'utf8')}))}
}
export function prepareVisualReview(directory:string,id:string){
 if(!/^[a-z0-9-]+$/.test(id||''))throw Error('ID de pacote inválido.')
 const state=read(join(directory,'factory.json')),hash=siteHash(directory)
 if(!(state.pipelineVersion>=2))throw Error('Pacote espacial exige nova execução v2/v3; contrato anterior preservado.')
 validateFactory(directory)
 const repository=new ReferenceRepository(state.referenceRepository)
 for(const r of read(join(directory,'REFERENCE-PACKET.json')).references){const current=repository.get(r.id);if(!repository.eligible(current)||JSON.stringify(current.captures)!==JSON.stringify(r.captures))throw Error('Referência indisponível/desatualizada para revisão.');for(const c of r.captures)repository.capture(c)}
 const captures=currentCaptures(directory,hash),folder=join(directory,'visual-review-packets'),file=join(folder,id+'.json')
 const implementation=files(join(directory,'site')).filter(f=>/\.(?:tsx?|css|svg)$/.test(f)).map(f=>({path:relative(directory,f).replaceAll('\\','/'),sha256:digest(readFileSync(f))}))
 if(state.commercialMatrixHash&&existsSync(join(directory,COMMERCIAL_PLAN)))
   implementation.push({path:COMMERCIAL_PLAN,sha256:digest(readFileSync(join(directory,COMMERCIAL_PLAN)))})
 const packet={version:1,id,createdAt:new Date().toISOString(),hash,directionHash:digest(readFileSync(join(directory,'ART-DIRECTION.json'))),traceHash:digest(readFileSync(join(directory,'GENERATION-TRACE.json'))),qaReport:state.qa.report,qaHash:digest(readFileSync(join(directory,state.qa.report))),captures,direction:read(join(directory,'ART-DIRECTION.json')),trace:read(join(directory,'GENERATION-TRACE.json')),referenceSources:{root:state.referenceRepository,packet:read(join(directory,'REFERENCE-PACKET.json'))},...(state.pipelineVersion===3?{proposal:read(join(directory,'CONTENT-PROPOSAL.json')),editorialRegister:read(join(directory,REGISTER_FILE)),assetPlan:read(join(directory,'ASSET-PLAN.json')),assets:existsSync(join(directory,'VISUAL-ASSETS.json'))?read(join(directory,'VISUAL-ASSETS.json')):null,assetUsage:read(join(directory,'ASSET-USAGE.json'))}:{}),regions:REVIEW_REGIONS,implementation,reviewMs:state.stageLimits.reviewMs,limitations:['Captures are real; inspection is declared by the reviewer, not authenticated by software. Human commercial approval remains pending.']}
 mkdirSync(folder,{recursive:true});writeFileSync(file,JSON.stringify(packet,null,2)+'\n',{flag:'wx'})
 const prompt=`Inspecione as seis capturas reais do pacote ${id}.json, incluindo páginas completas em 1440/768/390, ART-DIRECTION.json, GENERATION-TRACE.json, capturas das fontes em referenceSources, relatório QA e arquivos pertinentes da implementação listados. Use diversity e structuralRefinement do QA como evidência, sem reprovar por score. Compare navbar, footer e estados interativos; julgue pertinência ao briefing. Compare cada decisão espacial planejada com a presença observada no resultado, sem exigir cópia das referências. Examine todas as regiões do pacote; regiões ausentes recebem omitted e motivo. Registre o que funciona e deve ser preservado, o que está fraco e divergências. Não atribua aprovação por métricas ou manifesto.
Grave revisão com id, packetId:"${id}", packetHash:"${digest(readFileSync(file))}", hash:"${hash}", traceHash:"${packet.traceHash}", actor:"agent", humanApproval:"pending", reviewer identificado, inspected:true SOMENTE se inspecionou, startedAt/finishedAt reais (até ${state.stageLimits.reviewMs}ms por sessão declarada), captures:[{path,sha256}], regions:{região:{status:pass|fix|omitted,observation,captures:[path],referenceIds:[id]}}, decisionChecks:[{decisionId,status:visible|diverged|not-applicable,observed,captures:[path],action}], preserve:[string], findings:[{viewport,location,problem,impact,decisionId quando divergente,action,targetFiles:[path do pacote]}], disposition:fix|ship, refinementCycle:${state.refinement?.attempts||0}, limitations:[string]. Toda observação/ação deve ser concreta. Divergências geram achados localizados. ship é recomendação do agente, não aprovação humana/comercial. Não altere código, publique, contate ou dispare IA paga nesta revisão. Aplique depois patch localizado autorizado pelos achados, preservando as demais regiões. Se a sessão expirar, não registre inspeção completa; preserve notas e prepare nova sessão.`
 writeFileSync(join(folder,id+'.md'),prompt+'\nInclua directionChecks:[{regionIndex,status:visible|diverged|not-applicable,observed,captures:[path],action}] para cada índice de composition.regions da direção. Divergências da direção geram findings com regionIndex e ação localizada.\n',{flag:'wx'})
 state.reviewPackets={...state.reviewPackets,[id]:digest(readFileSync(file))};save(join(directory,'factory.json'),state)
 return {packet:file,prompt:join(folder,id+'.md'),hash,captures:captures.length}
}

export function prepareRefinement(directory:string){
 const state=read(join(directory,'factory.json')),hash=siteHash(directory)
 if(state.product&&state.qa?.status==='FAIL'&&state.qa.hash===hash&&/^qa\/[a-z0-9-]+\/report\.json$/.test(state.qa.report??'')){
  const reportPath=join(directory,state.qa.report),report=read(reportPath)
  if(report.hash!==hash||report.result!=='FAIL'||report.productVersion!==6||!report.productFindings?.length)
   throw Error('V6: diagnóstico determinístico atual indisponível.')
  const cycle=(state.refinement?.attempts??0)+1
  if(cycle>state.stageLimits.maxRefinements)throw Error('Limite de refinamentos atingido. Consulte os achados preservados no QA.')
  const targetFiles=[COMMERCIAL_PLAN,...files(join(directory,'site/src')).map(file=>relative(directory,file).replaceAll('\\','/'))
   .filter(file=>/\.(tsx?|css)$/.test(file)&&!/(?:BusinessMap|WhatsAppIcon|main)\.tsx$/.test(file))]
   .filter(file=>existsSync(join(directory,file)))
  const folder=join(directory,'refinements',String(cycle)),path=join(folder,'plan.json')
  const plan={version:1,hash,cycle,diagnosticReport:state.qa.report,diagnosticHash:digest(readFileSync(reportPath)),
   findings:report.productFindings,targetFiles,automaticPaidCalls:0}
  mkdirSync(folder,{recursive:true})
  if(existsSync(path)){
   if(JSON.stringify(read(path))!==JSON.stringify(plan))throw Error('Plano de refinamento existente preservado.')
  }else save(path,plan)
  return {path,plan}
 }
 if(!(state.pipelineVersion>=2)||state.referenceCritique?.disposition!=='fix'||state.referenceCritique.hash!==hash)throw Error('Refinamento exige crítica visual atual com achados.')
 if(!/^visual-critiques\/[a-z0-9-]+\.json$/.test(state.referenceCritique.path||''))throw Error('Caminho de crítica inválido.')
 const critique=read(join(directory,state.referenceCritique.path));validateReferenceCritique(directory,critique,hash)
 const cycle=(state.refinement?.attempts||0)+1
 if(cycle>state.stageLimits.maxRefinements)throw Error('Limite de refinamentos atingido.')
 const targetFiles=[...new Set<string>(critique.findings.flatMap((f:any)=>f.targetFiles))]
 if(!targetFiles.length||targetFiles.length>state.stageLimits.maxPatchFiles)throw Error('Correção excede limite de arquivos ou não tem alvos.')
 if(state.product&&targetFiles.some(path=>['site/src/BusinessMap.tsx','site/src/business-location.json'].includes(path)))
  throw Error('V6: refinamento preserva a integração de mapa protegida.')
 for(const p of targetFiles)if(!(p===COMMERCIAL_PLAN&&state.commercialMatrixHash)&&(!/^site\/(src|public\/assets)\/.+\.(tsx?|css|svg)$/.test(p)||p.split('/').includes('..')||/content\.[jt]s/.test(p)))throw Error('Arquivo não permitido para correção: '+p)
 const packet=reviewPacket(directory,critique.packetId,hash),folder=join(directory,'refinements',String(cycle));mkdirSync(folder,{recursive:true})
 const plan={version:1,hash,cycle,critiquePath:state.referenceCritique.path,critiqueHash:digest(readFileSync(join(directory,state.referenceCritique.path))),reviewPacket:critique.packetId,preserve:critique.preserve,findings:critique.findings,targetFiles,files:packet.implementation.filter((f:any)=>targetFiles.includes(f.path)),captures:packet.captures,automaticPaidCalls:0}
 const path=join(folder,'plan.json');if(existsSync(path)){if(JSON.stringify(read(path))!==JSON.stringify(plan))throw Error('Plano de refinamento existente preservado.');return {path,plan}}
 writeFileSync(path,JSON.stringify(plan,null,2)+'\n',{flag:'wx'})
 writeFileSync(join(folder,'prompt.md'),`Refine somente os arquivos targetFiles de plan.json, usando capturas reais, direção, trace e achados do pacote. Preserve: ${plan.preserve.join('; ')}. Corrija cada achado com a ação indicada; não reconstrua a página inteira. Se COMMERCIAL-PLAN.json for alvo autorizado, ajuste apenas vínculos e regiões com justificativa; preserve funções e evidências. Entregue uma pasta de patch com caminhos relativos à execução (site/src/...). Não altere fatos, contatos, direção, matriz, configs, licenças ou outros arquivos. Nenhuma geração paga é iniciada pelo orquestrador; uso externo exige orçamento/autorização próprios. Build e QA serão executados depois da importação. Limite: ${state.stageLimits.maxPatchFiles} arquivos; rodada ${cycle}/${state.stageLimits.maxRefinements}. Documente limitações sem declarar aprovação.`,{flag:'wx'})
 return {path,plan}
}

export async function applyVisualRefinement(root:string,directory:string,patch:string,patchSiteRoot=false,dependencies:{qa?:typeof qaFactory}={}){
 const lock=join(directory,'.refinement.lock'),fd=openSync(lock,'wx');closeSync(fd)
 try{
  const {plan}=prepareRefinement(directory),state=read(join(directory,'factory.json'))
  const patchRoot=resolve(patch),patchFiles=files(patchRoot)
  const incoming=patchFiles.map(f=>({file:f,path:relative(patchRoot,f).replaceAll('\\','/')}))
  if(patchSiteRoot)for(const item of incoming)if(item.path!==COMMERCIAL_PLAN)item.path='site/'+item.path
  if(!incoming.length||incoming.length>state.stageLimits.maxPatchFiles||incoming.some(f=>!plan.targetFiles.includes(f.path)))throw Error('Patch fora dos arquivos autorizados pelos achados.')
  const changed=incoming.filter(f=>digest(readFileSync(f.file))!==digest(readFileSync(join(directory,f.path))))
  if(!changed.length)throw Error('Patch não altera os achados.')
  for(const f of changed){const rel=relative(resolve(directory),resolve(directory,f.path));if(isAbsolute(rel)||rel.startsWith('..'))throw Error('Patch fora da execução.')}
  const folder=join(directory,'refinements',String(plan.cycle)),before=join(folder,'before'),staged=join(folder,'patch')
  if(existsSync(before)||existsSync(staged))throw Error('Correção parcial existente: inspecione e use refine-resume; não reaplique.')
  const structuralBaseline='diagnosticReport' in plan?undefined:saveStructuralBaseline(directory,plan.cycle,state.qa.report,plan.hash)
  if(existsSync(join(directory,COMMERCIAL_PLAN))){
    mkdirSync(before,{recursive:true})
    cpSync(join(directory,COMMERCIAL_PLAN),join(before,COMMERCIAL_PLAN))
  }
  for(const file of files(join(directory,'site'))){const output=join(before,relative(directory,file));mkdirSync(dirname(output),{recursive:true});cpSync(file,output)}
  for(const f of changed){const output=join(staged,f.path);mkdirSync(dirname(output),{recursive:true});cpSync(f.file,output)}
  state.refinement={attempts:plan.cycle,status:'applying',beforeHash:plan.hash,structuralBaseline,files:changed.map(f=>f.path)};state.qa={status:'stale'};state.status='refining';save(join(directory,'factory.json'),state)
  try{
   for(const f of changed)cpSync(join(staged,f.path),join(directory,f.path))
   state.refinement.status='awaiting-revalidation';save(join(directory,'factory.json'),state)
   validateFactory(directory)
  }catch(e){state.refinement.status='needs-inspection';state.refinement.error=String(e);save(join(directory,'factory.json'),state);throw e}
  return await resumeVisualRefinement(root,directory,true,dependencies)
 }finally{unlinkSync(lock)}
}
export async function resumeVisualRefinement(root:string,directory:string,lockHeld=false,dependencies:{qa?:typeof qaFactory}={}){
 try{return await measurePerformance(directory,'revalidation',()=>resumeVisualRefinementSteps(root,directory,lockHeld,dependencies.qa??qaFactory),{operationId:'revalidation-'+(read(join(directory,'factory.json')).refinement?.attempts||0)})}
 finally{writePerformanceReport(directory)}
}
async function resumeVisualRefinementSteps(root:string,directory:string,lockHeld:boolean,qaRunner:typeof qaFactory){
 const lock=join(directory,'.refinement.lock')
 if(!lockHeld){const fd=openSync(lock,'wx');closeSync(fd)}
 try{
 const state=read(join(directory,'factory.json')),r=state.refinement
 if(!r||!['applying','awaiting-revalidation','revalidation-failed','needs-inspection'].includes(r.status))throw Error('Nenhum refinamento parcial para revalidar; não inicia nova criação.')
 if(r.status==='applying')for(const file of r.files)if(digest(readFileSync(join(directory,'refinements',String(r.attempts),'patch',file)))!==digest(readFileSync(join(directory,file))))throw Error('Aplicação parcial exige inspeção; não reaplicar automaticamente.')
 try{
  await buildFactory(root,directory)
  const s=read(join(directory,'factory.json'));s.refinement.validationAttempt=(s.refinement.validationAttempt||0)+1;save(join(directory,'factory.json'),s)
  const qa=await qaRunner(directory,`refinement-${r.attempts}-${s.refinement.validationAttempt}`)
  if(qa.result!=='PASS')throw Error('QA da correção falhou.')
  if(qa.structuralRefinement?.commercial.status==='failed')throw Error('Refinamento removeu cobertura comercial. Consulte o relatório de QA; o patch foi preservado.')
  const final=read(join(directory,'factory.json'));final.refinement.status='awaiting-review';delete final.refinement.error;save(join(directory,'factory.json'),final)
  return qa.review||prepareVisualReview(directory,`refinement-${r.attempts}-${s.refinement.validationAttempt}`)
 }catch(error){const failed=read(join(directory,'factory.json'));failed.refinement.status='revalidation-failed';failed.refinement.error=String(error);save(join(directory,'factory.json'),failed);throw error}
 }finally{if(!lockHeld)unlinkSync(lock)}
}
