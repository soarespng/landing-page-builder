import {requireCommercialCoverage} from './lib/commercial-plan.ts'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,cpSync,symlinkSync,existsSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {prepareFactory,factoryPrompt,generateFactory,buildFactory,read,siteHash,validateFactory} from './lib/factory.ts'
import {referenceFixture,completeReferenceFixture} from './fixtures/reference-fixture.ts'
import {generationHistory,safeSignature,repeatedComposition,HISTORY_FILE} from './lib/generation-history.ts'
import {validateReferenceUsage,recordReferenceCritique,requireReferenceCritique} from './lib/visual-references.ts'
import {prepareVisualReview,visualReviewInputs,prepareRefinement,applyVisualRefinement,resumeVisualRefinement} from './lib/factory-review.ts'
import {REVIEW_REGIONS,digest,currentCaptures,reviewPacket} from './lib/visual-review-contract.ts'
import {pipelineLimits} from './lib/pipeline-contract.ts'
import {qaFactory} from './lib/factory-qa.ts'
import {runProcess} from './lib/pilot-process.mjs'
import {applyCorrection} from './lib/factory-batch.ts'

const root=process.cwd(),base=mkdtempSync(join(tmpdir(),'factory-pipeline-')),dir=join(base,'clients','synthetic','runs','integration')
referenceFixture(base);symlinkSync(join(root,'node_modules'),join(base,'node_modules'),'junction')
mkdirSync(join(base,'public/fonts'),{recursive:true});cpSync(join(root,'public/fonts'),join(base,'public/fonts'),{recursive:true})
assert.throws(()=>pipelineLimits({maxRefinements:4}),/Refinamentos/)
assert.throws(()=>pipelineLimits({buildMs:Infinity}),/etapa/)
assert.throws(()=>pipelineLimits({maxSiteFiles:201}),/Arquivos do site/)
await assert.rejects(()=>runProcess(process.execPath,['-e','setInterval(()=>{},1000)'],{timeoutMs:150,cwd:base}),/interrompida|limite de tempo/)
assert.throws(()=>safeSignature({hero:'Private person name'}),/abstrata/)
prepareFactory(base,dir,{title:'Advocacia sintética de pipeline',placeId:'pipeline-fixture'},{stageLimits:{maxRefinements:1,maxPatchFiles:1}})
const prompt=factoryPrompt(dir)
for(const part of ['React/TypeScript/CSS','sem subagentes','não existe template','LEGAL-BRIEF.json','confirmed','Consulta obrigatória ao acervo','spatialApplication','transformation','verification','GENERATION-HISTORY.json','factual-review.md','semantic-plan.md','prefers-reduced-motion','Zero chamadas imagegen','Não instale dependências'])assert(prompt.toLowerCase().includes(part.toLowerCase()),part)
for(const part of ['briefing-criativo.md','direcao.md','copy.md','imagens.md'])assert(!prompt.includes(part))
assert(!prompt.includes('Leia código de projetos anteriores'))
assert.deepEqual(read(join(dir,HISTORY_FILE)),{version:1,recentGenerations:[]})
let calls=0
await generateFactory(base,dir,{check:async()=>({command:['synthetic-model'],version:'test only'}),run:async(_command:any,args:any,options:any)=>{
 calls++;assert.equal(options.cwd,dir);assert(args.includes(dir));assert.equal(options.timeoutMs,600000)
 cpSync('scripts/fixtures/art-direction.json',join(dir,'ART-DIRECTION.json'));completeReferenceFixture(dir)
 // A technical fixture, not a customer page or evidence of aesthetic quality.
 writeFileSync(join(dir,'site/src/App.tsx'),`import './styles.css';export default function App(){return <main><h1>Fixture técnica de advocacia</h1><section id="fixture"><h2>Região de teste</h2><p>Conteúdo sintético para verificar capturas, comparação e correção localizada. Demonstração não oficial.</p></section></main>}`)
 writeFileSync(join(dir,'site/src/styles.css'),'body{margin:0;background:#fff;color:#111;font:16px Arial}main{padding:24px;max-width:900px}h1{font-size:32px}section{margin-top:24px;border-top:1px solid #111;padding-top:16px}')
 writeFileSync(join(dir,'site/src/content.ts'),"export const syntheticFacts='Technical fixture facts; not a professional claim'")
 for(const name of ['semantic-plan.md','factual-review.md','RESULTS.md'])writeFileSync(join(dir,name),'Synthetic pipeline regression fixture; no real professional or visual approval.')
 options.onLine(JSON.stringify({type:'turn.completed',usage:{input_tokens:10,output_tokens:20}}));return {output:''}
}})
assert.equal(calls,1);assert.equal(validateFactory(dir).result,'PASS')
const fileCapState=read(join(dir,'factory.json'));writeFileSync(join(dir,'factory.json'),JSON.stringify({...fileCapState,stageLimits:{...fileCapState.stageLimits,maxSiteFiles:1}}));assert.throws(()=>validateFactory(dir),/arquivos do site/);writeFileSync(join(dir,'factory.json'),JSON.stringify(fileCapState))
await assert.rejects(()=>generateFactory(base,dir),/já tentada/)
const traceFile=join(dir,'GENERATION-TRACE.json'),traceBytes=readFileSync(traceFile),trace=read(traceFile)
writeFileSync(traceFile,JSON.stringify({...trace,decisions:trace.decisions.map((d:any)=>({...d,verification:''}))}));assert.throws(()=>validateReferenceUsage(dir),/espacial/);writeFileSync(traceFile,traceBytes)
const historyFile=join(dir,HISTORY_FILE),historyBytes=readFileSync(historyFile);writeFileSync(historyFile,'{}');assert.throws(()=>factoryPrompt(dir),/Histórico/);writeFileSync(historyFile,historyBytes)
symlinkSync(join(root,'node_modules'),join(dir,'site/node_modules'),'junction')
await assert.rejects(()=>buildFactory(base,dir,async(_cmd:any,_args:any,opts:any)=>{assert(opts.timeoutMs>0&&opts.timeoutMs<=120000);throw Error('Synthetic build deadline failure')}),/deadline/)
assert.equal(read(join(dir,'factory.json')).build.result,'FAIL')
await buildFactory(base,dir)
assert.equal(generationHistory(base).recentGenerations.length,0,'Build alone is not a completed render')
const qa=await qaFactory(dir,'pipeline-initial');assert.equal(qa.result,'PASS');assert.deepEqual(qa.views.map((v:any)=>v.width),[1440,768,390]);assert.equal(qa.captures.length,6)
assert.equal(qa.commercial.status,'pending');assert.throws(()=>requireCommercialCoverage(dir,siteHash(dir)),/Cobertura comercial pendente/)
const initialHash=siteHash(dir),packet=reviewPacket(dir,'pipeline-initial',initialHash)
const reviewerInput=visualReviewInputs(dir,'pipeline-initial');assert.equal(reviewerInput.screenshots.length,6);assert(reviewerInput.screenshots.every((c:any)=>Buffer.isBuffer(c.bytes)&&digest(c.bytes)===c.sha256));assert(reviewerInput.implementation.some((f:any)=>f.content.includes('Região de teste')))
const packetFile=join(dir,'visual-review-packets/pipeline-initial.json'),packetBytes=readFileSync(packetFile);writeFileSync(packetFile,JSON.stringify({...packet,qaReport:'../../outside'}));assert.throws(()=>visualReviewInputs(dir,'pipeline-initial'),/alterado/);writeFileSync(packetFile,packetBytes)
assert(packet.captures.every((c:any)=>c.width>0&&c.height>0));assert(packet.implementation.some((f:any)=>f.path==='site/src/styles.css'))
assert.equal(packet.trace.decisions.length,trace.decisions.length);assert.equal(packet.direction.composition.regions.length,1)
const history=generationHistory(base);assert.equal(history.recentGenerations.length,1);assert(repeatedComposition(trace.compositionSignature,history))
const fresh=JSON.parse(execFileSync(process.execPath,[join(root,'node_modules/tsx/dist/cli.mjs'),'-e',`import {generationHistory} from './scripts/lib/generation-history.ts';console.log(JSON.stringify(generationHistory(${JSON.stringify(base)})))`],{cwd:root,encoding:'utf8'}));assert.deepEqual(fresh,history)
const historyText=JSON.stringify(history);for(const secret of [base,'pipeline-fixture','Advocacia','client','run','.tsx','<main>'])assert(!historyText.includes(secret))
const safe=safeSignature({...trace.compositionSignature,name:'PII',html:'<private>',url:'https://secret.invalid'});assert(!JSON.stringify(safe).includes('PII'))
function critique(id:string,packetId:string,disposition='fix'){
 const p=reviewPacket(dir,packetId,siteHash(dir)),now=new Date().toISOString()
 return {id,packetId,packetHash:digest(readFileSync(join(dir,'visual-review-packets',packetId+'.json'))),hash:siteHash(dir),traceHash:digest(readFileSync(traceFile)),actor:'agent',humanApproval:'pending',reviewer:'Synthetic regression assertions, not an aesthetic reviewer',inspected:true,startedAt:now,finishedAt:now,disposition,captures:p.captures.map((c:any)=>({path:c.path,sha256:c.sha256})),regions:Object.fromEntries(REVIEW_REGIONS.map(region=>[region,{status:region==='hero'?'pass':'omitted',observation:'Synthetic test declaration; fixture has no professional customer composition to approve.',captures:[p.captures[0].path],referenceIds:trace.selectedIds}])),decisionChecks:trace.decisions.map((d:any)=>({decisionId:d.id,status:'visible',observed:'Synthetic fixture heading and paragraph are present in the captured browser render.',captures:[p.captures[0].path],action:'Preserve the fixture heading while exercising a localized CSS update.'})),directionChecks:[{regionIndex:0,status:'visible',observed:'Fixture heading and technical paragraph exist in the real render, without aesthetic judgment.',captures:[p.captures[0].path],action:'Preserve fixture document order during the CSS-only test patch.'}],preserve:['Preserve the fixture heading, content, document order and all factual input files.'],findings:disposition==='fix'?[{viewport:390,location:'Synthetic fixture section',problem:'Test requires changing the section padding to exercise a localized patch.',impact:'Regression demonstration only, not a real aesthetic defect.',action:'Change only section padding-top from 16px to 24px in the fixture CSS.',targetFiles:['site/src/styles.css']}]:[],refinementCycle:read(join(dir,'factory.json')).refinement?.attempts||0,limitations:['Programmatic synthetic declarations test provenance, not human inspection or aesthetic approval.']}
}
const first=critique('initial-fix','pipeline-initial')
assert.throws(()=>recordReferenceCritique(dir,{...first,inspected:false},initialHash),/Inspeção/)
assert.throws(()=>recordReferenceCritique(dir,{...first,decisionChecks:[]},initialHash),/cada decisão/)
assert.throws(()=>recordReferenceCritique(dir,{...first,directionChecks:[]},initialHash),/cada região/)
assert.throws(()=>recordReferenceCritique(dir,{...first,regions:{}},initialHash),/regional/)
assert.throws(()=>recordReferenceCritique(dir,{...first,finishedAt:new Date(Date.parse(first.startedAt)+600001).toISOString()},initialHash),/orçamento/)
const c=packet.captures[0],capturePath=join(dir,c.path),captureBytes=readFileSync(capturePath)
writeFileSync(capturePath,'not png');assert.throws(()=>currentCaptures(dir,initialHash),/PNG/);writeFileSync(capturePath,captureBytes)
const divergent={...first,disposition:'ship',findings:[],decisionChecks:first.decisionChecks.map((c:any)=>({...c,status:'diverged'}))};assert.throws(()=>recordReferenceCritique(dir,divergent,initialHash),/Divergência/)
recordReferenceCritique(dir,{...first,id:'data-edit-rejected',findings:first.findings.map((f:any)=>({...f,targetFiles:['site/src/content.ts']}))},initialHash)
assert.throws(()=>prepareRefinement(dir),/não permitido/)
recordReferenceCritique(dir,first,initialHash)
const refinement=prepareRefinement(dir);assert.deepEqual(refinement.plan.targetFiles,['site/src/styles.css'])
const wrong=join(base,'wrong');mkdirSync(wrong);writeFileSync(join(wrong,'package.json'),'{}');await assert.rejects(()=>applyVisualRefinement(base,dir,wrong),/autorizados/)
assert(!read(join(dir,'factory.json')).refinement)
const patch=join(base,'patch');mkdirSync(join(patch,'site/src'),{recursive:true})
const css=readFileSync(join(dir,'site/src/styles.css'),'utf8'),app=readFileSync(join(dir,'site/src/App.tsx')),inputBytes=readFileSync(join(dir,'entrada.json')),artBytes=readFileSync(join(dir,'ART-DIRECTION.json'))
writeFileSync(join(patch,'site/src/styles.css'),css.replace('padding-top:16px','padding-top:24px'))
// Route the real correction through the batch integration too, retaining src/ patch paths.
const batch=join(base,'batch-integration');mkdirSync(batch);writeFileSync(join(batch,'batch.json'),JSON.stringify({jobs:[{id:'fixture',directory:dir,corrections:0,events:[],stages:{},review:{decision:'fix',hash:initialHash}}]}))
await applyCorrection(base,batch,'fixture',join(patch,'site'))
assert.equal(read(join(batch,'batch.json')).jobs[0].corrections,1)
assert.equal(calls,1);assert.equal(read(join(dir,'factory.json')).refinement.attempts,1);assert.equal(read(join(dir,'factory.json')).refinement.status,'awaiting-review')
assert(readFileSync(join(dir,'site/src/App.tsx')).equals(app));assert(readFileSync(join(dir,'entrada.json')).equals(inputBytes));assert(readFileSync(join(dir,'ART-DIRECTION.json')).equals(artBytes))
assert.equal(readFileSync(join(dir,'refinements/1/before/site/src/styles.css'),'utf8'),css)
assert.throws(()=>reviewPacket(dir,'pipeline-initial',siteHash(dir)),/desatualizado/)
assert.throws(()=>requireReferenceCritique(dir,siteHash(dir)),/obrigatória/)
const after=reviewPacket(dir,'refinement-1-1',siteHash(dir));assert.notEqual(after.hash,initialHash);assert.notEqual(after.captures.find((c:any)=>c.width===390&&c.kind==='full').sha256,packet.captures.find((c:any)=>c.width===390&&c.kind==='full').sha256)
assert.equal(generationHistory(base).recentGenerations.length,1,'Refinements replace a run signature, not spam history')
recordReferenceCritique(dir,critique('after-fix','refinement-1-1'),siteHash(dir));assert.throws(()=>prepareRefinement(dir),/Limite/)
await assert.rejects(()=>resumeVisualRefinement(base,dir),/Nenhum/)
// Interrupted revalidation resumes build/QA without a new patch, model call or consumed refinement.
const interrupted=read(join(dir,'factory.json'));interrupted.refinement.status='revalidation-failed';writeFileSync(join(dir,'factory.json'),JSON.stringify(interrupted))
await resumeVisualRefinement(base,dir);assert.equal(read(join(dir,'factory.json')).refinement.attempts,1);assert.equal(calls,1)
// Legacy execution retains the existing prompt/trace contract; it is never silently upgraded.
const legacy=read(join(dir,'factory.json'));delete legacy.pipelineVersion;writeFileSync(join(dir,'factory.json'),JSON.stringify(legacy));assert(factoryPrompt(dir).includes('direcao.md'));assert.equal(validateFactory(dir).result,'PASS')
writeFileSync(join(dir,'factory.json'),JSON.stringify({...legacy,pipelineVersion:2}))
// A tool ceiling interrupts one creation; resume never silently buys a second attempt.
const limited=join(base,'clients','synthetic','runs','limited');prepareFactory(base,limited,{title:'Advocacia sintética limitada'},{maxTools:1,minutes:1})
await assert.rejects(()=>generateFactory(base,limited,{check:async()=>({command:['synthetic'],version:'test'}),run:async(_c:any,_a:any,o:any)=>{const line=JSON.stringify({type:'item.started',item:{type:'command_execution'}});assert.notEqual(o.onLine(line),false);assert.equal(o.onLine(line),false);throw Error('Synthetic tool limit reached')}}),/tool limit/)
assert.equal(read(join(limited,'factory.json')).generation.status,'interrupted-or-failed');await assert.rejects(()=>generateFactory(base,limited),/já tentada/)
const evidence={result:'PASS',fixtureOnly:true,modelCalls:0,simulatedGenerationCalls:calls,paidCalls:0,commercialApproval:false,initialHash,finalHash:siteHash(dir),captures:[...packet.captures,...after.captures],scope:['real build','real browser screenshots','comparison contracts','localized imported patch','revalidation','safe history','legacy compatibility']}
writeFileSync(join(base,'EVIDENCE.json'),JSON.stringify(evidence,null,2)+'\n')
console.log('factory-pipeline: PASS; synthetic real-browser evidence: '+join(base,'EVIDENCE.json'))
