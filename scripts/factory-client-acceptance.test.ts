import assert from 'node:assert/strict'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync,copyFileSync,symlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join,relative,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {build,preview} from 'vite'
import {chromium,type Page} from 'playwright'
import {expandZip} from './fixtures/acceptance-zip.ts'
import {files,read} from './lib/factory.ts'
import {measureComposition,type RegionHint,type Composition} from './lib/visual-composition.ts'
import {compareStructuralReports,structuralWidths} from './lib/structural-evidence.ts'
import {buildBusinessBriefing} from '../src/studio/data/business-briefing.ts'
import {normalizeBusiness} from '../src/studio/data/normalize-business.ts'
import {businessMapData} from './lib/contact-location.ts'
import {resolveBusinessMap,type MapBusiness} from './fixtures/BusinessMap.tsx'

const root=mkdtempSync(join(tmpdir(),'factory-client-acceptance-')),project=process.cwd(),started=Date.now()
const familyRoot=resolve(process.argv[2]??'')
const family=read(join(familyRoot,'ACCEPTANCE.json'))
const familyReport=read(join(family.run,family.qa))
const sha=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex')
const clients=[
 {id:'josue-louzeiro',segment:'trabalhista',roles:[['temas','#temas','service'],['guia','.guide','attendance']]},
 {id:'dna-penal',segment:'criminal',roles:[['etapas','#etapas','attendance'],['nota','.note','next-step']]},
]
const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
const provider=[]
const historicalCaches=[]
const reportList:Array<{id:string;hash:string;views:Array<{width:number;composition:Composition}>}>=[]
const layouts=[]
const addresses=new Set<string>(),identifiers=new Set<string>()
async function urlFor(site:string){
 symlinkSync(join(project,'node_modules'),join(site,'node_modules'),'junction')
 await build({root:site,configFile:false,base:'./',logLevel:'error'})
 const server=await preview({root:site,configFile:false,preview:{host:'127.0.0.1',port:0},logLevel:'error'})
 return {server,url:'http://127.0.0.1:'+(server.httpServer!.address() as {port:number}).port}
}
async function mapContract(page:Page,expected:MapBusiness){
 const config=resolveBusinessMap(expected)!
 const map=page.locator('[data-location-map]')
 const iframe=map.locator('iframe')
 assert.equal(await iframe.count(),1)
 assert.equal(await iframe.evaluate(el=>el instanceof HTMLIFrameElement),true)
 assert.equal(await iframe.getAttribute('src'),config.src)
 const embed=new URL(config.src),link=new URL((await map.getByRole('link',{name:/Abrir no Google Maps/}).getAttribute('href'))!)
 assert.equal(embed.searchParams.get('q'),expected.address)
 assert.equal(embed.searchParams.get('output'),'embed')
 assert.equal(link.searchParams.get('query_place_id'),expected.placeId)
 assert.equal(link.searchParams.get('query'),expected.address)
 assert.equal(await map.locator('address').innerText(),expected.address)
 return {iframe,map}
}
try{
 for(const client of clients){
  const original=join(project,'clients',client.id,'runs','quality-audit-20261117')
  const zip=join(original,'projeto.zip'),archiveHash=sha(readFileSync(zip))
  const originalFiles=files(join(original,'site'))
  const sourceHash=sha(Buffer.concat(originalFiles.map(file=>readFileSync(file))))
  const raw=read(join(original,'entrada.json'))
  const expected=businessMapData(buildBusinessBriefing(normalizeBusiness(raw)),raw)
  assert(expected.address&&expected.placeId&&Number.isFinite(expected.location?.lat)&&Number.isFinite(expected.location?.lng))
  addresses.add(expected.address);identifiers.add(expected.placeId)
  const hints:RegionHint[]=[
   {id:'header',selector:'header',roles:['navigation','professional']},{id:'hero',selector:'.hero',roles:['value','cta']},
   ...client.roles.map(([id,selector,role])=>({id,selector,roles:[role]})),
   {id:'map',selector:'#localizacao',roles:['contact']},{id:'footer',selector:'footer',roles:['closing']},
  ]
  const views:Array<{width:number;composition:Composition}>=[]
  for(const stage of ['preview','zip'] as const){
   const site=join(root,client.id,stage)
   let sourceRoot=join(original,'site')
   if(stage==='zip'){
    sourceRoot=join(root,client.id,'archive-expanded')
    expandZip(zip,sourceRoot)
    if(existsSync(join(sourceRoot,'node_modules')))historicalCaches.push(client.id)
   }
   for(const source of files(sourceRoot)){
    const target=join(site,relative(sourceRoot,source))
    mkdirSync(dirname(target),{recursive:true});copyFileSync(source,target)
   }
   for(const file of originalFiles)assert.equal(sha(readFileSync(join(site,relative(join(original,'site'),file)))),sha(readFileSync(file)))
   assert.deepEqual(read(join(site,'src/business-location.json')),JSON.parse(JSON.stringify(expected)))
   const {server,url}=await urlFor(site)
   try{
    const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'})
    await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('h1').waitFor()
    const {iframe}=await mapContract(page,expected)
    await iframe.scrollIntoViewIfNeeded()
    const frame=await (await iframe.elementHandle())?.contentFrame()
    let tiles='unverified'
    if(frame)try{
     await frame.waitForFunction(()=>[...document.images].filter(image=>/\/maps\/vt\?/.test(image.src)&&image.complete&&image.naturalWidth>0).length>=2,null,{timeout:12000})
     tiles='decoded-google-tiles'
    }catch{}
    const addressPrefix=expected.address.split(',').slice(0,2).join(',').split(' - ')[0]
    const markerText=frame?await frame.getByText(addressPrefix,{exact:false}).first().waitFor({timeout:6500}).then(()=>true,()=>false):false
    const path=join(root,client.id,stage+'-map.png')
    await iframe.screenshot({path,timeout:12000})
    const label=await frame?.locator('body').innerText({timeout:1500}).catch(()=>'')
    provider.push({id:client.id,stage,addressQueryVerified:true,tiles,markerText,visualConfirmation:'requires human review of the attached image',path,
     providerText:label?.trim().slice(0,200)})
    await page.close()

    const offline=await browser.newPage({viewport:{width:390,height:1000},reducedMotion:'reduce'})
    await offline.route('https://www.google.com/maps?**',route=>route.abort())
    await offline.goto(url,{waitUntil:'domcontentloaded'});await offline.locator('h1').waitFor()
    const blocked=await mapContract(offline,expected)
    assert(await blocked.map.locator('address').isVisible())
    assert(await blocked.map.getByRole('link',{name:/Abrir no Google Maps/}).isVisible())
    const retainedFrame=await blocked.iframe.count()===1
    assert.equal(await blocked.map.locator('address').innerText(),expected.address)
    const nav=offline.locator('nav a[href^="#"]')
    for(const link of await nav.all())assert.equal(await offline.locator((await link.getAttribute('href'))!).count(),1)
    const action=offline.locator('main a[href*="wa.me"]').first()
    assert(await action.isVisible())
    assert(/^\d+$/.test(new URL((await action.getAttribute('href'))!).pathname.slice(1)))
    assert(await offline.locator('footer').getByText('Voltar ao início',{exact:false}).isVisible())
    layouts.push({id:client.id,stage,links:await nav.count(),footer:'compact',mapFallback:true,retainedFrameDuringBlockedRequest:retainedFrame})
    await offline.close()

    const comparison=await browser.newPage({reducedMotion:'reduce'})
    await comparison.route('https://www.google.com/maps?**',route=>route.abort())
    for(const width of structuralWidths){
     await comparison.setViewportSize({width,height:1000})
     await comparison.goto(url,{waitUntil:'domcontentloaded'});await comparison.locator('h1').waitFor()
     await comparison.evaluate(()=>document.fonts.ready)
     await comparison.evaluate('globalThis.__name = value => value')
     assert(await comparison.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
     const composition=await comparison.evaluate(measureComposition,hints)
     if(stage==='preview')views.push({width,composition})
     else assert.deepEqual(composition,views.find(view=>view.width===width)?.composition)
    }
    await comparison.close()
   }finally{await server.close()}
  }
  assert.equal(sha(readFileSync(zip)),archiveHash)
  assert.equal(sha(Buffer.concat(originalFiles.map(file=>readFileSync(file)))),sourceHash)
  reportList.push({id:client.id,hash:sourceHash,views})
 }
 assert.equal(addresses.size,2);assert.equal(identifiers.size,2)
 const others=[...reportList.map(item=>({id:item.id,report:item})),{id:'family-fixture',report:familyReport}]
 const comparisons=[]
 for(let i=0;i<others.length;i++)for(let j=i+1;j<others.length;j++){
  const left=others[i],right=others[j],result=compareStructuralReports(left.report,right.report)
  assert.equal(result.status,'measured');assert.equal(result.automaticRejection,false)
  comparisons.push({from:left.id,to:right.id,result})
 }
 const summary={root,elapsedMs:Date.now()-started,provider,layouts,historicalCaches,comparisons}
 writeFileSync(join(root,'CLIENT_ACCEPTANCE.json'),JSON.stringify(summary,null,2)+'\n')
 console.log(JSON.stringify({root,elapsedMs:summary.elapsedMs,provider,layouts,historicalCaches,
  scores:comparisons.map(({from,to,result})=>({from,to,score:result.score,coverage:result.coverage}))},null,2))
}finally{await browser.close()}
