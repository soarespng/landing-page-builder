import {describeRun,runDiagnostics} from './lib/run-evidence.ts'
import {referenceFixture,completeReferenceFixture} from './fixtures/reference-fixture.ts'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,cpSync,existsSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {initBatch,runBatch,retryJob,recordReview,applyCorrection,publishJob,withBatch,exportPreview} from './lib/factory-batch.ts'
import {read,siteHash} from './lib/factory.ts'
const root=mkdtempSync(join(tmpdir(),'factory-batch-'));mkdirSync(join(root,'public/fonts'),{recursive:true});cpSync(join(process.cwd(),'public/fonts'),join(root,'public/fonts'),{recursive:true})
referenceFixture(root)
const input=join(root,'input.json');writeFileSync(input,JSON.stringify({title:'Advocacia de teste',placeId:'synthetic'}))
const fixture=join(root,'fixture');mkdirSync(join(fixture,'src'),{recursive:true});writeFileSync(join(fixture,'src/App.tsx'),'export default function App(){return <h1>Teste</h1>}');writeFileSync(join(fixture,'src/styles.css'),'body{margin:0}');writeFileSync(join(fixture,'src/content.json'),'{}')
let active=0,peak=0,builds=0,qas=0,fail=true
// These mock jobs model legacy imported deliveries. New direction/capture gates are tested separately, with no fake aesthetic proof.
function legacyFixture(dir:string){const state=read(join(dir,'factory.json'));delete state.pipelineVersion;delete state.commercialMatrixHash;state.referenceRequired=false;state.artDirectionRequired=false;state.legalReviewRequired=false;writeFileSync(join(dir,'factory.json'),JSON.stringify(state))}
const dependencies={build:async(_root:string,dir:string)=>{legacyFixture(dir);active++;peak=Math.max(peak,active);builds++;await new Promise(r=>setTimeout(r,15));active--;if(fail&&dir.endsWith('bad')){fail=false;throw Error('build failure isolated')};mkdirSync(join(dir,'site/dist'),{recursive:true});cpSync(join(dir,'site/index.html'),join(dir,'site/dist/index.html'));return {result:'PASS'}},qa:async(dir:string,label:string)=>{qas++;const output=join(dir,'qa',label);mkdirSync(output,{recursive:true});const report={result:'PASS',hash:siteHash(dir),views:[]};writeFileSync(join(output,'report.json'),JSON.stringify(report));return report}}
const jobs=[{id:'a',client:'test',run:'good',input,existingSite:fixture},{id:'b',client:'test',run:'bad',input,existingSite:fixture}]
const batch=initBatch(root,{id:'test-batch',jobs,budget:{maxDeployCalls:1}});assert.throws(()=>initBatch(root,{id:'test-batch',jobs}),/existente/)
let state=await runBatch(root,batch,dependencies);assert.equal(peak,1);assert.equal(state.jobs[0].status,'awaiting-review');assert.equal(state.jobs[1].status,'failed');const firstBuilds=builds,firstQas=qas
await runBatch(root,batch,dependencies);assert.equal(builds,firstBuilds);assert.equal(qas,firstQas)
await assert.rejects(()=>publishJob(root,batch,'a',{}),/Aprovação/)
await retryJob(batch,'b','build');state=await runBatch(root,batch,dependencies);assert.equal(state.jobs[1].status,'awaiting-review')
await assert.rejects(()=>retryJob(batch,'b','build'),/etapa falha/)
const job=state.jobs[0]
const approval={job:'a',hash:siteHash(job.directory),decision:'approve',reviewer:'test-only',observations:'Mock visual approval; not an actual design assessment.',findings:[],factualChecked:true,privacyChecked:true,unofficialDemoChecked:true}
await assert.rejects(()=>recordReview(batch,{...approval,hash:'stale'}),/hash atuais/)
const manifest=join(job.directory,'factory.json'), legacyRecord=readFileSync(manifest)
const withCommercial={...JSON.parse(legacyRecord.toString()),commercialMatrixHash:createHash('sha256').update(readFileSync(join(job.directory,'COMMERCIAL-MATRIX.json'))).digest('hex')}
writeFileSync(manifest,JSON.stringify(withCommercial))
await assert.rejects(()=>recordReview(batch,approval),/Cobertura comercial pendente/)
writeFileSync(manifest,legacyRecord)
await recordReview(batch,approval)
const approvedEvidence=runDiagnostics(root,job.directory)[0]
assert.equal(approvedEvidence.execution.origin,'imported-existing')
assert.equal(approvedEvidence.stages.commercialReview.status,'passed')
assert.equal(approvedEvidence.stages.professionalApproval.status,'not-applicable')
assert(approvedEvidence.stages.professionalApproval.reason)
assert.equal(approvedEvidence.stages.publicationAuthorization.status,'pending')
let deployCalls=0
const auth={job:'a',hash:approval.hash,mode:'preview',authorized:true,authorizedBy:'test-only',note:'mock only',scope:'test',projectId:'prj_a',orgId:'team_a'}
const deploy={command:['fake-vercel'],verify:async()=>{},run:async(_command:any,args:any,opts:any)=>{deployCalls++;assert(!args.includes('--prod'));assert(args.includes('--target=preview'));assert.equal(opts.env.VERCEL_PROJECT_ID,'prj_a');assert(args.includes('--scope'));return {stdout:'https://isolated-test.vercel.app'}}}
await assert.rejects(()=>publishJob(root,batch,'a',{...auth,mode:'production'},deploy),/Autorização/)
await assert.rejects(()=>publishJob(root,batch,'a',{},deploy),/Autorização/)
assert.equal(deployCalls,0)
assert.equal(runDiagnostics(root,job.directory)[0].stages.publicationAuthorization.status,'pending')
await publishJob(root,batch,'a',auth,deploy);await publishJob(root,batch,'a',auth,deploy);assert.equal(deployCalls,1)
state=read(join(batch,'batch.json'));const delivery=state.jobs[0].stages.export.result
const publishedEvidence=runDiagnostics(root,job.directory)[0]
assert.equal(publishedEvidence.stages.commercialExport.status,'passed')
assert.equal(publishedEvidence.stages.publicationAuthorization.status,'passed')
assert.equal(publishedEvidence.stages.publication.status,'passed')
const changedApp=join(job.directory,'site/src/App.tsx')
const originalApp=readFileSync(changedApp)
writeFileSync(changedApp,Buffer.concat([originalApp,Buffer.from('\n// changed after approval')]))
const stale=describeRun(job.directory,{job:state.jobs[0],artifact:join(batch,'batch.json')})
assert.equal(stale.stages.commercialReview.status,'pending')
assert.equal(stale.stages.technicalQA.status,'pending')
assert.equal(stale.stages.commercialExport.status,'pending')
assert.equal(stale.stages.publicationAuthorization.status,'pending')
assert.equal(stale.stages.publication.status,'pending')
writeFileSync(changedApp,originalApp)
assert(!existsSync(join(delivery.payload,'entrada.json')));assert(readFileSync(join(delivery.payload,'index.html'),'utf8').includes('Demonstração não oficial'))
const poison=join(job.directory,'site/public/.env');writeFileSync(poison,'SECRET=value');const secretJob={...state.jobs[0],validatedHash:siteHash(job.directory),review:{...approval,hash:siteHash(job.directory)}};assert.throws(()=>exportPreview(secretJob),/sensível/)
const fix=state.jobs[1];await recordReview(batch,{job:'b',hash:siteHash(fix.directory),decision:'fix',reviewer:'test-only',observations:'Concrete synthetic finding',findings:[{viewport:390,location:'hero',problem:'small type',impact:'hard to read'}]})
const patch=join(root,'patch');mkdirSync(join(patch,'src'),{recursive:true});writeFileSync(join(patch,'src/styles.css'),'body{font-size:18px}')
await applyCorrection(root,batch,'b',patch);await assert.rejects(()=>applyCorrection(root,batch,'b',patch),/Correção exige/);state=await runBatch(root,batch,dependencies);assert.equal(state.jobs[1].corrections,1);assert.equal(state.jobs[1].status,'awaiting-review')
await assert.rejects(()=>withBatch(batch,()=>withBatch(batch,()=>{})),/EEXIST/)
// Bounded generation reservations: parallel workers cannot spend beyond one reserved creation.
const inputHash=createHash('sha256').update(readFileSync(input)).digest('hex')
const budgetBatch=initBatch(root,{id:'budget',concurrency:2,budget:{maxCreationCalls:1,maxReservedUsd:1,perCreationUsd:1,maxMinutes:10,pricing:{input:1,cached:0,output:1,source:'synthetic test rates'}},jobs:['c','d'].map(id=>({id,client:'test',run:id,input,generationAuthorization:{allowed:true,inputHash,note:'mock only'}}))})
let creations=0
await runBatch(root,budgetBatch,{...dependencies,generate:async(_r:string,dir:string)=>{creations++;for(const f of ['App.tsx','styles.css','content.json'])cpSync(join(fixture,'src',f),join(dir,'site/src',f));const s=read(join(dir,'factory.json'));s.generation={status:'completed',usage:{input_tokens:100,cached_input_tokens:0,output_tokens:50}};writeFileSync(join(dir,'factory.json'),JSON.stringify(s))}})
assert.equal(creations,1);assert.equal(read(join(budgetBatch,'batch.json')).spent.creationCalls,1)
const validateBatch=initBatch(root,{id:'validate-only',jobs:[{id:'e',client:'test',run:'validate-only',input}]});let forbiddenCreation=0;await runBatch(root,validateBatch,{...dependencies,generate:async()=>{forbiddenCreation++}},{validationOnly:true});assert.equal(forbiddenCreation,0)
console.log('factory-batch: PASS (mocks only: isolation, concurrency, budget reservation, idempotency, bounded retry, stale review, single correction, no production deploy, authorization and static-only export)')
