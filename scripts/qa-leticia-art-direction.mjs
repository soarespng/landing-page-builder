import { chromium } from 'playwright'

const studioUrl=process.env.STUDIO_URL||'http://127.0.0.1:5173/?studio=1'
const expected={sharp:'2px',soft:'18px',organic:'32px',mixed:'10px'}
const browser=await chromium.launch({headless:true})
const page=await browser.newPage({viewport:{width:1440,height:1000}})
page.setDefaultTimeout(10000)

try{
 await page.goto(studioUrl,{waitUntil:'networkidle'})
 const raw={title:'Teste Art Direction',categoryName:'Advocacia de família',categories:['Direito de família'],phone:'(11) 99999-0000',city:'São Paulo'}
 await page.locator('.builder-import textarea').first().fill(JSON.stringify(raw))
 await page.getByRole('button',{name:'Usar JSON colado'}).click()
 const geometry=page.locator('.builder-art-direction label').filter({hasText:'Geometria'}).locator('select')
 const frame=page.frameLocator('iframe.builder-preview-frame')
 const results={}

 for(const [value,radius] of Object.entries(expected)){
  await geometry.selectOption(value)
  const root=frame.locator('.mixed-approved[data-family="leticia"]')
  await root.waitFor({state:'visible'})
  await root.evaluate((node,expectedValue)=>new Promise((resolve,reject)=>{
   const started=performance.now()
   const check=()=>{
    if(node.getAttribute('data-geometry')===expectedValue)return resolve(true)
    if(performance.now()-started>4000)return reject(new Error(`data-geometry não chegou ao preview: ${expectedValue}`))
    requestAnimationFrame(check)
   }
   check()
  }),value)
  const cta=frame.locator('.los-r1-primary')
  await cta.waitFor({state:'visible'})
  const computed=await cta.evaluate(element=>getComputedStyle(element).borderTopLeftRadius)
  if(computed!==radius)throw new Error(`${value}: esperado ${radius}, recebido ${computed}`)
  results[value]=computed
 }

 if(new Set(Object.values(results)).size!==Object.keys(expected).length)throw new Error('Os valores de geometria não produziram raios distintos.')
 console.log(JSON.stringify({family:'leticia',selector:'.los-r1-primary',result:'PASS',computedBorderRadius:results},null,2))
}finally{
 await browser.close()
}
