import assert from 'node:assert/strict'
import {cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {commercialDigest,commercialPlanningPrompt,COMMERCIAL_MATRIX,COMMERCIAL_PLAN,normalizeCommercialReferences,
  requireCommercialCoverage,validateCommercialPlan,type CommercialPlan} from './lib/commercial-plan.ts'
import {prepareFactory,read,siteHash} from './lib/factory.ts'
import {resumeFactoryLocally} from './lib/factory-demo.ts'
import {commercialFixturePlan} from './fixtures/commercial-plan-fixture.ts'
import {completeReferenceFixture,referenceFixture} from './fixtures/reference-fixture.ts'

const root=mkdtempSync(join(tmpdir(),'commercial-recovery-'))
const directory=join(root,'clients','synthetic','runs','recovery')
referenceFixture(root)
mkdirSync(join(root,'public'),{recursive:true})
cpSync('public/fonts',join(root,'public/fonts'),{recursive:true})
prepareFactory(root,directory,{title:'Advocacia sintética',categoryName:'Advogada',placeId:'fixture'})
const path=join(directory,COMMERCIAL_PLAN)
const statePath=join(directory,'factory.json')
const matrix=read(join(directory,COMMERCIAL_MATRIX))
const valid=commercialFixturePlan(matrix)
assert.equal(validateCommercialPlan(matrix,valid),valid)
const opening=(plan:CommercialPlan)=>plan.regions.find(region=>region.id==='opening')!

// Same failure as the private run, independent of whether private artifacts are present in a checkout.
const invalid=structuredClone(valid)
opening(invalid).data=['value','audience','next-step','cta']
assert.throws(()=>validateCommercialPlan(matrix,invalid),/região "opening", data\[0\]="value".*evidence/)
assert.throws(()=>commercialPlanningPrompt(matrix,invalid),/data\[0\]="value"/)
assert.match(commercialPlanningPrompt(matrix),/Funções propostas continuam em primary\/secondary e coverage/)
assert.deepEqual(normalizeCommercialReferences(invalid),invalid)

const originalRun=join(process.cwd(),'clients/gabriella-ferreira/runs/demo-v5-20261123-cli')
const originalPlan=join(originalRun,'snapshots','generated.'+COMMERCIAL_PLAN)
if(existsSync(originalPlan)){
 const realMatrix=read(join(originalRun,'snapshots','generated.'+COMMERCIAL_MATRIX))
 const realPlan=read(originalPlan)
 assert.deepEqual(realPlan.regions.find((region:{id:string})=>region.id==='inicio').data,['value','audience','next-step','cta'])
 assert.throws(()=>validateCommercialPlan(realMatrix,realPlan),/região "inicio", data\[0\]="value"/)
 console.log('commercial-recovery: original private snapshot reproduced')
}

const wrongRole=structuredClone(valid)
Object.assign(opening(wrongRole),{primary:'opening'})
assert.throws(()=>validateCommercialPlan(matrix,wrongRole),/primary="opening".*required/)
const wrongId=structuredClone(valid)
opening(wrongId).id='#opening'
assert.throws(()=>validateCommercialPlan(matrix,wrongId),/id="#opening".*ID único/)
const alias=structuredClone(valid)
alias.opening.region=' #opening '
alias.coverage.find(binding=>binding.role==='audience')!.region='#opening'
alias.navbar.destinations[0].region='#opening'
assert.deepEqual(normalizeCommercialReferences(alias),valid)
const ambiguous=structuredClone(alias)
ambiguous.regions.find(region=>region.id==='middle')!.selector='#opening'
assert.equal(normalizeCommercialReferences(ambiguous).opening.region,' #opening ')
assert.throws(()=>validateCommercialPlan(matrix,normalizeCommercialReferences(ambiguous)),/selector="#opening"/)

writeFileSync(join(directory,'site/src/App.tsx'),'export default function App(){return <main>Fixture</main>}')
const app=readFileSync(join(directory,'site/src/App.tsx'))
writeFileSync(join(directory,'ART-DIRECTION.json'),readFileSync('scripts/fixtures/art-direction.json'))
completeReferenceFixture(directory)
writeFileSync(path,JSON.stringify(invalid))
const original=readFileSync(path)
const previousHash=siteHash(directory)
const previousQA='qa/initial/report.json'
const state=read(statePath)
state.generation={status:'completed',usage:{input_tokens:60,cached_input_tokens:50,output_tokens:10}}
state.demo={calls:{creation:{usage:state.generation.usage}}}
state.build={result:'PASS',hash:previousHash}
state.qa={status:'PASS',hash:previousHash,report:previousQA}
writeFileSync(statePath,JSON.stringify(state))
mkdirSync(join(directory,'qa/initial'),{recursive:true})
const historicalQA={hash:previousHash,result:'PASS',commercial:{status:'passed',matrixHash:state.commercialMatrixHash},
 views:[1440,768,390].map(width=>({width,commercial:{status:'passed'}}))}
writeFileSync(join(directory,previousQA),JSON.stringify(historicalQA))
const telemetry=join(directory,'PERFORMANCE-TRACE.jsonl')
writeFileSync(telemetry,'historical telemetry sentinel\n')
let builds=0,checks=0
const local={
 build:async()=>{
  builds++
  return {result:'PASS'}
 },
 qa:async(_directory:string,label='initial')=>{
  checks++
  const manifest=read(statePath)
  manifest.qa={status:'PASS',hash:siteHash(directory),report:`qa/${label}/report.json`}
  writeFileSync(statePath,JSON.stringify(manifest))
  return {result:'PASS',hash:manifest.qa.hash,commercial:{status:'passed'}}
 },
}
await assert.rejects(()=>resumeFactoryLocally(root,directory,{},local),/data\[0\]="value"[\s\S]*data\[3\]="cta"[\s\S]*resume --from/)
assert.deepEqual(readFileSync(path),original)
assert.equal(builds,0)
const source=join(directory,'entrada.json'),sourceBytes=readFileSync(source)
writeFileSync(source,'{}')
await assert.rejects(()=>resumeFactoryLocally(root,directory,{commercialPlan:valid},local),/Fonte original alterada/)
assert.deepEqual(readFileSync(path),original)
writeFileSync(source,sourceBytes)
const recovered=await resumeFactoryLocally(root,directory,{commercialPlan:alias},local)
assert.equal(recovered.repaired,true)
assert.equal(builds,1)
assert.equal(checks,1)
assert.notEqual(siteHash(directory),previousHash)
assert.throws(()=>requireCommercialCoverage(directory,siteHash(directory),previousQA),/Cobertura comercial pendente/)
assert.deepEqual(read(join(directory,previousQA)),historicalQA)
assert.deepEqual(readFileSync(join(directory,'snapshots','commercial-before-'+commercialDigest(original)+'.json')),original)
assert.deepEqual(readFileSync(join(directory,'site/src/App.tsx')),app)
assert.deepEqual(read(statePath).generation,state.generation)
assert.deepEqual(read(statePath).demo,state.demo)
assert.equal(readFileSync(telemetry,'utf8'),'historical telemetry sentinel\n')
const recoveredHash=siteHash(directory)
const recoveredQA='qa/recovered/report.json'
mkdirSync(join(directory,'qa/recovered'),{recursive:true})
writeFileSync(join(directory,recoveredQA),JSON.stringify({...historicalQA,hash:recoveredHash}))
assert.doesNotThrow(()=>requireCommercialCoverage(directory,recoveredHash,recoveredQA))
const edited=structuredClone(valid)
opening(edited).reason+=' Esclarecimento localizado do plano.'
writeFileSync(path,JSON.stringify(edited))
assert.throws(()=>requireCommercialCoverage(directory,siteHash(directory),recoveredQA),/desatualizada/)

const legacy=read(statePath)
delete legacy.commercialMatrixHash
writeFileSync(statePath,JSON.stringify(legacy))
assert.equal((await resumeFactoryLocally(root,directory,{},local)).repaired,false)
await assert.rejects(()=>resumeFactoryLocally(root,directory,{commercialPlan:valid},local),/histórica sem matriz/)
console.log('commercial-recovery: PASS')
