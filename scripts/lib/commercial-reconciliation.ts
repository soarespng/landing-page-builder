import type {Locator, Page} from 'playwright'
import {normalizeText, sameAction, type CommercialMatrix, type CommercialPlan} from './commercial-plan.ts'
import {PRODUCT} from './factory-product.ts'
import {sourcedWhatsappLink} from './contact-location.ts'

async function visible(locator: Locator, opening = false) {
  return locator.evaluate((element, opening) => {
    const box = element.getBoundingClientRect()
    if (!box.width || !box.height || box.right <= 0 || box.left >= innerWidth) return false
    for (let node:Element | null = element; node; node = node.parentElement) {
      const style = getComputedStyle(node)
      if (style.visibility !== 'visible' || style.display === 'none' || Number(style.opacity) === 0 ||
          style.contentVisibility === 'hidden' || node.hasAttribute('hidden') ||
          node.hasAttribute('inert') || node.getAttribute('aria-hidden') === 'true') return false
      if (node instanceof HTMLDetailsElement && !node.open &&
          !node.querySelector(':scope > summary')?.contains(element)) return false
      if (node !== element && ['hidden','clip'].includes(style.overflowY)) {
        const clip = node.getBoundingClientRect()
        if (box.top >= clip.bottom || box.bottom <= clip.top) return false
      }
      if(node!==element&&['hidden','clip'].includes(style.overflowX)){
        const clip=node.getBoundingClientRect()
        if(box.right<=clip.left||box.left>=clip.right)return false
      }
    }
    return !opening || box.top >= 0 && box.bottom <= innerHeight
  }, opening).catch(()=>false)
}

async function visibleText(region:Locator, text:string, opening = false) {
  const candidates = await region.getByText(text).all()
  if (!candidates.length) {
    // Browser-rendered text supplies the line break for headings containing <br>.
    for (const element of await region.locator('h1,h2,h3,h4,h5,h6').all()) {
      if (normalizeText(await element.innerText())===normalizeText(text)) candidates.push(element)
    }
  }
  const ownText = await region.evaluate(element=>Array.from(element.childNodes)
    .filter(node=>node.nodeType===Node.TEXT_NODE).map(node=>node.textContent).join(' '))
  if (normalizeText(ownText).includes(normalizeText(text)) && await visible(region,opening)) return true
  for (const candidate of candidates) {
    if (!await visible(candidate,opening)) continue
    // A matching ancestor may be the selected region itself. In the opening
    // its full box must be visible, or a smaller matching descendant must pass.
    const value = normalizeText(await candidate.innerText())
    const expected = normalizeText(text)
    if (value.includes(expected)) return true
  }
  return false
}

async function actionPresent(region:Locator, label:string | null, href:string, opening = false) {
  for (const link of await region.locator('a[href]').all()) {
    if (!await visible(link,opening) || !await link.evaluate(node=>getComputedStyle(node).pointerEvents !== 'none' && node.getAttribute('aria-disabled') !== 'true')) continue
    const actual = await link.getAttribute('href')
    if (actual && sameAction(actual,href) && (!label || normalizeText(await link.innerText()).includes(normalizeText(label)))) return true
  }
  return false
}

export async function reconcileCommercialCoverage(page:Page,matrix:CommercialMatrix,plan:CommercialPlan) {
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
  const errors:string[] = []
  const regions = new Map<string,Locator>()
  for (const region of plan.regions) {
    const locator = page.locator(region.selector)
    if (await locator.count() !== 1 || !await visible(locator)) errors.push('Região sem seletor único e visível: '+region.id)
    else regions.set(region.id,locator)
  }
  const cta = regions.get(plan.cta.region)
  const ctaAvailable = !!cta && await actionPresent(cta,plan.cta.label,plan.cta.href)
  const coverage = []
  for (const row of matrix.functions) {
    if (row.applicability === 'not-applicable') {
      const omission = plan.omissions.find(item=>item.role === row.role)!
      coverage.push({role:row.role,status:'not-applicable',reason:omission.reason,sourceReason:row.omissionReason})
      continue
    }
    const binding = plan.coverage.find(item=>item.role === row.role)!
    const selector = plan.regions.find(region=>region.id === binding.region)!.selector
    const region = regions.get(binding.region)
    const missing:string[] = []
    for (const excerpt of new Set([binding.excerpt,...row.requiredText])) {
      if (row.role==='navigation'&&plan.navbar.menu==='expandable') continue
      const inRegion=!!region&&await visibleText(region,excerpt)
      const addressInFooter=row.role==='contact'&&row.requiredText.includes(excerpt)&&await visibleText(page.locator('footer'),excerpt)
      if (!inRegion&&!addressInFooter) missing.push(excerpt)
    }
    if (row.role==='contact' && matrix.principalAction &&
        (!region || !await actionPresent(region,null,matrix.principalAction))) missing.push('Canal principal visível')
    if (row.role==='cta' && !ctaAvailable) missing.push('Ação principal visível')
    if (missing.length) errors.push('Função sem evidência visível: '+row.role)
    coverage.push({role:row.role,region:binding.region,selector,status:missing.length?'failed':'passed',
      evidence:binding.excerpt,missing})
  }

  const opening = regions.get(plan.opening.region)
  for (const key of ['offer','audience','need','next'] as const) {
    if (!opening || !await visibleText(opening,plan.opening[key],true))
      errors.push('Primeira dobra sem evidência visível: '+key)
  }
  if (matrix.strategy && (!opening || !await visibleText(opening,plan.opening.identity!,true)))
    errors.push('Primeira dobra sem identidade profissional visível.')
  if (!ctaAvailable) errors.push('CTA principal indisponível no estado inicial.')
  const openingAction = plan.opening.actionHref
  const openingTarget = openingAction && plan.regions.find(region=>region.selector===openingAction)
  const openingActionAvailable = matrix.strategy && matrix.principalAction
    ? !!opening && await actionPresent(opening,plan.opening.next,matrix.principalAction,true)
    : openingAction
    ? !!opening && !!openingTarget && regions.has(openingTarget.id) &&
      await actionPresent(opening,plan.opening.next,openingAction,true)
    : !!cta && await actionPresent(cta,plan.cta.label,plan.cta.href,true)
  if (!openingActionAvailable) errors.push('Primeira dobra sem ação verificável para avançar.')
  if (plan.cta.href.startsWith('#')) {
    const target = plan.regions.find(region=>region.selector===plan.cta.href)
    if (!target || !regions.has(target.id)) errors.push('CTA interno sem destino visível.')
  }

  const beforeNavbar = errors.length
  const navbar = regions.get(plan.navbar.region)
  if (!navbar || !await navbar.evaluate(element=>element.matches('header, nav, [role="banner"], [role="navigation"]')) ||
      !await visibleText(navbar,plan.navbar.identity)) errors.push('Navbar planejada sem identidade visível.')
  if (navbar) {
    const toggles = navbar.locator('button[aria-controls][aria-expanded]')
    let toggle: Locator | undefined
    if (plan.navbar.menu === 'expandable') {
      for (const candidate of await toggles.all()) {
        if (await visible(candidate)) {toggle = candidate; break}
      }
    }
    if (plan.navbar.menu === 'expandable' && page.viewportSize()?.width === 390 && !toggle)
      errors.push('Navbar móvel sem o menu expansível planejado.')
    const restoreClosed = toggle && await toggle.getAttribute('aria-expanded') === 'false'
    if (restoreClosed) await toggle!.press('Enter')
    try {
      if (plan.navbar.menu==='expandable') {
        const binding=plan.coverage.find(item=>item.role==='navigation')!
        const navigationRegion=regions.get(binding.region)
        const required=matrix.functions.find(row=>row.role==='navigation')?.requiredText??[]
        for(const excerpt of new Set([binding.excerpt,...required]))
          if(!navigationRegion||!await visibleText(navigationRegion,excerpt))
            errors.push('Função sem evidência visível: navigation')
      }
      for (const destination of plan.navbar.destinations) {
        const region = plan.regions.find(item=>item.id===destination.region)!
        if (!regions.has(region.id) || !await actionPresent(navbar,destination.label,region.selector))
          errors.push('Destino de navbar ausente ou invisível: '+destination.region)
      }
    } finally {
      if (restoreClosed && await toggle!.getAttribute('aria-expanded') === 'true') {
        await toggle!.press('Escape')
        if (await toggle!.getAttribute('aria-expanded') === 'true') await toggle!.press('Enter')
      }
    }
  }
  if (errors.length !== beforeNavbar) coverage.find(item=>item.role==='navigation')!.status='failed'
  const footer = regions.get(plan.footer.region)
  if (!footer || !await footer.evaluate(element=>element.matches('footer, [role="contentinfo"]')) ||
      !await visibleText(footer,plan.footer.identity) || !await visibleText(footer,plan.footer.closing)) {
    errors.push('Footer sem identidade ou fechamento planejado visível.')
    coverage.find(item=>item.role==='closing')!.status='failed'
  }
  if (matrix.strategy && (!footer || !await actionPresent(footer,plan.footer.next!,plan.cta.href))) {
    errors.push('Footer sem próximo passo comercial acionável.')
    coverage.find(item=>item.role==='closing')!.status='failed'
  }
  return {status:errors.length ? 'failed' as const : 'passed' as const,coverage,errors}
}

type ProductSurface = {
 regions:Array<{id:string;selector:string}>
 opening:Pick<CommercialPlan['opening'],'region'>
 navbar:Pick<CommercialPlan['navbar'],'region'|'menu'>
 footer:Pick<CommercialPlan['footer'],'region'>
 substantive?:CommercialPlan['substantive']
}

export async function inspectDemoNotice(page:Page,direct=false){
 const protectedNotice=page.locator('[data-product-demo-notice]')
 const notices=page.getByText(/^demonstração(?:\s+n[aã]o\s+(?:oficial|publicada)|\s+privada)?(?:[.!]?|\s*[·|—–:-]\s*.+)$/iu)
 const visibleNotices=(await Promise.all((await notices.all()).map(notice=>visible(notice)))).filter(Boolean)
 const valid=await protectedNotice.count()===1&&await visible(protectedNotice,direct)&&visibleNotices.length===1&&
  (!direct||await protectedNotice.evaluate(node=>node.parentElement===document.body&&node.textContent?.trim()==='Demonstração não oficial'))
 return valid?[]:['demonstração: preserve um único aviso geral visível do scaffold']
}

export async function inspectContactStructure(page:Page,address?:string,portfolioDemo=false,contactVerification?:string,confirmedOnly=false,free=false){
 await page.evaluate('globalThis.__name = globalThis.__name || ((value) => value)')
 const errors:string[]=[]
 const contact=page.locator(free?'main [data-product-contact]':'main section[data-product-contact]')
 const footer=page.locator('footer')
 const map=page.locator('[data-location-map]')
 const heading=contact.locator('h2').first()
 const cta=contact.locator('[data-product-wa="final"]')
 const absentAuthorized=confirmedOnly?contactVerification!=='confirmed':portfolioDemo&&contactVerification==='unavailable'
 if(await contact.count()!==1||!await visible(contact)||(free?(await contact.innerText()).trim().length<20:!await visible(heading)||
   !await contact.locator('p:not(:empty)').count())||(!absentAuthorized&&(await cta.count()!==1||!await visible(cta)))||
   (absentAuthorized&&await contact.locator('[data-product-wa],a[href^="https://wa.me/"]').count()!==0))
  errors.push('contato: seção própria com título, texto e WhatsApp final obrigatória')
 if(await footer.count()!==1||!await footer.evaluate(node=>{
   if(node.closest('main,section,article,aside,nav'))return false
   const floating=[...document.querySelectorAll('[data-product-wa="flutuante"]')]
   const permitted=(element:Element)=>{
    if(floating.length!==1)return false
    const action=floating[0]
    if(!action.matches('a[href],button')||!(element===action||element.contains(action)))return false
    const rect=action.getBoundingClientRect(),style=getComputedStyle(action)
    if(!rect.width||!rect.height||rect.right<=0||rect.left>=innerWidth||rect.bottom<=0||rect.top>=innerHeight||
       !action.checkVisibility({visibilityProperty:true,opacityProperty:true}))return false
    let fixed=false
    for(let parent:Element|null=action;parent&&parent!==document.body;parent=parent.parentElement){
     if(getComputedStyle(parent).position==='fixed')fixed=true
    }
    if(!fixed&&getComputedStyle(element).position!=='fixed')return false
    if(element!==action){
     const copy=element.cloneNode(true) as Element
     copy.querySelector('[data-product-wa="flutuante"]')?.remove()
     if(copy.textContent?.trim()||copy.querySelector('main,section,article,aside,nav,header,footer,[role="region"],h1,h2,h3,a,button'))return false
    }
    return style.display!=='none'
   }
   if(floating.length===1){
    for(let parent=floating[0].parentElement;parent&&!parent.contains(node);parent=parent.parentElement)
     if(!permitted(parent))return false
   }
   return ![...document.querySelectorAll('main,section,article,aside,nav,header,footer,[role="region"],h1,h2,h3,a[href],button')]
    .some(element=>!node.contains(element)&&(node.compareDocumentPosition(element)&Node.DOCUMENT_POSITION_FOLLOWING)&&
      !permitted(element))
  }))
  errors.push('footer: deve encerrar o conteúdo estrutural da página')
 if(await contact.count()===1&&!await contact.evaluate((node,free)=>{
   const main=node.closest('main')
   const footer=document.querySelector('footer')
   const faq=main?.querySelector('[data-product-region="faq"]')
   return !!(main&&footer&&(free||faq&&(faq.compareDocumentPosition(node)&Node.DOCUMENT_POSITION_FOLLOWING))&&
    (main.compareDocumentPosition(footer)&Node.DOCUMENT_POSITION_FOLLOWING)&&
    ![...main.querySelectorAll('section,article,[role="region"]')].some(element=>
     !node.contains(element)&&(node.compareDocumentPosition(element)&Node.DOCUMENT_POSITION_FOLLOWING)))
  },free))
  errors.push(free?'contato: deve encerrar o main': 'contato: deve vir após a FAQ e encerrar o main antes do footer')
 if(address&&await contact.count()===1){
  const iframe=contact.locator('[data-location-map][data-map-mode="automatic"] iframe')
  if(await map.count()!==1||await iframe.count()!==1||!await visible(iframe)||!await visibleText(page.locator('body'),address)||
    await contact.locator('[data-location-map] a[href], [data-location-map] button').count()!==0||
    !await iframe.evaluate((frame,free)=>{
     const section=frame.closest('[data-product-contact]')!
     const area=section.getBoundingClientRect()
     const box=frame.getBoundingClientRect()
     const cta=section.querySelector('[data-product-wa="final"]')?.getBoundingClientRect()
     return box.width>=Math.min(320,area.width*.75)&&box.height>=220&&box.left>=-1&&box.right<=innerWidth+1&&
      (free?!cta||box.top>=cta.bottom||box.bottom<=cta.top||box.right<=cta.left||box.left>=cta.right:innerWidth>390||!cta||box.top>=cta.bottom)
    },free).catch(()=>false))
   errors.push('mapa: use o BusinessMap aberto e responsivo dentro da seção de contato')
 }
 return errors
}

export async function inspectProductPage(page:Page,matrix:CommercialMatrix,plan:ProductSurface,
 options:{free?:boolean;photos:Array<{target:string;sha256:string;kind:string}>;minimumImages:number;address?:string;proposedTexts:string[];proposedOffers?:string[];singleDemoNotice?:boolean;direct?:boolean;contactStructure?:boolean;contactVerification?:string;contactPolicyVersion?:number;portfolioDemo?:boolean}){
 await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
 const errors:string[]=[]
 if(options.singleDemoNotice||options.direct)errors.push(...await inspectDemoNotice(page,options.direct))
 if(options.contactStructure)errors.push(...await inspectContactStructure(page,options.address,options.portfolioDemo,options.contactVerification,options.contactPolicyVersion===4,options.free))
 const locate=(id:string|undefined)=>page.locator(plan.regions.find(region=>region.id===id)?.selector??':not(*)')
 const hero=locate(plan.opening.region),navbar=locate(plan.navbar.region),footer=locate(plan.footer.region)
 if(options.direct){
  const identity=matrix.strategy?.identity
  if(await hero.count()!==1||await hero.locator('h1').count()!==1||!await visible(hero.locator('h1'),true)||!identity||!await visibleText(hero,identity,true))
   errors.push('hero: título e identidade factual obrigatórios')
  if(await footer.count()!==1||!identity||!await visibleText(footer,identity))
   errors.push('footer: identidade factual obrigatória')
  if(await navbar.count()!==1||!identity||!await visibleText(navbar,identity))
   errors.push('navbar: identidade factual obrigatória')
  else {
   const toggle=navbar.locator('button[aria-controls][aria-expanded]').first()
   const mobile=(page.viewportSize()?.width??0)<=390
   const operable=await toggle.count()===1&&await visible(toggle)
   const closed=operable&&await toggle.getAttribute('aria-expanded')==='false'
   if(mobile&&!operable)errors.push('navbar: menu móvel acessível obrigatório')
   if(closed)await toggle.press('Enter')
   try{
    if(closed&&await toggle.getAttribute('aria-expanded')!=='true')errors.push('navbar: menu não abriu pelo teclado')
    const destinations=new Set<string>()
    for(const link of await navbar.locator('a[href^="#"]').all()){
     if(!await visible(link))continue
     if(options.free){
      const id=await link.evaluate(e=>{
       const node=document.getElementById(e.getAttribute('href')!.slice(1))
       return node?.matches('main [data-product-region],main [data-product-contact]')&&node.checkVisibility({opacityProperty:true,visibilityProperty:true})?node.id:null
      })
      if(id)destinations.add(id)
      continue
     }
     const target=await link.evaluate(e=>document.getElementById(e.getAttribute('href')!.slice(1))?.getAttribute('data-product-region'))
     if(PRODUCT.roles.some(role=>role===target))destinations.add(target!)
    }
    if(options.free){if(destinations.size<2)errors.push('navbar: dois destinos úteis obrigatórios')}
    else if(destinations.size<PRODUCT.minimum.navigation)errors.push('navbar: quatro destinos substantivos visíveis obrigatórios')
   }finally{if(closed&&await toggle.getAttribute('aria-expanded')==='true')await toggle.press('Enter')}
  }
 }
 const segment=hero.locator('[data-product-segment]')
 if(await segment.count()!==1||!await visible(segment,true)||!/advoga|advoca|jur[ií]dic|direito/iu.test(await segment.innerText()))
  errors.push('hero: segmento jurídico visível obrigatório')
 const bodies=new Set<string>()
 const contentSelectors:string[]=[]
 const uniqueCopy=new Set<string>()
 const blocks=options.free
  ?await Promise.all((await page.locator('main [data-product-region]').all()).map(async region=>{
    const functions=(await region.getAttribute('data-product-region')??'').trim().split(/\s+/)
    return {region,role:functions.includes('atuacao')?'atuacao':'conteúdo',selector:null,functions}
  }))
  :PRODUCT.roles.map(role=>{
    const id=plan.substantive?.[role]
    return {role,region:locate(id),selector:plan.regions.find(item=>item.id===id)?.selector,functions:[role]}
  })
 const unconfirmedOffer=!matrix.functions.find(row=>row.role==='service')?.evidence.some(e=>e.state==='confirmed'||options.direct&&e.state==='source-declared')
 if(options.free){
  if(blocks.length<3)errors.push('cobertura: mínimo de três blocos substantivos')
  if(!blocks.some(block=>block.role==='atuacao'))errors.push('cobertura: atuação ausente')
  // Coverage is collective. A contextual region need not repeat another region's offers.
  const proposals=await page.locator('main [data-product-region~="atuacao"] [data-product-proposal]').all()
  const allOffers=await page.locator('[data-product-offer]').count()
  if(unconfirmedOffer||options.proposedOffers?.length||allOffers||await page.locator('[data-product-proposal]').count()){
   const rendered:string[]=[]
   if(!proposals.length||proposals.length!==await page.locator('[data-product-proposal]').count())
    errors.push('região atuacao: bloco de ofertas proposto ausente ou fora de atuação')
   for(const group of proposals){
    const offers=await group.locator('[data-product-offer]').all()
    if(!await visible(group)||!offers.length||await group.locator('[data-product-proposal]').count())
     errors.push('região atuacao: bloco de ofertas vazio, oculto ou aninhado')
    for(const offer of offers){
     const text=normalizeText(await offer.innerText())
     if(text&&await visible(offer))rendered.push(text)
    }
   }
   const registered=(options.proposedOffers??[]).map(normalizeText)
   if(!rendered.length||rendered.length!==allOffers||JSON.stringify(rendered.sort())!==JSON.stringify(registered.sort()))
    errors.push('região atuacao: áreas ou serviços propostos precisam constar no bloco identificado e no registro editorial')
   if(unconfirmedOffer){
    const bodies=await Promise.all(proposals.map(async group=>normalizeText(await group.innerText())))
    if(!options.proposedTexts.some(text=>normalizeText(text).length>=48&&bodies.some(body=>body.includes(normalizeText(text)))))
     errors.push('região atuacao: registre a proposta exibida com aprovação pendente')
   }
  }
 }
 for(const {region,role,selector,functions} of blocks){
  const regionName='região '+functions.join(' ')
  if(await region.count()!==1||!await visible(region)||(options.free?
    !functions[0]||!await region.evaluate(e=>!!e.id&&!e.parentElement?.closest('[data-product-region]')):await region.getAttribute('data-product-region')!==role||
    !await region.evaluate(e=>!!e.closest('main')&&!e.parentElement?.closest('[data-product-region]')&&!e.querySelector('[data-location-map],[data-product-wa="final"]')))){
   errors.push(regionName+': região substantiva independente ausente');continue
  }
  if(selector)contentSelectors.push(selector)
  const headings=region.locator(options.free?'h1,h2,h3':'h2,h3'),body=normalizeText(await region.innerText())
  const content=await region.locator('p,li,dd').all()
  const paragraphs=[]
  for(const item of content)if(await visible(item))paragraphs.push(normalizeText(await item.innerText()))
  if(!await headings.count()||!await visible(headings.first())||bodies.has(body)||
    (role!=='faq'&&!paragraphs.some(text=>text.length>=48)))errors.push(regionName+': título, conteúdo próprio e texto substantivo obrigatórios')
  if(options.free){
   const own=paragraphs.filter(text=>text.length>=48&&!uniqueCopy.has(text))
   if(!own.length)errors.push(regionName+': texto substantivo distinto obrigatório')
   own.forEach(text=>uniqueCopy.add(text))
  }
  bodies.add(body)
  if(!options.free&&role==='atuacao'&&(unconfirmedOffer||options.proposedOffers?.length)){
   const disclosure=region.locator('[data-product-proposal]')
   if(await disclosure.count()!==1||!await visible(disclosure))
    errors.push(regionName+': bloco de ofertas proposto ausente')
   const proposalBody=body
   if(unconfirmedOffer&&!options.proposedTexts.some(text=>text.length>=48&&proposalBody.includes(normalizeText(text))))
    errors.push(regionName+': registre a proposta exibida com aprovação pendente')
   if(options.proposedOffers){
    const singleBlock=await disclosure.count()===1
    const offers=options.direct&&singleBlock?await disclosure.locator('[data-product-offer]').all():[]
    // Lite records browser-rendered innerText, including line breaks between elements.
    const rendered=options.direct?new Set((await Promise.all(offers.map(async offer=>
      await visible(offer)?normalizeText(await offer.innerText()):''))).filter(Boolean)):null
    const matches=await Promise.all(options.proposedOffers.map(text=>
      rendered?rendered.has(normalizeText(text)):singleBlock&&visibleText(disclosure,text)))
    if(!matches.length||!matches.every(Boolean))
     errors.push(regionName+': áreas ou serviços propostos precisam constar no bloco identificado e no registro editorial')
   }
  }
  if(role==='faq'){
   const questions=new Set<string>(),answers=new Set<string>()
   for(const item of await region.locator('details').all()){
    const summary=item.locator('summary')
    if(await summary.count()!==1||!await visible(summary))continue
    const previous=await item.getAttribute('open')!==null
    if(!previous)await summary.press('Enter')
    try{
     const question=normalizeText(await summary.innerText())
     const answer=normalizeText(await item.innerText()).replace(question,'').trim()
     if(await item.getAttribute('open')!==null&&question.length>=8&&answer.length>=20&&!answers.has(answer)){
      questions.add(question);answers.add(answer)
     }
    }finally{if(!previous&&await item.getAttribute('open')!==null)await summary.press('Enter')}
   }
   if(questions.size<PRODUCT.minimum.faq)errors.push(regionName+': mínimo de perguntas e respostas distintas não alcançado')
  }
 }
 const footerLinks=new Set<string>()
 for(const link of await footer.locator('nav a[href^="#"],[role="navigation"] a[href^="#"]').all()){
  if(await visible(link)&&await link.evaluate(a=>!!document.getElementById(a.getAttribute('href')!.slice(1))))
   footerLinks.add((await link.getAttribute('href'))!)
 }
 if(await footer.count()!==1||footerLinks.size<2||
   (options.address&&!await visibleText(footer,options.address)))errors.push('footer: navegação agrupada e endereço aplicável obrigatórios')
 if(await page.locator('a[href^="tel:" i]').count())errors.push('contato: destino tel: proibido')
 const calling=await page.getByRole('button',{name:/^(?:ligar|ligue (?:agora|já)|falar por telefone)$/iu}).count()+
   await page.getByRole('link',{name:/^(?:ligar|ligue (?:agora|já)|falar por telefone)$/iu}).count()
 if(calling)errors.push('contato: ação de ligação proibida')
 await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
 const menu=navbar.locator('button[aria-expanded="false"][aria-controls]').first()
 const open=plan.navbar.menu==='expandable'&&await menu.count()===1&&await visible(menu)
  const parents={navbar,hero,footer,contextual:page.locator('main'),final:page.locator('main'),flutuante:page.locator('body')}
  for(const slot of PRODUCT.whatsapp){
   if(open&&slot==='navbar')await menu.press('Enter')
   try{
   const action=parents[slot].locator('[data-product-wa="'+slot+'"]')
   const where='WhatsApp '+slot
   if(options.contactPolicyVersion===4&&options.contactVerification!=='confirmed'){
    if(await action.count())errors.push(where+': controle de WhatsApp sem confirmação')
    continue
   }
   if(options.free&&!['final','flutuante'].includes(slot)&&!await action.count())continue
   if(options.contactPolicyVersion===4&&slot==='contextual'&&!await action.count())continue
   if(options.contactPolicyVersion===3&&!matrix.principalAction){if(await action.count())errors.push(where+': controle deve ser omitido sem destino');continue}
   if(await action.count()!==1||!await visible(action,slot==='hero'||slot==='flutuante')){
    errors.push(where+': ação visível ausente');continue
   }
   if(options.contactPolicyVersion===4&&slot==='flutuante'&&!await action.evaluate(element=>{
    const {width,height}=element.getBoundingClientRect()
    return width>=52&&width<=60&&height>=52&&height<=60&&!!element.getAttribute('aria-label')?.trim()&&!element.textContent?.trim()
   }))errors.push(where+': use controle discreto de 52–60 px, só ícone e nome acessível')
   const href=await action.getAttribute('href')
   const structure=await action.evaluate((e,{slot,contactStructure,free})=>{
    if(slot==='flutuante')return getComputedStyle(e).position==='fixed'||!!e.parentElement&&getComputedStyle(e.parentElement).position==='fixed'
    if(slot==='contextual')return !!e.closest('[data-product-region]')
    if(slot==='final'){
     if(free)return !!e.closest('[data-product-contact]')
     const region=e.closest('section, [role="region"]')
     return !!region&&!region.matches('[data-product-region]')&&!region.querySelector('h1')&&
       (contactStructure?region.matches('[data-product-contact]'):!region.querySelector('[data-location-map]'))&&
       [...document.querySelectorAll('[data-product-region]')].every(item=>!!(item.compareDocumentPosition(region)&Node.DOCUMENT_POSITION_FOLLOWING))
    }
    return true
   },{slot,free:options.free,contactStructure:options.contactStructure})
   if(!structure)errors.push(where+': posição comercial incorreta')
   if(matrix.principalAction&&(options.contactPolicyVersion===3||!options.contactVerification||options.contactVerification==='confirmed')){
    if(!href||!await action.evaluate(element=>element instanceof HTMLAnchorElement&&element.getAttribute('aria-disabled')!=='true'&&getComputedStyle(element).pointerEvents!=='none')||
      !href.startsWith('https://wa.me/')||!sourcedWhatsappLink(href,matrix.principalAction)||
      !await action.locator('svg[data-whatsapp-icon]').count())errors.push(where+': destino preparado e ícone obrigatórios')
   }else if(href||!await action.isDisabled()||!/whatsapp.*pendente/iu.test(await action.innerText()))
    errors.push(where+': identifique configuração pendente com controle desabilitado')
   }finally{
    if(open&&slot==='navbar'){
     const expanded=navbar.locator('button[aria-expanded="true"][aria-controls]').first()
     if(await expanded.count())await expanded.press('Enter')
     await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
    }
   }
  }
 const imageEvidence=await page.locator('img').evaluateAll((images,selectors)=>{
  const roots=selectors.map(s=>document.querySelector(s))
  return images.flatMap(img=>{
   if(!(img instanceof HTMLImageElement))return []
   const r=img.getBoundingClientRect()
   if(img.closest('[aria-hidden="true"]')||/^(?:logo(?:tipo)?|[ií]cone|placeholder|screenshot)\b/iu.test(img.alt.trim())||
      !img.checkVisibility({visibilityProperty:true,opacityProperty:true})||!img.complete||img.naturalWidth<320||
      img.naturalHeight<320||r.width<80||r.height<80||r.right<=0||r.left>=innerWidth||!img.alt.trim())return []
   const region=roots.findIndex(root=>root?.contains(img))
   return [{path:new URL(img.currentSrc).pathname,region}]
  })
 },[plan.regions.find(r=>r.id===plan.opening.region)!.selector,...contentSelectors])
 const photos=new Set<string>(),byMoment=new Map<number,Set<string>>()
 for(const item of imageEvidence){
  const photo=options.photos.find(media=>media.kind!=='font'&&item.path.endsWith('/assets/'+media.target))
  if(photo&&(options.free||item.region>=0)){
   photos.add(photo.sha256)
   const available=byMoment.get(item.region)??new Set<string>()
   available.add(photo.sha256)
   byMoment.set(item.region,available)
  }
 }
 if(options.contactPolicyVersion===4){
  const placed=[...byMoment.values()].flatMap(images=>[...images])
  if(placed.length>photos.size)errors.push('mídia: a mesma imagem foi repetida em regiões distintas')
 }
 const selected=new Map<string,number>()
 function place(moment:number,visited:Set<string>):boolean{
  for(const image of byMoment.get(moment)??[]){
   if(visited.has(image))continue
   visited.add(image)
   const previous=selected.get(image)
   if(previous===undefined||place(previous,visited)){
    selected.set(image,moment)
    return true
   }
  }
  return false
 }
 for(const moment of byMoment.keys())place(moment,new Set())
 if((options.free?photos.size:selected.size)<options.minimumImages)errors.push(options.free?'mídia: mínimo de fotos licenciadas distintas não alcançado':'mídia: mínimo de imagens licenciadas distintas em regiões distintas não alcançado')
 return {status:errors.length?'failed':'passed',errors,photos:photos.size,moments:selected.size,...(options.free?{functions:blocks.map(b=>b.functions)}:{})}
}

/** Raw observations also work on historical pages that precede V6 authoring markers. */
export async function observeProductSurface(page:Page){
 const calling=await page.locator('a[href^="tel:" i]').count()
 const whatsapp=await page.locator('a[href^="https://wa.me/" i]').count()
 const mapFrames=await page.locator('[data-location-map] iframe').count()
 const mapMode=await page.locator('[data-location-map]').first().getAttribute('data-map-mode',{timeout:500}).catch(()=>null)
 const images=new Set<string>()
 for(const image of await page.locator('main img').all()){
  if(await visible(image)&&await image.evaluate(el=>el instanceof HTMLImageElement&&el.complete&&el.naturalWidth>=320&&el.naturalHeight>=320))
   images.add(await image.evaluate(el=>(el as HTMLImageElement).currentSrc))
 }
 let regions=0
 for(const region of await page.locator('main section,main article').all()){
  if(!await visible(region)||await region.locator('h1,[data-location-map]').count()||!await region.locator('h2,h3').count())continue
  if((await region.innerText()).trim().length>=60)regions++
 }
 const faq=new Set<string>()
 for(const question of await page.locator('main summary').all())
  if(await visible(question))faq.add(normalizeText(await question.innerText()))
 return {calling,whatsapp,mapFrames,mapMode,images:images.size,regions,faq:faq.size}
}
