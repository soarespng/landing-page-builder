import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'

const baseUrl=process.env.PREVIEW_CAPTURE_URL||'http://127.0.0.1:5176'
const dataset=JSON.parse(await readFile('dataset_crawler-google-places_2026-08-19_04-09-17-663.json','utf8'))
const business=dataset.find(entry=>entry.title.startsWith('Advogado Josué Louzeiro'))
if(!business)throw new Error('Lead de QA não encontrado.')
const identifier=`qa-preview-${Date.now()}`
const browser=await chromium.launch({headless:true})
try{
 const context=await browser.newContext();const studio=await context.newPage()
 await studio.goto(`${baseUrl}/?studio=1`,{waitUntil:'networkidle'})
 await studio.locator('.builder-import textarea').fill(JSON.stringify(business))
 await studio.getByRole('button',{name:'Usar JSON colado'}).click()
 const preview=await context.newPage();await preview.goto(`${baseUrl}/?generatedPreview=1`,{waitUntil:'networkidle'})
 const tools=preview.locator('.preview-capture-tools');if(!await tools.isVisible())throw new Error('Controle de captura não apareceu no preview.')
 await tools.locator('input').fill(identifier)
 await tools.getByRole('button',{name:'Gerar prints dos 3 modelos'}).click()
 await preview.waitForFunction(()=>document.querySelector('.preview-capture-tools p')?.textContent?.startsWith('Concluído:'),undefined,{timeout:90_000})
 console.log(await tools.locator('p').textContent())
 await context.close()
}finally{await browser.close()}
