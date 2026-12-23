import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,existsSync,copyFileSync,symlinkSync,cpSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {compactReferences,prepareCompactWorkspace} from './lib/compact-creation.ts'
import {join,relative} from 'node:path'
import {chromium} from 'playwright'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import BusinessMap from './fixtures/BusinessMap.tsx'
import {prepareDemoFactory} from './lib/demo-preparation.ts'
import {PRODUCT,minimumImages} from './lib/factory-product.ts'
import {factoryPrompt,read,buildFactory,siteHash,files,inspectCreationPlans,generateFactory} from './lib/factory.ts'
import {requireCommercialCoverage,validateCommercialPlan,normalizeCommercialPlan,type CommercialMatrix} from './lib/commercial-plan.ts'
import {inspectContactStructure,inspectDemoNotice,inspectProductPage,observeProductSurface} from './lib/commercial-reconciliation.ts'
import {preview} from 'vite'
import {runLite} from './lib/factory-lite.ts'
import {liteCodexOptions} from './lib/codex-usage.ts'
import {runProcess} from './lib/pilot-process.mjs'
import {runDemo} from './lib/factory-demo.ts'
import {commercialCopy,commercialFixturePlan} from './fixtures/commercial-plan-fixture.ts'
import {completeReferenceFixture} from './fixtures/reference-fixture.ts'
import {qaFactory} from './lib/factory-qa.ts'
import {prepareRefinement,applyVisualRefinement} from './lib/factory-review.ts'
import {inspectVisualAsset} from './lib/visual-assets.ts'
import {exportPreview,initBatch} from './lib/factory-batch.ts'
import {digestContent,recordDemoContentApproval,unsupportedRenderedCredentials} from './lib/demo-content.ts'
import {ART_CRITERIA,recordArtReview,normalizeArtDirection} from './lib/art-direction.ts'
import {LEGAL_FILE,LEGAL_POLICY,legalHash,recordLegalReview,type ProfessionalBrief} from './lib/legal-factory.ts'
import {recordReferenceCritique} from './lib/visual-references.ts'
import {digest,REVIEW_REGIONS,demoQualityCriteria} from './lib/visual-review-contract.ts'

const root=process.cwd(),temp=mkdtempSync(join(tmpdir(),'factory-v6-'))
const raw={title:'Advogada de teste',categoryName:'Advogada',placeId:'fixture-v6',countryCode:'BR',
 phone:'(11) 99999-0100',address:'Rua fictícia, 55, São Paulo - SP',city:'São Paulo'}
const product={version:6 as const},options={visualQualityVersion:5 as const,product}
const blocked=join(temp,'blocked')
const insufficient=await prepareDemoFactory(root,blocked,raw,{...options,assetCatalog:{version:1,candidates:[]}})
assert.equal(insufficient.status,'insufficient-input')
assert.match(insufficient.reason??'',/mídia elegível insuficiente/)
assert(!existsSync(join(blocked,'site')))
assert.throws(()=>minimumImages({version:6,mediaException:{businessId:'outro',role:'factory-owner',
 approvedBy:'Fixture',reason:'Cenário de teste',minimumImages:0}},raw.placeId),/exceção/)

const fixtureTargets=['organizing-notes.jpg','architectural-light.jpg','window-light.jpg']
const assets=read(join(root,'visual-assets/catalog.json')).candidates.filter((asset:{target:string})=>fixtureTargets.includes(asset.target))
const run=join(temp,'clients','fixture','runs','product')
const confirmed={source:'Synthetic acceptance test data',status:'confirmed' as const,
 confirmedBy:'Fixture',confirmedAt:'2026-11-23',confirmationRole:'responsible-professional' as const}
const positioning='Posicionamento profissional da fixture',registration='Identificador profissional de fixture'
const profile:ProfessionalBrief={version:1,businessId:raw.placeId,fields:Object.fromEntries(Object.entries({
 professionalName:raw.title,region:'São Paulo',audience:'Informações jurídicas',bio:'Apresentação de fixture',
 registration,positioning,visualPreferences:'Tipografia simples',primaryAction:'WhatsApp',contact:'Canal profissional',attendance:'Jornada de fixture',
}).map(([key,value])=>[key,{...confirmed,value}])),areas:[{...confirmed,key:'familia',value:'atuacao'}],
 services:[{...confirmed,value:'atuacao'}],credentials:[],media:[]}
assert.equal((await prepareDemoFactory(root,run,raw,{...options,professionalBrief:profile,
 visualQualityVersion:3,performance:{version:1,rates:[]},visualAssets:{version:1,assets}})).status,'ready-for-demo-generation')
const matrix:CommercialMatrix=read(join(run,'COMMERCIAL-MATRIX.json')),context=read(join(run,'VISUAL-CONTEXT.json'))
const photos=assets.map((asset:any)=>({...asset,sha256:inspectVisualAsset(root,asset).sha256}))
const wa='https://wa.me/5511999990100'
assert.equal(matrix.principalAction,wa)
assert.equal(context.contacts.verification,'candidate')
assert.equal(context.contacts.provenance,'scraper-phone')
assert.deepEqual(unsupportedRenderedCredentials('OAB/SP nº 123.456',[]),['OAB/SP nº 123.456'])
assert.deepEqual(unsupportedRenderedCredentials('OAB/SP nº 123.456',['OAB-SP 123456']),[])
assert.deepEqual(unsupportedRenderedCredentials('OAB/SP 123.456',['OAB-SP 1234567']),['OAB/SP 123.456'])
assert.match(factoryPrompt(run),/CONTRATO DE PRODUTO V6/)
assert.match(factoryPrompt(run),/objetivo comercial, pergunta do visitante, informação nova/)
assert.match(factoryPrompt(run),/Use serviços e áreas confirmados/)
assert.match(factoryPrompt(run),/DIREÇÃO VISUAL PERSONALIZADA/)
assert.match(factoryPrompt(run),/scaffold protegido já exibe/)
assert.equal(context.visualContext.directionContext.positioning,positioning)
assert.doesNotMatch(factoryPrompt(run),/Descrições exemplificativas são temas/)
assert.doesNotMatch(factoryPrompt(run),/Telefone com tel:|A prévia oficial abre sob demanda|sem ordem ou número obrigatório de seções/)
const stagedPhoto=join(run,'site/public/assets',assets[0].target)
const stagedBytes=readFileSync(stagedPhoto)
let attempted=0
try{
 writeFileSync(stagedPhoto,'interferência sintética')
 await assert.rejects(()=>runDemo(root,run,undefined,{authorizeAI:true},{generate:async()=>{attempted++}}),/mídia licenciada alterada/)
 assert.equal(attempted,0)
 assert.equal(Object.keys(read(join(run,'factory.json')).demo.calls??{}).length,0)
}finally{writeFileSync(stagedPhoto,stagedBytes)}
const mapData=read(join(run,'site/src/business-location.json'))
assert.equal(mapData.automatic,true)
assert.match(renderToStaticMarkup(createElement(BusinessMap,{business:mapData})),/<iframe[^>]+loading="eager"/)
assert.doesNotMatch(renderToStaticMarkup(createElement(BusinessMap,{business:{}})),/<iframe/)

const plan=commercialFixturePlan(matrix,false,{...commercialCopy,brand:raw.title,next:'WhatsApp'})
plan.substantive={}
for(const role of PRODUCT.roles){
 const region={...plan.regions[0],id:role,selector:'#'+role,secondary:[],data:[]}
 plan.regions.push(region)
 plan.substantive[role]=role
}
for(const [role,target] of Object.entries(PRODUCT.bindings)){
 const binding=plan.coverage.find(item=>item.role===role)!
 plan.regions.find(region=>region.id===target)!.primary=binding.role
 binding.region=target
 binding.excerpt=target
}
plan.regions.find(region=>region.id==='abordagem')!.secondary.push('differentiation')
plan.regions.find(region=>region.id==='footer')!.secondary.push('credibility')
plan.coverage.push({role:'differentiation',region:'abordagem',excerpt:positioning},{role:'credibility',region:'footer',excerpt:registration})
plan.regions=plan.regions.filter(region=>region.id!=='middle')
plan.navbar.destinations=PRODUCT.roles.slice(0,4).map(role=>({region:role,label:role}))
assert.equal(validateCommercialPlan(matrix,plan),plan)
assert.throws(()=>validateCommercialPlan(matrix,{...plan,substantive:{...plan.substantive,faq:'atuacao'}}),/seis regiões/)
assert.match(factoryPrompt(run),/4 destinos substantivos distintos/)
assert.match(factoryPrompt(run),/CHECKPOINT OBRIGATÓRIO/)
const artFixture=read(join(root,'scripts/fixtures/art-direction.json'))
const promptLimited=join(temp,'clients','fixture','runs','prompt-budget')
cpSync(run,promptLimited,{recursive:true})
const oldPromptLimit=process.env.FACTORY_MAX_CREATION_PROMPT_BYTES
try{
 process.env.FACTORY_MAX_CREATION_PROMPT_BYTES='1'
 await assert.rejects(()=>generateFactory(root,promptLimited,{check:()=>{throw Error('CLI indevida')}}),/Prompt excede/)
 assert.equal(read(join(promptLimited,'factory.json')).generation.status,'not-started')
}finally{
 if(oldPromptLimit===undefined)delete process.env.FACTORY_MAX_CREATION_PROMPT_BYTES
 else process.env.FACTORY_MAX_CREATION_PROMPT_BYTES=oldPromptLimit
}
for(const mode of ['early','valid','modified'] as const){
 const checkpointRun=join(temp,'clients','fixture','runs','checkpoint-'+mode)
 cpSync(run,checkpointRun,{recursive:true})
 const result=generateFactory(root,checkpointRun,{prepareVisuals:async()=>[],check:async()=>({command:['fake'],version:'fixture'}),
   run:async(_binary:unknown,args:string[],call:{cwd:string;stdin:string;onLine:(line:string)=>unknown})=>{
     assert(args.includes('--skip-git-repo-check'))
     assert(!args.includes('--ignore-user-config'))
     assert.equal(args[args.indexOf('--sandbox')+1],'workspace-write')
     assert.equal(args[args.indexOf('--cd')+1],call.cwd)
     assert.notEqual(call.cwd,checkpointRun)
     assert(!existsSync(join(call.cwd,'entrada.json')))
     assert(!existsSync(join(call.cwd,'CREATION-CONTEXT.json')))
     assert(!existsSync(join(call.cwd,'AGENTS.md')))
     assert(existsSync(join(call.cwd,'CHECK-PLANS.cjs')))
     const writePlan=(name:string,value:unknown)=>writeFileSync(join(call.cwd,name),JSON.stringify(value))
     writePlan('COMMERCIAL-PLAN.json',plan);writePlan('ART-DIRECTION.json',artFixture)
     if(mode==='early')writeFileSync(join(call.cwd,'site/src/styles.css'),'/* tentativa antecipada da fixture */')
     const accepted=call.onLine(JSON.stringify({type:'item.completed',item:{type:'file_change'}}))
     if(mode==='early'){assert.equal(accepted,false);return}
     assert.notEqual(accepted,false)
     if(mode==='valid'){
       const checked=spawnSync(process.execPath,['CHECK-PLANS.cjs'],{cwd:call.cwd,encoding:'utf8'})
       assert.equal(checked.status,0,checked.stderr)
       assert.equal(JSON.parse(checked.stdout).status,'PASS')
       writeFileSync(join(call.cwd,'outside-output.md'),'não importar')
     }
     if(mode==='modified')writePlan('ART-DIRECTION.json',{...artFixture,version:2})
     else writeFileSync(join(call.cwd,'site/src/styles.css'),'/* alteração posterior ao checkpoint da fixture */')
   }})
 if(mode==='early')await assert.rejects(result,/Implementação iniciada antes do checkpoint/)
 else if(mode==='modified')await assert.rejects(result,/Checkpoint de planejamento ausente ou alterado/)
 else {
   await result
   assert(existsSync(join(checkpointRun,'site/src/styles.css')))
   assert(!existsSync(join(checkpointRun,'outside-output.md')))
   assert.match(read(join(checkpointRun,'factory.json')).generation.planCheckpoint.hash,/^[a-f0-9]{64}$/)
 }
}
const benchmarkPath=join(root,'benchmark-pilot.json')
if(existsSync(benchmarkPath)){
 const fixtures=read(benchmarkPath).clients
 const compactPrompts:string[]=[]
 assert.equal(fixtures.length,3)
 for(const entry of fixtures){
   const original=join(root,entry.artifacts.directory)
   if(!existsSync(original)){
     console.log('compact-creation: evidência histórica indisponível para '+entry.client)
     continue
   }
   const issues=inspectCreationPlans(original).join('\n')
   const before=readFileSync(join(original,'creation-prompt.md'))
   const prompt=factoryPrompt(original)
   compactPrompts.push(prompt)
   assert.match(prompt,/node CHECK-PLANS.cjs/)
   assert(!prompt.includes(original.replaceAll('\\','/')))
   const state=read(join(original,'factory.json'))
   const refs=compactReferences(state.referenceRepository,read(join(original,'REFERENCE-PACKET.json')))
   const workspace=prepareCompactWorkspace(original,state,files,refs)
   try{
     for(const name of ['COMMERCIAL-MATRIX.json','VISUAL-ASSETS.json','site/src/BusinessMap.tsx','site/src/business-location.json','site/src/WhatsAppIcon.tsx'])
       assert.deepEqual(readFileSync(join(workspace.directory,name)),readFileSync(join(original,name)))
     for(const ref of refs)for(const capture of ref.captures)
       assert.equal(createHash('sha256').update(readFileSync(join(workspace.directory,capture.path))).digest('hex'),capture.sha256)
     for(const missing of ['entrada.json','CREATION-CONTEXT.json','REFERENCE-PACKET.json','COMMERCIAL-PLAN.json','.git','AGENTS.md'])
       assert(!existsSync(join(workspace.directory,missing)))
     const inputNames=['CREATION-CONTEXT.json','COMMERCIAL-MATRIX.json','REFERENCE-PACKET.json','VISUAL-ASSETS.json']
     const oldContext=inputNames.reduce((total,file)=>total+readFileSync(join(original,file)).length,before.length)
     console.log('compact-creation',entry.client,JSON.stringify({oldPrompt:before.length,prompt:Buffer.byteLength(prompt),oldContext,...workspace.sizes()}))
     writeFileSync(join(workspace.directory,'COMMERCIAL-MATRIX.json'),'{}')
     assert.throws(()=>workspace.importOutputs(),/Insumo protegido/)
   }finally{workspace.dispose()}
   assert.deepEqual(readFileSync(join(original,'creation-prompt.md')),before)
   const matrix=read(join(original,'COMMERCIAL-MATRIX.json'))
   const originalPlan=read(join(original,'COMMERCIAL-PLAN.json'))
   const originalArt=read(join(original,'ART-DIRECTION.json'))
   assert.doesNotThrow(()=>inspectCreationPlans(original,{version:1,regions:[null],coverage:[null],omissions:[null],navbar:{destinations:[null]}}))
   if(entry.client==='josue-louzeiro'){
     assert.match(issues,/função sem decisão: differentiation/)
     assert.match(issues,/opening.identity/)
     assert.equal(normalizeCommercialPlan(matrix,originalPlan).omissions.find(o=>o.role==='differentiation')?.reason,
        matrix.functions.find((r:any)=>r.role==='differentiation').omissionReason)
   }else{
     assert.match(issues,/4 destinos substantivos/)
     assert.match(issues,/composition.readingOrder/)
     const normalized=normalizeArtDirection(originalArt)
     assert.equal(normalized.composition.readingOrder,originalArt.composition.readingOrder.join(' → '))
     const mismatch=structuredClone(originalArt)
     mismatch.composition.readingOrder.reverse()
     assert.equal(normalizeArtDirection(mismatch),mismatch)
   }
 }
 if(compactPrompts.length){
   const stable=compactPrompts[0].split('PLANEJAMENTO COMERCIAL V1')[0]
   assert(compactPrompts.every(prompt=>prompt.startsWith(stable)))
   console.log('compact-creation stable prefix bytes',Buffer.byteLength(stable))
 }
}
writeFileSync(join(run,'COMMERCIAL-PLAN.json'),JSON.stringify(plan))
assert.throws(()=>requireCommercialCoverage(run,'old-hash'),/pendente/)
mkdirSync(join(run,'qa/fixture'),{recursive:true})
const gateReport={hash:'fixture-hash',result:'PASS',commercial:{status:'passed',matrixHash:read(join(run,'factory.json')).commercialMatrixHash},
 views:[1440,768,390].map(width=>({width,commercial:{status:'passed'},product:{status:'passed'}}))}
const gatePath='qa/fixture/report.json'
writeFileSync(join(run,gatePath),JSON.stringify(gateReport))
assert.throws(()=>requireCommercialCoverage(run,'fixture-hash',gatePath),/Entrega comercial V6/)
writeFileSync(join(run,gatePath),JSON.stringify({...gateReport,productVersion:6}))
assert.doesNotThrow(()=>requireCommercialCoverage(run,'fixture-hash',gatePath))
const entry=join(temp,'input.json')
writeFileSync(entry,JSON.stringify(raw))
const batch=initBatch(temp,{id:'v6-fixture',productVersion:6,jobs:[{id:'adopted',input:entry,client:'fixture',run:'product'}]})
assert.equal(read(join(batch,'batch.json')).jobs[0].directory,run)
assert.equal(read(join(batch,'batch.json')).jobs[0].productVersion,6)

const actions=(slot:string,href=wa)=>`<a data-product-wa="${slot}" href="${href}"><svg data-whatsapp-icon width="16" height="16"></svg>WhatsApp</a>`
const proposalText='Conteúdo sustentado para a região de atuacao, com informações comerciais suficientes para a fixture.'
const content=PRODUCT.roles.map((role,i)=>`<section id="${role}" data-product-region="${role}"><h2>${role}</h2>
 ${role==='atuacao'?'<span data-product-proposal>Proposta demonstrativa</span>':''}
 ${role==='institucional'?`<p>${raw.title}</p>`:''}
 ${role==='faq'?['Quais dados ajudam no contato?','Como formular uma pergunta inicial?','Quando separar os documentos?','Como usar o canal profissional?'].map((question,j)=>
  `<details><summary>${question}</summary><p>Resposta independente de fixture número ${j+1}, para verificar a interação acessível.</p></details>`).join(''):
  `<p>Conteúdo sustentado para a região de ${role}, com informações comerciais suficientes para a fixture.</p>
   ${photos[i]?`<figure><img src="/assets/${photos[i].target}" alt="Ilustração"><figcaption>Imagem ilustrativa</figcaption></figure>`:''}
   ${i===2?`<p>${positioning}</p>${actions('contextual')}`:''}`}</section>`).join('')
const markup=`<!doctype html><meta charset="utf-8"><style>img{width:180px;height:100px}[data-product-wa="flutuante"]{position:fixed;right:24px;bottom:24px}</style>
 <header><strong>${raw.title}</strong><nav>${plan.navbar.destinations.map(d=>`<a href="#${d.region}">${d.label}</a>`).join('')}</nav>${actions('navbar')}</header>
 <main><section id="opening"><h1>${plan.opening.offer}</h1><p data-product-segment>Advocacia</p><p>${plan.opening.identity}</p><p>${plan.opening.audience}</p><p>${plan.opening.need}</p>${actions('hero')}</section>${content}
 <section id="final">${actions('final')}</section></main>
 <footer><p>${raw.title}</p><p>${plan.footer.closing}</p><p>${registration}</p><nav><a href="#atuacao">Atuação</a><a href="#jornada">Jornada</a></nav>
 <address>${raw.address}</address>${actions('footer')}</footer>${actions('flutuante')}`
const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
try{
 const page=await browser.newPage({viewport:{width:390,height:900}})
 await page.route('http://v6.fixture/**',route=>{
  const pathname=new URL(route.request().url()).pathname
  const photo=photos.find((asset:any)=>pathname==='/assets/'+asset.target)
  return photo?route.fulfill({contentType:'image/jpeg',body:readFileSync(join(root,photo.file))}):route.fulfill({contentType:'text/html',body:markup})
 })
 await page.goto('http://v6.fixture/')
 const unconfirmed={...matrix,functions:matrix.functions.map(row=>row.role==='service'?{...row,evidence:[]}:row)}
 const inspect=()=>inspectProductPage(page,unconfirmed,plan,{photos,minimumImages:3,address:raw.address,
  proposedTexts:[proposalText]})
 const valid=await inspect()
 assert.deepEqual(valid.errors,[])
 assert.equal(valid.photos,3)
 const variants=[
  {selector:'[data-product-region]',keep:2,expected:'região substantiva independente'},
  {selector:'figure',keep:1,expected:'mídia'},
  {selector:'[data-product-wa]',keep:0,expected:'WhatsApp navbar'},
  {selector:'footer > :not(:first-child)',keep:0,expected:'footer'},
  {selector:'details',keep:2,expected:'mínimo de perguntas'},
 ]
 for(const {selector,keep,expected} of variants){
  await page.evaluate(({selector,keep})=>[...document.querySelectorAll(selector)].slice(keep).forEach(node=>node.remove()),{selector,keep})
  assert((await inspect()).errors.some(error=>error.toLowerCase().includes(expected.toLowerCase())),expected)
  await page.reload()
 }
 const noticeOptions={photos,minimumImages:3,address:raw.address,proposedTexts:[proposalText],singleDemoNotice:true}
 await page.locator('body').evaluate(body=>body.insertAdjacentHTML('afterbegin','<aside data-product-demo-notice>Demonstração não oficial</aside>'))
 assert.deepEqual((await inspectProductPage(page,unconfirmed,plan,noticeOptions)).errors,[])
 await page.locator('header').evaluate(header=>header.insertAdjacentHTML('beforebegin','<div id="second-demo">Demonstração não publicada</div>'))
 assert((await inspectProductPage(page,unconfirmed,plan,noticeOptions)).errors.some(error=>error.includes('único aviso')))
 await page.locator('#second-demo').evaluate(element=>element.remove())
 const image=page.locator('figure img').last(),original=await image.getAttribute('src')
 await image.evaluate((img,src)=>img.setAttribute('src',src!),await page.locator('figure img').first().getAttribute('src'))
 await image.evaluate(img=>(img as HTMLImageElement).decode())
 assert((await inspect()).errors.some(error=>error.includes('mídia')))
 await image.evaluate((img,src)=>img.setAttribute('src',src!),original)
 await image.evaluate(img=>(img as HTMLImageElement).decode())
 const offer='Direito de Família'
 const offerOptions={photos,minimumImages:3,address:raw.address,proposedTexts:[proposalText,offer],proposedOffers:[offer]}
 assert((await inspectProductPage(page,unconfirmed,plan,offerOptions)).errors.some(error=>error.includes('bloco identificado')))
 await page.locator('[data-product-proposal]').evaluate((element,label)=>{
  const wrapper=document.createElement('div')
  wrapper.setAttribute('data-product-proposal','')
  element.removeAttribute('data-product-proposal')
  element.before(wrapper)
  wrapper.append(element)
  const heading=document.createElement('h3')
  heading.textContent=label
  wrapper.append(heading)
 },offer)
 assert.deepEqual((await inspectProductPage(page,unconfirmed,plan,offerOptions)).errors,[])
 assert.deepEqual((await inspectProductPage(page,matrix,plan,offerOptions)).errors,[])
 await page.getByText(offer,{exact:true}).evaluate(element=>element.remove())
 assert((await inspectProductPage(page,matrix,plan,offerOptions)).errors.some(error=>error.includes('bloco identificado')))
 await page.locator('[data-product-wa="navbar"]').evaluate(element=>element.setAttribute('href','tel:+551139990100'))
 await page.locator('[data-product-region="jornada"]').evaluate(element=>element.setAttribute('hidden',''))
 await page.locator('details').last().evaluate(element=>element.remove())
 await page.locator('figure').last().evaluate(element=>element.remove())
 await page.locator('[data-product-proposal]').evaluate(element=>element.remove())
 const invalid=await inspect()
 for(const requirement of ['tel:','WhatsApp navbar','jornada','perguntas','mídia','bloco de ofertas proposto'])
  assert(invalid.errors.some(error=>error.includes(requirement)),requirement)
 const notice='<aside data-product-demo-notice>Demonstração não oficial</aside>'
 const disclosures='<p>Proposta demonstrativa</p><p>Imagem ilustrativa</p><p>Validação pendente</p>'
 for(const [html,expected] of [[notice,true],['',false],[notice+'<p>Demonstração privada.</p>',false],
  [notice.replace('<aside','<aside hidden'),false],['<div id="root">'+notice+'</div>',false]] as const){
  await page.setContent(html+disclosures)
  assert.equal(!(await inspectDemoNotice(page,true)).length,expected)
  assert.equal(await page.getByText('Proposta demonstrativa').count(),1)
  assert.equal(await page.getByText('Imagem ilustrativa').count(),1)
  assert.equal(await page.getByText('Validação pendente').count(),1)
 }
 const widget='<div data-location-map data-map-mode="automatic"><address>Endereço fixture</address><iframe title="Mapa"></iframe></div>'
 const contact='<main><section data-product-region="faq"></section><section data-product-contact><h2>Contato</h2><p>Atendimento</p><a data-product-wa="final" href="#map">WhatsApp</a>'+widget+'</section></main>'
 const layout='<style>iframe{display:block;box-sizing:border-box;width:100%;height:240px} [data-product-wa="flutuante"]{position:fixed}</style>'+contact+
  '<footer>Rodapé</footer><a data-product-wa="flutuante" href="#map">WhatsApp</a>'
 for(const width of [1440,768,390]){
  await page.setViewportSize({width,height:900})
  await page.setContent(layout)
  assert.deepEqual(await inspectContactStructure(page,'Endereço fixture'),[])
  await page.setContent(layout.replace('<a data-product-wa="flutuante" href="#map">WhatsApp</a>','<div style="position:fixed;bottom:10px"><button disabled data-product-wa="flutuante">WhatsApp pendente</button></div>'))
  assert.deepEqual(await inspectContactStructure(page,'Endereço fixture'),[])
 }
 for(const [html,error] of [
  [layout.replace(widget,'').replace('</footer>',widget+'</footer>'),'mapa:'],
  [layout.replace(widget,'')+widget,'mapa:'],
  [layout+'<section>Conteúdo posterior</section>','footer:'],
  [layout.replace('position:fixed','position:static'),'footer:'],
  [layout.replace('position:fixed','position:fixed;display:none'),'footer:'],
  [layout.replace('<a data-product-wa="flutuante" href="#map">WhatsApp</a>','<div style="position:fixed"><button data-product-wa="flutuante">WhatsApp</button><p>Conteúdo indevido</p></div>'),'footer:'],
  [layout.replace('width:100%','width:120px'),'mapa:'],
  [layout.replace('data-map-mode="automatic"','data-map-mode="on-demand"'),'mapa:'],
 ]){
  await page.setContent(html)
  assert((await inspectContactStructure(page,'Endereço fixture')).some(finding=>finding.startsWith(error)),error)
 }
}finally{await browser.close()}

const manifestPath=join(run,'factory.json'),manifest=read(manifestPath)
manifest.factoryRoot=temp
writeFileSync(manifestPath,JSON.stringify(manifest))
copyFileSync('scripts/fixtures/art-direction.json',join(run,'ART-DIRECTION.json'))
completeReferenceFixture(run)
writeFileSync(join(run,'CONTENT-REGISTER.json'),JSON.stringify({version:1,items:[
 {id:'service-proposal',role:'explanation',text:proposalText,status:'proposed',requiresClientApproval:true},
]}))
symlinkSync(join(root,'node_modules'),join(run,'site/node_modules'),'junction')
const start=markup.indexOf('<header>'),[header,bodyAndFooter]=markup.slice(start).split('<main>')
const [body,footer]=bodyAndFooter.split('</main>')
const [bodyHtml,finalHtml]=body.replaceAll('src="/assets/','src="./assets/').split('<section id="final">')
const app=`import BusinessMap from './BusinessMap'
import location from './business-location.json'
import './styles.css'
export default function App(){return <>
 <div dangerouslySetInnerHTML={{__html:${JSON.stringify(header)}}}/>
 <main><div dangerouslySetInnerHTML={{__html:${JSON.stringify(bodyHtml)}}}/>
 <section id="contact"><h2>Contato profissional</h2><a href="${wa}">Canal profissional</a><BusinessMap business={location}/></section>
 <div dangerouslySetInnerHTML={{__html:${JSON.stringify('<section id="final">'+finalHtml)}}}/></main><div dangerouslySetInnerHTML={{__html:${JSON.stringify(footer)}}}/>
</>}`
const appPath=join(run,'site/src/App.tsx')
writeFileSync(appPath,app.replace('data-product-wa=\\"navbar\\"','data-product-wa=\\"navbar-missing\\"'))
writeFileSync(join(run,'site/src/styles.css'),`body { margin:0; color:#172525; background:#fff; font:16px Arial,sans-serif }
header,main,footer { padding:12px } nav {display:flex;flex-wrap:wrap;gap:12px}
section {padding:16px 0} img{width:180px;height:100px;object-fit:cover} [data-product-wa="flutuante"]{position:fixed;right:16px;bottom:16px;background:white}`)
const tile=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64')
const mockMap:NonNullable<Parameters<typeof qaFactory>[2]>=async page=>{
 await page.route('https://www.google.com/maps/vt?**',route=>route.fulfill({contentType:'image/png',body:tile}))
 await page.route('https://www.google.com/maps?**',route=>route.fulfill({contentType:'text/html',body:
  '<img width=90 height=70 src="https://www.google.com/maps/vt?a=1"><img width=90 height=70 src="https://www.google.com/maps/vt?a=2">'}))
}
const lite=join(temp,'clients','fixture','runs','lite')
assert.throws(()=>liteCodexOptions({}),/FACTORY_CODEX_MODEL/)
assert.throws(()=>liteCodexOptions({FACTORY_CODEX_MODEL:'fixture',FACTORY_CODEX_REASONING_EFFORT:'bad'}),/FACTORY_CODEX_REASONING_EFFORT/)
const priorModel=process.env.FACTORY_CODEX_MODEL,priorEffort=process.env.FACTORY_CODEX_REASONING_EFFORT
process.env.FACTORY_CODEX_MODEL='fixture-terra'
process.env.FACTORY_CODEX_REASONING_EFFORT='low'
const liteOptions:NonNullable<Parameters<typeof runLite>[3]>={...options,professionalBrief:profile,visualAssets:{version:1,assets},performance:{version:1,rates:[]}}
assert.equal((await runLite(root,lite,raw,liteOptions)).status,'prepared')
const litePrompt=factoryPrompt(lite)
assert(!litePrompt.includes('COMMERCIAL-PLAN.json')&&!litePrompt.includes('CREATION-CONTEXT.json'))
assert(Buffer.byteLength(litePrompt)<12000)
assert.equal(litePrompt.split(wa).length,2)
const protectedMap=readFileSync(join(lite,'site/src/BusinessMap.tsx'))
// The mobile control is injected into the fixture navbar and toggles its real link group.
const menuHeader=header.replace('<strong>'+raw.title+'</strong><nav>',`<nav data-product-navbar><strong>${raw.title}</strong><button aria-controls="lite-links" aria-expanded="false" type="button">Menu</button><div id="lite-links">`)
 .replace('</nav>','</div>').replace('</header>','</nav></header>')
const legacyDirectApp=app.replace(JSON.stringify(header),JSON.stringify(menuHeader))
 .replace('id=\\"opening\\"','id=\\"opening\\" data-product-hero')
 .replace('<section id="contact"><h2>Contato profissional</h2><a href="'+wa+'">Canal profissional</a>',
  '<section id="contact" data-product-contact><h2>Contato profissional</h2><p>Apresente sua dúvida inicial.</p><div dangerouslySetInnerHTML={{__html:'+JSON.stringify(finalHtml.replace('</section>',''))+'}}/>')
 .replace('<div dangerouslySetInnerHTML={{__html:'+JSON.stringify('<section id="final">'+finalHtml)+'}}/>','')
 .replace(proposalText,'<span data-product-proposed>'+proposalText+'</span>')
 .replace('import BusinessMap', "import {useEffect} from 'react'\nimport BusinessMap")
 .replace('function App(){return',`function App(){useEffect(()=>{const menu=document.querySelector('button[aria-controls="lite-links"]')!;const toggle=()=>menu.setAttribute('aria-expanded',menu.getAttribute('aria-expanded')==='true'?'false':'true');const escape=(event:Event)=>{if((event as KeyboardEvent).key==='Escape')menu.setAttribute('aria-expanded','false')};menu.addEventListener('click',toggle);menu.addEventListener('keydown',escape);return ()=>{menu.removeEventListener('click',toggle);menu.removeEventListener('keydown',escape)}},[]);return`)
// Candidate destination is active for the demonstrative contact policy.
const directApp=legacyDirectApp
let liteCalls=0
const directCss=readFileSync(join(run,'site/src/styles.css'),'utf8')+`
nav[data-product-navbar] { align-items:center }
#lite-links { display:flex; flex-wrap:wrap; gap:12px }
@media(max-width:480px){[aria-controls="lite-links"][aria-expanded="false"] + #lite-links { display:none }}
`
const liteResponse=JSON.stringify({appTsx:directApp,stylesCss:directCss})
const liteDependencies={
 generation:{check:async()=>({command:['fake'],version:'fixture',billingMode:'chatgpt-plan-or-credits'}),
  prepareVisuals:async(cwd:string)=>[join(cwd,'fixture.png')],
  run:async(_command:string,args:string[],call:{cwd:string;stdin:string;timeoutMs:number;log:string;env:NodeJS.ProcessEnv})=>{
   liteCalls++
   assert.equal(args[args.indexOf('--cd')+1],call.cwd)
   assert(args.includes('--skip-git-repo-check'))
   assert.equal(args[args.indexOf('--sandbox')+1],'read-only')
   assert.equal(args[0],'exec')
   assert(args.includes('--json'))
   assert.equal(call.env.CODEX_HOME,process.env.CODEX_HOME)
   assert.equal(call.env.CODEX_API_KEY,undefined)
   assert.equal(call.env.OPENAI_API_KEY,undefined)
   assert.equal(args[args.indexOf('--image')+1],join(call.cwd,'fixture.png'))
   assert.deepEqual(read(args[args.indexOf('--output-schema')+1]),{
    type:'object',properties:{appTsx:{type:'string'},stylesCss:{type:'string'}},
    required:['appTsx','stylesCss'],additionalProperties:false,
   })
   assert(args.includes('--ignore-user-config'))
   assert.equal(args[args.indexOf('--model')+1],'fixture-terra')
   assert.equal(args[args.indexOf('-c')+1],'model_reasoning_effort="low"')
   assert.deepEqual(args.flatMap((arg,index)=>arg==='--disable'?[args[index+1]]:[]),['plugins','remote_plugin','apps','multi_agent'])
   assert(!args.some(arg=>arg==='--ignore-rules'||arg==='danger-full-access'||arg.includes('bypass')||arg==='--ask-for-approval'))
   assert.equal(call.timeoutMs,180_000)
   assert.deepEqual(read(join(lite,'factory.json')).generation.executor,{timeoutMs:180_000,model:'fixture-terra',reasoningEffort:'low'})
   assert(!existsSync(join(call.cwd,'site/src/App.tsx')))
   assert(!existsSync(join(call.cwd,'site/src/styles.css')))
   assert.equal(call.stdin,litePrompt)
   for(const absent of ['COMMERCIAL-MATRIX.json','CHECK-PLANS.cjs','entrada.json','CREATION-CONTEXT.json'])
    assert(!existsSync(join(call.cwd,absent)))
   assert.equal(args[args.indexOf('--output-last-message')+1],join(lite,'creation-result.json'))
   writeFileSync(args[args.indexOf('--output-last-message')+1],liteResponse)
   writeFileSync(join(call.cwd,'site/src/unrequested.ts'),'not imported')
   return runProcess(process.execPath,['-e','console.log(JSON.stringify({type:"turn.completed",usage:{input_tokens:100,cached_input_tokens:70,output_tokens:50}}))'],call)
  }},
 install:async(directory:string)=>{symlinkSync(join(root,'node_modules'),join(directory,'site/node_modules'),'junction')},
 qa:(directory:string,label?:string)=>qaFactory(directory,label,mockMap),
}
const priorCodexKey=process.env.CODEX_API_KEY
process.env.CODEX_API_KEY='fixture-key-not-for-executor'
const liteResult=await runLite(root,lite,undefined,{authorizeAI:true,draftZip:true},liteDependencies).finally(()=>{
 if(priorCodexKey===undefined)delete process.env.CODEX_API_KEY
 else process.env.CODEX_API_KEY=priorCodexKey
})
const liteState=read(join(lite,'factory.json'))
assert.equal(liteState.generation.status,'completed')
assert.deepEqual(liteState.generation.response,{bytes:Buffer.byteLength(liteResponse),parsing:'valid'})
assert.equal(liteState.generation.usage.cached_input_tokens,70)
assert.equal(liteState.build.result,'PASS')
assert.equal(liteState.qa.status,'PASS')
assert.equal(readFileSync(join(lite,'creation-result.json'),'utf8'),liteResponse)
const liteTrace=readFileSync(join(lite,'PERFORMANCE-TRACE.jsonl'),'utf8').trim().split('\n').map(line=>JSON.parse(line))
assert(liteTrace.some(event=>event.stage==='generation'&&event.executor?.reasoningEffort==='low'&&event.executor.timeoutMs===180_000))
assert.equal(readFileSync(join(lite,'site/src/App.tsx'),'utf8'),directApp)
assert.equal(readFileSync(join(lite,'site/src/styles.css'),'utf8'),directCss)
assert.deepEqual(readFileSync(join(lite,'site/src/BusinessMap.tsx')),protectedMap)
assert(!existsSync(join(lite,'site/src/unrequested.ts')))
assert.equal(liteCalls,1)
assert('qa' in liteResult&&liteResult.qa)
const liteReport=read(join(lite,liteResult.qa))
assert.equal(liteResult.status,'awaiting-human-review',JSON.stringify(liteReport.productFindings))
assert.equal(liteReport.commercial.status,'pending')
assert(liteReport.contentEvidence.items.some((item:any)=>item.text===proposalText&&item.requiresClientApproval))
assert.equal(liteReport.views.length,3)
assert(liteReport.views.every((view:any)=>view.product.status==='passed'))
assert('draft' in liteResult&&liteResult.draft&&existsSync(join(lite,liteResult.draft.archive.path)))
assert.equal(liteResult.publication,'blocked')
assert.throws(()=>exportPreview({directory:lite,validatedHash:siteHash(lite)}),/aprovação do conteúdo Lite pendente/)
writeFileSync(join(lite,'site/src/App.tsx'),directApp.replace(/data-product-region=\\"jornada\\"/,''))
const liteFailure=await runLite(root,lite,undefined,{},liteDependencies)
assert.equal(liteFailure.status,'qa-failed')
assert('findings' in liteFailure&&liteFailure.findings.some((finding:any)=>finding.region.endsWith('jornada')))
assert.equal(liteCalls,1)
for(const [minutes,cap] of [[5,undefined],[10,undefined],[5,120_000]] as const){
 const target=join(temp,'clients','fixture','runs',`lite-timeout-${minutes}-${cap??'default'}`)
 await assert.rejects(()=>runLite(root,target,raw,{...liteOptions,minutes,authorizeAI:true,
  agentBudget:cap===undefined?undefined:{timeoutMs:cap}},{
  generation:{...liteDependencies.generation,run:async(_command:string,args:string[],call:{cwd:string;timeoutMs:number})=>{
   assert.equal(call.timeoutMs,cap??minutes*60_000)
   assert.equal(read(join(target,'factory.json')).generation.executor.timeoutMs,call.timeoutMs)
   writeFileSync(args[args.indexOf('--output-last-message')+1],liteResponse)
   return runProcess(process.execPath,['-e','setInterval(()=>{},1000)'],{...call,timeoutMs:100})
  }},
 }),/limite de tempo/)
 assert.equal(read(join(target,'factory.json')).generation.status,'interrupted-or-failed')
 assert(!existsSync(join(target,'site/src/App.tsx')))
 assert(!existsSync(join(target,'site/src/styles.css')))
 assert.equal(readFileSync(join(target,'creation-result.json'),'utf8'),liteResponse)
}
const invalidLiteCases=[
 ['truncated','{"appTsx":"abc","stylesCss":','invalid-json',/JSON inválida/],
 ['invalid','plain text','invalid-json',/JSON inválida/],
 ['missing',JSON.stringify({appTsx:directApp}),'invalid-output',/somente appTsx/],
 ['additional',JSON.stringify({appTsx:directApp,stylesCss:directCss,path:'outside.ts'}),'invalid-output',/somente appTsx/],
 ['empty',JSON.stringify({appTsx:directApp,stylesCss:' '}),'invalid-output',/somente appTsx/],
 ['invalid-app',JSON.stringify({appTsx:'export default function App(){',stylesCss:directCss}),'invalid-output',/App.tsx inválido/],
 ['invalid-css',JSON.stringify({appTsx:directApp,stylesCss:'.opening {'}),'invalid-output',/styles.css inválido/],
 ['exit-error',liteResponse,'not-attempted',/synthetic interruption/],
 ['budget',liteResponse,'not-attempted',/Limiar de tokens observáveis/],
 ['tool',liteResponse,'not-attempted',/Ferramenta não permitida/],
 ['concurrent-edit',liteResponse,'valid',/EEXIST/],
] as const
for(const [name,response,parsing,error] of invalidLiteCases){
 const target=join(temp,'clients','fixture','runs','lite-'+name)
 const localCss=join(target,'site/src/styles.css')
 let calls=0
 await assert.rejects(()=>runLite(root,target,raw,{...liteOptions,authorizeAI:true},{
  generation:{...liteDependencies.generation,run:async(_command:string,args:string[],call:{cwd:string;log:string;onLine:(line:string)=>boolean|undefined})=>{
   calls++
   writeFileSync(args[args.indexOf('--output-last-message')+1],response)
   if(name==='concurrent-edit')writeFileSync(localCss,'body { color: teal }')
   if(name==='budget')call.onLine(JSON.stringify({type:'turn.completed',usage:{input_tokens:79_900,output_tokens:100}}))
   if(name==='tool')assert.equal(call.onLine(JSON.stringify({type:'item.started',item:{type:'command_execution',id:'cmd'}})),false)
   if(name==='exit-error')return runProcess(process.execPath,['-e','console.error("synthetic interruption");process.exitCode=1'],call)
  }},
  install:async()=>assert.fail('Falha de geração deve interromper antes da instalação.'),
  qa:async()=>assert.fail('Falha de geração deve interromper antes do QA.'),
 }),error)
 assert.equal(readFileSync(join(target,'creation-result.json'),'utf8'),response)
 const failed=read(join(target,'factory.json'))
 assert.equal(failed.generation.status,'interrupted-or-failed')
 assert.equal(failed.publication,'blocked')
 assert.deepEqual(failed.generation.response,{bytes:Buffer.byteLength(response),parsing})
 assert(!existsSync(join(target,'site/src/App.tsx')))
 if(name==='concurrent-edit')assert.equal(readFileSync(localCss,'utf8'),'body { color: teal }')
 else assert(!existsSync(localCss))
 await assert.rejects(()=>runLite(root,target,undefined,{authorizeAI:true},{generation:{run:async()=>{calls++}}}),/without a retry/)
 assert.equal(calls,1)
}
if(priorModel===undefined)delete process.env.FACTORY_CODEX_MODEL
else process.env.FACTORY_CODEX_MODEL=priorModel
if(priorEffort===undefined)delete process.env.FACTORY_CODEX_REASONING_EFFORT
else process.env.FACTORY_CODEX_REASONING_EFFORT=priorEffort
console.log('factory-lite: PASS structured output, local build and QA, budget and failure preservation, publication block')

await buildFactory(root,run)
const failedQA=await qaFactory(run,'missing-navbar',mockMap)
assert.equal(failedQA.result,'FAIL')
assert(failedQA.productFindings.some((finding:any)=>finding.region==='WhatsApp navbar'))
assert.equal(prepareRefinement(run).plan.automaticPaidCalls,0)
const patch=join(temp,'local-patch')
mkdirSync(join(patch,'site/src'),{recursive:true})
writeFileSync(join(patch,'site/src/App.tsx'),app)
await applyVisualRefinement(root,run,patch,false,{qa:(directory,label)=>qaFactory(directory,label,mockMap)})
const final=read(join(run,'factory.json')),report=read(join(run,final.qa.report))
assert.equal(final.refinement.attempts,1)
assert.equal(report.result,'PASS')
assert(report.views.every((view:any)=>view.mapEvidence&&view.product.status==='passed'))
requireCommercialCoverage(run,siteHash(run))
assert.throws(()=>exportPreview({directory:run,validatedHash:siteHash(run)}),/aprovação/i)
const hash=siteHash(run),packetId=final.qa.report.split('/')[1],packetFile=join(run,'visual-review-packets',packetId+'.json')
const packet=read(packetFile),captures=packet.captures.map((item:any)=>item.path)
const note='Registro sintético para testar os gates e a exportação local da fixture.'
const now=new Date().toISOString()
recordReferenceCritique(run,{id:'fixture-ship',packetId,packetHash:digest(readFileSync(packetFile)),hash,
 traceHash:packet.traceHash,actor:'agent',humanApproval:'pending',reviewer:note,inspected:true,
 startedAt:now,finishedAt:now,disposition:'ship',captures:packet.captures.map(({path,sha256}:any)=>({path,sha256})),
 regions:Object.fromEntries(REVIEW_REGIONS.map(region=>[region,{status:'pass',observation:note,captures,referenceIds:packet.trace.selectedIds}])),
 decisionChecks:packet.trace.decisions.map((item:any)=>({decisionId:item.id,status:'visible',observed:note,action:note,captures})),
 directionChecks:packet.direction.composition.regions.map((_:unknown,regionIndex:number)=>({regionIndex,status:'visible',observed:note,action:note,captures})),
 quality:demoQualityCriteria(final).map(criterion=>({criterion,status:'pass',observation:note})),
 preserve:[note],limitations:[note],refinementCycle:1,findings:[]},hash)
const fullCaptures=report.captures.filter((item:any)=>item.path.endsWith('-full.png'))
recordArtReview(run,{id:'fixture-art',hash,directionHash:digest(readFileSync(join(run,'ART-DIRECTION.json'))),
 reviewer:note,inspected:true,decision:'approve',captures:fullCaptures,
 assessment:Object.fromEntries(ART_CRITERIA.map(key=>[key,{status:'pass',evidence:note,captures:fullCaptures.map((item:any)=>item.path)}])),
 findings:[],limitations:[note]},hash)
const proposal=read(join(run,'CONTENT-PROPOSAL.json')),register=read(join(run,'CONTENT-REGISTER.json'))
const approval={id:'fixture-content',hash,approvedBy:note,role:'client-responsible',contactValidated:true,
 allProposedItemsApproved:true,proposalHash:digestContent(proposal),registerHash:digestContent(register),approvedIds:['service-proposal']}
assert.throws(()=>recordDemoContentApproval(run,{...approval,confirmedWhatsApp:'https://wa.me/5511999999999'},hash),/destino exato/)
recordDemoContentApproval(run,{...approval,confirmedWhatsApp:wa},hash)
const legal=read(join(run,LEGAL_FILE))
recordLegalReview(run,{id:'fixture-legal',hash,briefHash:legalHash(legal),policyVersion:LEGAL_POLICY.version,
 reviewer:note,role:'responsible-professional',inspected:true,sourceCurrencyChecked:true,decision:'approve',
 findings:[],limitations:[note],riskDispositions:[...new Set(report.views.flatMap((view:any)=>view.legal.findings.map((f:any)=>f.rule)))]
  .map(rule=>({rule,status:'reviewed',reason:note}))},hash)
const dist=join(run,'site/dist')
const distHash=digest(files(dist).map(file=>relative(dist,file)+'\0'+digest(readFileSync(file))).join('\n'))
const delivery=exportPreview({directory:run,validatedHash:hash,review:{decision:'approve',hash},retries:{},
 stages:{qa:{result:{report:final.qa.report}},build:{result:{distHash}}}})
const diagnostic=join(temp,'diagnostic')
cpSync(delivery.payload,join(diagnostic,'dist'),{recursive:true})
const notice=join(diagnostic,'dist/index.html')
writeFileSync(notice,readFileSync(notice,'utf8').replace('</body>','<aside>Exportação diagnóstica V6</aside></body>'))
const parity=[]
const comparison=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
try{
 for(const fixture of [join(run,'site'),diagnostic]){
  const server=await preview({root:fixture,configFile:false,preview:{host:'127.0.0.1',port:0},logLevel:'error'})
  try{
   const views=[]
   for(const width of [1440,768,390]){
    const page=await comparison.newPage({viewport:{width,height:1000}})
    await mockMap(page)
    await page.goto('http://127.0.0.1:'+(server.httpServer!.address() as {port:number}).port)
    await page.locator('h1').waitFor()
    views.push(await observeProductSurface(page))
    await page.close()
   }
   parity.push(views)
  }finally{await server.close()}
 }
}finally{await comparison.close()}
assert.deepEqual(parity[0],parity[1])
writeFileSync(join(temp,'v6-parity.json'),JSON.stringify({preview:parity[0],diagnostic:parity[1]},null,2))
console.log('V6 browser QA:',join(run,final.qa.report))
console.log('V6 diagnostic parity:',join(temp,'v6-parity.json'))
console.log('V6 local commercial export fixture:',delivery.output)
console.log('V6 performance:',join(run,'PERFORMANCE-SUMMARY.json'))
console.log('factory-product: PASS V6 preparation, WhatsApp, automatic map, hard DOM gates and commercial export guard')
