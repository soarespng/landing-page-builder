import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const baseUrl=process.env.PUCK_PHASE_3_URL||'http://127.0.0.1:5198'
const output=resolve(process.env.PUCK_PHASE_3_SCREENSHOTS||'exports/puck-phase-3/batch-1')
const components={
 navigation:'.ja-header',
 profile:'.ja-about',
 process:'.ja-process',
 reviews:'.ja-reviews',
}
const raw={
 title:'M. Mourão Advocacia',
 categoryName:'Advogado empresarial',
 categories:['Advogado empresarial','Advogado civil'],
 phone:'(11) 99999-0000',
 address:'Av. Paulista, 1000',
 city:'São Paulo',
 state:'SP',
 location:{lat:-23.5614,lng:-46.6559},
 imageUrl:`${baseUrl}/images/generated/jonatas-hero-office-v1.png`,
 totalScore:4.9,
 reviewsCount:49,
 reviews:[
  {name:'Cliente A',text:'Atendimento claro e cuidadoso em todas as etapas, com explicações objetivas sobre os próximos passos.',stars:5},
  {name:'Cliente B',text:'Orientação muito atenciosa, comunicação acessível e retorno consistente durante o atendimento.',stars:5},
  {name:'Cliente C',text:'Equipe disponível e explicações fáceis de compreender desde a primeira conversa.',stars:5},
 ],
 openingHours:[{day:'Segunda',hours:'09:00 às 18:00'}],
}

await mkdir(output,{recursive:true})
const browser=await chromium.launch({headless:true})
const context=await browser.newContext({viewport:{width:1440,height:1100},deviceScaleFactor:1})
try{
 const setup=await context.newPage()
 await setup.goto(`${baseUrl}/?studio=1`,{waitUntil:'domcontentloaded'})
 await setup.locator('.builder-import textarea').first().fill(JSON.stringify(raw))
 await setup.getByRole('button',{name:'Usar JSON colado'}).click()
 await setup.getByRole('button',{name:'Editorial Forest Editorial'}).click()
 await setup.waitForTimeout(500)
 await setup.close()

 const inspect=async(path,label)=>{
  const page=await context.newPage();const errors=[]
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto(`${baseUrl}/${path}`,{waitUntil:'networkidle'})
  for(const selector of Object.values(components))await page.locator(selector).first().waitFor()
  await page.waitForTimeout(900)
  const counts={}
  for(const [name,selector] of Object.entries(components)){
   counts[name]=await page.locator(selector).count()
   await page.locator(selector).first().screenshot({path:resolve(output,`${label}-${name}.png`)})
  }
  const engineNode=page.locator('main[data-engine]')
  const result={counts,reviews:await page.locator('.ja-reviews blockquote').count(),identity:await page.locator('.mixed-approved').getAttribute('data-identity'),engine:await engineNode.count()?await engineNode.getAttribute('data-engine'):null,errors}
  await page.close()
  return result
 }

 const legacy=await inspect('?generatedPreview=1&capture=1','legacy')
 const puck=await inspect('?engine=puck&identity=editorial-forest','puck')
 const allOne=Object.values(puck.counts).every(count=>count===1)
 if(!allOne||puck.reviews!==3||puck.identity!=='editorial-forest'||puck.engine!=='puck'||puck.errors.length)throw new Error(`Falha no lote Puck: ${JSON.stringify(puck)}`)
 if(!Object.values(legacy.counts).every(count=>count===1)||legacy.reviews!==3||legacy.errors.length)throw new Error(`Referência legada inválida: ${JSON.stringify(legacy)}`)
 console.log(JSON.stringify({result:'PASS',batch:['navigation.inline-editorial','content.editorial-profile','process.split-sequence','social-proof.editorial-grid'],legacy,puck,screenshots:output},null,2))
}finally{await browser.close()}
