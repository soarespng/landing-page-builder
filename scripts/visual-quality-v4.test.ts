import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {whatsappDestination,resolveContacts,locationPlan,validGoogleEmbed,nativeEmbedUrl,assertEmbedRecord} from './lib/contact-location.ts'
import {V4_CRITERIA,validateV4Quality,validateV4Direction} from './lib/visual-quality-v4.ts'
import {inspectExperience,inspectContentPanels} from './lib/experience-qa.ts'
import {enrichDemoContext,researchLimits} from './lib/demo-research.ts'
import {normalizeBusiness} from '../src/studio/data/normalize-business.ts'
import {buildBusinessBriefing} from '../src/studio/data/business-briefing.ts'
import {createContentProposal,matchesContactLabel} from './lib/demo-content.ts'
import {professionalBrief} from './lib/legal-factory.ts'

assert.equal(whatsappDestination('+55 (11) 97107-8452'),'https://wa.me/5511971078452')
assert.equal(whatsappDestination('https://api.whatsapp.com/send/?phone=5511971078452&text=hello'),'https://wa.me/5511971078452')
assert.equal(whatsappDestination('https://wa.me/11971078452'),'https://wa.me/5511971078452')
for(const value of ['971078452','https://wa.me.evil.test/5511971078452','https://user@wa.me/5511971078452','https://wa.me/5599971078452x','https://wa.me/5500971078452','https://wa.me/551100000000'])assert.equal(whatsappDestination(value),null)
const brief=buildBusinessBriefing(normalizeBusiness({title:'Advocacia sintética',phone:'+55 11 97107-8452',emails:['contact@example.invalid'],address:'Rua de teste, 230, São Paulo',city:'São Paulo',location:{lat:-23.49,lng:-46.68}}))
const research=await enrichDemoContext('https://official.example/',researchLimits({authorized:true}),{fetch:async()=>({status:200,type:'text/html',html:'<h1>Advocacia</h1><a href="https://api.whatsapp.com/send/?phone=5511971078452&amp;text=Hello">WhatsApp</a>'})})
const p=createContentProposal(brief,professionalBrief(brief),research)
assert.equal(resolveContacts(brief,p.facts).primary?.channel,'whatsapp')
const waFact=p.facts.find(f=>f.kind==='whatsapp')!
assert(matchesContactLabel(waFact,{role:'contact',text:'Conversar pelo WhatsApp',sourceValue:waFact.value}))
assert(!matchesContactLabel(waFact,{role:'contact',text:'Somos especialistas',sourceValue:waFact.value}))
assert(!matchesContactLabel(waFact,{role:'contact',text:'Conversar pelo WhatsApp',sourceValue:'https://wa.me/5511999999999'}))
assert.equal(resolveContacts(brief,p.facts.filter(f=>f.kind!=='whatsapp')).primary?.channel,'phone')
assert.equal(resolveContacts(brief,p.facts.filter(f=>f.kind!=='whatsapp')).pending.length,1)
assert.equal(locationPlan({...brief,location:undefined}).reliable,false)
const google='https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!test-fixture-only'
assert(validGoogleEmbed(google));assert(!validGoogleEmbed('https://www.google.com/maps?q=test&output=embed'))
assert.equal(nativeEmbedUrl({iframeHtml:`<iframe src="${google}" width="600" height="450" style="border:0" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen=""></iframe>`,source:'fixture',authorized:true,address:brief.location!.address!}),google)
assert.throws(()=>nativeEmbedUrl({iframeHtml:'<script>alert(1)</script>',source:'fixture',authorized:true,address:'test'}),/válido/)
assert.throws(()=>assertEmbedRecord({embedUrl:google.replace('test-fixture-only','!1s0x123:0x456'),source:'fixture',authorized:true,address:brief.location!.address!},{fid:'0xaaa:0xbbb'}),/outro local/)
const location=locationPlan(brief,{embedUrl:google,source:'Synthetic test share URL; intercepted, never provider evidence',authorized:true,address:brief.location!.address!})
assert.equal(location.provider,'google');assert.equal(locationPlan(brief).provider,'google')
assert.throws(()=>locationPlan(brief,{embedUrl:google,source:'fixture',authorized:true,address:'Another address'}),/correspondente/)
const captures=['qa/fixture/1440-full.png'],record:any={quality:V4_CRITERIA.map(criterion=>({criterion,status:'pass',observation:'Synthetic '+criterion+' evidence bound to a specific capture and technical fixture; never a real aesthetic approval.',captures})),regions:{header:{status:'pass'},footer:{status:'pass'},contact:{status:'pass'}},findings:[],disposition:'ship'}
validateV4Quality(record,new Set(captures))
record.quality[0].status='fix';assert.throws(()=>validateV4Quality(record,new Set(captures)),/impede ship/);record.quality[0].status='pass'
record.quality[1].captures=['fake.png'];assert.throws(()=>validateV4Quality(record,new Set(captures)),/captura válida/)
assert.throws(()=>validateV4Direction({}),/experience/)

// Real browser, local-only synthetic UI: keyboard navigation, contact/icon and blocked map fallback.
const folder=mkdtempSync(join(tmpdir(),'visual-v4-')),browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
try{for(const width of [1440,768,390]){
 const page=await browser.newPage({viewport:{width,height:1000}})
 await page.setContent(`<style>body{font:16px Arial;color:#111;background:#fff;margin:0}header,footer,section{padding:24px}a,button{display:inline-flex;min-height:44px;align-items:center}button{font:inherit}#links[hidden]{display:none}</style><header><strong>Fixture</strong><button aria-controls="links" aria-expanded="false">Menu</button><nav id="links" hidden><a href="#contact">Contato</a></nav><a href="https://wa.me/5511971078452"><svg width="22" height="22" data-whatsapp-icon aria-hidden="true"></svg>Conversar pelo WhatsApp</a></header><main><h1>Synthetic fixture</h1><section id="contact"><p>${location.address}</p><a href="${location.route}">Traçar rota</a><div data-location-map data-map-state="fallback"><p>Useful address and route above; no blank frame</p></div></section></main><footer><a href="https://wa.me/5511971078452"><svg width="22" height="22" data-whatsapp-icon aria-hidden="true"></svg>Conversar pelo WhatsApp</a></footer><script>const b=document.querySelector('button'),n=document.querySelector('nav');b.onclick=()=>{const open=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',String(open));n.hidden=!open};document.onkeydown=e=>{if(e.key==='Escape'){b.setAttribute('aria-expanded','false');n.hidden=true;b.focus()}}</script>`)
 const result=await inspectExperience(page,{contacts:resolveContacts(brief,p.facts),location},width,folder)
 assert.deepEqual(result.errors,[]);assert.equal(result.menuState,'keyboard-open-escape-tested');assert.equal(result.detailCaptures.length,3)
 assert(result.regions.navbar.reading.some((item:any)=>item.tag==='A'&&item.fontPx===16&&item.widthPx>0))
 assert(result.regions.navbar.links.some((item:any)=>item.label==='Menu'&&item.touchHeight>=44&&item.touchWidth>0))
  await page.locator('main').evaluate(e=>e.insertAdjacentHTML('beforeend','<div><button aria-pressed="true" aria-controls="panel">First</button><button aria-pressed="false" aria-controls="panel">Second</button><p id="panel">First panel text</p></div>'))
  await page.evaluate(()=>{document.querySelectorAll('main button[aria-controls="panel"]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('main button[aria-controls="panel"]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));document.getElementById('panel')!.textContent=b.textContent+' panel text'}))})
  const panels=await inspectContentPanels(page);assert.equal(panels.states.length,2);assert.deepEqual(panels.errors,[]);assert(panels.texts.join(' ').includes('Second panel text'));assert.equal(await page.locator('#panel').innerText(),'First panel text')
 await page.locator('header svg').evaluate(e=>e.remove());assert((await inspectExperience(page,{contacts:resolveContacts(brief,p.facts),location},width,folder)).errors.some(e=>e.includes('icon')))
 await page.close()
}}finally{await browser.close()}
// Component source guard: official embeds, persistent fallback, lazy frame; no onLoad painting assertion.
const map=readFileSync('scripts/fixtures/LocationMapV4.tsx','utf8'),icon=readFileSync('scripts/fixtures/WhatsAppIcon.tsx','utf8')
assert(map.includes('loading="lazy"')&&map.includes('data-map-fallback')&&map.includes('frame-loaded'));assert(icon.includes('data-whatsapp-icon')&&icon.includes('aria-hidden="true"'))
console.log('visual-quality-v4: PASS sourced WhatsApp/email fallback, no phone inference, official Maps configuration/address query, evidence-bound independent criteria, real-browser navbar/footer/contact/icon/keyboard/fallback at 1440/768/390. Synthetic UI is not aesthetic/provider approval.')
