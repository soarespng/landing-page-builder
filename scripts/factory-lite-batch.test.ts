import assert from 'node:assert/strict'
import {cpSync,existsSync,mkdtempSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,basename} from 'node:path'
import {runLiteBatch,selectLiteBatch} from './lib/factory-lite-batch.ts'
import {runLite} from './lib/factory-lite.ts'
import {read} from './lib/factory.ts'
import {referenceFixture} from './fixtures/reference-fixture.ts'
import {liteCreativeDirection,litePrompt} from './lib/lite-prompt.ts'

const root=mkdtempSync(join(tmpdir(),'lite-batch-'))
const write=(path:string,value:unknown)=>writeFileSync(path,JSON.stringify(value))
const input=join(root,'input.json'),assetFile='visual-assets/benchmark.json'
for(const folder of ['visual-assets','config'])mkdirSync(join(root,folder))
const assets=read(assetFile)
assets.assets=assets.assets.map((a:{file:string;target:string})=>({...a,file:'visual-assets/'+a.target}))
for(const asset of assets.assets)writeFileSync(join(root,asset.file),readFileSync(join('visual-assets/context',asset.target)))
write(join(root,assetFile),assets)
write(join(root,'config/performance-pricing.json'),{version:1,rates:[]})
const rows=[
 {placeId:'a',title:'Advogada trabalhista',categoryName:'Advogada trabalhista',city:'São Paulo'},
 {placeId:'b',title:'Advocacia criminal & Associados',city:'Curitiba',description:'Direito penal'},
 {placeId:'c',title:'Advogada de família',city:'Recife',phone:'11999999999'},
 {placeId:'d',title:'Advogado civil',city:'Porto Alegre'},
]
write(input,rows)
write(join(root,'benchmark-pilot.json'),{clients:[{businessId:'d'}]})
const excluded=new Set(['d'])
const picked=selectLiteBatch(rows,3,undefined,excluded).selected
assert.equal(picked.length,3)
assert.deepEqual(selectLiteBatch([...rows].reverse(),3,undefined,excluded).selected,picked)
assert(!picked.includes('d'))
assert.deepEqual(selectLiteBatch(rows,2,['d','absent'],excluded).selected,['d','absent'])
assert(!selectLiteBatch([...rows,rows[0]],4,undefined,excluded).selected.includes('a'))

type Outcome='pass'|'generation'|'build'|'qa'|'unknown'|'interrupt'
const attempt=new Map<string,number>(),logs:string[]=[]
let active=0,maxActive=0
let mode:Outcome[]=[]
const dependencies={
 preflight:async()=>{},
 validatePrepared:()=>{},
 install:async(directory:string)=>{
  for(const name of ['react','react-dom','@types/react','@types/react-dom']){
   const folder=join(directory,'site/node_modules',name)
   mkdirSync(folder,{recursive:true})
   write(join(folder,'package.json'),{name})
  }
 },
 log:(line:string)=>logs.push(line),
 lite:(async(_root,directory,record,options)=>{
  const file=join(directory,'factory.json')
  if(record){
   assert(!options?.authorizeAI)
   mkdirSync(join(directory,'site/src'),{recursive:true})
   write(join(directory,'entrada.json'),record)
   write(file,{mode:'factory-lite',generation:{status:'not-started'}})
   return {status:'prepared'}
  }
  const state=read(file)
  if(options?.authorizeAI){
   const key=basename(directory)+'/'+read(join(directory,'entrada.json')).placeId
   attempt.set(key,(attempt.get(key)??0)+1)
   active++;maxActive=Math.max(maxActive,active)
   await new Promise(resolve=>setImmediate(resolve))
   active--
   const result=mode.shift()??'pass'
   state.generation={status:result==='generation'||result==='interrupt'?'interrupted-or-failed':'completed',
    durationMs:100,usage:result==='unknown'?undefined:{input_tokens:400,cached_input_tokens:250,output_tokens:100}}
   write(file,state)
   if(result==='interrupt'){process.emit('SIGINT');throw Error('Interrupted')}
   if(result==='generation')throw Error('Synthetic generation failure')
   for(const name of ['App.tsx','styles.css'])writeFileSync(join(directory,'site/src',name),'fixture')
   if(result==='build'){state.build={result:'FAIL'};write(file,state);throw Error('Synthetic build failure')}
   if(result==='qa'){state.build={result:'PASS'};state.qa={status:'FAIL'};write(file,state);return {status:'qa-failed',findings:[{problem:'Fixture QA'}]}}
  }else assert(existsSync(join(directory,'site/src/App.tsx')))
  state.build={result:'PASS'};state.qa={status:'PASS',report:'qa/fixture/report.json'}
  write(file,state)
  return {status:'awaiting-human-review'}
 }) as typeof runLite,
}
const start=(id:string,extra:Partial<Parameters<typeof runLiteBatch>[1]>={})=>
 runLiteBatch(root,{id,input,limit:3,jobTokens:1000,...extra},dependencies)
const resume=(id:string,authorizeAI=true)=>runLiteBatch(root,{id,resume:true,authorizeAI},dependencies)
const dir=(id:string)=>join(root,'clients','_batches',id)
const state=(id:string)=>read(join(dir(id),'batch-manifest.json'))

await start('seq',{dryRun:true})
assert.equal(attempt.size,0)
assert.equal(state('seq').jobs.length,3)
assert(existsSync(join(dir('seq'),'gallery.html')))
assert.equal((await resume('seq',false)).pause,'authorization-required')
mode=['generation','pass','pass']
const seq=await resume('seq')
assert.equal(seq.executed,3)
assert.equal(seq.awaitingHumanReview,2)
assert.equal(seq.reportedTokens,1500)
assert.equal(maxActive,1)
assert.equal((await resume('seq')).executed,3)
assert([...attempt.values()].every(count=>count===1))
assert.equal(logs.length,3)

await start('selective',{dryRun:true})
const selectedClients=state('selective').jobs.map((job:{client:string})=>job.client)
const excludedRun=join(root,state('selective').jobs[1].directory)
const excludedBefore=readFileSync(join(excludedRun,'factory.json'),'utf8')
writeFileSync(join(excludedRun,'factory.json'),'not valid JSON; untouched outside selection')
const sentinel=readFileSync(join(excludedRun,'factory.json'),'utf8')
const preview=await runLiteBatch(root,{id:'selective',resume:true,dryRun:true,onlyClients:[selectedClients[0],selectedClients[2]],maxNewGenerations:2},dependencies)
assert('effectiveSelection' in preview)
assert.deepEqual(preview.effectiveSelection.map((j:{client:string})=>j.client),[selectedClients[0],selectedClients[2]])
assert.equal(readFileSync(join(excludedRun,'factory.json'),'utf8'),sentinel)
await assert.rejects(()=>runLiteBatch(root,{id:'selective',resume:true,onlyClients:[selectedClients[0],selectedClients[0]]},dependencies),/duplicados/)
await assert.rejects(()=>runLiteBatch(root,{id:'selective',resume:true,onlyClients:['missing']},dependencies),/desconhecidos/)
assert.equal((await runLiteBatch(root,{id:'selective',resume:true,onlyClients:[selectedClients[0],selectedClients[2]],maxNewGenerations:2},dependencies)).pause,'authorization-required')
mode=['generation','pass']
const limited=await runLiteBatch(root,{id:'selective',resume:true,authorizeAI:true,onlyClients:[selectedClients[0],selectedClients[2]],maxNewGenerations:2},dependencies)
assert.equal(limited.executed,2)
assert.equal(limited.reportedTokens,1000)
assert.equal(state('selective').jobs[1].status,'pending')
assert.equal(readFileSync(join(excludedRun,'factory.json'),'utf8'),sentinel)
writeFileSync(join(excludedRun,'factory.json'),excludedBefore)
await start('limited-parallel',{dryRun:true,concurrency:2})
mode=['generation','pass','pass']
const parallelLimited=await runLiteBatch(root,{id:'limited-parallel',resume:true,authorizeAI:true,maxNewGenerations:2},dependencies)
assert.equal(parallelLimited.executed,2)
assert.equal(state('limited-parallel').jobs.filter((j:{status:string})=>j.status==='pending').length,1)

mode=['build','qa','pass']
assert.equal((await start('breaker',{authorizeAI:true})).pause,'consecutive-failures')
assert.equal(state('breaker').jobs[2].status,'pending')
assert.equal((await resume('breaker')).qaPassed,3)
assert.equal(state('breaker').jobs[0].failures[0].stage,'build')

mode=['pass']
assert.equal((await start('budget',{authorizeAI:true,batchTokens:1200})).pause,'token-budget')
assert.equal(state('budget').jobs[1].status,'pending')
mode=['pass','pass','pass']
assert.equal((await start('parallel',{authorizeAI:true,concurrency:2})).executed,3)
assert.equal(maxActive,2)
mode=['unknown']
assert.equal((await start('unknown',{authorizeAI:true})).pause,'unknown-usage')
assert.equal((await resume('unknown')).totalTokens,null)
mode=['interrupt','pass']
assert.equal((await start('interrupt',{authorizeAI:true})).pause,'interrupted')
assert.equal((await resume('interrupt')).executed,3)
assert([...attempt.values()].every(count=>count===1))
assert(readFileSync(join(dir('interrupt'),'batch-events.jsonl'),'utf8').includes('interrupted'))
writeFileSync(join(dir('interrupt'),'.batch.lock'),'locked')
await assert.rejects(()=>resume('interrupt'),/Lote bloqueado/)

await start('explicit',{dryRun:true,businessIds:['d','absent']})
assert.deepEqual(state('explicit').jobs.map((job:{status:string})=>job.status),['pending','skipped'])
const blocked=await runLiteBatch(root,{id:'auth-failure',input,limit:1,authorizeAI:true},
 {...dependencies,preflight:async()=>{throw Error('Autenticação indisponível')}})
assert.match(blocked.pause??'',/Autenticação/)
assert.equal(blocked.executed,0)
write(join(root,'visual-assets/missing.json'),{version:1,assets:[{...assets.assets[0],file:'visual-assets/absent.jpg'}]})
const missing=await start('missing-media',{authorizeAI:true,visualAssets:'visual-assets/missing.json'})
assert.match(missing.pause??'',/Arquivo visual não encontrado/)
assert.equal(missing.executed,0)

referenceFixture(root)
cpSync('public/fonts',join(root,'public/fonts'),{recursive:true})
const actual=await runLiteBatch(root,{id:'lite-preparation',input,limit:1,dryRun:true},{preflight:dependencies.preflight})
assert.equal(actual.selected,1)
assert.equal(actual.executed,0)
assert.equal(actual.skipped,0)
assert.equal(actual.pause,null)
const actualRun=join(root,state('lite-preparation').jobs[0].directory)
assert.equal(read(join(actualRun,'factory.json')).generation.status,'not-started')
assert.equal(read(join(actualRun,'VISUAL-ASSETS.json')).assets.length,4)
const visualTargets=['architectural-light.jpg','revisao-documentos.jpg','conversa-profissional.jpg','organizing-notes.jpg']
const directionA=liteCreativeDirection('Cliente A','familia',4,visualTargets)
const directionB=liteCreativeDirection('Cliente B','familia',6,visualTargets)
assert.deepEqual(directionA,liteCreativeDirection('Cliente A','familia',4,visualTargets))
assert.notEqual(directionA.name,directionB.name)
assert.notEqual(directionA.heroCandidate,directionB.heroCandidate)
assert(visualTargets.includes(directionA.heroCandidate!))
const prompt=litePrompt(actualRun,[])
assert.equal(read(join(actualRun,'factory.json')).liteBriefVariant,'creative-contracts-v2')
assert(prompt.includes('identidade factual integral'))
assert(prompt.includes('DADOS HISTÓRICOS AGREGADOS'))
assert(prompt.includes('contendo literalmente “direito”, “advocacia” ou “jurídico”'))
assert(prompt.includes('/assets/'))
const previousMemory=process.env.FACTORY_CREATIVE_HISTORY
try{process.env.FACTORY_CREATIVE_HISTORY='off';assert(!litePrompt(actualRun,[]).includes('DADOS HISTÓRICOS AGREGADOS'))}
finally{if(previousMemory===undefined)delete process.env.FACTORY_CREATIVE_HISTORY;else process.env.FACTORY_CREATIVE_HISTORY=previousMemory}
const historicalManifest=join(actualRun,'factory.json'),historicalBytes=readFileSync(historicalManifest,'utf8')
try{
 const historical=JSON.parse(historicalBytes);delete historical.liteBriefVariant;delete historical.contactPolicyVersion
 writeFileSync(historicalManifest,JSON.stringify(historical),'utf8')
 assert(litePrompt(actualRun,[]).includes('factualIdentity integral visível'))
}finally{writeFileSync(historicalManifest,historicalBytes,'utf8')}
const previousVariant=process.env.FACTORY_LITE_BRIEF_VARIANT
process.env.FACTORY_LITE_BRIEF_VARIANT='creative-contracts-v2'
const policyRun=join(root,'clients','policy-fixture','runs','fresh')
assert.equal((await runLite(root,policyRun,{...rows[2],countryCode:'BR',phone:'+5511999999999'},{visualAssets:assets})).status,'prepared')
const policyState=read(join(policyRun,'factory.json'))
assert.equal(policyState.contactPolicyVersion,3)
assert.equal(read(join(policyRun,'site/src/whatsapp-contact.json')).status,'candidate')
assert.equal(read(join(policyRun,'site/src/whatsapp-contact.json')).url,'https://wa.me/5511999999999')
assert(existsSync(join(policyRun,'site/src/WhatsAppAction.tsx')))
assert(litePrompt(policyRun,[]).includes("Importe WhatsAppAction"))
assert.match(litePrompt(policyRun,[]),/não use tel:.*avisos de validação/i)
assert.doesNotMatch(litePrompt(policyRun,[]),/WhatsApp pendente|legenda visível “imagem ilustrativa”|rótulo “Proposta demonstrativa”/i)
if(previousVariant===undefined)delete process.env.FACTORY_LITE_BRIEF_VARIANT
else process.env.FACTORY_LITE_BRIEF_VARIANT=previousVariant
console.log('factory-lite-batch: PASS deterministic dry-run, resume, serial execution, budget, interruption, usage and circuit breaker')
