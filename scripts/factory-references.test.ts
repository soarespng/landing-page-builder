import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync,cpSync,symlinkSync,existsSync,renameSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync,spawnSync} from 'node:child_process'
import {ReferenceRepository,planReferenceContext,validateReferenceUsage,compareStructures,visualHistory,validateReferenceCritique,recordReferenceCritique,requireReferenceCritique,VISUAL_REGIONS,sha256} from './lib/visual-references.ts'
import {referenceFixture,completeReferenceFixture} from './fixtures/reference-fixture.ts'
import {prepareFactory,factoryPrompt,generateFactory,buildFactory,validateFactory,read,siteHash} from './lib/factory.ts'
import {qaFactory} from './lib/factory-qa.ts'
const root=process.cwd(),base=mkdtempSync(join(tmpdir(),'factory-reference-test-')),repository=referenceFixture(base),repo=new ReferenceRepository(repository)
const fresh=()=>JSON.parse(execFileSync(process.execPath,[join(root,'node_modules/tsx/dist/cli.mjs'),join(root,'scripts/visual-references.ts'),'retrieve','--repository',repository,'--area','familia'],{encoding:'utf8'}))
assert.equal(fresh().references.length,2);assert.deepEqual(fresh().references.map((r:any)=>r.id),fresh().references.map((r:any)=>r.id))
assert.throws(()=>new ReferenceRepository(join(base,'missing')).retrieve({}),/indisponível/)
assert.throws(()=>repo.get('unknown-id'),/inexistente/)
assert.throws(()=>repo.upsert({...repo.get('fixture-one'),id:'duplicate'}),/duplicada/)
assert.throws(()=>repo.upsert({...repo.get('fixture-one'),rights:{...repo.get('fixture-one').rights,status:'metadata-only'}}),/permissão/)
assert.throws(()=>repo.retrieve({techniques:['unobserved-technique']}),/técnica/)
assert.throws(()=>repo.retrieve({limit:NaN}),/Consulta/);assert.throws(()=>repo.retrieve({limit:20}),/Consulta/)
const plan=planReferenceContext(repo,{area:'familia'});assert.deepEqual(plan.brief.references.map(r=>r.id),plan.packet.references.map(r=>r.id))
const directory=join(base,'run'),source={title:'Advocacia sintética de integração',placeId:'integration-only'}
assert.throws(()=>prepareFactory(root,join(base,'missing-run'),source,{referenceRepository:join(base,'missing')}),/indisponível/);assert(!existsSync(join(base,'missing-run')))
prepareFactory(root,directory,source,{referenceRepository:repository});assert(factoryPrompt(directory).includes('Consulta obrigatória ao acervo'));assert(factoryPrompt(directory).includes('GENERATION-TRACE.json'))
assert.equal(read(join(directory,'REFERENCE-PLAN-BRIEF.json')).clientContext.client,source.title)
// Exercise the pre-v2 trace/review contract unchanged; v2 real-capture comparisons have their own integration suite.
const legacyState=read(join(directory,'factory.json'));delete legacyState.pipelineVersion;writeFileSync(join(directory,'factory.json'),JSON.stringify(legacyState))
const packetBytes=readFileSync(join(directory,'REFERENCE-PACKET.json'));writeFileSync(join(directory,'REFERENCE-PACKET.json'),'{}');assert.throws(()=>factoryPrompt(directory),/alterado/);writeFileSync(join(directory,'REFERENCE-PACKET.json'),packetBytes)
let calls=0
await generateFactory(root,directory,{check:async()=>({command:['mock-model'],version:'synthetic'}),run:async()=>{calls++;cpSync('scripts/fixtures/art-direction.json',join(directory,'ART-DIRECTION.json'));completeReferenceFixture(directory);writeFileSync(join(directory,'site/src/App.tsx'),"export default function App(){return <main style={{padding:24,fontFamily:'sans-serif'}}><h1>Advocacia sintética de integração</h1><p>Referências sintéticas para testar rastreabilidade. Nenhuma aprovação visual real.</p></main>}");return {output:''}}})
assert.equal(calls,1);assert.equal(validateFactory(directory).result,'PASS');assert.equal(validateReferenceUsage(directory).result,'PASS')
const tracePath=join(directory,'GENERATION-TRACE.json'),trace=read(tracePath),traceBytes=readFileSync(tracePath)
writeFileSync(tracePath,JSON.stringify({...trace,selectedIds:['nonexistent','fixture-one']}));assert.throws(()=>validateReferenceUsage(directory),/inexistente/)
writeFileSync(tracePath,JSON.stringify({...trace,decisions:[{...trace.decisions[0],technique:'invented'}]}));assert.throws(()=>validateReferenceUsage(directory),/técnica/)
writeFileSync(tracePath,traceBytes);assert(compareStructures(trace,trace).requiresReview)
const before=siteHash(directory);writeFileSync(tracePath,JSON.stringify({...trace,method:'changed fixture trace'}));assert.notEqual(siteHash(directory),before);writeFileSync(tracePath,traceBytes)
symlinkSync(join(root,'node_modules'),join(directory,'site/node_modules'),'junction');symlinkSync(join(root,'node_modules'),join(base,'node_modules'),'junction');await buildFactory(base,directory);assert(visualHistory(base).some(r=>r.hash===siteHash(directory)))
assert(existsSync(join(directory,'snapshots/initial.GENERATION-TRACE.json')))
if(process.argv.includes('--browser')){const qa=await qaFactory(directory,'references-integration');assert.equal(qa.result,'PASS');assert.deepEqual(qa.views.map((v:any)=>v.width),[1440,768,390]);console.log('references browser integration: PASS mock generation → retrieved packet → trace → real build → real 3-view QA; no aesthetic certification')}
assert.throws(()=>requireReferenceCritique(directory,siteHash(directory)),/obrigatória/)
// Synthetic images/observations below exercise critique provenance only; never actual visual approval.
const critiqueFolder=join(directory,'qa/mock-critique');mkdirSync(critiqueFolder,{recursive:true});const captures=[1440,768,390].flatMap(width=>['opening','full'].map(kind=>{const path=`qa/mock-critique/${width}-${kind}.png`,bytes=Buffer.from('MOCK CRITIQUE '+width+kind);writeFileSync(join(directory,path),bytes);return {path,sha256:sha256(bytes)}})),h=siteHash(directory),s=read(join(directory,'factory.json'));s.qa={hash:h,status:'PASS',report:'qa/mock-critique/report.json'};writeFileSync(join(directory,'factory.json'),JSON.stringify(s));writeFileSync(join(critiqueFolder,'report.json'),JSON.stringify({hash:h,result:'PASS'}))
const critique={id:'synthetic-critique',hash:h,traceHash:sha256(readFileSync(tracePath)),actor:'agent',humanApproval:'pending',reviewer:'Synthetic unit-test reviewer; not real inspection',disposition:'ship',captures,regions:Object.fromEntries(VISUAL_REGIONS.map(region=>[region,{status:'pass',observation:'Synthetic evidence declaration to exercise schema only; no visual inspection occurred.',captures:[captures[0].path],referenceIds:trace.selectedIds}])),findings:[],limitations:['Synthetic record; no visual or human approval.'],refinementCycle:0}
assert.throws(()=>validateReferenceCritique(directory,{...critique,humanApproval:'approved'},h),/pendente/);assert.throws(()=>validateReferenceCritique(directory,{...critique,captures:captures.slice(1)},h),/seis/);assert.throws(()=>validateReferenceCritique(directory,{...critique,regions:{}},h),/regional/)
recordReferenceCritique(directory,critique,h);requireReferenceCritique(directory,h);assert.throws(()=>recordReferenceCritique(directory,critique,h),/EEXIST/)
// Restart of future generation still retrieves; missing source catalog fails even after a run was prepared.
const catalog=join(repository,'catalog.json');renameSync(catalog,catalog+'.held')
try{assert.throws(()=>factoryPrompt(directory),/indisponível/);assert.throws(()=>prepareFactory(root,join(base,'future-failed'),source,{referenceRepository:repository}),/indisponível/)}finally{renameSync(catalog+'.held',catalog)}
prepareFactory(root,join(base,'future-run'),source,{referenceRepository:repository});assert.equal(read(join(base,'future-run/REFERENCE-PACKET.json')).references.length,2);assert.equal(fresh().references.length,2)
const futureStatePath=join(base,'future-run/factory.json'),futureState=read(futureStatePath);writeFileSync(futureStatePath,JSON.stringify({...futureState,referenceRequired:false}));await assert.rejects(()=>generateFactory(root,join(base,'future-run'),{check:async()=>{throw Error('CLI must not run')}}),/Toda nova criação exige acervo/);writeFileSync(futureStatePath,JSON.stringify(futureState))
const image=join(repository,'fixture-one.png'),imageBytes=readFileSync(image);writeFileSync(image,'changed');assert.throws(()=>repo.retrieve({}),/alterada/);writeFileSync(image,imageBytes)
console.log('references: PASS persistence across processes, retrieval before planning, mandatory future use, complementary selection, ID/technique/capture integrity, failure before run creation, mock-to-real-build integration and trace snapshots; synthetic licensing/observations only')
