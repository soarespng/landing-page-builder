import { chromium } from 'playwright'

const baseUrl=process.env.PUCK_PHASE_1_URL||'http://127.0.0.1:5198'
const browser=await chromium.launch({headless:true})
const context=await browser.newContext({viewport:{width:1440,height:1000}})
try{
 const setup=await context.newPage()
 await setup.goto(baseUrl,{waitUntil:'domcontentloaded'})
 await setup.evaluate(()=>localStorage.setItem('advocacia-builder-preview',JSON.stringify({
  lead:{raw:{title:'Prova Puck',categoryName:'Advocacia de família',categories:['Direito de Família'],phone:'(11) 99999-0000',city:'São Paulo'},name:{value:'Prova Puck',status:'imported',source:'google-places'},category:{value:'Advocacia de família',status:'imported',source:'google-places'},apparentAreas:{value:['Direito de Família'],status:'imported',source:'google-places'},phone:{value:'(11) 99999-0000',status:'imported',source:'google-places'},website:{value:'',status:'missing',source:'google-places'},address:{value:'',status:'missing',source:'google-places'},neighborhood:{value:'',status:'missing',source:'google-places'},city:{value:'São Paulo',status:'imported',source:'google-places'},openingHours:{value:[],status:'missing',source:'google-places'},googleUrl:{value:'',status:'missing',source:'google-places'},imageUrl:{value:'',status:'missing',source:'google-places'},reputation:{publish:false},warnings:[]},
  document:{sections:[{id:'legacy-cross-identity-practice',kind:'practice',variant:'leticia',componentId:'practice.editorial-accordion',componentVersion:1}]},
 })))
 const page=await context.newPage();const errors=[]
 page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});page.on('pageerror',error=>errors.push(error.message))
 await page.goto(`${baseUrl}/?engine=puck`,{waitUntil:'domcontentloaded'})
 await page.locator('.ja-case-accordions').waitFor()
 const result={engine:await page.locator('main').getAttribute('data-engine'),accordion:await page.locator('.ja-case-accordions').count(),wrongIdentityMarkup:await page.locator('.los-r1-practice').count(),hero:await page.locator('.ja-hero').count(),errors}
 if(result.engine!=='puck'||result.accordion!==1||result.wrongIdentityMarkup!==0||result.hero!==1||errors.length)throw new Error(`Falha no dispatch Puck: ${JSON.stringify(result)}`)
 console.log(JSON.stringify({result:'PASS',sourceVariant:'legacy-cross-identity',selectedComponentId:'practice.editorial-accordion',dom:result},null,2))
}finally{await browser.close()}
