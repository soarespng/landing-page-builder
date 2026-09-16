import { chromium } from 'playwright'

const studioUrl=process.env.STUDIO_URL||'http://127.0.0.1:5173/?studio=1'
const browser=await chromium.launch({headless:true})
const context=await browser.newContext({viewport:{width:1440,height:1000}})
const page=await context.newPage()
page.setDefaultTimeout(10000)

try{
 await page.addInitScript(()=>localStorage.setItem('advocacia-component-catalog-v1','{json-corrompido'))
 await page.goto(studioUrl,{waitUntil:'domcontentloaded'})
 await page.getByRole('status').filter({hasText:'catálogo salvo está corrompido'}).waitFor({state:'visible'})

 await page.evaluate(()=>localStorage.removeItem('advocacia-component-catalog-v1'))
 await page.locator('.builder-family button').filter({hasText:'Warm Burgundy'}).click()
 const manifest={schemaVersion:1,id:'documents.renderer-inexistente',version:1,name:'Componente com renderer ausente',role:'documents',renderer:'documents.renderer-que-nao-existe',requiredData:[],allowedProps:{},allowedStyles:['surface'],fallback:'default'}
 await page.locator('.builder-component-import textarea').fill(JSON.stringify(manifest))
 await page.locator('.builder-component-import button').click()

 const addSelect=page.locator('.builder-add select')
 await addSelect.selectOption(`${manifest.id}@${manifest.version}`)
 const error=page.getByRole('status').filter({hasText:'estrutura de renderização que não está instalada'})
 await error.waitFor({state:'visible'})

 await addSelect.selectOption('content.structured-statement@1')
 await page.getByRole('status').filter({hasText:'foi adicionado à página'}).waitFor({state:'visible'})
 const added=page.locator('.builder-sections article').filter({has:page.getByText('Contexto',{exact:true})})
 if(await added.count()!==1)throw new Error('O seletor de adicionar não se recuperou após o erro.')
 console.log(JSON.stringify({result:'PASS',corruptedStorageWarning:true,unknownRendererWarning:true,addRecovered:true},null,2))
}finally{
 await browser.close()
}
