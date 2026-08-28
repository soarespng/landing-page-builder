import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const baseUrl=process.env.SCREENSHOT_URL||'http://127.0.0.1:4173'
const outputRoot=path.resolve(process.env.SCREENSHOT_OUTPUT||'exports/screenshots')
const models=[
 {id:'jonatas',path:'/?preview=jonatas'},
 {id:'erica',path:'/?preview=erica'},
 {id:'leticia',path:'/?preview=leticia'},
]
const viewports=[
 {id:'mobile',width:390,height:844},
 {id:'tablet',width:820,height:1180},
 {id:'desktop',width:1440,height:1000},
]

await mkdir(outputRoot,{recursive:true})
const browser=await chromium.launch({headless:true})
const report=[]

try{
 for(const model of models){
  const modelDir=path.join(outputRoot,model.id)
  await mkdir(modelDir,{recursive:true})
  for(const viewport of viewports){
   const page=await browser.newPage({viewport:{width:viewport.width,height:viewport.height},deviceScaleFactor:1})
   const consoleErrors=[]
   page.on('console',message=>{if(message.type()==='error')consoleErrors.push(message.text())})
   page.on('pageerror',error=>consoleErrors.push(error.message))
   await page.goto(`${baseUrl}${model.path}`,{waitUntil:'domcontentloaded',timeout:15_000})
   await page.evaluate(async()=>{const ready=(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(image=>image.complete?Promise.resolve():new Promise(resolve=>{image.addEventListener('load',resolve,{once:true});image.addEventListener('error',resolve,{once:true})})))})();await Promise.race([ready,new Promise(resolve=>setTimeout(resolve,5_000))])})
   await page.waitForTimeout(400)
   const dimensions=await page.evaluate(()=>({scrollWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth,scrollHeight:document.documentElement.scrollHeight}))
   const file=path.join(modelDir,`${viewport.id}-${viewport.width}x${viewport.height}.png`)
   await page.screenshot({path:file,fullPage:true,animations:'disabled'})
   report.push({model:model.id,viewport:viewport.id,width:viewport.width,height:viewport.height,file:path.relative(process.cwd(),file),pageHeight:dimensions.scrollHeight,horizontalOverflow:Math.max(0,dimensions.scrollWidth-dimensions.clientWidth),consoleErrors})
   console.log(`capturado ${model.id}/${viewport.id}`)
   await page.close()
  }
 }
}finally{await browser.close()}

await writeFile(path.join(outputRoot,'report.json'),`${JSON.stringify(report,null,2)}\n`)
const failures=report.filter(item=>item.horizontalOverflow>1||item.consoleErrors.length)
for(const item of report)console.log(`${item.model.padEnd(8)} ${item.viewport.padEnd(7)} ${String(item.pageHeight).padStart(5)}px overflow=${item.horizontalOverflow}px errors=${item.consoleErrors.length}`)
if(failures.length){console.error(`QA encontrou problemas em ${failures.length} captura(s). Consulte ${path.join(outputRoot,'report.json')}`);process.exitCode=1}
