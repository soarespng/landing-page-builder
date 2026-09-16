import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const baseUrl=process.env.PUCK_PHASE_3_URL||'http://127.0.0.1:5198'
const output=resolve(process.env.PUCK_PHASE_3_SCREENSHOTS||'exports/puck-phase-3/batch-4')
const raw={title:'M. Mourão Advocacia',categoryName:'Advogado empresarial',categories:['Advogado empresarial','Advogado civil'],phone:'(11) 99999-0000',address:'Av. Paulista, 1000',city:'São Paulo',state:'SP',location:{lat:-23.5614,lng:-46.6559},url:'https://www.google.com/maps/search/?api=1&query=-23.5614,-46.6559',imageUrl:`${baseUrl}/images/generated/jonatas-hero-office-v1.png`,totalScore:4.9,reviewsCount:49,reviews:[{name:'Cliente A',text:'Atendimento claro e cuidadoso em todas as etapas, com explicações objetivas sobre os próximos passos.',stars:5},{name:'Cliente B',text:'Orientação muito atenciosa, comunicação acessível e retorno consistente durante o atendimento.',stars:5},{name:'Cliente C',text:'Equipe disponível e explicações fáceis de compreender desde a primeira conversa.',stars:5}],openingHours:[{day:'Segunda',hours:'09:00 às 18:00'}]}

await mkdir(output,{recursive:true})
const browser=await chromium.launch({headless:true})
const context=await browser.newContext({viewport:{width:1440,height:1100},deviceScaleFactor:1})
try{
 const studio=await context.newPage();await studio.goto(`${baseUrl}/?studio=1`,{waitUntil:'domcontentloaded'});await studio.locator('.builder-import textarea').first().fill(JSON.stringify(raw));await studio.getByRole('button',{name:'Usar JSON colado'}).click()
 const inspect=async(path,label,selectors)=>{const page=await context.newPage();const errors=[];page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});page.on('pageerror',error=>errors.push(error.message));await page.goto(`${baseUrl}/${path}`,{waitUntil:'networkidle'});await page.waitForTimeout(900);const counts={};for(const [name,selector] of Object.entries(selectors)){await page.locator(selector).first().waitFor();counts[name]=await page.locator(selector).count();await page.locator(selector).first().screenshot({path:resolve(output,`${label}-${name}.png`)})}const result={counts,identity:await page.locator('.mixed-approved').getAttribute('data-identity'),engine:await page.locator('main[data-engine]').count()?await page.locator('main[data-engine]').getAttribute('data-engine'):null,errors};return{page,result}}

 await studio.getByRole('button',{name:'Warm Burgundy Warm'}).click();await studio.waitForTimeout(350)
 const warmLegacy=await inspect('?generatedPreview=1&capture=1','legacy-warm',{footer:'.eb-footer'});const warmPuck=await inspect('?engine=puck&identity=warm-burgundy&proof=warm','puck-warm',{footer:'.eb-footer'});await warmLegacy.page.close();await warmPuck.page.close()

 await studio.getByRole('button',{name:'Navy Mint Clean estruturado'}).click();await studio.waitForTimeout(350);await studio.evaluate(()=>{const key='advocacia-builder-preview';const saved=JSON.parse(localStorage.getItem(key));saved.document.sections=saved.document.sections.map(section=>section.kind==='practice'?{...section,visible:true}:section);localStorage.setItem(key,JSON.stringify(saved))})
 const structuredSelectors={navigation:'.los-r1-nav',hero:'.los-r1-hero',statement:'.los-r1-context',practice:'.los-r1-practice'}
 const structuredLegacy=await inspect('?generatedPreview=1&capture=1','legacy-structured',structuredSelectors)
 const structuredPuck=await inspect('?engine=puck&identity=navy-mint&proof=structured','puck-structured',structuredSelectors)
 const content={brand:(await structuredPuck.page.locator('.los-r1-nav').innerText()).trim(),headline:(await structuredPuck.page.locator('.los-r1-hero h1').innerText()).trim(),statement:(await structuredPuck.page.locator('.los-r1-context h2').innerText()).trim(),areas:await structuredPuck.page.locator('.los-r1-practice details').count()};await structuredPuck.page.locator('.los-r1-practice summary').first().click();const opened=await structuredPuck.page.locator('.los-r1-practice details').first().getAttribute('open')!==null
 await structuredLegacy.page.close();await structuredPuck.page.close();await studio.close()
 const results={warmLegacy:warmLegacy.result,warmPuck:warmPuck.result,structuredLegacy:structuredLegacy.result,structuredPuck:structuredPuck.result}
 for(const [name,result] of Object.entries(results))if(!Object.values(result.counts).every(count=>count===1)||result.errors.length)throw new Error(`${name}: ${JSON.stringify(result)}`)
 if(warmPuck.result.engine!=='puck'||structuredPuck.result.engine!=='puck'||structuredPuck.result.identity!=='navy-mint'||!content.brand.includes('M. Mourão Advocacia')||content.headline.length<20||content.statement.length<20||content.areas<2||!opened)throw new Error(`Conteúdo estruturado inválido: ${JSON.stringify({content,opened,results})}`)
 console.log(JSON.stringify({result:'PASS',batch:['footer.compact-brand','navigation.inline-structured','hero.split-media','content.structured-statement','practice.editorial-list'],...results,content,opened,screenshots:output},null,2))
}finally{await browser.close()}
