import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const baseUrl=process.env.PUCK_PHASE_3_URL||'http://127.0.0.1:5198'
const output=resolve(process.env.PUCK_PHASE_3_SCREENSHOTS||'exports/puck-phase-3/batch-2')
const raw={title:'M. Mourão Advocacia',categoryName:'Advogado empresarial',categories:['Advogado empresarial','Advogado civil'],phone:'(11) 99999-0000',address:'Av. Paulista, 1000',city:'São Paulo',state:'SP',location:{lat:-23.5614,lng:-46.6559},url:'https://www.google.com/maps/search/?api=1&query=-23.5614,-46.6559',imageUrl:`${baseUrl}/images/generated/jonatas-hero-office-v1.png`,totalScore:4.9,reviewsCount:49,reviews:[{name:'Cliente A',text:'Atendimento claro e cuidadoso em todas as etapas, com explicações objetivas sobre os próximos passos.',stars:5},{name:'Cliente B',text:'Orientação muito atenciosa, comunicação acessível e retorno consistente durante o atendimento.',stars:5},{name:'Cliente C',text:'Equipe disponível e explicações fáceis de compreender desde a primeira conversa.',stars:5}],openingHours:[{day:'Segunda',hours:'09:00 às 18:00'}]}

await mkdir(output,{recursive:true})
const browser=await chromium.launch({headless:true})
const context=await browser.newContext({viewport:{width:1440,height:1100},deviceScaleFactor:1})
try{
 const studio=await context.newPage()
 await studio.goto(`${baseUrl}/?studio=1`,{waitUntil:'domcontentloaded'})
 await studio.locator('.builder-import textarea').first().fill(JSON.stringify(raw))
 await studio.getByRole('button',{name:'Usar JSON colado'}).click()

 const inspect=async(path,label,selectors)=>{
  const page=await context.newPage();const errors=[]
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});page.on('pageerror',error=>errors.push(error.message))
  await page.goto(`${baseUrl}/${path}`,{waitUntil:'networkidle'})
  await page.waitForTimeout(900)
  const counts={}
  for(const [name,selector] of Object.entries(selectors)){await page.locator(selector).first().waitFor();counts[name]=await page.locator(selector).count();await page.locator(selector).first().screenshot({path:resolve(output,`${label}-${name}.png`)})}
  const result={counts,identity:await page.locator('.mixed-approved').getAttribute('data-identity'),engine:await page.locator('main[data-engine]').count()?await page.locator('main[data-engine]').getAttribute('data-engine'):null,errors,map:await page.locator('iframe[src*="maps.google.com/maps"]').count()}
  await page.close();return result
 }

 await studio.getByRole('button',{name:'Editorial Forest Editorial'}).click();await studio.waitForTimeout(400)
 const editorialSelectors={location:'.ja-location',footer:'.ja-footer'}
 const editorialLegacy=await inspect('?generatedPreview=1&capture=1','legacy-editorial',editorialSelectors)
 const editorialPuck=await inspect('?engine=puck&identity=editorial-forest','puck-editorial',editorialSelectors)

 await studio.getByRole('button',{name:'Warm Burgundy Warm'}).click();await studio.waitForTimeout(400)
 const warmSelectors={navigation:'.eb-nav',hero:'.eb-hero'}
 const warmLegacy=await inspect('?generatedPreview=1&capture=1','legacy-warm',warmSelectors)
 const warmPuck=await inspect('?engine=puck&identity=warm-burgundy&proof=warm','puck-warm',warmSelectors)
 await studio.close()

 const pairs={editorialLegacy,editorialPuck,warmLegacy,warmPuck}
 for(const [name,result] of Object.entries(pairs))if(!Object.values(result.counts).every(count=>count===1)||result.errors.length)throw new Error(`${name}: ${JSON.stringify(result)}`)
 if(editorialPuck.identity!=='editorial-forest'||editorialPuck.engine!=='puck'||editorialPuck.map!==1)throw new Error(`Localização Puck inválida: ${JSON.stringify(editorialPuck)}`)
 if(warmPuck.identity!=='warm-burgundy'||warmPuck.engine!=='puck')throw new Error(`Warm Puck inválido: ${JSON.stringify(warmPuck)}`)
 const contentPage=await context.newPage();await contentPage.goto(`${baseUrl}/?engine=puck&identity=warm-burgundy&proof=warm`,{waitUntil:'networkidle'})
 const content={brand:(await contentPage.locator('.eb-nav').innerText()).trim(),headline:(await contentPage.locator('.eb-hero h1').innerText()).trim(),introduction:(await contentPage.locator('.eb-hero-copy>p:nth-of-type(2)').innerText()).trim()};await contentPage.close()
 if(!content.brand.includes('M. Mourão Advocacia')||content.headline.length<20||content.introduction.length<30)throw new Error(`Componente vazio: ${JSON.stringify(content)}`)
 console.log(JSON.stringify({result:'PASS',batch:['location.editorial-map','footer.editorial-columns','navigation.inline-warm','hero.split-portrait'],...pairs,content,screenshots:output},null,2))
}finally{await browser.close()}
