import {appendFileSync, closeSync, existsSync, mkdirSync, openSync, readFileSync, realpathSync, renameSync, statfsSync, unlinkSync, writeFileSync} from 'node:fs'
import {createHash, randomUUID} from 'node:crypto'
import {isAbsolute, join, relative, resolve} from 'node:path'
import {chromium} from 'playwright'
import {normalizeBusiness} from '../../src/studio/data/normalize-business.ts'
import {selectClient} from '../../src/studio/data/select-client.ts'
import {assertLegalScope} from './legal-factory.ts'
import {indicatedAreas} from './demo-content.ts'
import {freeDirectory} from './free-site.ts'
import {runLite} from './factory-lite.ts'
import {installFactoryDependencies,siteDependenciesReady} from './factory-demo.ts'
import {factoryPrompt, read, siteHash} from './factory.ts'
import {catalogRasterDimensions, inspectVisualAsset, type AssetInput} from './visual-assets.ts'
import {PRODUCT} from './factory-product.ts'
import {checkCodex, runProcess} from './pilot-process.mjs'
import {liteCodexOptions} from './codex-usage.ts'
import {normalizeUsage} from './performance.ts'
import {demoAgentBudget} from './demo-agent.ts'
import {auditLiteBatch} from './factory-batch-audit.ts'

type Status='pending'|'running'|'generation-failed'|'build-failed'|'qa-failed'|'awaiting-human-review'|'completed'|'skipped'
type Job={businessId:string;name:string;client:string;directory:string;publication:'blocked';status:Status;attempted:boolean;generated:boolean;build:string|null;qa:string|null;qaReport:string|null;tokens:number|null;generationMs:number|null;failures:Array<{at:string;stage:string;message:string}>}
type Options={id:string;input?:string;visualAssets?:string;businessIds?:string[];onlyClients?:string[];maxNewGenerations?:number;limit?:number;concurrency?:number;timeoutMs?:number;jobTokens?:number;batchTokens?:number;dryRun?:boolean;resume?:boolean;authorizeAI?:boolean;authorizeDirection?:boolean;install?:boolean;status?:boolean}
type Manifest={version:1;liteStrategy?:'studio';id:string;createdAt:string;updatedAt?:string;input:string;inputHash:string;visualAssets:string;visualAssetsHash:string;mediaHashes?:Record<string,string>;model:string;reasoningEffort:string;concurrency:number;timeoutMs:number;jobTokens:number;batchTokens:number;jobs:Job[];pause:string|null}
type Dependencies={lite?:typeof runLite;preflight?:typeof preflight;validatePrepared?:(directory:string)=>unknown;install?:typeof installFactoryDependencies;log?:(line:string)=>void}
const sha=(value:Buffer|string)=>createHash('sha256').update(value).digest('hex')
const now=()=>new Date().toISOString()
const message=(error:unknown)=>error instanceof Error?error.message:String(error)
const success=(job:Job)=>['awaiting-human-review','completed','skipped'].includes(job.status)
const safeInteger=(value:number,min:number,max:number)=>Number.isSafeInteger(value)&&value>=min&&value<=max

export function liteClientSlug(name:string,businessId:string){
 const slug=name.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40).replace(/-$/,'')
 return (slug||'cliente')+'-'+sha(businessId).slice(0,12)
}

export function selectLiteBatch(input:unknown,limit:number,explicit:string[]|undefined,excluded:Set<string>){
 if(!Array.isArray(input))throw Error('O dataset do lote deve ser uma lista de estabelecimentos.')
 if(explicit&&(!explicit.length||new Set(explicit).size!==explicit.length||explicit.length>limit))
  throw Error('--business-ids deve conter identificadores distintos e respeitar --limit.')
 const records=new Map<string,{raw:Record<string,unknown>;name:string;facets:string[][];error?:string}>()
 for(const raw of input){
  const id=typeof raw?.placeId==='string'?raw.placeId.trim():''
  if(!id)continue
  const previous=records.get(id)
  if(previous){previous.error='Identificador repetido no dataset.';continue}
  let error:string|undefined
  try{selectClient(raw);assertLegalScope(raw)}catch(cause){error=message(cause)}
  const normalized=normalizeBusiness(raw)
  const name=normalized.identity.name||id
  const text=[raw.title,raw.description,...normalized.identity.categories].join(' ')
  const facets=[
   indicatedAreas(text).length?indicatedAreas(text):['geral'],
   [/escritório|associados|sociedade|&/iu.test(name)?'escritório':/advogad[oa]/iu.test(name)?'individual':'indefinido'],
   [String([raw.description,raw.website,raw.phone,raw.address].filter(Boolean).length)],
   [normalized.location?.city||normalized.location?.state||'indefinida'],
  ]
  records.set(id,{raw,name,facets,error})
 }
 const candidates=[...records.keys()].filter(id=>!records.get(id)!.error&&!excluded.has(id)).sort()
 const seen=new Map<string,number>()
 const selected:string[]=explicit?[...explicit]:[]
 while(!explicit&&selected.length<limit&&candidates.length){
  const keys=(id:string)=>records.get(id)!.facets.flatMap((values,index)=>values.map(value=>index+':'+value))
  const score=(id:string)=>keys(id).reduce((total,key)=>total+1/(1+(seen.get(key)??0)),0)
  candidates.sort((a,b)=>score(b)-score(a)||(a<b?-1:a>b?1:0))
  const id=candidates.shift()!
  selected.push(id)
  for(const key of keys(id))seen.set(key,(seen.get(key)??0)+1)
 }
 return {records,selected}
}

function atomic(path:string,value:unknown){
 const temp=path+'.'+randomUUID()+'.tmp'
 try{writeFileSync(temp,JSON.stringify(value,null,2)+'\n',{flag:'wx'});renameSync(temp,path)}
 finally{if(existsSync(temp))unlinkSync(temp)}
}

async function preflight(root:string,authorize:boolean){
 for(const path of ['node_modules/typescript/bin/tsc','node_modules/vite/package.json','node_modules/playwright/package.json'])
  if(!existsSync(join(root,path)))throw Error('Dependência local ausente: '+path)
 if(authorize){
  const model=liteCodexOptions()
  if(model.model!=='gpt-6-astra'||model.reasoningEffort!=='low')throw Error('O lote controlado requer gpt-6-astra e reasoning low.')
  const cli=await checkCodex(root)
  if(cli.billingMode!=='chatgpt-plan-or-credits')throw Error('Autenticação ChatGPT necessária para o lote.')
  const help=await runProcess(cli.command[0],[...cli.command.slice(1),'exec','--help'],{cwd:root,timeoutMs:15_000})
  for(const flag of ['--output-schema','--output-last-message','--sandbox','--json'])
   if(!help.stdout.includes(flag))throw Error('Executor estruturado indisponível: '+flag)
  const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
  await browser.close()
 }
}

function summary(batch:Manifest){
 const attempted=batch.jobs.filter(job=>job.attempted)
 const tokens=attempted.flatMap(job=>job.tokens===null?[]:[job.tokens])
 const durations=attempted.flatMap(job=>job.generationMs===null?[]:[job.generationMs])
 const describe=(values:number[])=>{
  if(!values.length)return {mean:null,median:null}
  const sorted=[...values].sort((a,b)=>a-b),mid=Math.floor(sorted.length/2)
  return {mean:values.reduce((a,b)=>a+b,0)/values.length,median:(sorted[mid]+sorted[Math.floor((sorted.length-1)/2)])/2}
 }
 const reportedTokens=tokens.reduce((a,b)=>a+b,0)
 const usageUnknown=attempted.length-tokens.length
 const problems:Record<string,number>={}
 for(const failure of batch.jobs.flatMap(job=>job.failures)){
  const key=failure.stage+': '+failure.message
  problems[key]=(problems[key]??0)+1
 }
 return {id:batch.id,selected:batch.jobs.length,executed:attempted.length,
  generated:batch.jobs.filter(job=>job.generated).length,buildPassed:batch.jobs.filter(job=>job.build==='PASS').length,
  qaPassed:batch.jobs.filter(job=>job.qa==='PASS').length,awaitingHumanReview:batch.jobs.filter(job=>job.status==='awaiting-human-review').length,
  failed:batch.jobs.filter(job=>job.status.endsWith('-failed')).length,skipped:batch.jobs.filter(job=>job.status==='skipped').length,
  reportedTokens,totalTokens:usageUnknown?null:reportedTokens,usageUnknown,tokenStatistics:describe(tokens),
  elapsedMs:Date.parse(batch.updatedAt??batch.createdAt)-Date.parse(batch.createdAt),totalGenerationMs:durations.reduce((a,b)=>a+b,0),
  generationMs:describe(durations),problems,pause:batch.pause,publication:'blocked'}
}

export async function runLiteBatch(root:string,options:Options,deps:Dependencies={}){
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(options.id||'')||options.id.length>64)throw Error('Informe --batch-id como slug de até 64 caracteres.')
 const central=join(root,'clients','_batches',options.id)
 let ancestor=central
 while(!existsSync(ancestor))ancestor=resolve(ancestor,'..')
 const location=relative(realpathSync(root),realpathSync(ancestor))
 if(location.startsWith('..')||isAbsolute(location))throw Error('Diretório do lote fora do workspace.')
 const file=join(central,'batch-manifest.json'),report=join(central,'batch-summary.json')
 if(options.status){const batch:Manifest=read(file);return {...summary(batch),manifest:batch}}
 if(options.dryRun&&options.authorizeAI)throw Error('Dry-run exige autorização de IA desativada.')
 const existed=existsSync(file)
 if(existed!==!!options.resume)throw Error(existed?'Use --resume yes para o lote existente.':'Lote inexistente para retomada.')
 const run=deps.lite??runLite,log=deps.log??console.log
 mkdirSync(central,{recursive:true})
 const lock=join(central,'.batch.lock')
 let fd:number
 try{fd=openSync(lock,'wx')}
 catch(error){
  if((error as NodeJS.ErrnoException).code==='EEXIST')throw Error('Lote bloqueado. Veja o processo indicado em '+lock+'.',{cause:error})
  throw error
 }
 try{writeFileSync(fd,JSON.stringify({pid:process.pid,startedAt:now()}))}finally{closeSync(fd)}
 let interrupted=false
 let audit=false
 const interrupt=()=>{interrupted=true}
 process.on('SIGINT',interrupt)
 try{
  if(existed!==existsSync(file))throw Error('Manifesto alterado concorrentemente.')
  let batch:Manifest
  if(existed){
   if(options.input||options.visualAssets||options.businessIds||options.limit!==undefined||options.concurrency!==undefined||
     options.timeoutMs!==undefined||options.jobTokens!==undefined||options.batchTokens!==undefined)
    throw Error('Na retomada use a configuração persistida no manifesto.')
   batch=read(file)
   if(batch.id!==options.id||batch.version!==1)throw Error('Manifesto do lote incompatível.')
  }else{
   const limit=options.limit??10,concurrency=options.concurrency??1,timeoutMs=options.timeoutMs??180_000
   const jobTokens=options.jobTokens??40_000,batchTokens=options.batchTokens??limit*jobTokens
   if(!safeInteger(limit,1,100)||!safeInteger(concurrency,1,4)||!safeInteger(batchTokens,1,1_000_000_000))
    throw Error('Limite, concorrência ou orçamento do lote inválido.')
   demoAgentBudget({maxCalls:2,maxReportedTokens:jobTokens,timeoutMs},0)
   if(!options.input)throw Error('--input obrigatório para novo lote.')
   const input=resolve(root,options.input),visualAssets=resolve(root,options.visualAssets??'visual-assets/benchmark.json')
   const bytes=readFileSync(input),assetBytes=readFileSync(visualAssets)
   const historic=join(root,'benchmark-pilot.json')
   const excluded=new Set<string>(existsSync(historic)?read(historic).clients.map((job:{businessId:string})=>job.businessId):[])
   const {selected,records}=selectLiteBatch(JSON.parse(bytes.toString('utf8')),limit,options.businessIds,excluded)
   if(!selected.length)throw Error('Nenhum estabelecimento elegível para o lote.')
   const jobs=selected.map((businessId):Job=>{
    const record=records.get(businessId),error=record?.error??(!record?'Identificador ausente no dataset.':undefined)
    const client=liteClientSlug(record?.name??'cliente',businessId)
    if(existsSync(freeDirectory(root,client,options.id)))throw Error('Conflito com run existente: '+client+'/'+options.id)
    return {businessId,name:record?.name??businessId,client,directory:`clients/${client}/runs/${options.id}`,publication:'blocked',
     status:error?'skipped':'pending',attempted:false,
     generated:false,build:null,qa:null,qaReport:null,tokens:null,generationMs:null,
     failures:error?[{at:now(),stage:'selection',message:error}]:[]}
   })
   batch={version:1,liteStrategy:'studio',id:options.id,createdAt:now(),input,inputHash:sha(bytes),visualAssets,visualAssetsHash:sha(assetBytes),
    model:'gpt-6-astra',reasoningEffort:'low',
    concurrency,timeoutMs,jobTokens,batchTokens,jobs,pause:null}
  }
  if(options.maxNewGenerations!==undefined&&!safeInteger(options.maxNewGenerations,1,100))throw Error('--max-new-generations inválido.')
  if(options.onlyClients&&(!options.onlyClients.length||options.onlyClients.some(id=>!id)||new Set(options.onlyClients).size!==options.onlyClients.length||options.onlyClients.some(id=>!batch.jobs.some(job=>job.client===id))))throw Error('--only-clients contém IDs inválidos, desconhecidos ou duplicados.')
  const included=(job:Job)=>!options.onlyClients||options.onlyClients.includes(job.client)
  const directory=(job:Job)=>freeDirectory(root,job.client,batch.id)
  const persist=(kind:string,job?:Job)=>{
   batch.updatedAt=now()
   atomic(file,batch)
   atomic(report,summary(batch))
   appendFileSync(join(central,'batch-events.jsonl'),JSON.stringify({at:now(),kind,businessId:job?.businessId,status:job?.status,pause:batch.pause})+'\n')
   if(['paused','finished','dry-run'].includes(kind))audit=true
  }
  const pause=(reason:string)=>{batch.pause=reason;persist('paused');return summary(batch)}
  const fail=(job:Job,stage:string,error:unknown)=>{
   job.failures.push({at:now(),stage,message:message(error).slice(0,420)})
  }
  const refresh=(job:Job)=>{
   const manifest=join(directory(job),'factory.json')
   if(!existsSync(manifest))return
   const state=read(manifest)
   job.generated=state.generation.status==='completed'
   job.attempted ||= state.generation.status!=='not-started'
   const usageFile=join(directory(job),'PERFORMANCE-SUMMARY.json')
   job.tokens=state.liteStrategy==='studio'
    ?(existsSync(usageFile)?read(usageFile).tokens?.totalTokens??null:null)
    :normalizeUsage(state.generation.usage).totalTokens
   job.generationMs=state.generation.durationMs??null
   job.build=state.build?.result??null
   job.qa=state.qa?.status??null
   job.qaReport=state.qa?.report??null
  }
  if(!existed)persist('selected')
  batch.pause=null
  const hasSources=(job:Job)=>['App.tsx','styles.css'].every(name=>existsSync(join(directory(job),'site/src',name)))
  const hasDependencies=(job:Job)=>siteDependenciesReady(directory(job))
  const pricing=join(root,'config/performance-pricing.json')
  if(!existsSync(pricing))return pause('preflight: Configuração de telemetria indisponível.')
  const studio=batch.liteStrategy==='studio'
  const liteOptions={studio,performance:read(pricing),minutes:Math.ceil(batch.timeoutMs/60_000),
   agentBudget:{maxCalls:studio?2:1,timeoutMs:batch.timeoutMs,maxReportedTokens:batch.jobTokens}}
  const execute=async(job:Job,authorizeAI:boolean)=>{
   job.status='running'
   if(authorizeAI)job.attempted=true
   persist(authorizeAI?'admitted':'local-resume',job)
   let infrastructure=false
   try{
    const result=await run(root,directory(job),undefined,{...liteOptions,authorizeAI,authorizeDirection:studio&&authorizeAI&&options.authorizeDirection===true})
    if(result.status!=='awaiting-human-review'&&result.status!=='qa-failed')throw Error('Estado inesperado da Lite: '+result.status)
    job.status=result.status
    if(result.status==='qa-failed'){
     const findings='findings' in result?(result.findings??[]) as Array<{problem:string}>:[]
     for(const finding of findings.length?findings:[{problem:'QA técnico reprovado.'}])
      if(!job.failures.some(f=>f.stage==='qa'&&f.message===finding.problem))fail(job,'qa',finding.problem)
    }
   }catch(error){
    refresh(job)
    const stage=job.build==='FAIL'?'build':job.build==='PASS'?'qa':job.generated?'build':'generation'
    job.status=stage==='build'?'build-failed':stage==='qa'?'qa-failed':'generation-failed'
    fail(job,stage,error)
    infrastructure=/autentica|codex login|modelo .+ foi rejeitado pela conta|usage limit|rate limit|insufficient.quota|credits.{0,20}(?:exhausted|remaining)|subscription limit|corepack não encontrado|ENOSPC|EACCES|EPERM|browserType\.launch|\.generation\.lock|não foi possível iniciar/i.test(message(error))
   }
   refresh(job)
   persist('result',job)
   const totals=summary(batch)
   log(JSON.stringify({position:batch.jobs.indexOf(job)+1,total:batch.jobs.length,name:job.name,generationMs:job.generationMs,
    tokens:job.tokens,accumulatedTokens:totals.totalTokens,accumulatedReportedTokens:totals.reportedTokens,
    build:job.build,qa:job.qa,status:job.status}))
   return infrastructure
  }
  try{
   const input=readFileSync(batch.input),assetBytes=readFileSync(batch.visualAssets)
   if(sha(input)!==batch.inputHash||sha(assetBytes)!==batch.visualAssetsHash)throw Error('Dataset ou manifesto visual mudou desde a seleção.')
   const assets:AssetInput=JSON.parse(assetBytes.toString('utf8'))
   if(assets.version!==1||!Array.isArray(assets.assets)||!assets.assets.length||assets.assets.length>12)
    throw Error('Manifesto visual inválido.')
   const library=realpathSync(join(root,'visual-assets'))
   const mediaHashes:Record<string,string>={}
   const eligible=new Set<string>()
   for(const asset of assets.assets){
    if(!/^visual-assets[\\/]/.test(asset.file))throw Error('O lote exige mídia da biblioteca visual permanente.')
    const {source,sha256,bytes,ext}=inspectVisualAsset(root,asset)
    const path=relative(library,source)
    if(path.startsWith('..')||isAbsolute(path))throw Error('Imagem resolvida fora da biblioteca permanente.')
    const key=asset.target.toLowerCase()
    if(Object.hasOwn(mediaHashes,key))throw Error('Destino de imagem duplicado: '+asset.target)
    mediaHashes[key]=sha256
    const dimensions=asset.kind==='font'?null:catalogRasterDimensions(bytes,ext)
    if(dimensions&&Math.min(dimensions.width,dimensions.height)>=320)eligible.add(sha256)
   }
   if(eligible.size<PRODUCT.minimum.images)
    throw Error('Biblioteca visual abaixo do mínimo V6 de imagens elegíveis e distintas.')
   if(batch.mediaHashes&&JSON.stringify(batch.mediaHashes)!==JSON.stringify(mediaHashes))
    throw Error('Os bytes da biblioteca visual mudaram desde o preflight.')
   batch.mediaHashes=mediaHashes
   const {records}=selectLiteBatch(JSON.parse(input.toString('utf8')),batch.jobs.length,batch.jobs.map(job=>job.businessId),new Set())
   const disk=statfsSync(central,{bigint:true})
   if(disk.bavail*disk.bsize<BigInt(batch.jobs.filter(job=>!success(job)).length)*256n*1024n*1024n)
    throw Error('Espaço disponível insuficiente para o lote (reserva local de 256 MiB por run pendente).')
   await (deps.preflight??preflight)(root,!!options.authorizeAI)
   for(const job of batch.jobs){
    if(interrupted)return pause('interrupted')
    if(!included(job))continue
    if(success(job)){
     if(options.onlyClients&&existsSync(join(directory(job),'factory.json'))){
      const current=read(join(directory(job),'factory.json')),hash=siteHash(directory(job))
      if(current.build?.result!=='PASS'||current.build.hash!==hash||current.qa?.status!=='PASS'||current.qa.hash!==hash)
       throw Error('Run aprovada selecionada tem build ou QA desatualizado: '+job.client)
      refresh(job);persist('reconciled-current',job)
     }
     continue
    }
    const dest=directory(job),manifest=join(dest,'factory.json')
    if(existsSync(manifest)){
     const state=read(manifest)
     if(state.mode!=='factory-lite'||read(join(dest,'entrada.json')).placeId?.trim()!==job.businessId)
      throw Error('Conflito com run existente: '+job.client)
     refresh(job)
     continue
    }
    if(job.attempted||existsSync(dest))throw Error('Run esperada ausente ou incompleta: '+job.client)
    const record=records.get(job.businessId)
    if(!record||record.error)throw Error('Registro incompatível com a seleção persistida.')
    const result=await run(root,dest,record.raw,{...liteOptions,visualAssets:assets})
    if(result.status!=='prepared'){job.status='skipped';fail(job,'preparation','reason' in result?result.reason??result.status:result.status)}
    persist('prepared',job)
   }
   for(const job of batch.jobs)if(!success(job)&&included(job)){
    if(interrupted)return pause('interrupted')
    if(existsSync(join(directory(job),'.generation.lock'))||existsSync(join(directory(job),'.demo.lock')))
     throw Error('Run bloqueada; confirme que o processo anterior terminou: '+job.client)
    if(!job.attempted)(deps.validatePrepared??factoryPrompt)(directory(job))
    if((job.attempted||options.authorizeAI)&&(!job.attempted||hasSources(job))&&!options.dryRun&&!hasDependencies(job)){
     if(!options.install&&!deps.install)throw Error('Use --install yes para preparar as dependências das runs antes da geração.')
     await (deps.install??installFactoryDependencies)(directory(job))
     if(!hasDependencies(job))throw Error('Dependências incompletas após instalação: '+job.client)
    }
   }
  }catch(error){return pause('preflight: '+message(error))}
  if(options.dryRun){persist('dry-run');return {...summary(batch),effectiveSelection:batch.jobs.filter(job=>included(job)&&job.status==='pending'&&!job.attempted).slice(0,options.maxNewGenerations),jobs:batch.jobs}}
  let consecutive=0
  for(const job of batch.jobs){
   if(interrupted)return pause('interrupted')
   if(success(job)||!job.attempted||!included(job))continue
   if(hasSources(job)){
    if(await execute(job,false))return pause('infrastructure')
    consecutive=job.status.endsWith('-failed')?consecutive+1:0
    if(consecutive>=2)return pause('consecutive-failures')
   }else if(job.status==='running'||job.status==='pending'){
    job.status='generation-failed';fail(job,'generation','Execução interrompida sem os dois arquivos; nenhuma repetição automática.')
    persist('interrupted-run',job)
   }
  }
  if(interrupted)return pause('interrupted')
  const pending=batch.jobs.filter(job=>included(job)&&job.status==='pending'&&!job.attempted).slice(0,options.maxNewGenerations)
  if(summary(batch).usageUnknown)return pause('unknown-usage')
  if(pending.length&&!options.authorizeAI)return pause('authorization-required')
  if(pending.length&&studio&&!options.authorizeDirection)return pause('direction-authorization-required')
  while(pending.length){
   if(interrupted)return pause('interrupted')
   const totals=summary(batch)
   if(totals.usageUnknown)return pause('unknown-usage')
   const slots=Math.min(batch.concurrency,Math.floor((batch.batchTokens-totals.reportedTokens)/batch.jobTokens))
   if(slots<=0)return pause('token-budget')
   const wave=pending.splice(0,slots)
   const results=await Promise.allSettled(wave.map(job=>execute(job,true)))
   if(results.some(result=>result.status==='rejected'))return pause('persistence-or-infrastructure')
   if(interrupted)return pause('interrupted')
   if(results.some(result=>result.status==='fulfilled'&&result.value))return pause('infrastructure')
   if(summary(batch).usageUnknown)return pause('unknown-usage')
   if(summary(batch).reportedTokens>=batch.batchTokens)return pause('token-budget')
   for(const job of wave){
    consecutive=job.status.endsWith('-failed')?consecutive+1:0
    if(consecutive>=2)return pause('consecutive-failures')
   }
  }
  if(summary(batch).usageUnknown)return pause('unknown-usage')
  persist('finished')
  return summary(batch)
 }finally{
  try{
   if(audit)await auditLiteBatch(root,options.id)
  }catch(error){console.warn('Auditoria local indisponível: '+message(error))}
  finally{process.removeListener('SIGINT',interrupt);unlinkSync(lock)}
 }
}
