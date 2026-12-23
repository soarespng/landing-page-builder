import type {Page} from 'playwright'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {whatsappDestination} from './contact-location.ts'

export async function inspectContentPanels(page:Page,includeLocalStates=false,observeState?:(kind:string)=>Promise<void>){
 const controls=page.locator('main button[aria-pressed][aria-controls],main [role="tab"][aria-controls]'),count=await controls.count(),texts=[await page.locator('body').innerText()],states:any[]=[],errors:string[]=[]
 if(count>20)return {texts,states,errors:['Too many content-panel controls for bounded QA']}
 const initiallyActive:number[]=[]
 for(let i=0;i<count;i++){const c=controls.nth(i);if(await c.getAttribute('aria-pressed')==='true'||await c.getAttribute('aria-selected')==='true')initiallyActive.push(i)}
 for(let i=0;i<count;i++){
  const c=controls.nth(i);if(!await c.isVisible())continue
  await c.focus();await page.keyboard.press('Enter');const target=await c.getAttribute('aria-controls'),selected=await c.getAttribute('aria-pressed')==='true'||await c.getAttribute('aria-selected')==='true'
  const panel=target?page.locator('[id="'+target.replace(/["\\]/g,'')+'"]'):null
  if(!selected||!panel||!await panel.isVisible())errors.push('Content panel not keyboard operable: '+target)
  if(selected&&panel&&await panel.isVisible())await observeState?.('panel')
  const text=panel&&await panel.count()?await panel.innerText():'';texts.push(await page.locator('body').innerText());states.push({label:await c.innerText(),target,selected,text})
 }
 for(const i of initiallyActive)await controls.nth(i).click()
 if(includeLocalStates){
  const remember=async()=>{texts.push(await page.locator('body').innerText())}
  const menu=page.locator('header button[aria-expanded][aria-controls]').first()
  if(await menu.count()&&await menu.isVisible()){
   const before=await menu.getAttribute('aria-expanded');await menu.focus();await page.keyboard.press('Enter');await remember()
   if(await menu.getAttribute('aria-expanded')===before)errors.push('Menu state did not change by keyboard')
   await page.keyboard.press('Escape');if(await menu.getAttribute('aria-expanded')!==before)await menu.click()
   await remember();states.push({kind:'menu',restored:await menu.getAttribute('aria-expanded')===before})
  }
  const checks=page.locator('main input[type="checkbox"]'),length=await checks.count()
  if(length>20)errors.push('Too many checkbox states for bounded QA')
  else {
   const initial:boolean[]=[]
   for(let i=0;i<length;i++){const c=checks.nth(i);initial.push(await c.isChecked());if(await c.isVisible()&&!await c.isDisabled()&&await c.isChecked()){await c.focus();await page.keyboard.press('Space');await remember()}}
   for(let i=0;i<length;i++){const c=checks.nth(i);if(!await c.isVisible()||await c.isDisabled())continue;await c.focus();await page.keyboard.press('Space');if(!await c.isChecked())errors.push('Checkbox not keyboard operable');await remember();await observeState?.('checklist');states.push({kind:'checkbox',index:i,checked:await c.isChecked()})}
   for(let i=0;i<length;i++){const c=checks.nth(i);if(await c.isVisible()&&!await c.isDisabled()&&await c.isChecked()!==initial[i]){await c.focus();await page.keyboard.press('Space')}}
   await remember()
  }
 }
 return {texts,states,errors}
}

/** Observable technical evidence, never an aesthetic score. External contacts are not activated. */
export async function inspectExperience(page:Page,context:any,width:number,output:string){
 const errors:string[]=[],details:any[]=[]
 const regions:Record<string,any>={}
 const selectors:Record<string,string>={navbar:'header',footer:'footer'}
 if(context.contactRequired!==false)selectors.contact=context.contactSelector||'#contato, #contact, [data-contact-region]'
 if(context.secondaryMomentSelector)selectors.secondaryMoment=context.secondaryMomentSelector
 for(const [name,selector] of Object.entries(selectors)){
  let element=page.locator(selector).first()
  if(name==='contact'&&!await element.count())element=page.locator('main section, main article, main [role="region"]').filter({has:page.locator('a[href*="wa.me/"], a[href*="whatsapp.com/"], a[href^="mailto:"], a[href^="tel:"]')}).last()
  if(!await element.count()){errors.push('V4 region missing: '+name);continue}
  await element.scrollIntoViewIfNeeded()
  regions[name]=await element.evaluate(e=>{
   const r=e.getBoundingClientRect()
   const text=[...e.querySelectorAll('h1,h2,h3,p,a,small,summary,button')].filter(node=>node.getClientRects().length&&node.textContent?.trim()&&getComputedStyle(node).visibility==='visible')
   return {text:e.textContent?.trim(),width:r.width,height:r.height,
    links:[...e.querySelectorAll('a,button,summary')].map(a=>({href:a.getAttribute('href'),label:a.textContent?.trim(),touchHeight:a.getBoundingClientRect().height,touchWidth:a.getBoundingClientRect().width})),
    fontSizes:text.map(node=>parseFloat(getComputedStyle(node).fontSize)),
    reading:text.map(node=>{const css=getComputedStyle(node);return {tag:node.tagName,fontPx:parseFloat(css.fontSize),lineHeight:css.lineHeight,widthPx:Math.round(node.getBoundingClientRect().width)}})}
  })
  const file=width+'-'+name+'.png';await element.screenshot({path:join(output,file),animations:'disabled'});details.push({region:name,file,sha256:createHash('sha256').update(readFileSync(join(output,file))).digest('hex')})
 }
 const primary=context.contacts.primary
 if(primary&&!(context.contactPolicyVersion===2&&context.contacts.verification!=='confirmed')){const anchors=page.locator('a[href]').filter({hasText:/.*/});let primaryCount=0
  for(const a of await anchors.all()){
   const href=await a.getAttribute('href')||''
   const same=primary.channel==='whatsapp'?whatsappDestination(href)===primary.url:href===primary.url
   if(same){primaryCount++;if(primary.channel==='whatsapp'&&!await a.locator('svg[data-whatsapp-icon]').count())errors.push('WhatsApp CTA missing recognizable local icon')}
  }
  if(!primaryCount)errors.push('Resolved primary contact absent from page')
 }
 if(context.contactPolicyVersion===2&&context.contacts.verification!=='confirmed'){
  if(await page.locator('a[href*="wa.me/"],a[href*="whatsapp.com/"]').count())errors.push('Unconfirmed WhatsApp must not be an active link')
  const pending=page.locator('[data-product-wa="final"]')
  if(await pending.count()!==1||!await pending.isDisabled()||!/whatsapp.*pendente/iu.test(await pending.innerText()))errors.push('WhatsApp pending state must be visible and disabled')
 }
 if(context.contactPolicyVersion===3){
  if(await page.locator('a[href^="tel:"],[data-product-wa]:disabled').count())errors.push('Invalid contact control for policy 3')
  if(/whatsapp\s+pendente|valida[çc][ãa]o\s+(?:do\s+canal\s+)?pendente/iu.test(await page.locator('body').innerText()))errors.push('Internal contact status exposed')
  if(!primary&&await page.locator('[data-product-wa]').count())errors.push('Contact control without destination')
 }
 for(const a of await page.locator('a[href]').all()){const h=await a.getAttribute('href')||'';if(/wa\.me|whatsapp\.com/.test(h)&&![primary,...context.contacts.secondary].some(c=>c?.channel==='whatsapp'&&c.url===whatsappDestination(h)))errors.push('WhatsApp destination not in sourced resolver')}
 const map=context.location
 if(map.reliable){
  if(!(await page.locator('body').innerText()).includes(map.address))errors.push('Reliable address absent')
  const frames=await page.locator('iframe').evaluateAll(es=>es.map(e=>({src:e.getAttribute('src'),title:e.getAttribute('title'),loading:e.getAttribute('loading')})))
  const raster=map.provider==='openstreetmap'&&await page.locator('[data-map-provider="openstreetmap"] img').evaluateAll(es=>es.length>=2&&es.every(e=>{const i=e as HTMLImageElement;return i.complete&&i.naturalWidth===256&&i.currentSrc.startsWith('https://tile.openstreetmap.org/')}))
  if(!context.mapOnDemand&&map.embedUrl&&!frames.some(f=>f.src===map.embedUrl)&&!raster&&!await page.locator('[data-location-map][data-map-state="fallback"]').count())errors.push('Configured map not attempted and no failed-load fallback')
  for(const f of frames)if(f.src===map.embedUrl&&!f.title)errors.push('Map iframe lacks accessible title')
 }else if(await page.locator('[data-location-map],iframe[src*="/maps"],iframe[src*="openstreetmap"]').count())errors.push('Map without reliable address')
 const menu=page.locator('header button[aria-expanded][aria-controls]').first();let menuState='not-required-visible-navigation'
 if(await menu.count()&&await menu.isVisible()){
  await menu.focus();await page.keyboard.press('Enter');const controls=await menu.getAttribute('aria-controls')
  if(await menu.getAttribute('aria-expanded')!=='true'||!controls||!await page.locator('[id="'+controls+'"]').isVisible())errors.push('Mobile menu not operable by keyboard')
  await page.keyboard.press('Escape');if(await menu.getAttribute('aria-expanded')!=='false')errors.push('Mobile menu does not close with Escape')
  menuState='keyboard-open-escape-tested'
 }
 if(width===390&&regions.navbar?.height>240)errors.push('Mobile header consumes excessive vertical space')
 return {regions,menuState,contact:primary,location:map,detailCaptures:details,errors,limitations:['Region screenshots and DOM checks are evidence, not aesthetic approval. No external contact activated.']}
}
