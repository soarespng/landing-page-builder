import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'

const baseUrl=process.env.M02_R1_URL||'http://127.0.0.1:5197'
const dataset=JSON.parse(await readFile('dataset_crawler-google-places_2026-08-19_04-09-17-663.json','utf8'))
const business=dataset.find(entry=>entry.title.startsWith('Advogado Josué Louzeiro'))
const browser=await chromium.launch({headless:true})
const results=[]
try{
 const context=await browser.newContext({viewport:{width:390,height:844}})
 const studio=await context.newPage()
 await studio.goto(`${baseUrl}/?studio=1`,{waitUntil:'networkidle'})
 await studio.locator('.builder-import textarea').fill(JSON.stringify(business))
 await studio.getByRole('button',{name:'Usar JSON colado'}).click()
 await studio.locator('.builder-family button').filter({hasText:'Leticia'}).click()
 const page=await context.newPage();const errors=[]
 page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
 page.on('pageerror',error=>errors.push(error.message))
 await page.goto(`${baseUrl}/?generatedPreview=1`,{waitUntil:'networkidle'})
 const check=async(name,test)=>{try{results.push({action:name,result:await test()?'PASS':'FAIL'})}catch{results.push({action:name,result:'FAIL'})}}
 await check('Navbar menu',async()=>{await page.locator('.los-menu-btn').click();await page.waitForFunction(()=>document.body.style.overflow==='hidden');const open=await page.locator('.los-menu.open').isVisible();await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('.los-menu.open')&&document.body.style.overflow!=='hidden');return open})
 await check('CTA hero',async()=>/^https?:\/\/|^mailto:|^tel:/.test(await page.locator('.los-r1-primary').getAttribute('href')||''))
 await check('Secondary action',async()=>await page.locator('.los-r1-actions a[href="#servicos"]').count()===1)
 await check('Practice accordion',async()=>{const item=page.locator('.los-r1-practice details').first();await item.locator('summary').click();return await item.evaluate(node=>node.open)})
 await check('FAQ accordion',async()=>{const item=page.locator('.los-r1-faq details').first();await item.locator('summary').click();return await item.evaluate(node=>node.open)})
 await check('Location action',async()=>await page.locator('.los-r1-contact-actions a').count()>0)
 await check('Final CTA',async()=>await page.locator('.los-r1-final a').count()===1)
 await check('Footer links',async()=>await page.locator('.los-r1-footer a[href]').count()>=4)
 const metrics=await page.evaluate(()=>({overflow:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth),bodyOverflow:getComputedStyle(document.body).overflow,practiceCount:document.querySelectorAll('.los-r1-practice').length,h1Count:document.querySelectorAll('h1').length}))
 console.log(JSON.stringify({results,metrics,consoleErrors:errors},null,2))
 if(results.some(item=>item.result==='FAIL')||metrics.overflow||metrics.practiceCount!==1||metrics.h1Count!==1||errors.length)process.exitCode=1
}finally{await browser.close()}
