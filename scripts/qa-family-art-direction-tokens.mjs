import { chromium } from 'playwright'

const studioUrl=process.env.STUDIO_URL||'http://127.0.0.1:5173/?studio=1'
const image=new URL('/images/generated/jonatas-hero-office-v1.png',studioUrl).href
const raw={title:'Teste de Tokens Advocacia',categoryName:'Advocacia de família',categories:['Direito de família'],phone:'(11) 99999-0000',city:'São Paulo',imageUrl:image,totalScore:5,reviewsCount:49,openingHours:[{day:'Segunda',hours:'09:00 às 18:00'}]}
const families={
 jonatas:{label:'Editorial Forest',button:'.ja-button--primary',card:'.ja-availability',image:'.ja-hero-photo img'},
 erica:{label:'Warm Burgundy',button:'.eb-hero-copy>a',card:'.eb-hero-proof',image:'.eb-photo-halo img'},
 leticia:{label:'Navy Mint',button:'.los-r1-primary',card:'.los-r1-trust article',image:'.los-r1-portrait img'},
}
const browser=await chromium.launch({headless:true})
const page=await browser.newPage({viewport:{width:1440,height:1000}})
page.setDefaultTimeout(10000)

try{
 await page.goto(studioUrl,{waitUntil:'networkidle'})
 await page.locator('.builder-import textarea').first().fill(JSON.stringify(raw))
 await page.getByRole('button',{name:'Usar JSON colado'}).click()
 const results={}
 for(const [family,fixture] of Object.entries(families)){
  await page.locator('.builder-family button').filter({hasText:fixture.label}).click()
  const frame=page.frameLocator('iframe.builder-preview-frame')
  const root=frame.locator(`.mixed-approved[data-family="${family}"]`)
  await root.waitFor({state:'visible'})
  const familyResult={}
  for(const [role,selector] of Object.entries({button:fixture.button,card:fixture.card,image:fixture.image})){
   const element=frame.locator(selector).first()
   await element.waitFor({state:role==='image'?'attached':'visible'})
   await root.evaluate(node=>{node.setAttribute('data-geometry','sharp');node.setAttribute('data-motion','none')})
   const baseline=await element.evaluate(node=>{const style=getComputedStyle(node);return{radius:style.borderTopLeftRadius,duration:style.transitionDuration}})
   await root.evaluate(node=>{node.setAttribute('data-geometry','organic');node.setAttribute('data-motion','soft')})
   await page.waitForTimeout(700)
   const changed=await element.evaluate(node=>{const style=getComputedStyle(node);return{radius:style.borderTopLeftRadius,duration:style.transitionDuration}})
   if(baseline.radius!=='2px'||changed.radius!=='32px')throw new Error(`${family}/${role}: geometria não respondeu (${baseline.radius} → ${changed.radius})`)
   if(baseline.duration===changed.duration||changed.duration==='0s')throw new Error(`${family}/${role}: motion não respondeu (${baseline.duration} → ${changed.duration})`)
   familyResult[role]={geometry:`${baseline.radius} → ${changed.radius}`,motion:`${baseline.duration} → ${changed.duration}`}
  }
  results[family]=familyResult
 }
 console.log(JSON.stringify({result:'PASS',families:results},null,2))
}finally{
 await browser.close()
}
