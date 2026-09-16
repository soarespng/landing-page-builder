import { chromium } from 'playwright'

const baseUrl=process.env.PUCK_PHASE_2_URL||'http://127.0.0.1:5198'
const identities={
 'warm-burgundy':{background:'rgb(255, 249, 247)',surface:'medium'},
 'editorial-forest':{background:'rgb(241, 237, 228)',surface:'low'},
 'navy-mint':{background:'rgb(251, 248, 242)',surface:'medium'},
}
const selectors={button:'.ja-button--primary',card:'.ja-availability',image:'.ja-hero-photo img'}
const browser=await chromium.launch({headless:true})
const context=await browser.newContext({viewport:{width:1440,height:1000}})
try{
 const studio=await context.newPage();await studio.goto(`${baseUrl}/?studio=legacy`,{waitUntil:'domcontentloaded'})
 await studio.locator('.builder-import textarea').first().fill(JSON.stringify({title:'Tokens Puck',categoryName:'Advocacia de família',categories:['Direito de Família'],phone:'(11) 99999-0000',city:'São Paulo',imageUrl:`${baseUrl}/images/generated/jonatas-hero-office-v1.png`,openingHours:[{day:'Segunda',hours:'09:00 às 18:00'}]}))
 await studio.getByRole('button',{name:'Usar JSON colado'}).click();await studio.waitForTimeout(300);await studio.close()
 const results={}
 for(const [identity,expected] of Object.entries(identities)){
  const baseline=await context.newPage();await baseline.goto(`${baseUrl}/?engine=puck&identity=${identity}&geometry=sharp&motion=none`,{waitUntil:'domcontentloaded'});await baseline.locator('.mixed-approved').waitFor()
  const changed=await context.newPage();await changed.goto(`${baseUrl}/?engine=puck&identity=${identity}&geometry=organic&motion=soft`,{waitUntil:'domcontentloaded'});await changed.locator('.mixed-approved').waitFor()
  const root=await changed.locator('.mixed-approved').evaluate(node=>({identity:node.getAttribute('data-identity'),geometry:node.getAttribute('data-geometry'),motion:node.getAttribute('data-motion'),surface:node.getAttribute('data-surface-usage'),background:getComputedStyle(node).backgroundColor}))
  if(root.identity!==identity||root.geometry!=='organic'||root.motion!=='soft'||root.surface!==expected.surface||root.background!==expected.background)throw new Error(`${identity}: root incorreto ${JSON.stringify(root)}`)
  const elements={}
  for(const [role,selector] of Object.entries(selectors)){
   await baseline.locator(selector).waitFor();await changed.locator(selector).waitFor()
   const from=await baseline.locator(selector).first().evaluate(node=>{const style=getComputedStyle(node);return{radius:style.borderTopLeftRadius,duration:style.transitionDuration}})
   const to=await changed.locator(selector).first().evaluate(node=>{const style=getComputedStyle(node);return{radius:style.borderTopLeftRadius,duration:style.transitionDuration}})
   if(from.radius!=='2px'||to.radius!=='32px'||from.duration===to.duration||to.duration==='0s')throw new Error(`${identity}/${role}: token não respondeu ${JSON.stringify({from,to})}`)
   elements[role]={geometry:`${from.radius} → ${to.radius}`,motion:`${from.duration} → ${to.duration}`}
  }
  results[identity]={root,elements};await baseline.close();await changed.close()
 }
 console.log(JSON.stringify({result:'PASS',identities:results},null,2))
}finally{await browser.close()}
