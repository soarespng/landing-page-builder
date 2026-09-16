import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'

const base=process.env.STUDIO_URL||'http://127.0.0.1:5173/?studio=1'
const datasetPath=process.env.STUDIO_DATASET||'/home/deck/Desktop/projeto-advocacia/dataset_crawler-google-places_2026-08-19_04-09-17-663.json'
const dataset=JSON.parse(await readFile(datasetPath,'utf8'))
const businesses=Array.isArray(dataset)?dataset:dataset.results||dataset.places||[dataset]
const business=businesses.find(item=>String(item.title||item.name||'').toLocaleLowerCase('pt-BR').includes('m. mourão'))||businesses[0]
if(!business)throw new Error('Nenhum negócio disponível para o QA do catálogo.')

const browser=await chromium.launch({headless:true})
const page=await browser.newPage({viewport:{width:1440,height:1000}})
page.setDefaultTimeout(8000)
const consoleErrors=[]
page.on('console',message=>{if(message.type()==='error')consoleErrors.push(message.text())})

try{
 await page.goto(base,{waitUntil:'networkidle'})
 console.log('qa: studio carregado')
 await page.locator('.builder-import textarea').first().fill(JSON.stringify(business))
 await page.getByRole('button',{name:'Usar JSON colado'}).click()
 await page.locator('.builder-family button').filter({hasText:'Editorial Forest'}).click()
 console.log('qa: dados e identidade carregados')

 const manifest={schemaVersion:1,id:'practice.catalog-cross-identity',version:1,name:'Áreas em galeria estruturada',role:'practice',renderer:'practice.editorial-list',requiredData:['practiceAreas'],allowedProps:{},allowedStyles:['surface','density','emphasis','shape','layout'],fallback:'default'}
 await page.locator('.builder-component-import textarea').fill(JSON.stringify(manifest))
 await page.locator('.builder-component-import button').click()
 await page.getByRole('link',{name:'Catálogo'}).click()
 await page.waitForLoadState('networkidle')
 const catalogEntry=page.getByText('Áreas em galeria estruturada',{exact:true})
 if(await catalogEntry.count()!==1)throw new Error('Componente importado não apareceu no catálogo visual.')
 console.log('qa: catálogo visual confirmado')

 await page.goto(base,{waitUntil:'networkidle'})
 await page.locator('.builder-import textarea').first().fill(JSON.stringify(business))
 await page.getByRole('button',{name:'Usar JSON colado'}).click()
 await page.locator('.builder-family button').filter({hasText:'Editorial Forest'}).click()
 const practiceCard=page.locator('.builder-sections article').filter({has:page.getByText('Áreas de atuação',{exact:true})})
 if(await practiceCard.count()!==1)throw new Error('Seção Áreas de atuação não foi criada para o mesmo JSON.')
 const show=practiceCard.getByRole('button',{name:'Exibir'})
 if(await show.count())await show.click()
 console.log('qa: seção de atuação habilitada')
 await practiceCard.locator('label.builder-component-option').filter({hasText:'Componente'}).locator('select').selectOption('practice.catalog-cross-identity@1')
 await page.waitForTimeout(1200)

 const frame=page.frameLocator('iframe.builder-preview-frame')
 const slots=await frame.locator('[data-kind]').evaluateAll(nodes=>nodes.map(node=>({kind:node.getAttribute('data-kind'),component:node.getAttribute('data-component'),variant:node.getAttribute('data-variant')})))
 console.log('qa: slots renderizados',JSON.stringify(slots))
 const rendered=frame.locator('.mixed-approved-slot[data-kind="practice"][data-component="practice.catalog-cross-identity"]')
 await rendered.waitFor({state:'visible'})
 const text=(await rendered.innerText()).trim()
 if(text.length<20)throw new Error('Componente de atuação foi ativado, mas renderizou vazio.')
 const identity=await frame.locator('[data-identity="editorial-forest"]').count()
 const sourceVariant=await rendered.getAttribute('data-variant')
 if(!identity||sourceVariant!=='leticia')throw new Error('Estrutura cruzada não preservou identidade ativa e variante de origem.')
 if(consoleErrors.length)throw new Error(`Erros no console: ${consoleErrors.join(' | ')}`)
 console.log(JSON.stringify({business:business.title||business.name,catalog:'PASS',activation:'PASS',nonEmptyCharacters:text.length,activeIdentity:'editorial-forest',sourceStructure:'leticia',consoleErrors:0},null,2))
}finally{
 await browser.close()
}
