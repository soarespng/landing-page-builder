import assert from 'node:assert/strict'
import {cpSync,mkdtempSync,writeFileSync,symlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {build,preview} from 'vite'
import {inspectBusinessMap,mapPixels} from './lib/map-capture.ts'
import {unlabeledContextualMedia} from './lib/visual-assets.ts'
import {resolveBusinessMap,validGoogleEmbed} from './fixtures/BusinessMap.tsx'

const directory=mkdtempSync(join(tmpdir(),'map-demand-'))
symlinkSync(join(process.cwd(),'node_modules'),join(directory,'node_modules'),'junction')
cpSync('scripts/fixtures/BusinessMap.tsx',join(directory,'BusinessMap.tsx'))
const businesses=[
 {address:'Rua de teste, 77, São Paulo - SP',placeId:'map-fixture-one',
  googleMapsEmbedUrl:'https://www.google.com/maps/embed?pb=official-fixture-opaque'},
 {address:'Avenida de teste, 92, Rio de Janeiro - RJ',placeId:'map-fixture-two'},
]
assert(!validGoogleEmbed('https://www.google.com/maps/embed/v1/place?key=example&q=sample'))
writeFileSync(join(directory,'index.html'),'<html><main id="root"></main><script type="module" src="/main.tsx"></script></html>')
writeFileSync(join(directory,'main.tsx'),`import React from 'react'
import {createRoot} from 'react-dom/client'
import BusinessMap from './BusinessMap'
const values=${JSON.stringify(businesses)}
createRoot(document.getElementById('root')).render(<><div style={{height:1600}}>Opening</div>
<address>{values[Number(location.search.slice(1))]?.address??values[0].address}</address><BusinessMap business={location.search==='?automatic'?{...values[0],automatic:true}:values[Number(location.search.slice(1))]??{}} timeoutMs={500}/></>)`)
await build({root:directory,configFile:false,base:'./',esbuild:{jsx:'automatic'},logLevel:'error'})
const server=await preview({root:directory,configFile:false,preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const origin='http://127.0.0.1:'+(server.httpServer!.address() as {port:number}).port
const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64')
try{
 for(const [index,mode] of ['decoded','empty','offline','timeout'].entries()){
  const page=await browser.newPage({viewport:{width:index%2===0?1440:390,height:800}})
  const business=businesses[index%2],expected=resolveBusinessMap(business)!
  let count=0
  await page.route('https://www.google.com/maps/vt?**',route=>route.fulfill({contentType:'image/png',body:png}))
  await page.route(expected.src,async route=>{
   count++
   if(mode==='timeout'){await new Promise(resolve=>setTimeout(resolve,1000));await route.abort().catch(()=>{});return}
   if(mode==='offline'){await route.abort();return}
   await route.fulfill({contentType:'text/html',body:mode==='empty'?'<body></body>':
    '<img width="90" height="70" src="https://www.google.com/maps/vt?a=1"><img width="90" height="70" src="https://www.google.com/maps/vt?a=2">'})
  })
  await page.goto(origin+'/?'+index%2)
  const widget=page.locator('[data-location-map]')
  await widget.waitFor()
  assert.equal(await widget.locator('iframe').count(),1)
  assert.equal(await widget.locator('a,button').count(),0)
  assert.equal(await widget.locator('address').count(),0)
  assert.equal(await page.locator('address').innerText(),business.address)
  const probe=await inspectBusinessMap(page,business,directory,mode+'.png',true,850)
  assert.equal(probe.errors.length,mode==='decoded'?0:1,mode)
  assert.equal(count,1)
  assert.equal(probe.probe?.automatic,true)
  assert.equal(probe.probe?.locationConfirmed,false)
  assert.equal(!!probe.evidence,mode==='decoded')
  await page.close()
 }
 for(const decoded of [true,false]){
  const automatic=await browser.newPage({viewport:{width:390,height:800}})
  const business={...businesses[0],automatic:true},expected=resolveBusinessMap(business)!
  await automatic.route('https://www.google.com/maps/vt?**',route=>route.fulfill({contentType:'image/png',body:png}))
  await automatic.route(expected.src,route=>route.fulfill({contentType:'text/html',body:decoded?
   '<img width="90" height="70" src="https://www.google.com/maps/vt?a=1"><img width="90" height="70" src="https://www.google.com/maps/vt?a=2">':'<body></body>'}))
  await automatic.goto(origin+'/?automatic')
  assert.equal(await automatic.locator('[data-map-mode="automatic"] iframe').count(),1)
  assert.equal(await automatic.locator('[data-map-toggle]').count(),0)
  const evidence=await inspectBusinessMap(automatic,business,directory,'automatic-'+decoded+'.png',true,850)
  assert.equal(!!evidence.evidence,decoded)
  assert.equal(evidence.errors.length,decoded?0:1)
  if(decoded){
   const probe=await inspectBusinessMap(automatic,business,directory,'synthetic-flat.png',true,850,true)
   assert(!probe.evidence&&probe.errors.length)
  }
  await automatic.close()
 }
 const page=await browser.newPage()
 assert.equal((await mapPixels(page,await page.screenshot())).painted,false)
 await page.setContent('<body style="background:linear-gradient(45deg,red,blue,green)">')
 assert.equal((await mapPixels(page,await page.screenshot())).painted,true)
 await page.goto(origin+'/?9')
 assert.equal((await inspectBusinessMap(page,{},directory,'absent.png')).status,'absent')
 await page.route('**/assets/sample.png',route=>route.fulfill({contentType:'image/png',body:png}))
 await page.setContent(`<img width="90" height="70" src="${origin}/assets/sample.png">`)
 assert.deepEqual(await unlabeledContextualMedia(page,['sample.png']),['sample.png'])
 await page.setContent(`<figure><img width="90" height="70" src="${origin}/assets/sample.png"><figcaption>Imagem ilustrativa</figcaption></figure>`)
 assert.deepEqual(await unlabeledContextualMedia(page,['sample.png']),[])
}finally{await browser.close();await server.close()}
console.log('business-map-browser: PASS on-demand preview, closed fallback, network/timeout/empty frame, evidence and media disclosure')
