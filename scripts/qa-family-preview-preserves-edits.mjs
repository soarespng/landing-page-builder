import { chromium } from 'playwright'

const studioUrl=process.env.STUDIO_URL||'http://127.0.0.1:5173/?studio=1'
const browser=await chromium.launch({headless:true})
const context=await browser.newContext({viewport:{width:1440,height:1000}})
const studio=await context.newPage()
studio.setDefaultTimeout(10000)

try{
 await studio.goto(studioUrl,{waitUntil:'domcontentloaded'})
 const raw={title:'Preview Persistente Advocacia',categoryName:'Advocacia de família',categories:['Direito de família'],phone:'(11) 99999-0000',city:'São Paulo'}
 await studio.locator('.builder-import textarea').first().fill(JSON.stringify(raw))
 await studio.getByRole('button',{name:'Usar JSON colado'}).click()

 const practice=studio.locator('.builder-sections article').filter({has:studio.getByText('Áreas de atuação',{exact:true})})
 const show=practice.getByRole('button',{name:'Exibir'})
 if(await show.count())await show.click()
 await practice.locator('.builder-layout-grid label').filter({hasText:'Largura'}).locator('select').selectOption('narrow')
 await practice.locator('.builder-layout-grid label').filter({hasText:'Alinhamento'}).locator('select').selectOption('right')

 const saved=await studio.evaluate(()=>JSON.parse(localStorage.getItem('advocacia-builder-preview')||'null'))
 const savedPractice=saved?.document?.sections?.find(section=>section.kind==='practice')
 if(savedPractice?.width!=='narrow'||savedPractice?.align!=='right')throw new Error('A edição não chegou ao documento salvo antes da abertura do preview.')

 await studio.evaluate(()=>{window.open=(url)=>{localStorage.setItem('qa-family-preview-url',String(url));return null}})
 await studio.getByRole('button',{name:'Abrir preview Editorial Forest'}).click()
 const target=await studio.evaluate(()=>localStorage.getItem('qa-family-preview-url'))
 if(!target||!target.includes('family=jonatas'))throw new Error(`O botão não abriu o preview Jonatas: ${target}`)
 const preview=await context.newPage()
 preview.setDefaultTimeout(10000)
 await preview.goto(new URL(target,studio.url()).href,{waitUntil:'domcontentloaded'})
 const rendered=preview.locator('.mixed-approved-slot[data-kind="practice"]')
 await rendered.waitFor({state:'visible'})

 const result={
  family:await preview.locator('.mixed-approved').getAttribute('data-family'),
  identity:await preview.locator('.mixed-approved').getAttribute('data-identity'),
  width:await rendered.getAttribute('data-width'),
  align:await rendered.getAttribute('data-align'),
  component:await rendered.getAttribute('data-component'),
 }
 if(result.family!=='jonatas'||result.identity!=='editorial-forest')throw new Error(`Família solicitada não foi aplicada: ${JSON.stringify(result)}`)
 if(result.width!=='narrow'||result.align!=='right')throw new Error(`Edição da seção foi descartada: ${JSON.stringify(result)}`)
 if(result.component!==savedPractice.componentId)throw new Error(`Componente salvo foi substituído pelo default: ${result.component}`)
 console.log(JSON.stringify({result:'PASS',savedEdit:{width:savedPractice.width,align:savedPractice.align,component:savedPractice.componentId},renderedPreview:result},null,2))
}finally{
 await browser.close()
}
