import {chromium} from 'playwright'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'

const base=process.env.QA_URL||'http://127.0.0.1:5199'
const client=path.resolve(process.env.QA_CLIENT||'clients/ingrid-vieira')
const output=path.join(client,'criativo-v1')
const raw=await readFile(path.join(client,'entrada.json'),'utf8')
const pkg=JSON.parse(await readFile(path.join(client,'pacote-criativo-v1.json'),'utf8'))
await mkdir(output,{recursive:true})
const browser=await chromium.launch({headless:true,...(process.env.QA_BROWSER_CHANNEL?{channel:process.env.QA_BROWSER_CHANNEL}:{})})
const report={client:JSON.parse(raw).placeId,errors:[],views:[]}
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000}})
 const page=await context.newPage()
 page.on('pageerror',error=>report.errors.push(error.message))
 await page.goto(`${base}/?studio=legacy`,{waitUntil:'domcontentloaded'})
 await page.locator('textarea[placeholder*="Google Maps"]').fill(raw)
 await page.getByRole('button',{name:'Usar JSON colado'}).click()
 await page.locator('.builder-family').getByRole('button',{name:/Warm Burgundy/}).click()
 await page.getByRole('link',{name:'Abrir editor Puck'}).click()
 await page.locator('[data-editor="primary"]').waitFor()
 await page.getByLabel('Arquivo de pacote criativo').setInputFiles(path.join(client,'pacote-criativo-v1.json'))
 await page.getByRole('status').filter({hasText:'Pacote aplicado:'}).waitFor({timeout:15000})
 await page.reload({waitUntil:'domcontentloaded'})
 await page.locator('[data-editor="primary"]').waitFor()
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('advocacia-builder-preview')))
 const hero=saved.puckData.content.find(item=>item.props.id==='ingrid-hero')
 assert.equal(hero.props.headline,pkg.sections.find(s=>s.id==='ingrid-hero').props.headline)
 assert.equal(hero.props.image,'/images/generated/labor-documents-editorial-v1.png')
 assert.equal(saved.puckData.root.props.primary,pkg.root.primary)
 await page.screenshot({path:path.join(output,'editor-puck.png')})
 const popup=context.waitForEvent('page')
 await page.getByRole('button',{name:'Abrir preview',exact:true}).click()
 const preview=await popup
 preview.on('pageerror',error=>report.errors.push(error.message))
 await preview.waitForLoadState('domcontentloaded')
 const url=new URL(preview.url());url.searchParams.set('capture','1')
 await preview.goto(url.href,{waitUntil:'domcontentloaded'})
 await preview.locator('[data-engine="puck"]').waitFor()
 for(const [device,width,height] of [['desktop',1440,1000],['mobile',390,844]]){
  await preview.setViewportSize({width,height})
  await preview.locator('.location-map-frame').scrollIntoViewIfNeeded()
  let mapText=''
  try{
   const iframe=await preview.locator('iframe[title^="Localização"]').elementHandle()
   const frame=await iframe.contentFrame()
   await frame.waitForURL(url=>url.hostname==='www.google.com',{timeout:20000,waitUntil:'domcontentloaded'})
   await frame.waitForFunction(()=>document.body?.innerText.trim().length>20,{},{timeout:10000})
   mapText=await frame.locator('body').innerText({timeout:2000})
  }catch(error){mapText=`UNVERIFIED: ${String(error)}`}
  await preview.evaluate(()=>document.fonts.ready)
  await preview.waitForFunction(()=>[...document.images].every(img=>img.complete&&img.naturalWidth>0))
  const metrics=await preview.evaluate(()=>({overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),headline:document.querySelector('h1')?.textContent,images:[...document.images].map(img=>({src:img.currentSrc,loaded:img.naturalWidth>0})),map:document.querySelector('iframe[title^="Localização"]')?.getAttribute('src'),sections:[...document.querySelectorAll('section[id]')].map(section=>section.id),brokenAnchors:[...document.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href')).filter(href=>href.length>1&&!document.getElementById(href.slice(1)))}))
  assert.equal(metrics.overflow,0)
  assert.equal(metrics.headline,hero.props.headline)
  assert(metrics.images.some(img=>img.src.endsWith('/images/generated/labor-documents-editorial-v1.png')&&img.loaded))
  assert(metrics.map?.startsWith('https://www.google.com/maps'))
  assert.equal(metrics.brokenAnchors.length,0)
  await preview.screenshot({path:path.join(output,`${device}-mapa.png`)})
  // Keep the cross-origin iframe in view while taking the complete-page capture.
  await preview.screenshot({path:path.join(output,`${device}-completo.png`),fullPage:true})
  await preview.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
  await preview.screenshot({path:path.join(output,`${device}-abertura.png`)})
  report.views.push({device,...metrics,mapText})
  console.log(JSON.stringify({device,overflow:metrics.overflow,mapText:mapText.slice(0,600)}))
 }
 assert.equal(report.errors.length,0)
 report.result=report.views.every(view=>!view.mapText.startsWith('UNVERIFIED:'))?'PASS':'MAP_UNVERIFIED'
}catch(error){report.result='FAIL';report.failure=String(error);process.exitCode=1}
finally{await browser.close();await writeFile(path.join(output,'relatorio.json'),JSON.stringify(report,null,2))}
console.log(JSON.stringify({result:report.result,failure:report.failure,output}))
