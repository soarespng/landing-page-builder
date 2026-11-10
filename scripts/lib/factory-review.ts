import {mkdirSync,writeFileSync,readFileSync,existsSync,cpSync,openSync,closeSync,unlinkSync} from 'node:fs'
import {join,relative,resolve,isAbsolute,dirname} from 'node:path'
import {read,siteHash,files,validateFactory,buildFactory} from './factory.ts'
import {qaFactory} from './factory-qa.ts'
import {validateReferenceCritique} from './visual-references.ts'
import {currentCaptures,digest,REVIEW_REGIONS,reviewPacket} from './visual-review-contract.ts'

const save=(p:string,v:any)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n')
export function prepareVisualReview(directory:string,id:string){
 if(!/^[a-z0-9-]+$/.test(id||''))throw Error('ID de pacote inválido.')
 const state=read(join(directory,'factory.json')),hash=siteHash(directory)
 if(state.pipelineVersion!==2)throw Error('Pacote espacial exige nova execução v2; contrato anterior preservado.')
 validateFactory(directory)
 const captures=currentCaptures(directory,hash),folder=join(directory,'visual-review-packets'),file=join(folder,id+'.json')
 const implementation=files(join(directory,'site')).filter(f=>/\.(?:tsx?|css|svg)$/.test(f)).map(f=>({path:relative(directory,f).replaceAll('\\','/'),sha256:digest(readFileSync(f))}))
 const packet={version:1,id,createdAt:new Date().toISOString(),hash,directionHash:digest(readFileSync(join(directory,'ART-DIRECTION.json'))),traceHash:digest(readFileSync(join(directory,'GENERATION-TRACE.json'))),qaReport:state.qa.report,qaHash:digest(readFileSync(join(directory,state.qa.report))),captures,direction:read(join(directory,'ART-DIRECTION.json')),trace:read(join(directory,'GENERATION-TRACE.json')),regions:REVIEW_REGIONS,implementation,reviewMs:state.stageLimits.reviewMs,limitations:['Captures are real; inspection is declared by the reviewer, not authenticated by software. Human commercial approval remains pending.']}
 mkdirSync(folder,{recursive:true});writeFileSync(file,JSON.stringify(packet,null,2)+'\n',{flag:'wx'})
 const prompt=`Inspecione as seis capturas reais do pacote ${id}.json, incluindo páginas completas em 1440/768/390, ART-DIRECTION.json, GENERATION-TRACE.json, relatório QA e arquivos pertinentes da implementação listados. Compare cada decisão espacial planejada com a presença observada no resultado, sem exigir cópia das referências. Examine todas as regiões do pacote; regiões ausentes recebem omitted e motivo. Registre o que funciona e deve ser preservado, o que está fraco e divergências. Não atribua aprovação por métricas ou manifesto.
Grave revisão com id, packetId:"${id}", packetHash:"${digest(readFileSync(file))}", hash:"${hash}", traceHash:"${packet.traceHash}", actor:"agent", humanApproval:"pending", reviewer identificado, inspected:true SOMENTE se inspecionou, startedAt/finishedAt reais (até ${state.stageLimits.reviewMs}ms por sessão declarada), captures:[{path,sha256}], regions:{região:{status:pass|fix|omitted,observation,captures:[path],referenceIds:[id]}}, decisionChecks:[{decisionId,status:visible|diverged|not-applicable,observed,captures:[path],action}], preserve:[string], findings:[{viewport,location,problem,impact,decisionId quando divergente,action,targetFiles:[path do pacote]}], disposition:fix|ship, refinementCycle:${state.refinement?.attempts||0}, limitations:[string]. Toda observação/ação deve ser concreta. Divergências geram achados localizados. ship é recomendação do agente, não aprovação humana/comercial. Não altere código, publique, contate ou dispare IA paga nesta revisão. Aplique depois patch localizado autorizado pelos achados, preservando as demais regiões. Se a sessão expirar, não registre inspeção completa; preserve notas e prepare nova sessão.`
 writeFileSync(join(folder,id+'.md'),prompt,{flag:'wx'})
 state.reviewPackets={...state.reviewPackets,[id]:digest(readFileSync(file))};save(join(directory,'factory.json'),state)
 return {packet:file,prompt:join(folder,id+'.md'),hash,captures:captures.length}
}

export function prepareRefinement(directory:string){
 const state=read(join(directory,'factory.json')),hash=siteHash(directory)
 if(state.pipelineVersion!==2||state.referenceCritique?.disposition!=='fix'||state.referenceCritique.hash!==hash)throw Error('Refinamento exige crítica visual atual com achados.')
 if(!/^visual-critiques\/[a-z0-9-]+\.json$/.test(state.referenceCritique.path||''))throw Error('Caminho de crítica inválido.')
 const critique=read(join(directory,state.referenceCritique.path));validateReferenceCritique(directory,critique,hash)
 const cycle=(state.refinement?.attempts||0)+1
 if(cycle>state.stageLimits.maxRefinements)throw Error('Limite de refinamentos atingido.')
 const targetFiles=[...new Set<string>(critique.findings.flatMap((f:any)=>f.targetFiles))]
 if(!targetFiles.length||targetFiles.length>state.stageLimits.maxPatchFiles)throw Error('Correção excede limite de arquivos ou não tem alvos.')
 for(const p of targetFiles)if(!/^site\/(src|public\/assets)\/.+\.(tsx?|css|svg)$/.test(p)||p.split('/').includes('..'))throw Error('Arquivo não permitido para correção: '+p)
 const packet=reviewPacket(directory,critique.packetId,hash),folder=join(directory,'refinements',String(cycle));mkdirSync(folder,{recursive:true})
 const plan={version:1,hash,cycle,critiquePath:state.referenceCritique.path,critiqueHash:digest(readFileSync(join(directory,state.referenceCritique.path))),reviewPacket:critique.packetId,preserve:critique.preserve,findings:critique.findings,targetFiles,files:packet.implementation.filter((f:any)=>targetFiles.includes(f.path)),captures:packet.captures,automaticPaidCalls:0}
 const path=join(folder,'plan.json');if(existsSync(path)){if(JSON.stringify(read(path))!==JSON.stringify(plan))throw Error('Plano de refinamento existente preservado.');return {path,plan}}
 writeFileSync(path,JSON.stringify(plan,null,2)+'\n',{flag:'wx'})
 writeFileSync(join(folder,'prompt.md'),`Refine somente os arquivos targetFiles de plan.json, usando capturas reais, direção, trace e achados do pacote. Preserve: ${plan.preserve.join('; ')}. Corrija cada achado com a ação indicada; não reconstrua a página inteira. Entregue uma pasta de patch com caminhos relativos à execução (site/src/...). Não altere fatos, contatos, planos, configs, licenças ou outros arquivos. Nenhuma geração paga é iniciada pelo orquestrador; uso externo exige orçamento/autorização próprios. Build e QA serão executados depois da importação. Limite: ${state.stageLimits.maxPatchFiles} arquivos; rodada ${cycle}/${state.stageLimits.maxRefinements}. Documente limitações sem declarar aprovação.`,{flag:'wx'})
 return {path,plan}
}

export async function applyVisualRefinement(root:string,directory:string,patch:string){
 const lock=join(directory,'.refinement.lock'),fd=openSync(lock,'wx');closeSync(fd)
 try{
  const {plan}=prepareRefinement(directory),state=read(join(directory,'factory.json'))
  const patchRoot=resolve(patch),patchFiles=files(patchRoot)
  const incoming=patchFiles.map(f=>({file:f,path:relative(patchRoot,f).replaceAll('\\','/')}))
  if(!incoming.length||incoming.length>state.stageLimits.maxPatchFiles||incoming.some(f=>!plan.targetFiles.includes(f.path)))throw Error('Patch fora dos arquivos autorizados pelos achados.')
  const changed=incoming.filter(f=>digest(readFileSync(f.file))!==digest(readFileSync(join(directory,f.path))))
  if(!changed.length)throw Error('Patch não altera os achados.')
  for(const f of changed){const rel=relative(resolve(directory),resolve(directory,f.path));if(isAbsolute(rel)||rel.startsWith('..'))throw Error('Patch fora da execução.')}
  const folder=join(directory,'refinements',String(plan.cycle)),before=join(folder,'before'),staged=join(folder,'patch')
  if(existsSync(before)||existsSync(staged))throw Error('Correção parcial existente: inspecione e use refine-resume; não reaplique.')
  for(const file of files(join(directory,'site'))){const output=join(before,relative(directory,file));mkdirSync(dirname(output),{recursive:true});cpSync(file,output)}
  for(const f of changed){const output=join(staged,f.path);mkdirSync(dirname(output),{recursive:true});cpSync(f.file,output)}
  state.refinement={attempts:plan.cycle,status:'applying',beforeHash:plan.hash,files:changed.map(f=>f.path)};state.qa={status:'stale'};state.status='refining';save(join(directory,'factory.json'),state)
  try{
   for(const f of changed)cpSync(join(staged,f.path),join(directory,f.path))
   state.refinement.status='awaiting-revalidation';save(join(directory,'factory.json'),state)
   validateFactory(directory)
  }catch(e){state.refinement.status='needs-inspection';state.refinement.error=String(e);save(join(directory,'factory.json'),state);throw e}
  return await resumeVisualRefinement(root,directory)
 }finally{unlinkSync(lock)}
}
export async function resumeVisualRefinement(root:string,directory:string){
 const state=read(join(directory,'factory.json')),r=state.refinement
 if(!r||!['awaiting-revalidation','revalidation-failed','needs-inspection'].includes(r.status))throw Error('Nenhum refinamento parcial para revalidar; não inicia nova criação.')
 try{
  await buildFactory(root,directory)
  const s=read(join(directory,'factory.json'));s.refinement.validationAttempt=(s.refinement.validationAttempt||0)+1;save(join(directory,'factory.json'),s)
  const qa=await qaFactory(directory,`refinement-${r.attempts}-${s.refinement.validationAttempt}`)
  if(qa.result!=='PASS')throw Error('QA da correção falhou.')
  const final=read(join(directory,'factory.json'));final.refinement.status='awaiting-review';save(join(directory,'factory.json'),final)
  return prepareVisualReview(directory,`refinement-${r.attempts}-${s.refinement.validationAttempt}`)
 }catch(error){const failed=read(join(directory,'factory.json'));failed.refinement.status='revalidation-failed';failed.refinement.error=String(error);save(join(directory,'factory.json'),failed);throw error}
}
