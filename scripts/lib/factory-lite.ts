import {assertNoSecrets} from './secret-scan.ts'
import {closeSync,copyFileSync,existsSync,openSync,readFileSync,unlinkSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,relative} from 'node:path'
import {buildFactory,files,generateFactory,read,siteHash} from './factory.ts'
import {qaFactory} from './factory-qa.ts'
import {installFactoryDependencies,type DemoOptions} from './factory-demo.ts'
import {prepareDemoFactory} from './demo-preparation.ts'
import {PRODUCT} from './factory-product.ts'
import {demoAgentBudget} from './demo-agent.ts'
import {startPerformance,writePerformanceReport} from './performance.ts'
import {recordDraftExport} from './run-evidence.ts'
import {zipFolder} from '../fixtures/acceptance-zip.ts'
import {validateLiteAssetReferences} from './visual-assets.ts'
import {recordCreative} from './creative-memory.ts'

function contrastRatio(fg:number[],bg:number[]){
 const lum=(rgb:number[])=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,index)=>sum+v*[.2126,.7152,.0722][index],0)
 const [a,b]=[lum(fg),lum(bg)];return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)
}
function rgb(value:string){const found=value.match(/\d+(?:\.\d+)?/g)?.map(Number);return found&&found.length>=3?found.slice(0,3):null}
function recoverLiteEncoding(directory:string){
 const app=join(directory,'site/src/App.tsx'),source=readFileSync(app,'utf8')
 if(!/[ÃÂâ]/.test(source))return false
 const repaired=Buffer.from(source,'latin1').toString('utf8')
 // A reversible Latin-1/UTF-8 round-trip is the only permitted recovery.
 if(Buffer.from(repaired,'utf8').toString('latin1')!==source)return false
 writeFileSync(join(directory,'snapshots','lite-encoding-before-App.tsx'),source,{flag:'wx'})
 writeFileSync(app,repaired,'utf8')
 return true
}
function recoverLiteContrast(directory:string,report:any){
 const issues=report.views.flatMap((view:any)=>view.quality?.contrastIssues||[])
 const rules=new Map<string,string>()
 for(const issue of issues){
  if(!issue.selector||issue.opacity!=='1')return {recovered:false,reason:'contraste sem seletor ou com opacidade não segura'}
  const fg=rgb(issue.foreground),bg=rgb(issue.background);if(!fg||!bg)return {recovered:false,reason:'cores de contraste não mensuráveis'}
  let lo=0,hi=1,best:number[]|null=null
  for(let i=0;i<20;i++){const t=(lo+hi)/2,c=fg.map(value=>Math.round(value*(1-t)))
   if(contrastRatio(c,bg)>=issue.required+.15){best=c;hi=t}else lo=t}
  if(!best)return {recovered:false,reason:'cor localizada sem margem AA'}
  rules.set(issue.selector,`${issue.selector}{color:rgb(${best.join(' ')}) !important;opacity:1 !important}`)
 }
 if(!rules.size)return {recovered:false,reason:'sem achados mensuráveis'}
 const css=join(directory,'site/src/styles.css')
 writeFileSync(css,readFileSync(css,'utf8')+`\n/* Factory Lite: recovery from measured AA contrast findings. */\n${[...rules.values()].join('\n')}\n`,'utf8')
 return {recovered:true,rules:[...rules.keys()]}
}

export async function runLite(root:string,directory:string,input:unknown,options:DemoOptions&{draftZip?:boolean}={},
 dependencies:{generation?:Parameters<typeof generateFactory>[2];install?:typeof installFactoryDependencies;qa?:typeof qaFactory}={}){
 const manifest=join(directory,'factory.json')
 if(!existsSync(manifest)){
  if(options.research?.authorized)throw Error('Lite uses local evidence only.')
  if(options.agentBudget?.maxCalls!==undefined&&options.agentBudget.maxCalls!==1)throw Error('Lite allows one creation call.')
  const minutes=options.minutes??3
  const agentBudget=demoAgentBudget({maxReportedTokens:80000,timeoutMs:minutes*60_000,...options.agentBudget,maxCalls:1},0)
  const preparation=await prepareDemoFactory(root,directory,input,{...options,minutes,maxTools:options.maxTools??agentBudget.maxTools,visualQualityVersion:5,
   product:options.product??{version:PRODUCT.version},stageLimits:{...options.stageLimits,maxRefinements:0}})
  if(preparation.status!=='ready-for-demo-generation')return preparation
  const prepared=read(manifest)
  prepared.mode='factory-lite'
  prepared.liteBriefVariant=process.env.FACTORY_LITE_BRIEF_VARIANT??'creative-contracts-v2'
  if(prepared.liteBriefVariant==='creative-contracts-v2'){
   const src=join(directory,'site/src'),contacts=read(join(directory,'VISUAL-CONTEXT.json')).contacts
   const component=join(src,'WhatsAppAction.tsx'),data=join(src,'whatsapp-contact.json')
   if(existsSync(component)||existsSync(data))throw Error('Componente de contato existente preservado.')
   copyFileSync(new URL('../fixtures/WhatsAppAction.tsx',import.meta.url),component)
   writeFileSync(data,JSON.stringify({status:contacts.verification,url:contacts.primary?.url??null},null,2)+'\n',{encoding:'utf8',flag:'wx'})
   const sha=(p:string)=>createHash('sha256').update(readFileSync(p)).digest('hex')
   prepared.contactPolicyVersion=3
   prepared.contactScaffoldHash=createHash('sha256').update([component,data].map(sha).join('\n')).digest('hex')
  }
  prepared.contactStructure=true
  prepared.publication='blocked'
  prepared.demo.agentBudget=agentBudget
  writeFileSync(manifest,JSON.stringify(prepared,null,2)+'\n')
 }
 const lock=join(directory,'.demo.lock')
 closeSync(openSync(lock,'wx'))
 try{
  let state=read(manifest)
  if(state.mode!=='factory-lite')throw Error('Lite requires a new run ID. Existing runs are preserved.')
  if(['.generation.lock','.refinement.lock'].some(name=>existsSync(join(directory,name))))throw Error('Run locked. Inspect existing work before continuing.')
  const perf=startPerformance(directory,'orchestration')
  try{
   const app=join(directory,'site/src/App.tsx')
   if(state.generation.status==='not-started'&&!existsSync(app)){
    if(!options.authorizeAI)return {status:'prepared',humanApproval:'pending',publication:'blocked'}
    await generateFactory(root,directory,{...dependencies.generation,liteAuthorized:true})
    recordCreative(root,directory)
   }
   if(!existsSync(app)||!existsSync(join(directory,'site/src/styles.css')))
    throw Error('Interrupted Lite run requires both App.tsx and styles.css. Preserved without a retry.')
   validateLiteAssetReferences(directory)
   recoverLiteEncoding(directory)
   if(!existsSync(join(directory,'site/node_modules'))){
    if(!options.install&&!dependencies.install)throw Error('Use --install yes to install site dependencies and continue locally.')
    await (dependencies.install??installFactoryDependencies)(directory)
   }
   state=read(manifest)
   if(state.build?.result!=='PASS'||state.build.hash!==siteHash(directory))await buildFactory(root,directory)
   state=read(manifest)
   const hash=siteHash(directory)
   let label='lite-initial',attempt=0
   while(existsSync(join(directory,'qa',label)))label='lite-recovery-'+(++attempt)
   const current=state.qa?.status==='PASS'&&state.qa.hash===hash&&existsSync(join(directory,state.qa.report))
   let report=current?read(join(directory,state.qa.report)):await (dependencies.qa??qaFactory)(directory,label)
   const contrast=recoverLiteContrast(directory,report)
   if(report.result==='FAIL'&&contrast.recovered){
    await buildFactory(root,directory)
    report=await (dependencies.qa??qaFactory)(directory,'lite-recovery-'+(++attempt))
   }
   const checked=read(manifest)
   recordCreative(root,directory)
   let draft
   if(options.draftZip&&report.result==='PASS'){
    const name='lite-draft-'+hash+'.zip'
    const archive=join(directory,name)
    if(existsSync(archive))throw Error('Existing draft ZIP preserved.')
    const dist=join(directory,'site','dist')
    for(const file of files(dist))assertNoSecrets(readFileSync(file,'utf8'),relative(dist,file))
    zipFolder(dist,archive)
    draft=recordDraftExport(directory,name)
   }
   return {status:report.result==='PASS'?'awaiting-human-review':'qa-failed',technicalQA:report.result,commercialQA:'pending',qa:checked.qa?.report,
    findings:report.productFindings,draft,humanApproval:'pending',publication:'blocked'}
  }catch(error){perf.finish('failed',{error});throw error}
  finally{perf.finish();writePerformanceReport(directory)}
 }finally{unlinkSync(lock)}
}
