import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,cpSync,symlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {build,preview} from 'vite'
import {chromium} from 'playwright'
import {scaffoldFreeSite} from './lib/free-site.ts'
import {captureFullPage} from './lib/map-capture.ts'

const directory=mkdtempSync(join(tmpdir(),'map-v4-')),site=scaffoldFreeSite(process.cwd(),directory,'free')
symlinkSync(join(process.cwd(),'node_modules'),join(site,'node_modules'),'junction')
cpSync('scripts/fixtures/LocationMapV4.tsx',join(site,'src/LocationMap.tsx'))
writeFileSync(join(site,'src/App.tsx'),`import LocationMap from './LocationMap';export default function App(){const mode=new URLSearchParams(location.search).get('mode');return <main><h1>Map component fixture</h1><LocationMap address="Rua de teste, 230, Sao Paulo" addressReliable={mode!=='absent'} embedUrl={mode==='unconfigured'?undefined:'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!test-fixture-only'} timeoutMs={mode==='blocked'?150:2000}/></main>}`)
await build({root:site,configFile:false,logLevel:'silent'})
const server=await preview({root:site,configFile:false,logLevel:'silent',preview:{host:'127.0.0.1',port:0}}),browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
try{
 for(const width of [1440,768,390]){
  const page=await browser.newPage({viewport:{width,height:1000}})
  await page.route('https://www.google.com/maps/embed**',async route=>{if(new URL(route.request().frame().page().url()).searchParams.get('mode')==='blocked'){await new Promise(done=>setTimeout(done,500));await route.abort().catch(()=>{});return}await route.fulfill({contentType:'text/html',body:'<html><body><p>Mock provider frame. No claim of real painted tiles.</p></body></html>'})})
  await page.goto(server.resolvedUrls!.local[0]+'?mode=available');await page.locator('[data-map-state="frame-loaded"]').waitFor();assert(await page.locator('iframe[title="Localização"]').isVisible());assert(await page.locator('[data-map-fallback] address').isVisible())
  assert((await page.locator('iframe').boundingBox())!.width<=width);assert.equal(await page.locator('iframe').getAttribute('loading'),'lazy')
  if(width===390){await page.evaluate(()=>document.body.style.minHeight='2400px');const capture=await captureFullPage(page,join(directory,'canvas-full.png'),true);assert.equal(capture.mode,'expanded-viewport-preserved-document-geometry');assert.equal(page.viewportSize()!.height,1000)}
  await page.goto(server.resolvedUrls!.local[0]+'?mode=blocked');await page.locator('[data-map-state="fallback"]').waitFor();assert.equal(await page.locator('iframe').count(),0);assert(await page.locator('a[href*="/maps/dir/"]').isVisible())
  await page.goto(server.resolvedUrls!.local[0]+'?mode=unconfigured');assert.equal(await page.locator('iframe').count(),0);assert(await page.locator('address').isVisible())
  await page.goto(server.resolvedUrls!.local[0]+'?mode=absent');assert.equal(await page.locator('[data-location-map]').count(),0)
  await page.close()
 }
}finally{await browser.close();await server.close()}
console.log('map-v4: PASS actual React component, configured mocked Google iframe, timeout fallback without blank pane, unconfigured address/route, insufficient address omission at 1440/768/390; no real provider painting claim.')
