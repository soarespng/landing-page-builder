import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, symlinkSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join,relative,resolve} from 'node:path'
import ts from 'typescript'
import {build,preview} from 'vite'
import {chromium} from 'playwright'
import {completeReferenceFixture,referenceFixture} from './fixtures/reference-fixture.ts'
import {commercialCopy,commercialFixturePlan} from './fixtures/commercial-plan-fixture.ts'
import {expandZip,zipFolder} from './fixtures/acceptance-zip.ts'
import {applyCorrection,exportBatch,initBatch,publishJob,recordReview,runBatch} from './lib/factory-batch.ts'
import {files,generateFactory,read,siteHash} from './lib/factory.ts'
import {COMMERCIAL_MATRIX,COMMERCIAL_PLAN,type CommercialMatrix} from './lib/commercial-plan.ts'
import {ART_CRITERIA,recordArtReview} from './lib/art-direction.ts'
import {LEGAL_FILE,LEGAL_POLICY,legalHash,recordLegalReview} from './lib/legal-factory.ts'
import {recordReferenceCritique} from './lib/visual-references.ts'
import {REVIEW_REGIONS} from './lib/visual-review-contract.ts'
import {runDiagnostics} from './lib/run-evidence.ts'

const started=Date.now(),project=process.cwd(),root=mkdtempSync(join(tmpdir(),'factory-acceptance-'))
const digest=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex')
const save=(path:string,value:unknown)=>writeFileSync(path,JSON.stringify(value,null,2)+'\n')

function verifyStaticImports(){
 const visited=new Set<string>(),stack:string[]=[]
 function visit(file:string){
  assert(!stack.includes(file),'Static runtime dependency cycle: '+[...stack,file].map(f=>relative(project,f)).join(' -> '))
  if(visited.has(file))return
  stack.push(file)
  const ast=ts.createSourceFile(file,readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true)
  for(const node of ast.statements){
   if(ts.isImportDeclaration(node)){
    const clause=node.importClause
    if(clause?.isTypeOnly||(!clause?.name&&clause?.namedBindings&&ts.isNamedImports(clause.namedBindings)&&clause.namedBindings.elements.length&&clause.namedBindings.elements.every(item=>item.isTypeOnly)))continue
   }else if(!ts.isExportDeclaration(node)||node.isTypeOnly)continue
   if(!node.moduleSpecifier||!ts.isStringLiteral(node.moduleSpecifier)||!node.moduleSpecifier.text.startsWith('.'))continue
   const location=resolve(dirname(file),node.moduleSpecifier.text)
   const target=[location,location+'.ts',location+'.tsx'].find(p=>existsSync(p)&&statSync(p).isFile())
   if(target)visit(target)
  }
  stack.pop();visited.add(file)
 }
 const folder=join(project,'scripts/lib')
 for(const name of readdirSync(folder))if(/\.(ts|mjs)$/.test(name))visit(join(folder,name))
 return visited.size
}
const modules=verifyStaticImports()
mkdirSync(join(root,'public'),{recursive:true})
cpSync(join(project,'public/fonts'),join(root,'public/fonts'),{recursive:true})
symlinkSync(join(project,'node_modules'),join(root,'node_modules'),'junction')
referenceFixture(root)

const c={...commercialCopy,brand:'Advocacia de Família — Fixture',offer:'Orientação em Direito de Família',
 audience:'Para famílias em reorganização',need:'Organize informações sobre a convivência familiar',
 attendance:'Separe os documentos da família antes do primeiro contato.',closing:'Guarde os registros para a conversa inicial.'}
const raw={title:c.brand,placeId:'family-acceptance-fixture',categoryName:'Advogado de família',
 phone:'+55 11 99999-0101',emails:['fixture@example.invalid'],address:'Rua de teste, 80, São Paulo - SP'}
const input=join(root,'client.json'),profile=join(root,'professional.json')
save(input,raw)
const facts={value:c.offer,source:'Controlled acceptance fixture',status:'confirmed',confirmedBy:'Synthetic reviewer',
 confirmedAt:'2026-11-18',confirmationRole:'responsible-professional'}
const registration='Registro de fixture FC-001',positioning='Orientação informativa para organizar documentos familiares'
save(profile,{version:1,businessId:raw.placeId,fields:Object.fromEntries(Object.entries({
 professionalName:c.brand,region:'São Paulo',audience:c.audience,bio:'Identidade de teste',registration,
 positioning,visualPreferences:'Composição editorial de fixture',primaryAction:c.next,contact:'fixture@example.invalid',attendance:c.attendance,
}).map(([key,value])=>[key,{...facts,value}])),areas:[{...facts,key:'familia'}],services:[facts],credentials:[],media:[]})
const batch=initBatch(root,{id:'acceptance',jobs:[{id:'family',client:'fixture-family',run:'acceptance',input,professionalBrief:profile,
 generationAuthorization:{allowed:true,inputHash:digest(readFileSync(input)),note:'Only injected local test adapter.'}}],
 budget:{maxCreationCalls:1,maxReservedUsd:1,perCreationUsd:1,maxMinutes:10,pricing:{input:0,cached:0,output:0,source:'Local synthetic adapter'}}})
let simulatedCalls=0
const deps={generate:(r:string,d:string)=>generateFactory(r,d,{
 check:async()=>({command:['local-mock'],version:'acceptance-synthetic'}),
 run:async(_command:any,_arguments:any,options:any)=>{
  simulatedCalls++
  assert(options.stdin.includes(COMMERCIAL_PLAN))
  const matrix=read(join(d,COMMERCIAL_MATRIX)) as CommercialMatrix
  assert.equal(matrix.businessId,raw.placeId)
  assert.equal(matrix.principalAction,'mailto:fixture@example.invalid')
  assert.equal(read(join(d,'entrada.json')).phone,raw.phone)
  const plan=commercialFixturePlan(matrix,true,c)
  plan.navbar.menu='expandable'
  for(const {role,region,text} of [{role:'differentiation',region:'opening',text:positioning},{role:'credibility',region:'footer',text:registration}] as const){
   plan.regions.find(item=>item.id===region)!.secondary.push(role)
   plan.coverage.push({role,region,excerpt:text})
  }
  save(join(d,COMMERCIAL_PLAN),plan)
  cpSync('scripts/fixtures/art-direction.json',join(d,'ART-DIRECTION.json'))
  completeReferenceFixture(d)
  writeFileSync(join(d,'semantic-plan.md'),'Fixture familiar. Abertura editorial, lista de preparação e contato factual.\n')
  writeFileSync(join(d,'site/src/App.tsx'),`import {useState} from 'react'
import BusinessMap from './BusinessMap'
import location from './business-location.json'
import './styles.css'
export default function App(){
 const [open,setOpen]=useState(false)
 return <><header onKeyDown={event=>{if(event.key==='Escape')setOpen(false)}}><strong>${c.brand}</strong>
 <button aria-controls="menu" aria-expanded={open} onClick={()=>setOpen(!open)}>Menu</button>
 <nav id="menu" data-open={open}><a href="#opening">Início</a><a href="#middle">Preparação</a><a href="#contact">Contato</a></nav></header>
 <main><section id="opening"><h1>${c.offer}</h1><p>${c.audience}</p><p>${c.need}</p><p>${positioning}</p>
 <a href="mailto:fixture@example.invalid">${c.next}</a></section>
 <section id="middle"><h2>Organização</h2><p>${c.attendance}</p>
 <svg role="img" aria-label="Organização de documentos" width="160" height="60"><rect x="2" y="8" width="48" height="40" fill="#244056"/><rect x="63" y="8" width="48" height="40" fill="#8a673b"/></svg></section>
 <section id="contact"><h2>${c.contact}</h2><a href="mailto:fixture@example.invalid">Contato por e-mail</a><BusinessMap business={location}/></section></main>
 <footer><strong>${c.brand}</strong><p>${c.closing}</p><p>${registration}</p></footer></>
}`)
  writeFileSync(join(d,'site/src/styles.css'),`body{margin:0;font:16px Arial;color:#12263a;background:#faf9f5}header,section,footer{padding:16px}nav{display:flex;gap:18px}header button{display:none}#opening{max-width:680px}footer{background:#e8e3da}@media(max-width:640px){header button{display:inline-block;margin-left:16px}nav[data-open=false]{display:none}}`)
  symlinkSync(join(root,'node_modules'),join(d,'site/node_modules'),'junction')
  options.onLine(JSON.stringify({type:'turn.completed',usage:{input_tokens:0,output_tokens:0}}))
  return {output:''}
 }})}
let state=await runBatch(root,batch,deps)
let job=state.jobs[0]
assert.equal(job.status,'awaiting-review',job.lastError)
const run=job.directory
assert.equal(simulatedCalls,1)
function recordCritique(disposition:'fix'|'ship'){
 const current=read(join(run,'factory.json')),packetId=current.qa.report.split('/')[1]
 const path=join(run,'visual-review-packets',packetId+'.json'),packet=read(path)
 const hashes=packet.captures.map(({path,sha256}:any)=>({path,sha256})),captures=hashes.map(({path}:any)=>path)
 const note='Synthetic controlled review testing current evidence only. No real visual approval is claimed.'
 const now=new Date().toISOString()
 recordReferenceCritique(run,{id:'acceptance-'+disposition,packetId,packetHash:digest(readFileSync(path)),hash:siteHash(run),
  traceHash:packet.traceHash,actor:'agent',humanApproval:'pending',reviewer:'Synthetic acceptance fixture',inspected:true,
  startedAt:now,finishedAt:now,disposition,captures:hashes,
  regions:Object.fromEntries(REVIEW_REGIONS.map(region=>[region,{status:'pass',observation:note,captures,referenceIds:packet.trace.selectedIds}])),
  decisionChecks:packet.trace.decisions.map((d:any)=>({decisionId:d.id,status:'visible',observed:note,action:note,captures})),
  directionChecks:packet.direction.composition.regions.map((_:unknown,regionIndex:number)=>({regionIndex,status:'visible',observed:note,action:note,captures})),
  preserve:[note],limitations:[note],refinementCycle:current.refinement?.attempts??0,
  findings:disposition==='fix'?[{viewport:390,location:'Opening',problem:'Controlled spacing change for fixture.',
   impact:'Verifies hash invalidation and preservation of functions.',action:'Change padding without removing any section.',targetFiles:['site/src/styles.css']}]:[]},siteHash(run))
}
const initial=siteHash(run)
recordCritique('fix')
const decision=(decision:string,hash:string)=>({job:'family',hash,decision,reviewer:'Controlled fixture',
 observations:'Validates local gates only.',factualChecked:true,privacyChecked:true,unofficialDemoChecked:true,
 findings:decision==='fix'?[{viewport:390,location:'Opening',problem:'Controlled spacing exercise.',impact:'Tests revalidation.'}]:[]})
await recordReview(batch,decision('fix',initial))
const patch=join(root,'patch');mkdirSync(join(patch,'src'),{recursive:true})
writeFileSync(join(patch,'src/styles.css'),readFileSync(join(run,'site/src/styles.css'),'utf8').replace('padding:16px','padding:20px'))
await applyCorrection(root,batch,'family',patch)
const refined=read(join(run,'factory.json')),refinedQA=read(join(run,refined.qa.report))
assert.equal(refinedQA.structuralRefinement.commercial.status,'preserved')
assert.notEqual(siteHash(run),initial)
state=await runBatch(root,batch,deps);job=state.jobs[0]
assert.equal(job.status,'awaiting-review',job.lastError)
assert.equal(simulatedCalls,1)
recordCritique('ship')
const hash=siteHash(run),current=read(join(run,'factory.json')),qa=read(join(run,current.qa.report))
const note='Synthetic approval record for contract tests only. Confers no real approval.'
const captures=qa.captures.filter((capture:any)=>capture.path.endsWith('-full.png'))
await assert.rejects(()=>recordReview(batch,decision('approve',hash)),/arte/)
recordArtReview(run,{id:'fixture-art',hash,directionHash:digest(readFileSync(join(run,'ART-DIRECTION.json'))),
 reviewer:note,inspected:true,decision:'approve',captures,
 assessment:Object.fromEntries(ART_CRITERIA.map(key=>[key,{status:'pass',evidence:note,captures:captures.map((item:any)=>item.path)}])),
 findings:[],limitations:[note]},hash)
await assert.rejects(()=>recordReview(batch,decision('approve',hash)),/profissional/)
recordLegalReview(run,{id:'fixture-legal',hash,briefHash:legalHash(read(join(run,LEGAL_FILE))),policyVersion:LEGAL_POLICY.version,
 reviewer:note,role:'responsible-professional',inspected:true,sourceCurrencyChecked:true,decision:'approve',findings:[],limitations:[note]},hash)
await recordReview(batch,decision('approve',hash))
let deploymentInvoked=false
await assert.rejects(()=>publishJob(root,batch,'family',{}, {run:async()=>{deploymentInvoked=true}}),/Autorização explícita/)
assert.equal(deploymentInvoked,false)
const delivery=await exportBatch(batch,'family'),stage=runDiagnostics(root,run)[0].stages
assert.equal(stage.commercialReview.status,'passed');assert.equal(stage.commercialExport.status,'passed')
assert.equal(stage.publicationAuthorization.status,'pending')
const archive=join(root,'factory-delivery.zip'),extracted=join(root,'extracted')
zipFolder(delivery.output,archive)
expandZip(archive,extracted)
for(const file of files(delivery.output)){
 const path=relative(delivery.output,file)
 assert.equal(digest(readFileSync(join(extracted,path))),digest(readFileSync(file)),path)
}
assert(!files(extracted).some(path=>/entrada\.json|COMMERCIAL-MATRIX|COMMERCIAL-PLAN|LEGAL-BRIEF|^qa/.test(relative(extracted,path))))

assert(!existsSync(join(extracted,'node_modules')))
assert(!existsSync(join(extracted,'static/node_modules')))
const exportedProject=join(extracted,'project')
assert(!existsSync(join(exportedProject,'node_modules')))
symlinkSync(join(project,'node_modules'),join(exportedProject,'node_modules'),'junction')
await build({root:exportedProject,configFile:false,base:'./',logLevel:'error'})
const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
const servers=[]
try{
 for(const [name,site,dist] of [['preview',join(run,'site'),'dist'],['static-export',extracted,'static'],['zip-rebuild',exportedProject,'dist']]){
  const server=await preview({root:site,configFile:false,build:{outDir:dist},preview:{host:'127.0.0.1',port:0},logLevel:'error'})
  servers.push(server)
  const page=await browser.newPage({viewport:{width:390,height:900}})
  await page.route('https://www.google.com/maps?**',route=>route.abort())
  await page.goto('http://127.0.0.1:'+(server.httpServer!.address() as {port:number}).port)
  assert.equal(await page.locator('h1').innerText(),c.offer)
  assert.equal(await page.getByRole('link',{name:c.next}).getAttribute('href'),'mailto:fixture@example.invalid')
  const widget=page.locator('[data-location-map]')
  const external=new URL((await widget.getByRole('link',{name:/Abrir no Google Maps/}).getAttribute('href'))!)
  assert.equal(external.searchParams.get('query'),raw.address)
  assert.equal(external.searchParams.get('query_place_id'),raw.placeId)
  assert.equal(await widget.locator('iframe').count(),0)
  await widget.getByRole('button',{name:'Ver prévia do mapa'}).press('Enter')
  assert.equal(new URL((await widget.locator('iframe').getAttribute('src'))!).searchParams.get('q'),raw.address)
  await widget.getByRole('button',{name:'Fechar prévia do mapa'}).press('Enter')
  assert.equal(await widget.locator('iframe').count(),0)
  const menu=page.getByRole('button',{name:'Menu'})
  await menu.press('Enter')
  assert.equal(await menu.getAttribute('aria-expanded'),'true')
  const links=await page.locator('nav a').all()
  assert.equal(links.length,3)
  for(const link of links){
   assert(await link.isVisible());const href=await link.getAttribute('href');assert.equal(await page.locator(href!).count(),1)
  }
  if(name==='zip-rebuild')await page.screenshot({path:join(root,'family-390-open-menu.png'),fullPage:true})
  await menu.press('Escape')
  assert.equal(await menu.getAttribute('aria-expanded'),'false')
  assert.equal((await page.locator('footer').innerText()).replace(/\s+/g,' ').trim(),[c.brand,c.closing,registration].join(' '))
  await page.close()
 }
}finally{await browser.close();await Promise.all(servers.map(server=>server.close()))}
const summary={root,run,archive,hash,modules,simulatedCalls,paidCalls:0,elapsedMs:Date.now()-started,
 qa:current.qa.report,refinement:refinedQA.structuralRefinement.commercial.status,stages:stage}
save(join(root,'ACCEPTANCE.json'),summary)
console.log(JSON.stringify(summary,null,2))
