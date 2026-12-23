import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {buildBusinessBriefing} from '../src/studio/data/business-briefing.ts'
import {normalizeBusiness} from '../src/studio/data/normalize-business.ts'
import {professionalBrief,type ProfessionalBrief} from './lib/legal-factory.ts'
import {buildCommercialMatrix,validateCommercialPlan} from './lib/commercial-plan.ts'
import {inspectProductPage,reconcileCommercialCoverage} from './lib/commercial-reconciliation.ts'
import {commercialCopy as c,commercialFixturePlan} from './fixtures/commercial-plan-fixture.ts'

const brief=buildBusinessBriefing(normalizeBusiness({title:c.brand,categoryName:'Advogado trabalhista',placeId:'commercial-fixture',emails:['fixture@example.invalid']}))
const matrix=buildCommercialMatrix(brief,professionalBrief(brief))
const plan=commercialFixturePlan(matrix)
const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
const page=await browser.newPage({viewport:{width:390,height:800}})
const baseLink='<a href="mailto:fixture@example.invalid">'+c.next+'</a>'
const html=({extra=false,footer=c.closing,cta=baseLink,attendance=c.attendance,service='',filler='',expand=false}={})=>
  `<header><strong>${c.brand}</strong>${expand?'<button aria-expanded="false" aria-controls="menu" onclick="const nav=this.nextElementSibling;nav.hidden=!nav.hidden;this.setAttribute(\'aria-expanded\',String(!nav.hidden))">Menu</button>':''}<nav id="menu" ${expand?'hidden':''}><a href="#opening">Início</a> <a href="#middle">Preparação</a>${extra?' <a href="#contact">Contato</a>':''}</nav></header>
  <main><section id="opening"><h1>${c.offer}</h1><p>${c.audience}</p><p>${c.need}</p>${cta}${service}</section>
  <section id="middle"><h2>Preparação</h2><p>${attendance}</p></section>${filler}<section id="contact"><h2>${c.contact}</h2><a href="mailto:fixture@example.invalid">Contato por e-mail</a></section></main>
  <footer><strong>${c.brand}</strong>${footer?'<p>'+footer+'</p>':''}</footer>`
try {
  async function inspect(markup:string,currentPlan=plan,input=matrix) {
    await page.setContent(markup)
    return await reconcileCommercialCoverage(page,input,validateCommercialPlan(input,currentPlan))
  }
  const short=await inspect(html())
  assert.equal(short.status,'passed') // Short page, two links, compact footer, no credentials.
  const omitted=short.coverage.find(entry=>entry.role==='credibility')
  assert.equal(omitted?.status,'not-applicable')
  assert(omitted?.reason)
  assert.deepEqual(short.coverage.filter(entry=>entry.region==='opening').map(entry=>entry.role),['value','service','audience','next-step','cta'])
  const long=await inspect(html({attendance:'Conteúdo sem orientação de atendimento.',filler:'<section><p>Conteúdo decorativo.</p></section>'.repeat(12)}))
  assert(long.errors.some(error=>error.endsWith('attendance')))
  assert.equal((await inspect(html({extra:true}),commercialFixturePlan(matrix,true))).status,'passed')
  const menu=commercialFixturePlan(matrix,true)
  menu.navbar.menu='expandable'
  assert.equal((await inspect(html({extra:true,expand:true}),menu)).status,'passed')
  assert.equal(await page.locator('header button').getAttribute('aria-expanded'),'false')
  const guided=structuredClone(plan)
  guided.opening.actionHref='#contact'
  guided.cta.region='contact'
  guided.regions.find(region=>region.id==='opening')!.secondary=
    guided.regions.find(region=>region.id==='opening')!.secondary.filter(role=>role!=='cta')
  guided.regions.find(region=>region.id==='contact')!.secondary.push('cta')
  guided.coverage.find(item=>item.role==='cta')!.region='contact'
  const distantContact=html({cta:'<a href="#contact">'+c.next+'</a>',filler:'<div style="height:900px"></div>'})
    .replace('Contato por e-mail',c.next)
  const downstream=await inspect(distantContact,guided)
  assert.equal(downstream.status,'passed',JSON.stringify(downstream.errors))
  const closure=await inspect(html({footer:''}))
  assert(closure.errors.some(error=>error.startsWith('Footer')))
  const hidden=await inspect(html({cta:`<details><summary>Mais informações</summary>${baseLink}</details>`}))
  assert(hidden.errors.some(error=>error.startsWith('CTA')))
  assert.equal(hidden.coverage.find(entry=>entry.role==='next-step')?.status,'failed')
  const transparent=await inspect(html({cta:`<div style="opacity:0">${baseLink}</div>`}))
  assert(transparent.errors.some(error=>error.startsWith('CTA')))

  const profile:ProfessionalBrief={version:1,businessId:brief.businessId,fields:{},areas:[],credentials:[],media:[],
    services:[{value:'Revisão de contratos de trabalho',source:'Fixture profissional',status:'confirmed',
      confirmedBy:'Responsável sintético',confirmedAt:'2026-11-18',confirmationRole:'responsible-professional'}]}
  const confirmed=buildCommercialMatrix(brief,professionalBrief(brief,profile))
  const servicePlan=commercialFixturePlan(confirmed)
  const missing=await inspect(html(),servicePlan,confirmed)
  assert(missing.coverage.find(entry=>entry.role==='service')?.missing?.includes(profile.services[0].value))
  assert.equal((await inspect(html({service:'<p>'+profile.services[0].value+'</p>'}),servicePlan,confirmed)).status,'passed')
  const forbiddenOmission=structuredClone(plan)
  forbiddenOmission.coverage=forbiddenOmission.coverage.filter(binding=>binding.role!=='cta')
  forbiddenOmission.omissions.push({role:'cta',reason:'Não pode omitir ação aplicável.'})
  assert.throws(()=>validateCommercialPlan(matrix,forbiddenOmission),/omissão/)
  const brokenNav=structuredClone(plan)
  brokenNav.navbar.destinations.push({label:'Inexistente',region:'ghost'})
  assert.throws(()=>validateCommercialPlan(matrix,brokenNav),/navbar/)

  await page.setContent(html().replace('</main>',
    '<section id="areas" data-product-region="atuacao"><div data-product-proposal><p>Proposta demonstrativa</p>'+
    '<div data-product-offer><h3>Direito de Família</h3><p>Descrição editorial proposta, sujeita à aprovação profissional.</p>'+
    '<ul><li>Item proposto.</li></ul></div></div></section></main>'))
  const offer=page.locator('[data-product-offer]')
  const offeredText=await offer.innerText()
  const surface={
    ...plan,regions:[...plan.regions,{id:'areas',selector:'#areas'}],
    substantive:{...plan.substantive,atuacao:'areas'} as NonNullable<typeof plan.substantive>,
  }
  const options={direct:true,photos:[],minimumImages:0,proposedTexts:[offeredText],proposedOffers:[offeredText]}
  const rejectsOffer=async()=> (await inspectProductPage(page,matrix,surface,options)).errors
    .some(error=>error.includes('bloco identificado'))
  assert.equal(await rejectsOffer(),false)
  await offer.evaluate(group=>group.setAttribute('hidden',''))
  assert.equal(await rejectsOffer(),true)
} finally { await browser.close() }
console.log('commercial-completeness: PASS ten fixtures, real DOM, grouped roles and rejection cases')
