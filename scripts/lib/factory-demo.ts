import {requireCommercialCoverage} from './commercial-plan.ts'
import {existsSync,writeFileSync,openSync,closeSync,unlinkSync} from 'node:fs'
import {join} from 'node:path'
import {prepareDemoFactory,type DemoPrepareOptions} from './demo-preparation.ts'
import {read,siteHash,factoryPrompt,generateFactory,buildFactory,recoverCommercialPlan,validateFactory} from './factory.ts'
import {qaFactory} from './factory-qa.ts'
import {demoAgentBudget,admitDemoCall,finishDemoCall,demoResourceUsage,type DemoAgentBudget} from './demo-agent.ts'
import {critiqueDemo,refineDemo} from './demo-critique.ts'
import {validateReferenceCritique} from './visual-references.ts'
import {runProcess} from './pilot-process.mjs'
import {demoContentStatus} from './demo-content.ts'
import {recoverGenerationEncoding} from './generation-encoding.ts'
import {initPerformance,startPerformance,writePerformanceReport,measurePerformance,measurePerformanceSync,processPerformance} from './performance.ts'

const save=(d:string,s:any)=>writeFileSync(join(d,'factory.json'),JSON.stringify(s,null,2)+'\n')
export type DemoOptions=DemoPrepareOptions&{agentBudget?:Partial<DemoAgentBudget>;authorizeAI?:boolean;install?:boolean}

export function siteDependenciesReady(directory:string){
 return ['react','react-dom','@types/react','@types/react-dom']
  .every(name=>existsSync(join(directory,'site/node_modules',name,'package.json')))
}

export async function installFactoryDependencies(directory:string){const installPerf=startPerformance(directory,'dependency-install');try{const {spawnSync}=await import('node:child_process');const probe=spawnSync('where.exe',['corepack'],{encoding:'utf8',windowsHide:true});const shim=probe.stdout?.split(/\r?\n/).find((p:string)=>p.endsWith('.cmd'));if(!shim)throw Error('Corepack não encontrado para instalação.');const {resolve,dirname}=await import('node:path');const js=resolve(dirname(shim),'node_modules/corepack/dist/pnpm.js');await runProcess(process.execPath,[js,'install','--ignore-workspace'],{cwd:join(directory,'site'),timeoutMs:120000,log:join(directory,'dependency-install'),onProcess:processPerformance(directory,installPerf.id,'dependency-process')});installPerf.finish()}catch(error){installPerf.finish('failed',{error});throw error}}

export async function resumeFactoryLocally(root:string,directory:string,options:{label?:string;commercialPlan?:unknown}={},
  dependencies:{build?:typeof buildFactory;qa?:typeof qaFactory}={}){
 const label=options.label??'initial'
 if(!/^[a-z0-9-]+$/.test(label))throw Error('Rótulo QA inválido.')
 const lock=join(directory,'.demo.lock'),fd=openSync(lock,'wx');closeSync(fd)
 try{
  const state=read(join(directory,'factory.json'))
  if(!existsSync(join(directory,'site/src/App.tsx')))throw Error('Criação interrompida sem App.tsx; arquivos/logs preservados.')
  if(['.generation.lock','.refinement.lock'].some(name=>existsSync(join(directory,name))))
   throw Error('Criação ou refinamento em andamento, ou lock pendente de inspeção.')
  const repaired=recoverCommercialPlan(directory,options.commercialPlan)
  if(!repaired&&!state.commercialMatrixHash)validateFactory(directory)
  const hash=siteHash(directory)
  const previous=state.qa?.hash===hash && state.qa?.status==='PASS' && state.build?.hash===hash &&
    state.build?.result==='PASS' && /^qa\/[a-z0-9-]+\/report\.json$/.test(state.qa.report??'') &&
    existsSync(join(directory,state.qa.report)) ? read(join(directory,state.qa.report)) : null
  if(previous?.hash===hash&&previous.result==='PASS'&&(!state.product||
    previous.productVersion===state.product.version&&[1440,768,390].every(width=>previous.views?.some((view:any)=>view.width===width&&view.product?.status==='passed')))&&(!state.commercialMatrixHash||
    (previous.commercial?.matrixHash===state.commercialMatrixHash&&previous.commercial.status==='passed'&&
      previous.structuralRefinement?.commercial?.status!=='failed')))
   return localResumeResult(state,previous,repaired,true)
  await(dependencies.build||buildFactory)(root,directory)
  let next=label,attempt=0
  while(existsSync(join(directory,'qa',next)))next=label+'-resume-'+(++attempt)
  const report=await(dependencies.qa||qaFactory)(directory,next)
  return localResumeResult(read(join(directory,'factory.json')),report,repaired,false)
 }finally{unlinkSync(lock)}
}

function localResumeResult(state:any,report:any,repaired:boolean,reused:boolean){
 const pendingAgentStages:string[]=[]
 if(state.pipelineVersion===3){
  if(state.referenceCritique?.hash!==report.hash)pendingAgentStages.push('visual-critique')
  if((state.refinement?.attempts??0)<state.stageLimits.maxRefinements &&
    (pendingAgentStages.length||state.referenceCritique?.disposition==='fix'))
   pendingAgentStages.push('localized-refinement-if-needed')
 }
 return {status:state.status,technicalQA:report.result,
  commercialQA:report.structuralRefinement?.commercial?.status==='failed'?'failed':report.commercial?.status??'not-applicable',
  qa:state.qa?.report,repaired,reused,findings:report.productFindings,
  pendingAgentStages,publication:state.publication}
}

export async function runDemo(root:string,directory:string,input:unknown,options:DemoOptions={},dependencies:any={}){
 if(options.performance&&(!existsSync(join(directory,'factory.json'))||existsSync(join(directory,'PERFORMANCE-CONFIG.json'))))initPerformance(directory,options.performance)
 const perf=startPerformance(directory,'orchestration');try{const result=await runDemoStages(root,directory,input,options,dependencies);perf.finish(result.status==='awaiting-client-content-approval'?'completed':result.status);return result}catch(error){perf.finish('failed',{error});throw error}finally{writePerformanceReport(directory)}
}
async function runDemoStages(root:string,directory:string,input:unknown,options:DemoOptions={},dependencies:any={}){
 if(!existsSync(join(directory,'factory.json'))){
  const prepared=await prepareDemoFactory(root,directory,input,options,dependencies.research)
  if(prepared.status==='insufficient-input')return prepared
 }
 let state=read(join(directory,'factory.json'))
 if(state.mode==='factory-lite')throw Error('Use factory lite for this run.')
 if(state.pipelineVersion!==3)throw Error('Execução anterior preservada; V3 exige run nova.')
 if(state.stageLimits.maxRefinements>2)throw Error('Demo V3 aceita até dois refinamentos; padrão existente de um preservado.')
 if(!state.demo.agentBudget){state.demo.agentBudget=demoAgentBudget(options.agentBudget,state.stageLimits.maxRefinements);state.demo.authorization={ai:options.authorizeAI===true,at:new Date().toISOString(),scope:'one creation, bounded independent visual reviews and localized refinements; no publication or contact'};save(directory,state)}
 if(options.authorizeAI===true&&!state.demo.authorization.ai){state.demo.authorization.ai=true;state.demo.authorization.at=new Date().toISOString();save(directory,state)}
 const lock=join(directory,'.demo.lock'),fd=openSync(lock,'wx');closeSync(fd)
 try{
  if(!state.demo.authorization.ai)throw Error('Geração/avaliação externa não autorizada; preparação preservada, use --authorize-ai yes explicitamente.')
  if(state.generation.status==='not-started'){
   if(state.product)measurePerformanceSync(directory,'product-preflight',()=>factoryPrompt(directory))
   admitDemoCall(directory,'creation')
   try{await(dependencies.generate||generateFactory)(root,directory);const s=read(join(directory,'factory.json'));finishDemoCall(directory,'creation',{status:'completed',usage:s.generation.usage,threadId:s.generation.threadId})}
   catch(error){const s=read(join(directory,'factory.json'));finishDemoCall(directory,'creation',{status:'failed',usage:s.generation.usage,error:String(error)});throw error}
  }else if(state.generation.status!=='completed')throw Error('Criação interrompida; inspecione arquivos, sem nova geração automática.')
  if(!existsSync(join(directory,'site/node_modules'))){
   if(!options.install&&!dependencies.install)throw Error('Dependências do site ausentes. Autorize instalação local com --install yes; nenhuma nova geração necessária.')
   if(dependencies.install)await dependencies.install(root,directory)
   else await installFactoryDependencies(directory)
  }
  recoverGenerationEncoding(directory)
  if(existsSync(join(directory,'COMMERCIAL-PLAN.json')))recoverCommercialPlan(directory)
  state=read(join(directory,'factory.json'))
  if(state.build?.result!=='PASS'||state.build.hash!==siteHash(directory))await(dependencies.build||buildFactory)(root,directory)
  state=read(join(directory,'factory.json'))
  if(state.qa?.status!=='PASS'||state.qa.hash!==siteHash(directory)){
   let label='demo-initial',recovery=0
   while(existsSync(join(directory,'qa',label))){if(++recovery>20)throw Error('Limite de retomadas locais de QA atingido; inspecione evidências.');label='demo-recovery-'+recovery}
   const report=await(dependencies.qa||qaFactory)(directory,label)
   if(report.result!=='PASS'){const failed=read(join(directory,'factory.json'));failed.status='qa-failed';failed.demo.status='qa-failed';save(directory,failed);return {status:'qa-failed',technicalQA:report.result,qa:failed.qa?.report,findings:report.productFindings,humanApproval:'pending',publication:'blocked',modelCalls:Object.keys(failed.demo.calls||{}).length}}
  }
  state=read(join(directory,'factory.json'))
  if(state.commercialMatrixHash && read(join(directory,state.qa.report)).commercial?.status === 'pending')
   throw Error('Plano comercial pendente. Registre o plano e reexecute build e QA antes da crítica.')
  for(let round=0;round<=state.stageLimits.maxRefinements;round++){
   state=read(join(directory,'factory.json'));const cycle=state.refinement?.attempts||0,label=state.qa.report.split('/')[1]
   let critique:any
   if(state.referenceCritique?.hash===siteHash(directory)){
    critique=read(join(directory,state.referenceCritique.path));validateReferenceCritique(directory,critique,siteHash(directory))
   }else critique=await(dependencies.critique||critiqueDemo)(directory,label,dependencies.agentDependencies||{})
   if(critique.disposition==='ship'){
    requireCommercialCoverage(directory,siteHash(directory))
    const final=read(join(directory,'factory.json'));final.status='awaiting-client-content-approval';final.demo.status='awaiting-client-content-approval';final.demo.visualCritique={status:'concluded',disposition:'ship',humanApproval:'pending',hash:siteHash(directory)};save(directory,final)
    delete final.demo.error;delete final.demo.failedAt;save(directory,final)
    const delivery={version:3,status:demoContentStatus(final),technicalQA:'PASS',visualCritique:'concluded-agent-recommendation',refinements:final.refinement?.attempts||0,humanApproval:'pending',professionalReview:'pending',publication:'blocked',hash:siteHash(directory),sourceHash:final.sourceHash,qa:final.qa.report,screenshots:[1440,768,390].map(width=>({width,full:final.qa.report.replace('report.json',width+'-full.png'),opening:final.qa.report.replace('report.json',width+'-opening.png')})),content:'CONTENT-PROPOSAL.json',register:'CONTENT-REGISTER.json',critique:final.referenceCritique.path,agents:final.demo.calls,costLimitations:'CLI token usage observed after turns; no guaranteed monetary invoice/cap. Unknown actual cost remains null.'}
    Object.assign(delivery,{visualQualityVersion:final.visualQualityVersion||3,resourceUsage:demoResourceUsage(final)})
    return measurePerformanceSync(directory,'delivery',()=>{writeFileSync(join(directory,'DELIVERY.json'),JSON.stringify(delivery,null,2)+'\n');return delivery})
   }
   if(cycle>=state.stageLimits.maxRefinements){const latest=read(join(directory,'factory.json'));latest.status='visual-refinement-limit';latest.demo.status='visual-refinement-limit';latest.demo.openFindings=critique.findings;save(directory,latest);return {status:'visual-refinement-limit',humanApproval:'pending',publication:'blocked',findings:critique.findings}}
   await measurePerformance(directory,'refinement-cycle',()=> (dependencies.refine||refineDemo)(root,directory,dependencies.agentDependencies||{}),{operationId:'refinement-cycle-'+(cycle+1)})
  }
  throw Error('Limite de orquestração atingido; não iniciar novos ciclos.')
 }catch(error){const failed=read(join(directory,'factory.json'));failed.demo.error=String(error);failed.demo.failedAt=new Date().toISOString();if(!['needs-inspection','visual-refinement-limit'].includes(failed.status))failed.status='demo-needs-inspection';save(directory,failed);throw error}
 finally{unlinkSync(lock)}
}
