import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync,mkdirSync,cpSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {prepareFactory as prepareWithReferences,read,siteHash,factoryPrompt} from './lib/factory.ts'
import {referenceFixture} from './fixtures/reference-fixture.ts'
const referenceRepository=referenceFixture()
const prepareFactory=(...args:Parameters<typeof prepareWithReferences>)=>{args[3]={referenceRepository,...args[3]};return prepareWithReferences(...args)}
import {ART_CRITERIA,validateArtDirection,recordArtReview,requireArtApproval} from './lib/art-direction.ts'
import {exportPreview} from './lib/factory-batch.ts'

const dir=join(mkdtempSync(join(tmpdir(),'factory-art-')),'run')
prepareFactory(process.cwd(),dir,{title:'Synthetic advocacia art-contract fixture'})
// This suite isolates the existing art gate. Mandatory reference critique is tested in factory-references.
const isolatedState=read(join(dir,'factory.json'));isolatedState.referenceRequired=false;delete isolatedState.pipelineVersion;writeFileSync(join(dir,'factory.json'),JSON.stringify(isolatedState))
assert(factoryPrompt(dir).includes('ART-DIRECTION.json'));assert(factoryPrompt(dir).includes('Conteúdo curto não reduz a ambição visual'))
assert.throws(()=>validateArtDirection(dir),/ausente/)
writeFileSync(join(dir,'ART-DIRECTION.json'),JSON.stringify({version:1,concept:{thesis:'premium'}}));assert.throws(()=>validateArtDirection(dir),/incompleta/)
cpSync('scripts/fixtures/art-direction.json',join(dir,'ART-DIRECTION.json'))
assert.equal(validateArtDirection(dir).aestheticApproval,false)
const hash=siteHash(dir),label='synthetic',folder=join(dir,'qa',label);mkdirSync(folder,{recursive:true})
// Mock evidence tests freshness/path/decision gates, never image quality or actual inspection.
const captures=[1440,768,390].map(width=>{const data=Buffer.from('MOCK CAPTURE '+width),path=`qa/${label}/${width}-full.png`;writeFileSync(join(dir,path),data);return {width,path,sha256:createHash('sha256').update(data).digest('hex')}})
writeFileSync(join(folder,'report.json'),JSON.stringify({result:'PASS',hash,views:captures.map(c=>({width:c.width}))}))
const state=read(join(dir,'factory.json'));state.qa={status:'PASS',hash,report:`qa/${label}/report.json`};writeFileSync(join(dir,'factory.json'),JSON.stringify(state))
const record={id:'mock-review',hash,directionHash:validateArtDirection(dir).hash,reviewer:'Synthetic unit-test reviewer, no real visual assessment',inspected:true,decision:'approve',captures,assessment:Object.fromEntries(ART_CRITERIA.map(c=>[c,{status:'pass',evidence:'Mock-only evidence for validating the review contract; not actual design approval.',captures:captures.map(c=>c.path)}])),findings:[],limitations:['Mock capture/assessment, not a visual quality test.']}
assert.throws(()=>requireArtApproval(dir,hash),/obrigatória/)
assert.throws(()=>exportPreview({directory:dir,validatedHash:hash,review:{decision:'approve',hash}}),/obrigatória/)
assert.throws(()=>recordArtReview(dir,{...record,captures:captures.slice(0,1)},hash),/todas/)
assert.throws(()=>recordArtReview(dir,{...record,assessment:{...record.assessment,identity:{...record.assessment.identity,status:'needs-work'}}},hash),/não pode/)
recordArtReview(dir,{...record,id:'needs-work',decision:'fix',assessment:{...record.assessment,identity:{...record.assessment.identity,status:'needs-work'}},findings:[{viewport:390,location:'Fixture opening',problem:'Synthetic weak identity',impact:'Synthetic criterion is not satisfied'}]},hash)
assert.throws(()=>requireArtApproval(dir,hash),/obrigatória/)
recordArtReview(dir,record,hash);requireArtApproval(dir,hash)
assert.throws(()=>recordArtReview(dir,record,hash),/EEXIST/)
const capture=join(dir,captures[0].path),bytes=readFileSync(capture);writeFileSync(capture,'changed');assert.throws(()=>requireArtApproval(dir,hash),/modificada/);writeFileSync(capture,bytes)
const directionFile=join(dir,'ART-DIRECTION.json'),d=read(directionFile);d.concept.thesis+=' Changed direction.';writeFileSync(directionFile,JSON.stringify(d));assert.notEqual(siteHash(dir),hash);assert.throws(()=>requireArtApproval(dir,siteHash(dir)),/obrigatória/)
console.log('factory-art: PASS schema, no aesthetic auto-approval, all-view evidence, needs-work blocking, immutable review, screenshot/direction staleness (mock review only)')
