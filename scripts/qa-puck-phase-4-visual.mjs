import {chromium} from 'playwright'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import path from 'node:path'

const baseUrl=process.env.PUCK_PHASE4_URL||'http://127.0.0.1:5199'
const output=path.resolve(process.env.PUCK_PHASE4_SCREENSHOTS||'exports/puck-phase-4')
const dataset='/home/deck/Desktop/projeto-advocacia/dataset_crawler-google-places_2026-08-19_04-09-17-663.json'
const families=['erica','jonatas','leticia']
const identities={erica:'warm-burgundy',jonatas:'editorial-forest',leticia:'navy-mint'}
const viewports=[390,820,1440]
await mkdir(output,{recursive:true})
const browser=await chromium.launch({headless:true})
const context=await browser.newContext()

async function importRaw(raw){
 const page=await context.newPage();await page.goto(`${baseUrl}/?studio=legacy`,{waitUntil:'networkidle'});const input=page.locator('textarea[placeholder*="Google Maps"]');await input.fill(raw);await page.getByRole('button',{name:'Usar JSON colado'}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('advocacia-builder-preview')||'{}').lead?.name?.value);await page.close()
}

const cases=[
 {id:'rich',setup:async()=>{const businesses=JSON.parse(await readFile(dataset,'utf8'));const selected=businesses.find(item=>Array.isArray(item.reviews)&&item.reviews.filter(review=>review.text).length>=3&&item.imageUrl)||businesses[0];await importRaw(JSON.stringify(selected))},url:family=>`?generatedPreview=1&family=${family}&capture=1`},
 {id:'medium',setup:async()=>{},url:family=>`?generatedPreview=demo&family=${family}&capture=1`},
 {id:'poor',setup:async()=>importRaw(JSON.stringify({title:'Silva Advocacia',categoryName:'Escritório de advocacia',city:'Campinas',phone:'1930004000'})),url:family=>`?generatedPreview=1&family=${family}&capture=1`},
]
const report=[]
for(const dataCase of cases){
 await dataCase.setup()
 for(const family of families)for(const width of viewports){
  const page=await context.newPage({viewport:{width,height:900}});const errors=[];page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});page.on('pageerror',error=>errors.push(error.message));await page.goto(`${baseUrl}/${dataCase.url(family)}`,{waitUntil:'networkidle'});await page.locator('[data-render-path="shared"]').waitFor();const metrics=await page.evaluate(()=>({identity:document.querySelector('[data-identity]')?.getAttribute('data-identity'),engine:document.querySelector('[data-engine]')?.getAttribute('data-engine'),overflow:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth),height:document.documentElement.scrollHeight,sections:document.querySelectorAll('section,footer,nav').length}));const file=`${dataCase.id}-${family}-${width}.png`;await page.screenshot({path:path.join(output,file),fullPage:true});report.push({case:dataCase.id,family,width,file,errors,...metrics});await page.close()
 }
}
await browser.close()
const failures=report.filter(item=>item.errors.length||item.overflow!==0||item.identity!==identities[item.family]||item.engine!=='puck'||item.sections<4)
await writeFile(path.join(output,'report.json'),JSON.stringify({result:failures.length?'FAIL':'PASS',screenshots:report.length,failures,report},null,2))
console.log(JSON.stringify({result:failures.length?'FAIL':'PASS',screenshots:report.length,failures,output},null,2))
if(failures.length)process.exitCode=1
