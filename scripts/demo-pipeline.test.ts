import {COMMERCIAL_PLAN,type CommercialPlan} from './lib/commercial-plan.ts'
import {commercialCopy,writeCommercialFixturePlan} from './fixtures/commercial-plan-fixture.ts'
import {describeRun} from './lib/run-evidence.ts'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,cpSync,writeFileSync,readFileSync,symlinkSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {referenceFixture,completeReferenceFixture} from './fixtures/reference-fixture.ts'
import {runDemo} from './lib/factory-demo.ts'
import {generateFactory,read,siteHash} from './lib/factory.ts'
import {REVIEW_REGIONS,demoQualityCriteria} from './lib/visual-review-contract.ts'
import {requireLegalApproval} from './lib/legal-factory.ts'
import {demoAgentBudget} from './lib/demo-agent.ts'
import {factoryPrompt} from './lib/factory.ts'

const project=process.cwd(),root=mkdtempSync(join(tmpdir(),'demo-pipeline-'));referenceFixture(root);mkdirSync(join(root,'public/fonts'),{recursive:true});cpSync('public/fonts',join(root,'public/fonts'),{recursive:true});symlinkSync(join(project,'node_modules'),join(root,'node_modules'),'junction')
const raw={title:'Advocacia trabalhista sintética',emails:['fixture@example.invalid']},before=JSON.stringify(raw),explanation='Organizar documentos e compreender as perguntas iniciais ajuda a apresentar uma questão jurídica com clareza. Este conteúdo educativo é uma proposta e não afirma serviços efetivamente oferecidos pelo profissional.'
let modelCalls=0,readerCalls=0
const generate=async(r:string,d:string)=>generateFactory(r,d,{check:async()=>({command:['fake'],version:'synthetic'}),run:async(_c:any,_a:any,o:any)=>{
 modelCalls++;cpSync('scripts/fixtures/art-direction.json',join(d,'ART-DIRECTION.json'));completeReferenceFixture(d)
 const phone=read(join(d,'VISUAL-CONTEXT.json')).contacts.primary?.channel==='phone'
 const c=phone?{...commercialCopy,next:'Ligar'}:commercialCopy
 const commercial=writeCommercialFixturePlan(d,c)
 writeFileSync(join(d,'site/src/App.tsx'),`import './styles.css';export default function App(){return <><header><strong>${c.brand}</strong><nav><a href="#opening">Início</a><a href="#middle">Preparação</a></nav></header><main><section id="opening"><strong>${commercial.opening.identity??c.brand}</strong><h1>${c.offer}</h1><p>${c.audience}</p><p>${c.need}</p><a href="${commercial.cta.href}">${c.next}</a></section><section id="middle"><h2>Preparação</h2><p>${c.attendance}</p><p>${explanation}</p></section><p>Demonstração não publicada</p><section id="contact"><h2>${c.contact}</h2><a href="${commercial.cta.href}">Enviar e-mail</a></section></main><footer><strong>${commercial.footer.identity}</strong><p>${c.closing}</p><a href="${commercial.cta.href}">${c.next}</a><a href="#contact">Contato</a></footer></>}`)
 writeFileSync(join(d,'site/src/styles.css'),'body{margin:0;background:#fff;color:#111;font:16px Arial}main{padding:16px;max-width:900px}h1{font-size:32px}')
 writeFileSync(join(d,'CONTENT-REGISTER.json'),JSON.stringify({version:1,items:[{id:'orientation',role:'explanation',text:explanation,status:'proposed',requiresClientApproval:true}]}))
 if(read(join(d,'factory.json')).visualQualityVersion>=4){
  const direction=read(join(d,'ART-DIRECTION.json')),note='Synthetic concrete direction preserving fixture facts while exercising navigation, contact and closing contracts.'
  direction.experience=Object.fromEntries(['navbar','footer','contact','location','media'].map(k=>[k,{intent:note,desktop:note,mobile:note,verification:note}]))
  for(const region of ['header','footer'])direction.composition.regions.push({...direction.composition.regions[0],region})
  if(read(join(d,'factory.json')).visualQualityVersion===5){direction.composition.regions.push({...direction.composition.regions[0],region:'middle'});direction.composition.secondaryMoment={region:'middle',selector:'#middle',contentAnchor:note,mechanism:note,differenceFromHero:note,desktop:note,mobile:note,verification:note};direction.mediaDecisions=[]}
  writeFileSync(join(d,'ART-DIRECTION.json'),JSON.stringify(direction))

 }
 o.onLine(JSON.stringify({type:'turn.completed',usage:{input_tokens:100,output_tokens:100}}));return {output:''}
}})
const install=async(_r:string,d:string)=>symlinkSync(join(project,'node_modules'),join(d,'site/node_modules'),'junction')
function dependencies(alwaysFix=false,patchMode:'styles'|'remove'|'group'='styles'){
 const targetFiles=patchMode==='styles'?['site/src/styles.css']:patchMode==='remove'?['site/src/App.tsx']:['site/src/App.tsx',COMMERCIAL_PLAN]
 return  {generate,install,agentDependencies:{check:async()=>({command:['fake'],version:'synthetic'}),run:async(_cmd:any,args:any,options:any)=>{
 readerCalls++;assert.equal(args[args.indexOf('--sandbox')+1],'read-only');assert([6,10,12].includes(args.filter((a:any)=>a==='--image').length))
 const output=args[args.indexOf('--output-last-message')+1],directory=options.cwd,s=read(join(directory,'factory.json')),packetId=s.qa.report.split('/')[1],p=read(join(directory,'visual-review-packets',packetId+'.json'))
 if(!output.includes('visual-refine-'))assert.match(options.stdin,/Compare headlines e conteúdo de regiões distintas pelo significado/)
 for(let i=0;i<args.length;i++)if(args[i]==='--image')assert(readFileSync(args[i+1]).subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))
 let result:any
 if(output.includes('visual-refine-')){
  const appPath='site/src/App.tsx',app=readFileSync(join(directory,appPath),'utf8')
  const files=[]
  if(patchMode==='styles')files.push({path:'site/src/styles.css',content:readFileSync(join(directory,'site/src/styles.css'),'utf8').replace('padding:16px','padding:24px')})
  if(patchMode==='remove')files.push({path:appPath,content:app.replace('<p>'+commercialCopy.attendance+'</p>','')})
  if(patchMode==='group'){
   const middle=app.match(/<section id="middle">([\s\S]*?)<\/section>/)!
   files.push({path:appPath,content:app.replace(middle[0],'').replace('<a href="#middle">Preparação</a>','')
     .replace('</section></main>',middle[1]+'</section></main>')})
   const plan=read(join(directory,COMMERCIAL_PLAN)) as CommercialPlan
   plan.regions=plan.regions.filter(region=>region.id!=='middle')
   plan.regions.find(region=>region.id==='contact')!.secondary.push('attendance')
   plan.coverage.find(item=>item.role==='attendance')!.region='contact'
   plan.navbar.destinations=plan.navbar.destinations.filter(item=>item.region!=='middle')
   files.push({path:COMMERCIAL_PLAN,content:JSON.stringify(plan)})
  }
  result={files,summary:'Synthetic localized patch to exercise structural revalidation.'}
 }
 else {
  const fix=alwaysFix||!(s.refinement?.attempts),note='Synthetic regression declaration about real PNG inputs; this is not an aesthetic or professional approval.'
  result={disposition:fix?'fix':'ship',inspected:true,regions:REVIEW_REGIONS.map(region=>({region,status:region==='hero'?'pass':'omitted',observation:note,referenceIds:p.trace.selectedIds})),decisionChecks:p.trace.decisions.map((d:any)=>({decisionId:d.id,status:'visible',observed:note,action:'Preserve the fixture content and technical hierarchy during regression.'})),directionChecks:p.direction.composition.regions.map((_r:any,i:number)=>({regionIndex:i,status:'visible',observed:note,action:'Preserve the fixture direction, only change the approved padding.'})),quality:demoQualityCriteria(s).map(criterion=>({criterion,status:fix&&criterion==='sophistication'?'fix':'pass',observation:note})),preserve:['Preserve all synthetic text, factual source, direction, trace and content register.'],findings:fix?[{viewport:390,location:'Synthetic fixture main region',problem:'Technical test deliberately requests a localized padding adjustment.',impact:'This demonstrates the refinement pipeline, not measured aesthetic superiority.',action:'Apply the controlled fixture patch and revalidate the affected commercial functions.',targetFiles,decisionId:null,regionIndex:null}]:[],limitations:['Synthetic programmatic reviewer; tests input provenance and orchestration only.']}
 }
 if(s.visualQualityVersion>=4&&!output.includes('visual-refine-')){
  const note='Synthetic V4 regression evidence, not an aesthetic approval; the real capture is supplied to verify the independent contract. '
  result.quality=demoQualityCriteria(s).map(criterion=>({criterion,status:result.disposition==='fix'&&criterion==='composition'?'fix':'pass',observation:note+criterion,captures:[p.captures.find((c:any)=>c.path.endsWith('390-full.png')).path]}))
  result.regions=result.regions.map((r:any)=>({...r,status:['header','footer','contact'].includes(r.region)?'pass':r.status}))
  result.findings=result.findings.map((f:any)=>({...f,criterion:'composition'}))
  if(s.visualQualityVersion===5)result.refinementOutcome={improved:s.refinement?.attempts?true:null,reason:'Synthetic comparison of before and after spacing; no real aesthetic judgment is claimed.'}
 }
 options.onLine(JSON.stringify({type:'turn.completed',usage:{input_tokens:100,output_tokens:100}}));writeFileSync(output,JSON.stringify(result));return {output:''}
}}}}
const d=join(root,'clients','synthetic','runs','one'),result=await runDemo(root,d,raw,{authorizeAI:true,install:true},dependencies())
assert.equal(result.status,'awaiting-client-content-approval');assert('refinements' in result&&'publication' in result);assert.equal(result.refinements,1);assert.equal(result.publication,'blocked');assert.equal(modelCalls,1);assert.equal(readerCalls,3);assert.equal(Object.keys(read(join(d,'factory.json')).demo.calls).length,4)
const traced=describeRun(d)
assert.equal(traced.stages.technicalQA.status,'passed')
assert.equal(traced.stages.commercialCoverage.status,'passed')
const structuralReport=read(join(d,read(join(d,'factory.json')).qa.report))
assert.equal(structuralReport.structuralRefinement.commercial.status,'preserved')
assert.equal(structuralReport.structuralRefinement.comparison.status,'measured')
assert.equal(structuralReport.structuralRefinement.comparison.evidence.afterHash,siteHash(d))
assert(existsSync(join(d,structuralReport.structuralRefinement.baseline.path)))
assert(structuralReport.views.every((view:any)=>view.structuralCaptures.some((capture:any)=>capture.region==='footer')))

assert.equal(traced.stages.visualCritique.status,'passed')
assert.equal(traced.stages.professionalApproval.status,'pending')
assert.equal(traced.stages.commercialReview.status,'pending')
assert.equal(traced.stages.publicationAuthorization.status,'pending')
assert.equal(JSON.stringify(raw),before);assert(readFileSync(join(d,'site/src/styles.css'),'utf8').includes('padding:24px'));assert(readFileSync(join(d,'CONTENT-REGISTER.json'),'utf8').includes('proposed'));assert.deepEqual(read(join(d,'LEGAL-BRIEF.json')).confirmed.services,[])
assert.throws(()=>requireLegalApproval(d,siteHash(d)),/aprovação/);assert(existsSync(join(d,'refinements/1/before/site/src/styles.css')));assert(existsSync(join(d,'qa/demo-initial/390-full.png')));assert(existsSync(join(d,'qa/refinement-1-1/390-full.png')))
const calls=readerCalls;const resumed=await runDemo(root,d,undefined,{},dependencies());assert.equal(resumed.status,result.status);assert.equal(readerCalls,calls);assert.equal(modelCalls,1)
const exhausted=join(root,'clients','synthetic','runs','limit');const limited=await runDemo(root,exhausted,raw,{authorizeAI:true,install:true},dependencies(true));assert.equal(limited.status,'visual-refinement-limit');assert(!existsSync(join(exhausted,'DELIVERY.json')))
assert.equal(Object.keys(read(join(exhausted,'factory.json')).demo.calls).length,4);assert.equal(read(join(exhausted,'factory.json')).referenceCritique.path,'visual-critiques/visual-review-1.json')
const noAI=join(root,'clients','synthetic','runs','no-ai');await assert.rejects(()=>runDemo(root,noAI,raw,{},dependencies()),/não autorizada/);assert.equal(read(join(noAI,'factory.json')).generation.status,'not-started')
const insufficient=await runDemo(root,join(root,'bad'),{title:''},{authorizeAI:true},dependencies());assert.equal(insufficient.status,'insufficient-input')
assert.throws(()=>demoAgentBudget({maxEstimatedUsd:1}),/preços/);assert.throws(()=>demoAgentBudget({maxCalls:7}),/Orçamento/)
const v4=join(root,'clients','synthetic','runs','v4')
const technicalFailure=await runDemo(root,v4,raw,{authorizeAI:true,install:true,visualQualityVersion:4,performance:{version:1,rates:[]}},{...dependencies(),qa:async(d:string,label:string)=>{mkdirSync(join(d,'qa',label),{recursive:true});writeFileSync(join(d,'qa',label,'report.json'),JSON.stringify({result:'FAIL',reason:'Synthetic renderer interruption; no aesthetic claim'}));const s=read(join(d,'factory.json'));s.qa={status:'FAIL',report:'qa/'+label+'/report.json'};writeFileSync(join(d,'factory.json'),JSON.stringify(s));return {result:'FAIL'}}})
assert.equal(technicalFailure.status,'qa-failed');const generationBeforeResume=modelCalls
const upgraded=await runDemo(root,v4,undefined,{},dependencies());assert.equal(modelCalls,generationBeforeResume);assert(existsSync(join(v4,'qa/demo-recovery-1/report.json')))
assert.equal(upgraded.status,'awaiting-client-content-approval');assert('refinements' in upgraded&&upgraded.refinements===1)
const v4State=read(join(v4,'factory.json')),v4QA=read(join(v4,v4State.qa.report));assert.equal(v4QA.views[2].experience.detailCaptures.length,3);assert.equal(v4State.visualQualityVersion,4)
const perf=read(join(v4,'PERFORMANCE-SUMMARY.json'));assert.equal(perf.agentTurns,4);assert.equal(perf.tokens.inputTokens,400);assert.equal(perf.actualCostUsd,null);assert(existsSync(join(v4,'PERFORMANCE-REPORT.md')))
const v5=join(root,'clients','synthetic','runs','v5'),v5Result=await runDemo(root,v5,{...raw,phone:'+55 11 3999-0100',reviews:[{name:'Synthetic author',text:'PRIVATE_LITERAL_REVIEW_SENTINEL',stars:5}]},{authorizeAI:true,install:true,visualQualityVersion:5,performance:{version:1,rates:[]}},dependencies())
assert.equal(v5Result.status,'awaiting-client-content-approval');const digest=readFileSync(join(v5,'CREATION-CONTEXT.json'),'utf8');assert(!digest.includes('PRIVATE_LITERAL_REVIEW_SENTINEL'));assert(readFileSync(join(v5,'entrada.json'),'utf8').includes('PRIVATE_LITERAL_REVIEW_SENTINEL'))
const prompt=factoryPrompt(v5);assert(prompt.includes('Leia CREATION-CONTEXT.json'));assert(!prompt.includes('Leia entrada.json, briefing.json'));assert(prompt.includes('composition.secondaryMoment'))
const v5QA=read(join(v5,read(join(v5,'factory.json')).qa.report));assert(v5QA.views.every((v:any)=>v.experience.detailCaptures.some((c:any)=>c.region==='secondaryMoment')))
assert(v5QA.views.every((v:any)=>v.commercial.status==='passed'&&v.links.includes('tel:+551139990100')))
const removal=join(root,'clients','synthetic','runs','coverage-removed')
await assert.rejects(()=>runDemo(root,removal,raw,{authorizeAI:true,install:true},dependencies(false,'remove')),/removeu cobertura comercial/)
const removedState=read(join(removal,'factory.json')),removedReport=read(join(removal,removedState.qa.report))
assert.equal(removedReport.result,'PASS')
assert.equal(removedReport.structuralRefinement.commercial.status,'failed')
assert(removedReport.structuralRefinement.commercial.viewports.every((view:any)=>view.lost.includes('attendance')))
assert.equal(removedState.refinement.status,'revalidation-failed')
assert(!readFileSync(join(removal,'site/src/App.tsx'),'utf8').includes(commercialCopy.attendance)) // No rollback.
assert(existsSync(join(removal,'refinements/1/before/site/src/App.tsx')))
assert(!existsSync(join(removal,'DELIVERY.json')))
const grouping=join(root,'clients','synthetic','runs','coverage-grouped')
const grouped=await runDemo(root,grouping,raw,{authorizeAI:true,install:true},dependencies(false,'group'))
assert.equal(grouped.status,'awaiting-client-content-approval')
const groupedState=read(join(grouping,'factory.json')),groupedReport=read(join(grouping,groupedState.qa.report))
assert.equal(groupedReport.structuralRefinement.commercial.status,'preserved')
assert(groupedReport.structuralRefinement.commercial.viewports.every((view:any)=>view.grouped.some((item:any)=>item.from.includes('middle')&&item.region==='contact')))
console.log('demo-pipeline: PASS real build/browser/6-PNG critic inputs → independent structured review → scoped patch → real revalidation → final review → human-content-approval pending; no autonomous publication; limits and idempotent resume. Models/reviews are synthetic adapters only.')
