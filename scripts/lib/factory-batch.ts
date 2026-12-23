import {requireCommercialCoverage} from './commercial-plan.ts'
import {existsSync,mkdirSync,writeFileSync,readFileSync,renameSync,openSync,closeSync,unlinkSync,cpSync,realpathSync} from 'node:fs'
import {join,resolve,relative,dirname,isAbsolute} from 'node:path'
import {createHash} from 'node:crypto'
import {prepareFactory,factoryPrompt,generateFactory,buildFactory,freeDirectory,files,read,siteHash} from './factory.ts'
import {qaFactory} from './factory-qa.ts'
import {runProcess} from './pilot-process.mjs'
import {assertNoSecrets} from './secret-scan.ts'
import {requireArtApproval} from './art-direction.ts'
import {requireLegalApproval} from './legal-factory.ts'
import {pipelineLimits} from './pipeline-contract.ts'
import {requireDemoContentApproval} from './demo-content.ts'
import {prepareDemoFactory} from './demo-preparation.ts'

const now=()=>new Date().toISOString()
const hash=(s:string|Buffer)=>createHash('sha256').update(s).digest('hex')
export function atomic(file:string,value:any){const temp=file+'.tmp';writeFileSync(temp,JSON.stringify(value,null,2)+'\n');renameSync(temp,file)}
function inside(root:string,path:string){const rel=relative(realpathSync(root),realpathSync(path));if(rel.startsWith('..')||isAbsolute(rel))throw Error('Caminho fora do workspace: '+path);return path}
// The batch index is private alongside customer material, never in an exported site.
export function batchPath(root:string,id:string){if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id||''))throw Error('ID de lote inválido');const target=resolve(root,'clients','_factory-batches',id);let parent=target;while(!existsSync(parent))parent=dirname(parent);inside(root,parent);return target}
const treeHash=(folder:string)=>hash(files(folder).map(f=>relative(folder,f)+'\0'+hash(readFileSync(f))).join('\n'))
function demoNotice(directory:string){const index=join(directory,'site/index.html'),html=readFileSync(index,'utf8');if(!html.includes('Demonstração não oficial'))writeFileSync(index,html.replace(/<body([^>]*)>/i,'<body$1><aside style="padding:12px;background:#fff;color:#111;text-align:center;font:14px sans-serif">Demonstração não oficial para apresentação comercial. Não é o site oficial deste negócio.</aside>'));const state=read(join(directory,'factory.json'));state.scaffoldHash=hash(['package.json','tsconfig.json','index.html','src/main.tsx'].map(f=>f+'\0'+hash(readFileSync(join(directory,'site',f)))).join('\n'));atomic(join(directory,'factory.json'),state)}
const statePath=(dir:string)=>join(dir,'batch.json')
export function initBatch(root:string,config:any){
  const directory=batchPath(root,config.id)
  if(existsSync(directory))throw Error('Lote existente preservado; use resume.')
  if(!Array.isArray(config.jobs)||config.jobs.length<1||config.jobs.length>10)throw Error('Lote inicial aceita 1–10 jobs.')
  const concurrency=config.concurrency??1;if(!Number.isInteger(concurrency)||concurrency<1||concurrency>3)throw Error('Concorrência aceita: 1–3; padrão 1.')
  const budget={maxCreationCalls:0,maxReservedUsd:0,perCreationUsd:0,maxMinutes:0,maxDeployCalls:0,...config.budget}
  for(const key of ['maxCreationCalls','maxReservedUsd','perCreationUsd','maxMinutes'])if(!Number.isFinite(budget[key])||budget[key]<0)throw Error('Orçamento inválido: '+key)
  if(!Number.isInteger(budget.maxCreationCalls)||!Number.isInteger(budget.maxDeployCalls)||budget.maxDeployCalls<0)throw Error('Limite de chamadas deve ser inteiro não negativo.')
  const seen=new Set(),destinations=new Set()
  const jobs=config.jobs.map((j:any)=>{
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(j.id||'')||seen.has(j.id))throw Error('Job inválido/duplicado');seen.add(j.id)
    const destination=freeDirectory(root,j.client,j.run)
    const manifest=join(destination,'factory.json')
    const adoptV6=config.productVersion===6&&existsSync(manifest)&&read(manifest).product?.version===6
    if(destinations.has(destination)||existsSync(destination)&&!adoptV6)throw Error('Execução existente/duplicada; escolha novo --run.')
    destinations.add(destination)
    const input=inside(root,resolve(root,j.input));const source=read(input)
    const professionalBriefInput=j.professionalBrief?inside(root,resolve(root,j.professionalBrief)):undefined
    const professionalBriefHash=professionalBriefInput?hash(readFileSync(professionalBriefInput)):undefined
    const visualAssetsInput=j.visualAssets?inside(root,resolve(root,j.visualAssets)):undefined
    const visualAssetsHash=visualAssetsInput?hash(readFileSync(visualAssetsInput)):undefined
    if(Array.isArray(source)||!source?.title)throw Error('Cada job deve receber um registro JSON único.')
    if(adoptV6&&JSON.stringify(source)!==JSON.stringify(read(join(destination,'entrada.json'))))
      throw Error('O JSON do lote deve corresponder à entrada da execução V6.')
    if(config.productVersion===6&&j.existingSite)throw Error('Para adotar um site V6, use os IDs de cliente e execução existentes.')
    const existingSite=j.existingSite?inside(root,resolve(root,j.existingSite)):undefined
    if(existingSite&&!existsSync(join(existingSite,'src/App.tsx')))throw Error('Projeto existente sem App.tsx')
    const minutes=j.minutes??10;if(!Number.isFinite(minutes)||minutes<1||minutes>15)throw Error('Tempo do job: 1–15 minutos.')
    return {...j,productVersion:config.productVersion,stageLimits:pipelineLimits(j.stageLimits),input,professionalBriefInput,professionalBriefHash,visualAssetsInput,visualAssetsHash,existingSite,directory:destination,inputHash:hash(readFileSync(input)),minutes,status:'pending',stages:{},retries:{},corrections:0,events:[],cost:{reservedUsd:0,estimatedUsd:null,actualUsd:null}}
  })
  mkdirSync(directory,{recursive:true});inside(root,directory)
  atomic(statePath(directory),{version:1,id:config.id,concurrency,budget,status:'prepared',createdAt:now(),spent:{creationCalls:0,reservedUsd:0,reservedMinutes:0,deployCalls:0},jobs})
  return directory
}
function event(job:any,type:string,detail:any={}){job.events.push({at:now(),type,...detail})}
function rollup(state:any){state.status=state.jobs.some((j:any)=>j.status==='failed')?'partial-failure':state.jobs.some((j:any)=>['rejected','needs-correction'].includes(j.status))?'review-blocked':state.jobs.every((j:any)=>j.status==='published-preview')?'published-previews':state.jobs.every((j:any)=>j.status==='approved')?'approved':'awaiting-review'}
export async function withBatch(directory:string,action:(state:any,save:()=>void)=>any,recover=false){
  const lock=join(directory,'.batch.lock')
  if(recover&&existsSync(lock)){
    const previous=read(lock);let alive=true
    try{process.kill(previous.pid,0)}catch(e:any){if(e.code==='ESRCH')alive=false}
    if(alive)throw Error('Processo do lote ainda ativo ou acesso ao PID incerto. Não remover lock.')
    unlinkSync(lock)
  }
  const fd=openSync(lock,'wx');writeFileSync(fd,JSON.stringify({pid:process.pid,at:now()}));closeSync(fd)
  try{const state=read(statePath(directory)),save=()=>atomic(statePath(directory),state);return await action(state,save)}finally{unlinkSync(lock)}
}
function importExisting(directory:string,site:string){
  const target=join(directory,'site')
  for(const file of files(site)){const rel=relative(site,file);if(!/^(src[\\/]|public[\\/]|package\.json$|tsconfig\.json$|index\.html$|README\.md$|pnpm-lock\.yaml$)/.test(rel))continue;const dest=join(target,rel);mkdirSync(dirname(dest),{recursive:true});cpSync(file,dest)}
  const state=read(join(directory,'factory.json'))
  state.scaffoldHash=hash(['package.json','tsconfig.json','index.html','src/main.tsx'].map(f=>f+'\0'+hash(readFileSync(join(target,f)))).join('\n'))
  state.generation={status:'imported-existing',origin:site,hash:siteHash(directory),importedAt:now()};atomic(join(directory,'factory.json'),state)
}
function reserve(state:any,job:any){
  const b=state.budget
  if(job.generationAuthorization?.allowed!==true||job.generationAuthorization.inputHash!==job.inputHash||!job.generationAuthorization.note)throw Error('Geração externa não autorizada para este JSON/hash.')
  if(b.perCreationUsd<=0||state.spent.creationCalls+1>b.maxCreationCalls||state.spent.reservedUsd+b.perCreationUsd>b.maxReservedUsd||state.spent.reservedMinutes+job.minutes>b.maxMinutes)throw Error('Orçamento de geração indisponível. Defina chamadas, reserva USD e minutos.')
  if(!b.pricing||['input','cached','output'].some(k=>!Number.isFinite(b.pricing[k])||b.pricing[k]<0)||!b.pricing.source)throw Error('Taxas/hipótese de custo não definidas.')
  state.spent.creationCalls++;state.spent.reservedUsd+=b.perCreationUsd;state.spent.reservedMinutes+=job.minutes;job.cost.reservedUsd=b.perCreationUsd
}
function account(state:any,job:any){
  const usage=read(join(job.directory,'factory.json')).generation?.usage;job.usage=usage||null
  if(usage){const p=state.budget.pricing,cache=usage.cached_input_tokens||0;job.cost.estimatedUsd=((usage.input_tokens-cache)*p.input+cache*p.cached+usage.output_tokens*p.output)/1e6;job.cost.assumptions=p;if(job.cost.estimatedUsd>job.cost.reservedUsd)state.budgetExceeded=true}
  // Reservations stay consumed on unknown usage/interruption. They are not an API billing cap.
}
async function stage(state:any,job:any,name:string,save:()=>void,action:()=>any){
  if(job.stages[name]?.status==='done')return
  job.status='running';job.currentStage=name;job.stages[name]={status:'running',startedAt:now()};event(job,'stage-start',{stage:name});save()
  try{const result=await action();job.stages[name]={status:'done',finishedAt:now(),result};event(job,'stage-done',{stage:name});save();return result}
  catch(e){job.stages[name]={...job.stages[name],status:'failed',error:String(e),finishedAt:now()};job.status='failed';event(job,'stage-failed',{stage:name,error:String(e)});save();throw e}
}
export async function runBatch(root:string,directory:string,dependencies:any={},options:any={}){
  return withBatch(directory,async(state,save)=>{
    const build=dependencies.build||buildFactory,qa=dependencies.qa||qaFactory
    const queue=state.jobs.filter((j:any)=>!options.job||j.id===options.job);let cursor=0
    if(options.job&&!queue.length)throw Error('Job inexistente')
    const worker=async()=>{while(cursor<queue.length){const job=queue[cursor++];
      if(job.status==='failed'&&!options.retry)continue
      const started=Date.now()
      try{
        await stage(state,job,'prepare',save,async()=>{
          if(hash(readFileSync(job.input))!==job.inputHash)throw Error('JSON original mudou desde o planejamento.')
          if(job.professionalBriefInput&&hash(readFileSync(job.professionalBriefInput))!==job.professionalBriefHash)throw Error('Briefing profissional mudou desde o planejamento.')
          if(job.visualAssetsInput&&hash(readFileSync(job.visualAssetsInput))!==job.visualAssetsHash)throw Error('Manifesto visual mudou desde o planejamento.')
          if(!existsSync(join(job.directory,'factory.json'))){
            const options={stageLimits:job.stageLimits,minutes:job.minutes,professionalBrief:job.professionalBriefInput?read(job.professionalBriefInput):undefined,visualAssets:job.visualAssetsInput?read(job.visualAssetsInput):undefined}
            if(job.productVersion===6){
              const prepared=await prepareDemoFactory(root,job.directory,read(job.input),{...options,product:{version:6},visualQualityVersion:5})
              if(prepared.status!=='ready-for-demo-generation')throw Error(prepared.reason)
            }else prepareFactory(root,job.directory,read(job.input),options)
          }
          if(job.productVersion===6&&read(join(job.directory,'factory.json')).product?.version!==6)
            throw Error('Lote comercial exige execução V6.')
          if(job.existingSite&&read(join(job.directory,'factory.json')).generation.status!=='imported-existing'){importExisting(job.directory,job.existingSite);job.cost.estimatedUsd=0;job.cost.note='No new model call; historical creation and hosting costs excluded.'}
          if(job.productVersion!==6)demoNotice(job.directory)
        })
        if(!job.existingSite)await stage(state,job,'generate',save,async()=>{
          const factory=read(join(job.directory,'factory.json'))
          if(factory.generation.status!=='not-started'){
            if(factory.generation.status==='completed')return
            throw Error('Tentativa de criação interrompida: inspeção necessária, sem nova chamada automática.')
          }
          if(options.validationOnly)throw Error('validate não inicia geração; use run com orçamento/autorização aplicáveis.')
          if(state.budgetExceeded)throw Error('Lote suspenso por custo estimado acima da reserva.')
          if(factory.product)factoryPrompt(job.directory)
          reserve(state,job);save()
          try{await(dependencies.generate||generateFactory)(root,job.directory)}finally{account(state,job);save()}
        })
        const fingerprint=siteHash(job.directory)
        if((job.validatedHash&&job.validatedHash!==fingerprint)||(job.stages.build?.result?.hash&&job.stages.build.result.hash!==fingerprint)){delete job.stages.build;delete job.stages.qa;delete job.stages.export;delete job.stages.deploy;delete job.stages.verify;delete job.review;if(job.url){job.previousUrls=[...(job.previousUrls||[]),job.url];delete job.url}job.revision=(job.revision||0)+1}
        await stage(state,job,'build',save,async()=>{const result=await build(root,job.directory);return {...result,hash:siteHash(job.directory),distHash:treeHash(join(job.directory,'site/dist'))}})
        if(job.stages.build.result.distHash!==treeHash(join(job.directory,'site/dist')))throw Error('Build publicado foi modificado; requer nova validação.')
        const label=`batch-${job.corrections?'corrected':'initial'}-${job.revision||0}-${job.retries.qa||0}`
        const result=await stage(state,job,'qa',save,async()=>{
          const previous=join(job.directory,'qa',label,'report.json')
          const report=existsSync(previous)&&read(previous).hash===siteHash(job.directory)?read(previous):await qa(job.directory,label)
          if(report.result!=='PASS')throw Error('QA funcional reprovado: '+JSON.stringify(report.views?.flatMap((v:any)=>v.errors)||report.errors))
          return {report:`qa/${label}/report.json`,hash:report.hash}
        })
        job.validatedHash=siteHash(job.directory);job.status=job.url?'published-preview':'awaiting-review';delete job.currentStage
        if(!job.url&&job.review?.hash===job.validatedHash&&job.review.decision==='approve')job.status='approved'
        if(job.review?.hash===job.validatedHash&&['fix','reject'].includes(job.review.decision))job.status=job.review.decision==='fix'?'needs-correction':'rejected'
      }catch(e){job.status='failed';job.lastError=String(e)}finally{job.durationMs=(job.durationMs||0)+Date.now()-started;save()}
    }}
    await Promise.all(Array.from({length:state.concurrency},worker));rollup(state);state.totals={estimatedGenerationUsdKnown:state.jobs.reduce((sum:number,j:any)=>sum+(j.cost.estimatedUsd||0),0),unknownGenerationCostJobs:state.jobs.filter((j:any)=>j.cost.estimatedUsd===null).length,actualUsd:null,hostingUsd:null};state.updatedAt=now();save();return state
  },options.recover)
}
export async function retryJob(directory:string,id:string,name:string){return withBatch(directory,(state,save)=>{
  const job=state.jobs.find((j:any)=>j.id===id)
  if(!job||!['prepare','build','qa','export','deploy','verify'].includes(name)||job.stages[name]?.status!=='failed')throw Error('Retry explícito somente para etapa falha não criativa.')
  if((job.retries[name]||0)>=1)throw Error('Limite de um retry por etapa atingido.')
  job.retries[name]=(job.retries[name]||0)+1;delete job.stages[name];job.status='pending';event(job,'retry-authorized',{stage:name});save()
})}
export async function recordReview(directory:string,record:any){return withBatch(directory,(state,save)=>{
  const job=state.jobs.find((j:any)=>j.id===record.job)
  if(!job||!job.validatedHash||record.hash!==siteHash(job.directory)||record.hash!==job.validatedHash||job.stages.qa?.status!=='done')throw Error('Revisão exige QA e hash atuais.')
  if(!['approve','fix','reject'].includes(record.decision)||!record.reviewer||!record.observations||!Array.isArray(record.findings))throw Error('Revisão exige decisão, autor, observações e achados.')
  for(const f of record.findings)if(!f.location||!f.problem||!f.impact||![1440,768,390].includes(f.viewport))throw Error('Achado requer viewport, localização, problema e impacto.')
  if(record.decision==='approve'){requireCommercialCoverage(job.directory,record.hash,job.stages.qa.result?.report);requireArtApproval(job.directory,record.hash);requireLegalApproval(job.directory,record.hash)}
  if(record.decision==='approve'&&(record.factualChecked!==true||record.privacyChecked!==true||record.unofficialDemoChecked!==true||record.findings.length))throw Error('Aprovação exige factualidade/privacidade/demonstração verificadas e nenhum achado aberto.')
  job.review={...record,at:now()};job.status=record.decision==='approve'?'approved':record.decision==='fix'?'needs-correction':'rejected';event(job,'visual-review',{decision:record.decision});rollup(state);save()
})}
export async function applyCorrection(root:string,directory:string,id:string,from:string){return withBatch(directory,async(state,save)=>{
  const job=state.jobs.find((j:any)=>j.id===id)
  if(!job||job.review?.decision!=='fix'||job.review.hash!==siteHash(job.directory))throw Error('Correção exige revisão atual com achados e limite de uma rodada.')
  const factory=read(join(job.directory,'factory.json'))
  if(factory.pipelineVersion>=2){
    const {applyVisualRefinement}=await import('./factory-review.ts')
    try{await applyVisualRefinement(root,job.directory,inside(root,resolve(root,from)),true)}finally{job.corrections=read(join(job.directory,'factory.json')).refinement?.attempts||0;save()}
    delete job.review;for(const key of ['build','qa','export'])delete job.stages[key];job.status='pending';job.revision=(job.revision||0)+1;event(job,'localized-correction-revalidated');save();return
  }
  if(job.corrections>=1)throw Error('Correção exige revisão atual com achados e limite de uma rodada.')
  const source=inside(root,resolve(root,from)),target=join(job.directory,'site')
  const changes=files(source);if(!changes.length)throw Error('Correção vazia')
  for(const file of changes){const rel=relative(source,file);if(!/^(src[\\/].+\.(tsx?|css)$|public[\\/]assets[\\/])/.test(rel)||/content\.[jt]s/.test(rel))throw Error('Correção aceita React/CSS/assets; fatos/dados ficam preservados.')}
  job.corrections++;event(job,'correction-start',{findings:job.review.findings});save()
  const snapshot=join(job.directory,'snapshots','before-batch-correction');mkdirSync(snapshot,{recursive:true})
  for(const file of files(target)){const dest=join(snapshot,relative(target,file));mkdirSync(dirname(dest),{recursive:true});cpSync(file,dest)}
  for(const file of changes){const dest=join(target,relative(source,file));mkdirSync(dirname(dest),{recursive:true});cpSync(file,dest)}
  delete job.review;for(const key of ['build','qa','export'])delete job.stages[key];job.status='pending';job.revision=(job.revision||0)+1;save()
})}
export function exportPreview(job:any){
  requireDemoContentApproval(job.directory,job.validatedHash)
  if(job.review?.decision!=='approve'||job.review?.hash!==siteHash(job.directory)||job.validatedHash!==job.review.hash)throw Error('Exportação exige aprovação da versão atual.')
  requireArtApproval(job.directory,job.validatedHash)
  requireLegalApproval(job.directory,job.validatedHash)
  requireCommercialCoverage(job.directory,job.validatedHash,job.stages?.qa?.result?.report)
  const site=join(job.directory,'site'),output=join(job.directory,'deliveries',job.validatedHash+(job.retries.export?'-retry-'+job.retries.export:''))
  if(treeHash(join(site,'dist'))!==job.stages.build.result.distHash)throw Error('Dist desatualizado/modificado.')
  // Inspect before copying, including cached deliveries and build-only values.
  for(const base of [site,join(site,'dist'),...(existsSync(output)?[output]:[])])for(const file of files(base)){
    const rel=relative(base,file)
    if(/(^|[\\/])\.(env(?:\.|$)|git(?:[\\/]|$)|aws(?:[\\/]|$))/.test(rel))throw Error('Arquivo sensível na entrega: '+rel)
    assertNoSecrets(readFileSync(file,'utf8'),rel)
  }
  if(existsSync(join(output,'export.json'))){const previous=read(join(output,'export.json'));if(previous.hash!==job.validatedHash||treeHash(join(output,'static'))!==previous.payloadHash)throw Error('Entrega existente modificada.');return {output,payload:join(output,'static'),payloadHash:previous.payloadHash}}
  if(existsSync(output))throw Error('Entrega parcial preservada; registre retry explícito antes de retomar.')
  mkdirSync(output,{recursive:true})
  for(const file of files(site)){
    const rel=relative(site,file)
    if(!/^(src[\\/]|public[\\/]|package\.json$|tsconfig\.json$|index\.html$|README\.md$|pnpm-lock\.yaml$)/.test(rel))continue
    const value=readFileSync(file)
    if(/(^|[\\/])\.(env|git|aws)|creation|briefing|entrada\.json/i.test(rel))throw Error('Arquivo sensível na entrega: '+rel)
    assertNoSecrets(value.toString('utf8'),rel)
    const dest=join(output,'project',rel);mkdirSync(dirname(dest),{recursive:true});cpSync(file,dest)
  }
  // Publish only the built static payload, never source, customer extraction or logs.
  const payload=join(output,'static');cpSync(join(site,'dist'),payload,{recursive:true})
  const index=join(payload,'index.html'),html=readFileSync(index,'utf8')
  if(!/noindex/i.test(html)||!html.includes('Demonstração não oficial'))throw Error('Preview sem noindex/aviso não oficial já revisado')
  atomic(join(payload,'vercel.json'),{framework:null,buildCommand:null,outputDirectory:'.',headers:[{source:'/(.*)',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}]}]})
  const packageFiles=files(payload);for(const f of packageFiles){if(/(^|[\\/])\./.test(relative(payload,f)))throw Error('Payload público contém arquivo sensível.');assertNoSecrets(readFileSync(f,'utf8'),relative(payload,f))}
  const payloadHash=hash(packageFiles.map(f=>relative(payload,f)+'\0'+hash(readFileSync(f))).join('\n'))
  atomic(join(output,'export.json'),{hash:job.validatedHash,payloadHash,mode:'preview',at:now()});return {output,payload,payloadHash}
}
export async function exportBatch(directory:string,id:string){return withBatch(directory,async(state,save)=>{const job=state.jobs.find((j:any)=>j.id===id);if(!job||job.review?.decision!=='approve'||job.review.hash!==siteHash(job.directory))throw Error('Exportação exige aprovação atual');if(job.stages.export?.status==='done')exportPreview(job);await stage(state,job,'export',save,()=>exportPreview(job));job.status=job.url?'published-preview':'approved';save();return job.stages.export.result})}
export async function publishJob(root:string,directory:string,id:string,authorization:any,dependencies:any={}){return withBatch(directory,async(state,save)=>{
  const job=state.jobs.find((j:any)=>j.id===id)
  if(!job||job.review?.decision!=='approve'||job.review.hash!==siteHash(job.directory))throw Error('Aprovação visual atual obrigatória.')
  if(authorization.job!==id||authorization.hash!==job.review.hash||authorization.mode!=='preview'||authorization.authorized!==true||!authorization.authorizedBy||!authorization.note||!authorization.scope||!authorization.projectId||!authorization.orgId)throw Error('Autorização explícita de preview por job/hash/conta/projeto obrigatória.')
  if(read(join(job.directory,'factory.json')).product&&
    read(join(job.directory,'VISUAL-CONTEXT.json')).location?.reliable&&authorization.mapPrivacyReviewed!==true)
    throw Error('V6: a autorização deve registrar a revisão de privacidade do mapa externo.')
  for(const field of ['scope','projectId','orgId'])if(!/^[a-zA-Z0-9_-]+$/.test(authorization[field]))throw Error('Conta/projeto inválido.')
  if(job.authorization&&['projectId','orgId','scope'].some(k=>job.authorization[k]!==authorization[k]))throw Error('Conta/projeto mudaram; preserve publicação anterior e use nova execução.')
  if(state.jobs.some((other:any)=>other.id!==id&&other.authorization?.projectId===authorization.projectId))throw Error('Cada cliente exige projeto Vercel isolado.')
  if(job.stages.export?.status==='done')exportPreview(job)
  await stage(state,job,'export',save,()=>exportPreview(job))
  await stage(state,job,'deploy',save,async()=>{
    if((state.spent.deployCalls||0)+1>(state.budget.maxDeployCalls||0))throw Error('Limite de deploy do lote indisponível.')
    const delivery=job.stages.export.result
    for(const file of files(delivery.payload))assertNoSecrets(readFileSync(file,'utf8'),relative(delivery.payload,file))
    const publicHash=hash(files(delivery.payload).map(f=>relative(delivery.payload,f)+'\0'+hash(readFileSync(f))).join('\n'))
    if(publicHash!==delivery.payloadHash)throw Error('Payload de publicação modificado.')
    // Reuse executable discovery and strict URL parsing, without calling the Puck publisher.
    const {executable,deploymentUrl}=await import('./deploy-cli.mjs')
    const command=dependencies.command||executable('vercel'),run=dependencies.run||runProcess
    const claims=join(root,'clients','_operacao','factory-preview-projects');mkdirSync(claims,{recursive:true});inside(root,claims)
    const claim=join(claims,authorization.projectId+'.json')
    if(!existsSync(claim)){try{const fd=openSync(claim,'wx');writeFileSync(fd,JSON.stringify({client:job.client,orgId:authorization.orgId,at:now()}));closeSync(fd)}catch(e:any){if(e.code!=='EEXIST')throw e}}
    const owner=read(claim);if(owner.client!==job.client||owner.orgId!==authorization.orgId)throw Error('Projeto Vercel já vinculado a outro cliente/organização, inclusive em outro lote.')
    job.authorization=authorization;state.spent.deployCalls=(state.spent.deployCalls||0)+1;job.deployCalls=(job.deployCalls||0)+1;save()
    const result=await run(command[0],[...command.slice(1),'deploy',delivery.payload,'--target=preview','--yes','--scope',authorization.scope],{cwd:delivery.payload,env:{...process.env,VERCEL_PROJECT_ID:authorization.projectId,VERCEL_ORG_ID:authorization.orgId},timeoutMs:10*60000,log:join(job.directory,'preview-deploy')})
    let output=result
    try{const parsed=JSON.parse(result.stdout??result.output);if(parsed.deployment?.productionUrl){if(!parsed.deployment.url)throw Error('CLI retornou somente alias de produção.');delete parsed.deployment.productionUrl;output={...result,stdout:JSON.stringify(parsed)}}}catch(e){if(e instanceof SyntaxError){}else throw e}
    const url=deploymentUrl(output);job.url=url;job.authorization=authorization;job.mode='preview';return {url,at:now()}
  })
  await stage(state,job,'verify',save,async()=>{
    const verify=dependencies.verify|| (async(url:string)=>{const response=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(30000)});if(response.status!==200)throw Error('URL de preview não confirmada publicamente; HTTP '+response.status)})
    await verify(job.url);return {url:job.url,at:now()}
  })
  job.status='published-preview';save();return job
})}
