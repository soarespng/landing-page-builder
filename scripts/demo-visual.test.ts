import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,cpSync,writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {referenceFixture} from './fixtures/reference-fixture.ts'
import {prepareDemoFactory} from './lib/demo-preparation.ts'
import {read,factoryPrompt} from './lib/factory.ts'
import {ReferenceRepository,recentVisualMedia} from './lib/visual-references.ts'
import {inspectVisualAsset} from './lib/visual-assets.ts'
import {planDemoAssets} from './lib/demo-visual.ts'
import {runLite} from './lib/factory-lite.ts'

const root=mkdtempSync(join(tmpdir(),'demo-visual-'));referenceFixture(root);mkdirSync(join(root,'public/fonts'),{recursive:true});cpSync('public/fonts',join(root,'public/fonts'),{recursive:true})
const source={title:'Advocacia trabalhista e Direito Civil',emails:['fixture@example.invalid']},before=JSON.stringify(source),directory=join(root,'run')
const result=await prepareDemoFactory(root,directory,source)
assert.equal(result.status,'ready-for-demo-generation');assert.equal(JSON.stringify(source),before)
const context=read(join(directory,'VISUAL-CONTEXT.json')),proposal=read(join(directory,'CONTENT-PROPOSAL.json')),packet=read(join(directory,'REFERENCE-PACKET.json'))
assert(context.visualContext.areas.some((a:any)=>a.key==='trabalhista'));assert(context.visualContext.areas.some((a:any)=>a.key==='civil'));assert(context.visualContext.areas.every((a:any)=>a.status==='source-indicated'));assert.deepEqual(context.confirmedProfessionalFacts.areas,[])
assert(context.query.techniques.length);assert(context.query.contextSeed);assert.deepEqual(packet.query,context.query);assert.equal(packet.references.length,2)
assert(read(join(directory,'ASSET-PLAN.json')).decision.includes('não reduzir ambição'));assert(factoryPrompt(directory).includes('VISUAL-CONTEXT.json'))
const repo=new ReferenceRepository(join(root,'visual-references'));assert.deepEqual(repo.retrieve(context.query).references.map(r=>r.id),packet.references.map((r:any)=>r.id))
assert.throws(()=>repo.retrieve({...context.query,contextSeed:'bad'}),/contextual/)
const generic=join(root,'generic');await prepareDemoFactory(root,generic,{title:'Advocacia institucional'});const g=read(join(generic,'VISUAL-CONTEXT.json'));assert(g.genericFallback);assert(g.visualContext.reason.includes('nenhuma especialidade inventada'))
const insufficient=await prepareDemoFactory(root,join(root,'insufficient'),{title:''});assert.equal(insufficient.status,'insufficient-input')
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64');writeFileSync(join(root,'fixture.png'),png)
const asset={file:'fixture.png',target:'fixture.png',sourceUrl:'https://fixture.example.invalid/author',author:'Synthetic test fixture author',license:'Synthetic fixture test rights only',licenseUrl:'https://fixture.example.invalid/license',verifiedAt:'2026-11-10',usage:'Technical fixture, not a professional or premises',alt:'Synthetic unit test pixel',kind:'context' as const}
const withAsset=join(root,'asset');await prepareDemoFactory(root,withAsset,source,{visualAssets:{version:1,assets:[asset]}})
const manifest=read(join(withAsset,'VISUAL-ASSETS.json'));assert.equal(manifest.assets.length,1);assert(readFileSync(join(withAsset,'site/public/assets/fixture.png')).equals(png));assert(manifest.assets[0].sha256)
await assert.rejects(()=>prepareDemoFactory(root,join(root,'forbidden'),source,{visualAssets:{version:1,assets:[{...asset,sourceUrl:'https://maps.google.com/photo'}]}}),/Origem visual/)
assert.throws(()=>planDemoAssets(context,undefined,{version:1,candidates:new Array(101).fill(asset)}),/Catálogo/)
const originalCatalog=read('visual-assets/catalog.json')
const pool=planDemoAssets({visualContext:{areas:[{key:'civil',status:'responsible-confirmed'}]}},undefined,originalCatalog,5,process.cwd(),6)
assert.equal(pool.plan.selection.length,6)
assert(pool.plan.selection.every(asset=>asset.source&&asset.license))
assert(new Set(pool.plan.selection.map(asset=>asset.subject)).size>=5)
const catalog={...originalCatalog,candidates:originalCatalog.candidates.filter((a:{target:string})=>!a.target.startsWith('pexels-'))},notes=catalog.candidates[0]
const history=join(root,'clients','_visual-history'),past=join(root,'clients','fixture','runs','past')
mkdirSync(history,{recursive:true});mkdirSync(past,{recursive:true})
const hash='a'.repeat(64),used=inspectVisualAsset(process.cwd(),notes).sha256
writeFileSync(join(history,hash+'.json'),JSON.stringify({run:past,hash,at:'2026-11-23'}))
writeFileSync(join(past,'factory.json'),JSON.stringify({qa:{status:'PASS',hash,report:'qa/fixture/report.json'}}))
const usage={hash,qa:'qa/fixture/report.json',assets:[{sha256:used,viewports:[390,1440]},{sha256:'b'.repeat(64),viewports:[]}]}
writeFileSync(join(past,'ASSET-USAGE.json'),JSON.stringify(usage))
assert.deepEqual(recentVisualMedia(root),[used])
const alternative={...notes,file:catalog.candidates[1].file,target:'alternative.jpg',subject:'Synthetic alternative context',series:'other'}
// Use the same commercial ranking criteria for both eligible test candidates.
const comparable={...notes,moments:['middle']}
const withReuse=planDemoAssets(g,undefined,{version:1,candidates:[comparable,{...alternative,moments:['middle']}]},5,process.cwd(),2,[used,used])
assert.deepEqual(withReuse.plan.selection.map(candidate=>[candidate.target,candidate.recentUses]),[['alternative.jpg',0],['organizing-notes.jpg',2]])
const curated=planDemoAssets(context,undefined,{version:1,candidates:[...catalog.candidates,
 {...notes,target:'unlicensed.jpg',license:''},{...notes,target:'irrelevant.jpg',areas:['criminal']},
 {...notes,target:'broken.png'},
 {...notes,target:'z-duplicated.jpg'}]},5,process.cwd())
assert.deepEqual(curated.plan.selection.map(a=>a.target),['organizing-notes.jpg'])
assert.equal(curated.plan.selection[0].orientation,'landscape')
assert.deepEqual(curated.plan.selection[0].moments,['middle','support'])
for(const target of ['unlicensed.jpg','irrelevant.jpg','broken.png','z-duplicated.jpg','window-light.jpg'])
 assert(curated.plan.curation.rejected.some(a=>a.target===target),target)
const rejected=planDemoAssets(g,undefined,{version:1,candidates:catalog.candidates.slice(1)},5,process.cwd())
assert.equal(rejected.plan.curation.status,'no-eligible-media')
assert.equal(rejected.plan.mode,'authored-css-svg')
assert.equal(planDemoAssets(g,undefined,catalog,5).plan.selection[0].target,'organizing-notes.jpg')
assert.equal(planDemoAssets({visualContext:{areas:[{key:'tributario',status:'responsible-confirmed'}]}},undefined,catalog,5)
 .plan.curation.status,'no-eligible-media')
const criminalContext={visualContext:{areas:[{key:'criminal',status:'source-indicated'}]}}
const studioMedia=planDemoAssets(criminalContext,undefined,originalCatalog,5,process.cwd(),8,[],undefined,true)
assert(studioMedia.plan.curation.limited)
assert.equal(studioMedia.plan.selection.length,5)
assert(studioMedia.plan.selection.some(i=>i.fit==='concept-only'))
const studioFull=planDemoAssets(context,undefined,originalCatalog,5,process.cwd(),8,[],undefined,true)
assert.equal(studioFull.plan.selection.length,8)
const criminal=planDemoAssets({visualContext:{areas:[{key:'criminal',status:'source-indicated'}]}},undefined,catalog,5,process.cwd(),3)
assert.deepEqual(criminal.plan.selection.map(a=>a.target).sort(),
 ['conversa-profissional.jpg','organizing-notes.jpg','revisao-documentos.jpg'])
const library=process.cwd()
const liteAssets=read(join(library,'visual-assets','benchmark.json'))
const profiles=[
 {id:'geral',categoryName:'Advogado',scenario:'category-only'},
 {id:'trabalho',categoryName:'Advogado trabalhista',area:'trabalhista',scenario:'known-segment'},
 {id:'penal',categoryName:'Advocacia criminal',area:'criminal',scenario:'known-segment'},
 {id:'familia',categoryName:'Direito de Família',area:'familia',scenario:'known-segment'},
 {id:'escasso',scenario:'category-only'},
 {id:'confirmado',categoryName:'Advogado trabalhista',area:'trabalhista',scenario:'confirmed-offer'},
] as const
const confirmation={status:'confirmed' as const,source:'Fixture local',confirmedAt:'2026-11-18',
 confirmedBy:'Fixture',confirmationRole:'responsible-professional' as const}
for(const profile of profiles){
 const directory=join(root,'lite-'+profile.id)
 const description=profile.id==='penal'?'Investigação e acompanhamento processual. '.repeat(30):undefined
 const professionalBrief=profile.id==='confirmado'?{
  version:1 as const,businessId:profile.id,fields:{},credentials:[],media:[],
  areas:[{key:'trabalhista' as const,value:'Direito Trabalhista',...confirmation}],
  services:[{value:'Revisão de verbas rescisórias',...confirmation}],
 }:undefined
 const record={title:'Advocacia '+profile.id,placeId:profile.id,
  categoryName:'categoryName' in profile?profile.categoryName:undefined,description,
  reviews:[{text:'REVIEW_LITERAL_PRIVADO',name:'Fixture',stars:5}]}
 assert.equal((await runLite(library,directory,record,{studio:false,visualAssets:liteAssets,professionalBrief})).status,'prepared')
 // Simulate an older prepared run; its previous briefing remains reproducible.
 const statePath=join(directory,'factory.json'),originalState=readFileSync(statePath,'utf8'),legacyState=JSON.parse(originalState)
 delete legacyState.liteBriefVariant;delete legacyState.contactPolicyVersion
 let prompt:string
 try{writeFileSync(statePath,JSON.stringify(legacyState),'utf8');prompt=factoryPrompt(directory)}
 finally{writeFileSync(statePath,originalState,'utf8')}
 const [instructions,payload]=prompt.split('\nBRIEFING\n')
 const brief=JSON.parse(payload)
 assert.equal(read(join(directory,'factory.json')).generation.status,'not-started')
 assert.equal(brief.proposed.scenario,profile.scenario)
 assert.equal(brief.proposed.requiresClientApproval,true)
 assert.equal(brief.listingSignals.categories[0],record.categoryName)
 assert.equal(brief.listingSignals.description,description?.trim().slice(0,500))
 if('area' in profile)assert.equal(brief.proposed.areas.find((area:{key:string})=>area.key===profile.area)?.status,
  professionalBrief?'responsible-confirmed':'source-indicated')
 assert.deepEqual(brief.confirmedProfessional.services,professionalBrief?['Revisão de verbas rescisórias']:[])
 assert.doesNotMatch(prompt,/REVIEW_LITERAL_PRIVADO|CREATION-CONTEXT\.json/)
 assert.match(instructions,/situações concretas/)
 assert.match(instructions,/Não invente OAB, credenciais.*garantias/s)
 assert.equal(prompt.split(brief.proposed.direction).length,2)
 assert(Buffer.byteLength(prompt)<12_000)
}
assert.equal((await runLite(library,join(root,'lite-sem-identidade'),{title:''},{visualAssets:liteAssets})).status,'insufficient-input')
console.log('demo-visual: PASS confidence-separated contextual queries, explicit generic context, technique rationale, seeded complementary recovery, licensed local asset selection, source bytes and forbidden-origin rejection')
