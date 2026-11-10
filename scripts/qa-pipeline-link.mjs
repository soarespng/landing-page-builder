import { chromium } from 'playwright'
import { readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { reviewPilot } from './lib/pilot-browser-qa.mjs'
const root=process.cwd(), base=process.env.QA_URL||'http://127.0.0.1:5199'
const client=readdirSync('clients').filter(name=>/^pipeline-test-\d+$/.test(name)).sort().at(-1)
assert(client,'Execute scripts/pilot-pipeline.test.mjs primeiro.')
const output='test-results/pipeline-link';mkdirSync(output,{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true})
const report={errors:[],checks:[]}
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000}})
 const page=await context.newPage();page.on('pageerror',error=>report.errors.push(error.message))
 const open=async run=>{
  await page.goto(`${base}/?pilot=${client}&run=${run}`,{waitUntil:'domcontentloaded'})
  await page.getByRole('status').filter({hasText:'Piloto aberto:'}).waitFor()
 }
 await open('success')
 await page.frameLocator('iframe').locator('h1').click()
 await page.locator('textarea[id$="_textarea_headline"]:visible').fill('Ajuste fino preservado')
 await page.locator('textarea[id$="_textarea_introduction"]:visible').click()
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('advocacia-builder-preview')).puckData.content[0].props.headline==='Ajuste fino preservado')
 await open('resume')
 assert.equal(await page.frameLocator('iframe').locator('h1').innerText(),'Piloto de teste')
 await open('success')
 assert.equal(await page.frameLocator('iframe').locator('h1').innerText(),'Ajuste fino preservado')
 await page.screenshot({path:`${output}/editor.png`})
 const pending=await page.request.get(`${base}/__pilot-run?client=${client}&run=dry`)
 assert.equal(pending.status(),409)
 const invalid=await page.request.get(`${base}/__pilot-run?client=..&run=..`)
 assert.equal(invalid.status(),404)
 report.checks.push('ready link, pending blocked, invalid path rejected, separate runs and saved edits restored')
 await reviewPilot({root,directory:resolve(root,'clients',client,'runs/success'),url:base})
 report.checks.push('real browser QA runner on synthetic pilot, desktop and mobile')
 assert.deepEqual(report.errors,[]);report.result='PASS'
}finally{writeFileSync(`${output}/report.json`,JSON.stringify(report,null,2));await browser.close()}
console.log(report)
