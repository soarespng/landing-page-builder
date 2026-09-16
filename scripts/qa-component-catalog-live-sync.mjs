import { chromium } from 'playwright'

const baseUrl=process.env.STUDIO_URL||'http://127.0.0.1:5173'
const browser=await chromium.launch({headless:true})
const context=await browser.newContext({viewport:{width:1440,height:1000}})
const catalog=await context.newPage()
const studio=await context.newPage()
catalog.setDefaultTimeout(10000)
studio.setDefaultTimeout(10000)

try{
 await catalog.goto(`${baseUrl}/?catalog=1`,{waitUntil:'domcontentloaded'})
 const before=await catalog.locator('.catalog-components>button').count()
 await studio.goto(`${baseUrl}/?studio=1`,{waitUntil:'domcontentloaded'})
 const manifest={schemaVersion:1,id:'practice.live-storage-sync',version:1,name:'Componente sincronizado entre abas',role:'practice',renderer:'practice.editorial-list',requiredData:['practiceAreas'],allowedProps:{},allowedStyles:['surface','density'],fallback:'default'}
 await studio.locator('.builder-component-import textarea').fill(JSON.stringify(manifest))
 await studio.locator('.builder-component-import button').click()

 const liveEntry=catalog.getByText(manifest.name,{exact:true})
 await liveEntry.waitFor({state:'visible'})
 const after=await catalog.locator('.catalog-components>button').count()
 if(after!==before+1)throw new Error(`Catálogo não sincronizou exatamente uma entrada: ${before} → ${after}`)
 console.log(JSON.stringify({result:'PASS',reloadUsed:false,before,after,component:manifest.id},null,2))
}finally{
 await browser.close()
}
