import {randomUUID} from 'node:crypto'
import {selectClient} from '../src/studio/data/select-client.ts'
import {normalizeBusiness} from '../src/studio/data/normalize-business.ts'
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {resolve,join,basename} from 'node:path'
import {freeDirectory,generateFactory,buildFactory,factoryPrompt,read,siteHash,inspectCreationPlans} from './lib/factory.ts'
import {prepareVisualReview,prepareRefinement,applyVisualRefinement,resumeVisualRefinement} from './lib/factory-review.ts'
import {qaFactory} from './lib/factory-qa.ts'
import {recordArtReview} from './lib/art-direction.ts'
import {recordLegalReview} from './lib/legal-factory.ts'
import {recordReferenceCritique} from './lib/visual-references.ts'
import {resumeFactoryLocally,runDemo} from './lib/factory-demo.ts'
import {recordDemoContentApproval} from './lib/demo-content.ts'
import {configureNativeMap} from './lib/map-configuration.ts'
import {writePerformanceReport} from './lib/performance.ts'
import {auditPerformanceHistory} from './lib/performance-history.ts'
import {diversityPlan} from './lib/diversity-plan.ts'
import {recordDraftExport,runDiagnostics} from './lib/run-evidence.ts'
import {prepareDemoFactory} from './lib/demo-preparation.ts'
import {runLite} from './lib/factory-lite.ts'
import {liteClientSlug,runLiteBatch} from './lib/factory-lite-batch.ts'
import {auditLiteBatch} from './lib/factory-batch-audit.ts'
import {PRODUCT} from './lib/factory-product.ts'
const [command,...args]=process.argv.slice(process.argv[2]==='--'?3:2),options:Record<string,string>={}
for(let i=0;i<args.length;i+=2){if(!args[i].startsWith('--')||!args[i+1]||args[i+1].startsWith('--'))throw Error('Use --opção valor');options[args[i].slice(2)]=args[i+1]}
const allowed=['client','run','input','business-id','references','motion-version','minutes','max-tools','label','port','review','professional-brief','visual-assets','reference-repository','reference-query','build-ms','qa-ms','review-ms','max-refinements','max-patch-files','max-site-files','from','authorize-ai','research','install','asset-catalog','max-agent-calls','max-reported-tokens','agent-max-tools','agent-timeout-ms','visual-quality','map-integration','output','pricing','media-exception','draft-zip','confirm-whatsapp','recover-response','lite-strategy','authorize-direction']
if(command==='audit'){
 for(const name of Object.keys(options))if(!['batch-id','zip'].includes(name))throw Error('Opção desconhecida para audit: '+name)
 if(options.zip!==undefined&&!['yes','no'].includes(options.zip))throw Error('Use yes ou no em --zip')
 console.log(JSON.stringify(await auditLiteBatch(process.cwd(),options['batch-id'],options.zip==='yes'),null,2))
}else if(command==='batch'){
 const fields=['batch-id','input','visual-assets','business-ids','only-clients','max-new-generations','limit','concurrency','agent-timeout-ms','max-reported-tokens','max-batch-reported-tokens','dry-run','resume','authorize-ai','authorize-direction','install','status']
 for(const name of Object.keys(options))if(!fields.includes(name))throw Error('Opção desconhecida para batch: '+name)
 for(const name of ['dry-run','resume','authorize-ai','authorize-direction','install','status'])
  if(options[name]!==undefined&&!['yes','no'].includes(options[name]))throw Error('Use yes ou no em --'+name)
 const number=(name:string)=>options[name]===undefined?undefined:Number(options[name])
 const result=await runLiteBatch(process.cwd(),{
  id:options['batch-id'],input:options.input,visualAssets:options['visual-assets'],
  businessIds:options['business-ids']?.split(',').map(id=>id.trim()).filter(Boolean),
  onlyClients:options['only-clients']?.split(',').map(id=>id.trim()),maxNewGenerations:number('max-new-generations'),
  limit:number('limit'),concurrency:number('concurrency'),timeoutMs:number('agent-timeout-ms'),
  jobTokens:number('max-reported-tokens'),batchTokens:number('max-batch-reported-tokens'),
  authorizeDirection:options['authorize-direction']==='yes',dryRun:options['dry-run']==='yes',resume:options.resume==='yes',authorizeAI:options['authorize-ai']==='yes',
  install:options.install==='yes',status:options.status==='yes',
 })
 console.log(JSON.stringify(result,null,2))
 if(options.status!=='yes'&&result.pause&&result.pause!=='authorization-required')process.exitCode=1
}else{
for(const name of Object.keys(options))if(!allowed.includes(name))throw Error('Opção desconhecida: '+name)
if(options['lite-strategy']!==undefined||options['authorize-direction']!==undefined){
 if(command!=='lite'||(options['lite-strategy']??'studio')!=='studio'||!['yes','no'].includes(options['authorize-direction']??'no'))throw Error('Novas runs Lite usam Studio. Use --authorize-direction yes|no')
}
if(command!=='lite'&&(options['confirm-whatsapp']||options['recover-response']))throw Error('As opções de contato e recuperação de resposta são exclusivas de lite.')
if(options['recover-response']!==undefined&&!['yes','no'].includes(options['recover-response']))throw Error('Use yes ou no em --recover-response.')
if(options['recover-response']==='yes'&&(options.input||options['authorize-ai']==='yes'))throw Error('A recuperação de resposta usa apenas a run existente e é local.')
const cwd=process.cwd()
const fromRun=command==='plan-check'&&basename(cwd)===options.run&&basename(resolve(cwd,'..'))==='runs'
const root=fromRun?resolve(cwd,'../../../..'):cwd
const liteInput=command==='lite'&&options.input?selectClient(read(resolve(options.input)),options['business-id']):undefined
if(liteInput){
 const source=normalizeBusiness(liteInput)
 options.client??=liteClientSlug(source.identity.name,source.id)
 options.run??='lite-'+randomUUID()
}
const directory=freeDirectory(root,options.client,options.run)
if(command==='plan-check'){
 const issues=inspectCreationPlans(directory)
 console.log(JSON.stringify({status:issues.length?'FAIL':'PASS',issues},null,2))
 if(issues.length)process.exitCode=1
}
if(command==='lite'&&options['visual-quality']&&options['visual-quality']!=='5')throw Error('Lite uses visual quality 5.')
if(command==='demo'||command==='lite'){
 if(options['visual-quality']&&!['3','4','5'].includes(options['visual-quality']))throw Error('--visual-quality aceita 3, 4 ou 5; runs existentes conservam versão.')
 if(!options.input&&!existsSync(join(directory,'factory.json')))throw Error('--input obrigatório para nova demonstração')
 const stageLimits=Object.fromEntries([['build-ms','buildMs'],['qa-ms','qaMs'],['review-ms','reviewMs'],['max-refinements','maxRefinements'],['max-patch-files','maxPatchFiles'],['max-site-files','maxSiteFiles']].filter(([flag])=>options[flag]!==undefined).map(([flag,key])=>[key,Number(options[flag])]))
 const agentBudget=Object.fromEntries([['max-agent-calls','maxCalls'],['max-reported-tokens','maxReportedTokens'],['agent-max-tools','maxTools'],['agent-timeout-ms','timeoutMs']].filter(([flag])=>options[flag]!==undefined).map(([flag,key])=>[key,Number(options[flag])]))
 const result=await (command==='lite'?runLite:runDemo)(root,directory,liteInput??(options.input?read(resolve(options.input)):undefined),{studio:options['lite-strategy']===undefined?undefined:options['lite-strategy']==='studio',authorizeDirection:options['authorize-direction']==='yes',confirmWhatsapp:options['confirm-whatsapp'],recoverResponse:options['recover-response']==='yes',product:{version:PRODUCT.version,mediaException:options['media-exception']?read(resolve(options['media-exception'])):undefined},draftZip:command==='lite'&&options['draft-zip']==='yes',visualQualityVersion:options['visual-quality']?Number(options['visual-quality']) as 3|4|5:5,performance:read(resolve(options.pricing||'config/performance-pricing.json')),mapIntegration:options['map-integration']?read(resolve(options['map-integration'])):undefined,businessId:options['business-id'],authorizeAI:options['authorize-ai']==='yes',install:options.install==='yes',research:{authorized:options.research==='yes'},stageLimits,agentBudget,minutes:options.minutes?Number(options.minutes):undefined,maxTools:options['max-tools']?Number(options['max-tools']):undefined,professionalBrief:options['professional-brief']?read(resolve(options['professional-brief'])):undefined,visualAssets:options['visual-assets']?read(resolve(options['visual-assets'])):undefined,assetCatalog:options['asset-catalog']?read(resolve(options['asset-catalog'])):undefined,referenceRepository:options['reference-repository']?resolve(options['reference-repository']):undefined})
 console.log(JSON.stringify(command==='lite'?{client:options.client,run:options.run,...result}:result,null,2));if(!['awaiting-client-content-approval','awaiting-human-review','prepared'].includes(result.status))process.exitCode=1
}
if(command==='prepare'||command==='run'){
 if(!options.input)throw Error('--input obrigatório')
 const stageLimits=Object.fromEntries([['build-ms','buildMs'],['qa-ms','qaMs'],['review-ms','reviewMs'],['max-refinements','maxRefinements'],['max-patch-files','maxPatchFiles'],['max-site-files','maxSiteFiles']].filter(([flag])=>options[flag]!==undefined).map(([flag,key])=>[key,Number(options[flag])]))
 const result=await prepareDemoFactory(root,directory,read(resolve(options.input)),{
  product:{version:PRODUCT.version,mediaException:options['media-exception']?read(resolve(options['media-exception'])):undefined},
  visualQualityVersion:5,stageLimits,businessId:options['business-id'],
  referenceRepository:options['reference-repository']?resolve(options['reference-repository']):undefined,
  referenceQuery:options['reference-query']?read(resolve(options['reference-query'])):undefined,
  professionalBrief:options['professional-brief']?read(resolve(options['professional-brief'])):undefined,
  visualAssets:options['visual-assets']?read(resolve(options['visual-assets'])):undefined,
  assetCatalog:options['asset-catalog']?read(resolve(options['asset-catalog'])):undefined,
  references:options.references?readFileSync(resolve(options.references),'utf8'):undefined,
  motionVersion:options['motion-version'],minutes:options.minutes?Number(options.minutes):undefined,
  maxTools:options['max-tools']?Number(options['max-tools']):undefined,
  mapIntegration:options['map-integration']?read(resolve(options['map-integration'])):undefined,
  research:{authorized:options.research==='yes'},
 })
 if(result.status!=='ready-for-demo-generation')throw Error(result.reason)
 if(command==='run'&&options['authorize-ai']!=='yes')throw Error('Preparação preservada. Geração V6 exige --authorize-ai yes.')
}
if(command==='generate'||command==='run')await generateFactory(root,directory)
if(['build','run'].includes(command))await buildFactory(root,directory)
if(command==='resume'){
 if(options['authorize-ai']==='yes')throw Error('Resume é local. Use demo para autorizar explicitamente etapas de agente.')
 const result=await resumeFactoryLocally(root,directory,{label:options.label,commercialPlan:options.from?read(resolve(options.from)):undefined})
 console.log(JSON.stringify(result,null,2))
 if(result.technicalQA!=='PASS'||['failed','pending'].includes(result.commercialQA))process.exitCode=1
}
if(['qa','run'].includes(command)){
 const report=await qaFactory(directory,options.label||'initial')
 if(report.result!=='PASS')process.exitCode=1
}
else if(command==='preview'){const {preview}=await import('vite');const server=await preview({root:join(directory,'site'),configFile:false,preview:{host:'127.0.0.1',port:Number(options.port||4195)}});server.printUrls()}
else if(command==='art-review'){if(!options.review)throw Error('--review obrigatório');console.log(recordArtReview(directory,read(resolve(options.review)),siteHash(directory)))}
else if(command==='visual-critique'){if(!options.review)throw Error('--review obrigatório');console.log(recordReferenceCritique(directory,read(resolve(options.review)),siteHash(directory)))}
else if(command==='legal-review'){if(!options.review)throw Error('--review obrigatório');console.log(recordLegalReview(directory,read(resolve(options.review)),siteHash(directory)))}
else if(command==='content-approve'){if(!options.review)throw Error('--review obrigatório');console.log(recordDemoContentApproval(directory,read(resolve(options.review)),siteHash(directory)))}
else if(command==='map-configure'){if(!options['map-integration'])throw Error('--map-integration obrigatório');console.log(configureNativeMap(directory,read(resolve(options['map-integration'])),options.label||'native-google-map'))}
else if(command==='performance-report')console.log(writePerformanceReport(directory)||{status:'unavailable',reason:'This run has no active telemetry; historical runs are not silently migrated.'})
else if(command==='diversity-plan')console.log(await diversityPlan(root,directory,options['authorize-ai']==='yes',read(resolve(options.pricing||'config/performance-pricing.json'))))
else if(command==='performance-audit'){if(!options.output)throw Error('--output obrigatório para auditoria sem alterar a run antiga');const r=auditPerformanceHistory(directory,resolve(options.output),read(resolve(options.pricing||'config/performance-pricing.json')));console.log(JSON.stringify({turns:r.agentTurns,tokens:r.tokens,measuredModelIntervals:r.calls.map(c=>({stage:c.key,durationMs:c.durationMs})),fullTaskDurationMs:r.fullTaskDurationMs,apiEquivalentScenarioUsd:r.estimatedApiEquivalentUsd}))}
else if(command==='status')console.log(JSON.stringify({...read(join(directory,'factory.json')),evidence:runDiagnostics(root,directory)},null,2))
else if(command==='record-draft-export'){if(!options.from)throw Error('--from ZIP required');console.log(JSON.stringify(recordDraftExport(directory,options.from),null,2))}
else if(command==='prompt'){const path=join(directory,'creation-prompt.md');writeFileSync(path,factoryPrompt(directory),{flag:'wx'});console.log(path)}
else if(command==='review-prepare')console.log(prepareVisualReview(directory,options.label||'review'))
else if(command==='refinement-prepare')console.log(prepareRefinement(directory).path)
else if(command==='refine'){if(!options.from)throw Error('--from obrigatório');console.log(await applyVisualRefinement(root,directory,resolve(options.from)))}
else if(command==='refine-resume')console.log(await resumeVisualRefinement(root,directory))
else if(!['prepare','generate','build','demo','lite','resume','plan-check'].includes(command))throw Error('Comandos: demo | lite | prepare | plan-check | prompt | generate | run | resume | build | qa | preview | review-prepare | visual-critique | refinement-prepare | refine | refine-resume | art-review | legal-review | status')
if(!['status','record-draft-export'].includes(command))console.log(directory)
}
