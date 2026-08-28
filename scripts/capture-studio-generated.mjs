import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const baseUrl=process.env.SCREENSHOT_URL||'http://127.0.0.1:4173'
const outputRoot=path.resolve(process.env.SCREENSHOT_OUTPUT||'exports/studio-generated')
const families=['jonatas','erica','leticia']
const viewports=[{id:'mobile',width:390,height:844},{id:'tablet',width:820,height:1180},{id:'desktop',width:1440,height:1000}]
const auditWidths=[320,375,430,768,1024,1280,1440,1600]
const inspect=()=>{const root=document.documentElement;const ids=[...document.querySelectorAll('[id]')].map(element=>element.id);const ctas=[...document.querySelectorAll('a')].map(anchor=>anchor.textContent?.trim()).filter(Boolean);return{scrollWidth:root.scrollWidth,clientWidth:root.clientWidth,scrollHeight:root.scrollHeight,emptyHref:document.querySelectorAll('a:not([href]),a[href=""],a[href="#"]').length,brokenImages:[...document.images].filter(image=>!image.complete||image.naturalWidth===0).length,duplicateIds:[...new Set(ids.filter((id,index)=>ids.indexOf(id)!==index))],h1Count:document.querySelectorAll('h1').length,overlongHeadings:[...document.querySelectorAll('h1,h2,h3')].filter(heading=>(heading.textContent?.trim().length||0)>120).length,emptyMediaSlots:[...document.querySelectorAll('.ja-hero-photo,.eb-photo-halo,.los-hero-visual,.ja-map-embed')].filter(slot=>!slot.querySelector('img,iframe')).length,veryTallEmptySections:[...document.querySelectorAll('section')].filter(section=>section.getBoundingClientRect().height>innerHeight*1.8&&section.innerText.trim().length<180).length,duplicateCtas:[...new Set(ctas.filter((label,index)=>ctas.indexOf(label)!==index))]}}
await mkdir(outputRoot,{recursive:true})
const browser=await chromium.launch({headless:true});const report=[]
try{
 for(const family of families){
  const directory=path.join(outputRoot,family);await mkdir(directory,{recursive:true})
  for(const viewport of viewports){
   const page=await browser.newPage({viewport:{width:viewport.width,height:viewport.height}});const errors=[]
   page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});page.on('pageerror',error=>errors.push(error.message))
   await page.goto(`${baseUrl}/?generatedPreview=demo&family=${family}`,{waitUntil:'networkidle',timeout:20_000})
   await page.evaluate(()=>document.fonts.ready);const dimensions=await page.evaluate(()=>({scrollWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth,scrollHeight:document.documentElement.scrollHeight}))
   const qa=await page.evaluate(inspect);const file=path.join(directory,`${viewport.id}-${viewport.width}x${viewport.height}.png`);await page.screenshot({path:file,fullPage:true,animations:'disabled'})
   report.push({family,viewport:viewport.id,width:viewport.width,file:path.relative(process.cwd(),file),pageHeight:dimensions.scrollHeight,horizontalOverflow:Math.max(0,dimensions.scrollWidth-dimensions.clientWidth),consoleErrors:errors,...qa})
   console.log(`studio gerado: ${family}/${viewport.id}`);await page.close()
  }
}
for(const width of auditWidths){const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});page.on('pageerror',error=>errors.push(error.message));await page.goto(`${baseUrl}/?generatedPreview=demo&family=leticia`,{waitUntil:'networkidle',timeout:20_000});const qa=await page.evaluate(inspect);report.push({family:'leticia',viewport:`audit-${width}`,width,file:'',pageHeight:qa.scrollHeight,horizontalOverflow:Math.max(0,qa.scrollWidth-qa.clientWidth),consoleErrors:errors,...qa});await page.close()}
}finally{await browser.close()}
await writeFile(path.join(outputRoot,'report.json'),`${JSON.stringify(report,null,2)}\n`)
const failures=report.filter(item=>item.horizontalOverflow>1||item.consoleErrors.length||item.emptyHref||item.brokenImages||item.duplicateIds.length||item.h1Count!==1||item.overlongHeadings||item.emptyMediaSlots||item.veryTallEmptySections)
for(const item of report)console.log(`${item.family.padEnd(8)} ${item.viewport.padEnd(7)} ${String(item.pageHeight).padStart(5)}px overflow=${item.horizontalOverflow}px errors=${item.consoleErrors.length}`)
if(failures.length)process.exitCode=1
