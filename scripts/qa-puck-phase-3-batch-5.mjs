import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const baseUrl=process.env.PUCK_PHASE_3_URL||'http://127.0.0.1:5198'
const output=resolve(process.env.PUCK_PHASE_3_SCREENSHOTS||'exports/puck-phase-3/batch-5')
const selectors={process:'.los-r1-process',reviews:'.los-r1-reputation',faq:'.los-r1-faq',location:'.los-r1-contact',footer:'.los-r1-footer'}
const raw={title:'M. Mourão Advocacia',categoryName:'Advogado empresarial',categories:['Advogado empresarial','Advogado civil'],phone:'(11) 99999-0000',website:'https://example.com',address:'Av. Paulista, 1000',neighborhood:'Bela Vista',city:'São Paulo',state:'SP',location:{lat:-23.5614,lng:-46.6559},url:'https://www.google.com/maps/search/?api=1&query=-23.5614,-46.6559',imageUrl:`${baseUrl}/images/generated/jonatas-hero-office-v1.png`,totalScore:4.9,reviewsCount:49,reviews:[{name:'Cliente A',text:'Atendimento claro e cuidadoso em todas as etapas, com explicações objetivas sobre os próximos passos.',stars:5},{name:'Cliente B',text:'Orientação muito atenciosa, comunicação acessível e retorno consistente durante o atendimento.',stars:5},{name:'Cliente C',text:'Equipe disponível e explicações fáceis de compreender desde a primeira conversa.',stars:5}],openingHours:[{day:'Segunda',hours:'09:00 às 18:00'}]}

await mkdir(output,{recursive:true})
const browser=await chromium.launch({headless:true})
const context=await browser.newContext({viewport:{width:1440,height:1100},deviceScaleFactor:1})
try{
 const studio=await context.newPage();await studio.goto(`${baseUrl}/?studio=1`,{waitUntil:'domcontentloaded'});await studio.locator('.builder-import textarea').first().fill(JSON.stringify(raw));await studio.getByRole('button',{name:'Usar JSON colado'}).click();await studio.getByRole('button',{name:'Navy Mint Clean estruturado'}).click();await studio.waitForTimeout(400)
 const inspect=async(path,label)=>{const page=await context.newPage();const errors=[];page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});page.on('pageerror',error=>errors.push(error.message));await page.goto(`${baseUrl}/${path}`,{waitUntil:'networkidle'});await page.waitForTimeout(900);const counts={};for(const [name,selector] of Object.entries(selectors)){await page.locator(selector).first().waitFor();counts[name]=await page.locator(selector).count();await page.locator(selector).first().screenshot({path:resolve(output,`${label}-${name}.png`)})}const faq=page.locator('.los-r1-faq details');const first=faq.first();await first.locator('summary').click();const result={counts,identity:await page.locator('.mixed-approved').getAttribute('data-identity'),engine:await page.locator('main[data-engine]').count()?await page.locator('main[data-engine]').getAttribute('data-engine'):null,errors,steps:await page.locator('.los-r1-process li').count(),reviews:await page.locator('.los-r1-reputation blockquote').count(),faqs:await faq.count(),faqOpened:await first.getAttribute('open')!==null,map:await page.locator('.los-r1-map iframe[src*="maps.google.com/maps"]').count(),finalAction:await page.locator('.los-r1-final').count(),footerText:(await page.locator('.los-r1-footer').innerText()).trim()};await page.close();return result}
 const legacy=await inspect('?generatedPreview=1&capture=1','legacy')
 const puck=await inspect('?engine=puck&identity=navy-mint&proof=structured','puck')
 await studio.close()
 for(const [name,result] of Object.entries({legacy,puck}))if(!Object.values(result.counts).every(count=>count===1)||result.errors.length||result.steps!==3||result.reviews!==3||result.faqs<3||!result.faqOpened||result.map!==1||result.finalAction!==1||!result.footerText.includes('M. Mourão Advocacia'))throw new Error(`${name}: ${JSON.stringify(result)}`)
 if(puck.identity!=='navy-mint'||puck.engine!=='puck')throw new Error(`Puck estruturado inválido: ${JSON.stringify(puck)}`)
 console.log(JSON.stringify({result:'PASS',batch:['process.numbered-grid','social-proof.compact-grid','faq.wide-accordion','location.structured-map','footer.structured-columns'],legacy,puck,screenshots:output},null,2))
}finally{await browser.close()}
