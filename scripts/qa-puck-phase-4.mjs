import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const baseUrl=process.env.PUCK_PHASE4_URL||'http://127.0.0.1:5199'
const browser=await chromium.launch({headless:true})
const context=await browser.newContext({viewport:{width:1440,height:900}})
const errors=[]
const studio=await context.newPage()
studio.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
studio.on('pageerror',error=>errors.push(error.message))
await studio.goto(`${baseUrl}/?studio=1`,{waitUntil:'networkidle'})
await studio.locator('[data-editor="primary"]').waitFor()
const canvas=studio.frames().find(frame=>frame.url()==='about:srcdoc')
assert(canvas,'Puck canvas iframe not found')
await canvas.getByText('Clareza jurídica para compreender o cenário.',{exact:true}).click()
const headline=studio.locator('input[name="headline"]:visible').first()
await headline.fill('Título editado no Studio Puck')
await headline.blur()
await studio.waitForFunction(()=>JSON.parse(localStorage.getItem('advocacia-builder-preview')||'{}').puckData?.content?.some(item=>item.props?.headline==='Título editado no Studio Puck'))

const preview=await context.newPage()
preview.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
preview.on('pageerror',error=>errors.push(error.message))
await preview.goto(`${baseUrl}/?generatedPreview=1&capture=1`,{waitUntil:'networkidle'})
assert.equal(await preview.locator('[data-render-path="shared"]').count(),1)
assert.equal(await preview.getByText('Título editado no Studio Puck',{exact:true}).count(),1)

const forced=await context.newPage()
forced.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
forced.on('pageerror',error=>errors.push(error.message))
await forced.goto(`${baseUrl}/?generatedPreview=1&family=jonatas&capture=1`,{waitUntil:'networkidle'})
assert.equal(await forced.locator('[data-identity="editorial-forest"]').count(),1)
assert.equal(await forced.getByText('Título editado no Studio Puck',{exact:true}).count(),1)
assert.deepEqual(errors,[])
console.log(JSON.stringify({result:'PASS',editor:'puck',preview:'shared Render',forcedIdentity:'editorial-forest',edit:'Título editado no Studio Puck',errors},null,2))
await browser.close()
