import {chromium} from 'playwright'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
const base=process.env.QA_URL||'http://127.0.0.1:5199'
const slugs=process.argv.slice(2).length?process.argv.slice(2):['ingrid-vieira','pamella-siqueira']
const browser=await chromium.launch({headless:true,channel:process.env.QA_BROWSER_CHANNEL||'msedge'})
const report={errors:[],clients:[]}
const output=path.resolve('clients/_comparacao/fluxo-pilotos')
await mkdir(output,{recursive:true})
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000}})
 const page=await context.newPage();page.on('pageerror',error=>report.errors.push(error.message))
 await page.goto(`${base}/?studio=1`,{waitUntil:'domcontentloaded'})
 await page.locator('[data-editor="primary"]').waitFor()
 const originals=[]
 for(const slug of slugs){
  const filename=path.resolve('clients',slug,'piloto.json')
  const original=JSON.parse(await readFile(filename,'utf8'));originals.push(original)
  await page.getByLabel('Arquivo de piloto',{exact:true}).setInputFiles(filename)
  await page.getByRole('status').filter({hasText:'Piloto aberto:'}).waitFor({timeout:15000})
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-editor="primary"]').waitFor()
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('advocacia-builder-preview')))
  const hero=saved.puckData.content.find(item=>item.type.startsWith('hero.'))
  assert.equal(saved.lead.id,original.lead.id)
  assert.equal(hero.props.headline,original.content.headline)
  assert(hero.props.image.startsWith('data:image/webp;base64,'))
  // Edit through Puck, then change composition and undo without losing later text.
  const editTitle=async value=>{
   await page.frameLocator('iframe').locator('h1').click()
   await page.locator('textarea[id$="_textarea_headline"]:visible').fill(value)
   await page.locator('textarea[id$="_textarea_introduction"]:visible').click()
   await page.waitForFunction(expected=>JSON.parse(localStorage.getItem('advocacia-builder-preview')).puckData.content.find(item=>item.type.startsWith('hero.')).props.headline===expected,value)
  }
  await editTitle(hero.props.headline+' — revisão')
  await page.getByLabel('Composição da abertura').selectOption('hero.editorial-offset')
  await editTitle(hero.props.headline+' — edição preservada')
  await page.getByRole('button',{name:'Desfazer composição'}).click()
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-editor="primary"]').waitFor()
  const edited=await page.evaluate(()=>JSON.parse(localStorage.getItem('advocacia-builder-preview')))
  assert.equal(edited.content.headline,hero.props.headline+' — edição preservada')
  assert.equal(edited.puckData.content.find(item=>item.type.startsWith('hero.')).type,hero.type)
  await editTitle(hero.props.headline)
  const variants=[]
  for(const variant of ['hero.editorial-offset','hero.panorama-band','hero.typographic-rail']){
   await page.getByLabel('Composição da abertura').selectOption(variant)
   const changed=await page.evaluate(()=>JSON.parse(localStorage.getItem('advocacia-builder-preview')))
   assert.deepEqual(changed.puckData.content.find(item=>item.type.startsWith('hero.')).props,hero.props)
   variants.push(variant)
  }
  await page.getByLabel('Composição da abertura').selectOption(hero.type)
  await page.getByRole('button',{name:'Desfazer composição'}).click()
  await page.getByLabel('Composição da abertura').selectOption(hero.type)
  await page.screenshot({path:path.join(output,`${slug}-editor.png`)})
  const preview=await context.newPage();preview.on('pageerror',error=>report.errors.push(error.message))
  await preview.goto(`${base}/?generatedPreview=1&capture=1`,{waitUntil:'domcontentloaded'})
  await preview.locator('[data-engine="puck"]').waitFor()
  const views=[]
  for(const [device,width,height] of [['desktop',1440,1000],['mobile',390,844]]){
   await preview.setViewportSize({width,height})
   await preview.evaluate(()=>document.fonts.ready)
   await preview.waitForFunction(()=>[...document.images].every(img=>img.complete&&img.naturalWidth>0))
   await preview.evaluate(()=>scrollTo(0,0))
   await preview.screenshot({path:path.join(output,`${slug}-${device}.png`)})
   const metrics=await preview.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,headline:document.querySelector('h1')?.textContent,images:[...document.images].map(img=>({own:img.src.startsWith('data:image/webp'),loaded:img.naturalWidth>0})),brokenAnchors:[...document.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href')).filter(href=>href.length>1&&!document.getElementById(href.slice(1))),font:getComputedStyle(document.querySelector('h1')).fontFamily,duplicateIds:[...document.querySelectorAll('[id]')].map(e=>e.id).filter((id,index,list)=>list.indexOf(id)!==index)}))
   assert.equal(metrics.overflow,0);assert.equal(metrics.headline,hero.props.headline);assert.equal(metrics.brokenAnchors.length,0);assert.equal(metrics.duplicateIds.length,0);assert(metrics.images.every(img=>img.own&&img.loaded))
   const faq=preview.locator('details').first()
   await faq.locator('summary').click();assert(await faq.evaluate(el=>el.open));await faq.locator('summary').click()
   if(device==='mobile'){
    await preview.getByRole('button',{name:'Abrir menu',exact:true}).click()
    assert(await preview.getByRole('dialog').isVisible())
    await preview.getByRole('button',{name:'Fechar menu',exact:true}).click()
    assert.equal(await preview.getByRole('dialog').count(),0)
   }
   const frameElement=preview.locator('iframe[title^="Localização"]')
   await frameElement.scrollIntoViewIfNeeded()
   let map='UNVERIFIED'
   try{const frame=await(await frameElement.elementHandle()).contentFrame();await frame.waitForFunction(()=>document.body?.innerText.length>20,{},{timeout:20000});map=(await frame.locator('body').innerText()).slice(0,500)}catch{}
   await preview.screenshot({path:path.join(output,`${slug}-${device}-mapa.png`)})
   await preview.screenshot({path:path.join(output,`${slug}-${device}-completo.png`),fullPage:true})
   views.push({device,...metrics,map})
  }
  await preview.setViewportSize({width:1440,height:1000})
  for(const variant of variants){
   await page.getByLabel('Composição da abertura').selectOption(variant)
   await preview.reload({waitUntil:'domcontentloaded'});await preview.locator('h1').waitFor();await preview.evaluate(()=>document.fonts.ready)
   await preview.waitForFunction(()=>[...document.images].every(img=>img.complete))
   await preview.evaluate(()=>{document.querySelector('.mixed-approved').style.filter='grayscale(1)';scrollTo(0,0)})
   await preview.screenshot({path:path.join(output,`${slug}-${variant.split('.')[1]}-cinza.png`)})
  }
  await page.getByLabel('Composição da abertura').selectOption(hero.type)
  report.clients.push({slug,views,variants,backupBytes:JSON.stringify(saved).length})
  await preview.close()
 }
 for(const original of originals){
  await page.getByLabel('Projeto salvo',{exact:true}).selectOption(original.lead.id)
  await page.getByRole('status').filter({hasText:'Piloto aberto:'}).waitFor()
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('advocacia-builder-preview')))
  assert.equal(saved.lead.id,original.lead.id);assert.equal(saved.content.headline,original.content.headline)
 }
 assert.equal(report.errors.length,0)
 report.result=report.clients.every(client=>client.views.every(view=>view.map!=='UNVERIFIED'))?'PASS':'MAP_UNVERIFIED'
}catch(error){report.result='FAIL';report.failure=String(error);process.exitCode=1}
finally{await browser.close();await writeFile(path.join(output,'relatorio.json'),JSON.stringify(report,null,2))}
console.log(JSON.stringify({result:report.result,failure:report.failure,output}))
