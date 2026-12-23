import {createHash} from 'node:crypto'
import {existsSync, readFileSync} from 'node:fs'
import {join} from 'node:path'
import type {BusinessBriefing} from '../../src/studio/data/business-briefing.ts'
import type {professionalBrief} from './legal-factory.ts'
import {whatsappDestination} from './contact-location.ts'
import {resolveBusinessMap} from '../fixtures/BusinessMap.tsx'
import {PRODUCT,productNavigationRequirement,type ProductRules} from './factory-product.ts'
import {isDeclaredPublicOffer,type SourceFact,type planCommercialEditorial} from './demo-content.ts'

export const COMMERCIAL_MATRIX = 'COMMERCIAL-MATRIX.json'
export const COMMERCIAL_PLAN = 'COMMERCIAL-PLAN.json'
export const commercialFiles = [COMMERCIAL_MATRIX, COMMERCIAL_PLAN]
type Evidence = {value: string; source: string; state: 'confirmed' | 'source-declared' | 'source-indicated'}
const purposes = {
  value: 'Explicar por que a página é útil para este visitante.',
  service: 'Identificar o serviço ou contexto de atuação com precisão.',
  audience: 'Situar público, problema e necessidades.',
  differentiation: 'Apresentar um diferencial verificável.',
  professional: 'Identificar o profissional ou a instituição.',
  attendance: 'Explicar o atendimento confirmado ou a preparação útil para o primeiro contato.',
  'next-step': 'Orientar o visitante sobre como avançar.',
  cta: 'Oferecer uma ação principal funcional.',
  credibility: 'Apresentar credencial disponível e autorizada.',
  navigation: 'Orientar o percurso pelas regiões reais.',
  closing: 'Encerrar a experiência com informação útil ou próximo passo.',
  contact: 'Disponibilizar canais factuais e localização quando aplicáveis.',
} as const
type Role = keyof typeof purposes
type Row = {role: Role; purpose: string; evidence: Evidence[]; factualState: Evidence['state'] | 'proposed' | 'unavailable';
  applicability: 'required' | 'not-applicable'; editorialStrategy: string; plannedRegion: null; omissionReason?: string; requiredText: string[]}
type SupportedContact = {url: string; sourcePath?: string; factId?: string; status?: string}
export type CommercialMatrix = {version: 1; productVersion?:6; productRules?:ProductRules; businessId:string; principalAction:string | null; functions:Row[];
  strategy?:{version:1;mode:'demonstrative';identity:string;visitorIntent:string;value:string;needs:string[];
    trust:string;contact:SupportedContact|null;approval:string[]}}

export function buildCommercialMatrix(brief: BusinessBriefing, legal: ReturnType<typeof professionalBrief>,
    primary?: SupportedContact|null, editorial?: ReturnType<typeof planCommercialEditorial>,
    facts: SourceFact[]=[]): CommercialMatrix {
  const demonstrative=primary!==undefined
  const declared = (value: string, source: string): Evidence => ({value,source,state:'source-declared'})
  const confirmed = (item: {value: string; source: string}): Evidence => ({...item,state:'confirmed'})
  const field = (key: string) => {
    const value = legal.confirmed.fields[key]
    return value ? [confirmed({value:value.value,source:value.source})] : []
  }
  const identity = declared(brief.name.original,'entrada.json#title')
  const services = [...legal.confirmed.services,...legal.confirmed.areas].map(({value,source}) => confirmed({value,source}))
  const publicOffer=facts.filter(isDeclaredPublicOffer)
    .map(f=>declared(f.value,'entrada.json#'+f.sourcePath))
  const signals = brief.serviceSignals.map(signal => ({value:signal.text,source:signal.source,state:'source-indicated' as const}))
  const whatsapp = brief.contact.whatsapp && whatsappDestination(brief.contact.whatsapp)
  const rawContact = whatsapp ? {url:whatsapp,source:'briefing.contact.whatsapp'}
    : brief.contact.email ? {url:'mailto:'+brief.contact.email,source:'briefing.contact.email'}
    : brief.contact.website ? {url:brief.contact.website,source:'briefing.contact.website'} : null
  const action = primary ? {url:primary.url,source:primary.sourcePath ?? primary.factId ?? 'VISUAL-CONTEXT.json#contacts.primary'} : demonstrative?null:rawContact
  const channel = action ? [{...declared(action.url,action.source),
    state:primary?.status==='responsible-confirmed'||primary?.status==='record-confirmed'?'confirmed' as const:
      primary?.status==='source-indicated'?'source-indicated' as const:'source-declared' as const}] : []
  const map = resolveBusinessMap({address:brief.location?.address,placeId:brief.businessId})
  const address = map ? [declared(map.address,'entrada.json#address')] : []
  const differentiation = field('positioning')
  const credentials = [...field('registration'),...legal.confirmed.credentials.map(({value,source}) => confirmed({value,source}))]
  const row = (role:Role, evidence:Evidence[], editorialStrategy:string, requiredText:string[] = [], omissionReason?:string): Row =>
    ({role,purpose:purposes[role],evidence,factualState:evidence[0]?.state ?? (omissionReason ? 'unavailable' : 'proposed'),
      applicability:omissionReason ? 'not-applicable' : 'required',editorialStrategy,plannedRegion:null,omissionReason,requiredText})
  const strategy:CommercialMatrix['strategy']=demonstrative?{version:1,mode:'demonstrative',
    identity:legal.confirmed.fields.professionalName?.value??brief.name.suggested,
    visitorIntent:field('audience')[0]?.value??'Encontrar contato profissional pertinente para uma questão jurídica (hipótese).',
    value:field('positioning')[0]?.value??editorial?.direction??'Propor por que procurar este contato para conversar sobre uma necessidade jurídica, com base na identidade e no contexto disponível.',
    needs:field('audience').length&&editorial?field('audience').map(item=>item.value):editorial?
      [...editorial.segments.flatMap(segment=>segment.questions),'Definir necessidades concretas compatíveis com o segmento e a oferta.'] :
      services.length?services.map(item=>item.value):['Entender o contexto profissional apresentado e saber como iniciar contato.'],
    trust:'Identidade disponível, fatos confirmados, contato com origem e localização quando disponível. Credenciais só quando confirmadas.',
    contact:primary,approval:[editorial?'Copy institucional, posicionamento, oferta proposta e abordagem':'Copy institucional, posicionamento e jornada ilustrativa','Afirmações profissionais e canais','Revisão profissional, visual e autorização da versão para publicação']}:undefined
  return {version:1,businessId:brief.businessId,principalAction:action?.url ?? null,...(strategy?{strategy}:{}),functions:[
    row('value',field('positioning'),demonstrative?'Apresentar identidade e proposta de valor profissional na abertura, ligada à necessidade e ao contato.':'Dizer na abertura o que a página oferece e por que isso ajuda.'),
    row('service',services.length||publicOffer.length ? [...services,...publicOffer] : signals,editorial?.direction??(demonstrative?'Expor serviços e áreas confirmados. Com cadastro escasso, contextualizar a advocacia e propor apresentação institucional sem atribuir área ou serviço.':'Expor serviços e áreas confirmados. Sem confirmação, descrever o tema ou contexto jurídico sem afirmar oferta.'),services.map(item=>item.value)),
    row('audience',field('audience'),'Identificar situações concretas na abertura. Marcar público inferido como proposta editorial.'),
    row('differentiation',differentiation,'Apresentar o diferencial comprovado, sem comparação ou promessa.',[],differentiation.length ? undefined : 'Sem posicionamento diferencial confirmado.'),
    row('professional',[...field('professionalName'),...field('bio'),identity],'Apresentar identidade factual, com perfil verificado quando disponível.',field('professionalName').map(item=>item.value)),
    row('attendance',field('attendance'),demonstrative?'Tornar o contato fácil de entender. Pode ilustrar como iniciar a conversa, sem afirmar modalidade, prazo ou processo profissional.':'Explicar atendimento quando confirmado. Caso contrário, orientar a preparação sem prometer modalidade ou disponibilidade.'),
    row('next-step',channel,'Mostrar na abertura uma ação útil e o que ela permite fazer.'),
    row('cta',channel,'Usar canal factual ou uma ação interna real que ajude a explorar a página.'),
    row('credibility',credentials,'Apresentar informação verificável sem títulos, números ou depoimentos inventados.',credentials.map(item=>item.value),credentials.length ? undefined : 'Sem credencial confirmada; identidade é tratada separadamente.'),
    row('navigation',[identity],'Escolher destinos úteis a partir de regiões reais. Justificar navegação curta.'),
    row('closing',[identity,...channel,...address],demonstrative?'Encerrar com identidade, próximo passo acionável e informações úteis. Use o contato principal e localização pertinente sem repetir a tese da abertura.':'Encerrar com orientação, síntese ou próximo passo, sem duplicação mecânica.'),
    row('contact',[...address,...channel],'Preservar endereço e canal disponíveis, sem inventar mapa ou contato.',address.map(item=>item.value),
      address.length || channel.length ? undefined : 'Sem endereço utilizável nem canal identificado.'),
  ]}
}

type Region = {id:string; selector:string; primary:Role; secondary:Role[]; content:string; data:Role[];
  composition:string; journey:string; action:string; reason:string}
type Binding = {role:Role; region:string; excerpt:string}
type Decision = {region:string; identity:string; composition:string; mobile:string; reason:string}
export type CommercialPlan = {
  substantive?:Partial<Record<typeof PRODUCT.roles[number],string>>;
  version:1; regions:Region[]; coverage:Binding[]; omissions:Array<{role:Role; reason:string}>;
  opening:{region:string; offer:string; audience:string; need:string; next:string; identity?:string; actionHref?:string};
  cta:{region:string; label:string; href:string};
  navbar:Decision & {alignment:string; hierarchy:string; ctaDecision:string; menu:'inline'|'expandable'; destinations:Array<{label:string; region:string}>};
  footer:Decision & {closing:string; contactDecision:string; institutionalDecision:string; next?:string};
}
const read = (path:string) => JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''))
export const commercialDigest = (bytes:Buffer | string) => createHash('sha256').update(bytes).digest('hex')
const text = (value:unknown): value is string => typeof value === 'string' && value.trim().length > 0
const fields = (value:any, keys:string[]) => value && keys.every(key=>text(value[key]))
const safeId = /^[a-z][a-z0-9-]*$/
const safeSelector = /^(?:[.#][a-zA-Z][a-zA-Z0-9_-]*|header|footer|main)$/
const regionText = ['id','selector','content','composition','journey','action','reason']
const openingText = ['region','offer','audience','need','next']
const decisionText = ['region','identity','composition','mobile','reason']
const navbarText = ['alignment','hierarchy','ctaDecision']
const footerText = ['closing','contactDecision','institutionalDecision']
const menus = ['inline','expandable'] as const
const requiredRoles = (matrix:CommercialMatrix) => matrix.functions.filter(row=>row.applicability==='required').map(row=>row.role)
const evidenceRoles = (matrix:CommercialMatrix) => matrix.functions.filter(row=>row.evidence.length).map(row=>row.role)
const received = (value:unknown) => JSON.stringify(value) ?? 'ausente'
const invalid = (reason:string): never => {throw Error('Plano comercial: '+reason)}

export function commercialPlanIssues(matrix:CommercialMatrix, candidate:unknown): string[] {
  const issues:string[]=[]
  const invalid=(message:string)=>{issues.push(message)}
  const plan = candidate as CommercialPlan
  if (plan?.version !== 1) invalid('versão do plano inválida.')
  for (const key of ['regions','coverage','omissions'] as const)
    if (!Array.isArray(plan?.[key])) invalid(key+' deve ser uma lista.')
  const rows = new Map(matrix.functions.map(row=>[row.role,row]))
  const regions = new Map<string,Region>()
  const selectors = new Set<string>()
  for (const region of Array.isArray(plan?.regions)?plan.regions:[]) {
    const fail = (field:string,value:unknown,expected:string) =>
      invalid(`região ${received(region?.id)}, ${field}=${received(value)}; esperado ${expected}.`)
    for (const field of regionText) if (!text(region?.[field as keyof Region]))
      fail(field,region?.[field as keyof Region],'texto não vazio')
    if (!region) continue
    if (!text(region.id)||!safeId.test(region.id) || regions.has(region.id)) fail('id',region.id,`ID único (${safeId.source})`)
    if (!text(region.selector)||!safeSelector.test(region.selector) || selectors.has(region.selector))
      fail('selector',region.selector,`seletor DOM único (${safeSelector.source})`)
    if (!Array.isArray(region.secondary)) fail('secondary',region.secondary,'lista de funções required')
    if (!Array.isArray(region.data)) fail('data',region.data,'lista de funções com evidência factual')
    const roles = [region.primary,...(Array.isArray(region.secondary)?region.secondary:[])]
    for (const [index,role] of roles.entries()) {
      if (rows.get(role)?.applicability !== 'required' || roles.indexOf(role)!==index)
        fail(index===0?'primary':`secondary[${index-1}]`,role,'função required sem repetição: '+requiredRoles(matrix).join(', '))
    }
    for (const [index,role] of (Array.isArray(region.data)?region.data:[]).entries()) if (!rows.get(role)?.evidence.length)
      fail(`data[${index}]`,role,'função com evidence não vazio: '+(evidenceRoles(matrix).join(', ')||'nenhuma; use []'))
    regions.set(region.id,region)
    selectors.add(region.selector)
  }
  const coverage = new Map<Role,Binding>()
  for (const binding of Array.isArray(plan?.coverage)?plan.coverage:[]) {
    const region = regions.get(binding?.region)
    if (!region) {invalid(`coverage.region=${received(binding?.region)}; esperado ID de região: ${[...regions.keys()].join(', ')}.`);continue}
    if (!text(binding.excerpt)) invalid(`coverage.excerpt=${received(binding.excerpt)} na região ${binding.region}; esperado trecho visível literal.`)
    if (coverage.has(binding.role) || (region!.primary !== binding.role && !(Array.isArray(region.secondary)&&region.secondary.includes(binding.role))))
      invalid(`coverage.role=${received(binding.role)} na região ${binding.region}; esperado papel sem vínculo anterior entre ${[region!.primary,...(Array.isArray(region.secondary)?region.secondary:[])].join(', ')}.`)
    coverage.set(binding.role,binding)
  }
  const omissions = new Map<Role,string>()
  for (const omission of Array.isArray(plan?.omissions)?plan.omissions:[]) {
    if (!text(omission?.reason) || omissions.has(omission.role) || rows.get(omission.role)?.applicability !== 'not-applicable')
      invalid(`omissão de ${received(omission?.role)} com reason=${received(omission?.reason)}; esperado papel not-applicable uma vez e justificativa não vazia.`)
    if(omission) omissions.set(omission.role,omission.reason)
  }
  for (const row of matrix.functions)
    if ((row.applicability === 'required' && Array.isArray(plan?.coverage) && !coverage.has(row.role)) ||
        (row.applicability === 'not-applicable' && Array.isArray(plan?.omissions) && !omissions.has(row.role)))
      invalid('função sem decisão: '+row.role)
  const opening=plan?.opening, cta=plan?.cta, navbar=plan?.navbar, footer=plan?.footer
  for (const field of openingText) if (!text(opening?.[field as keyof CommercialPlan['opening']]))
    invalid(`opening.${field}=${received(opening?.[field as keyof CommercialPlan['opening']])}; esperado texto não vazio na região ${received(opening?.region)}.`)
  if (!regions.has(opening?.region))
    invalid(`opening.region=${received(opening?.region)}; esperado ID de região: ${[...regions.keys()].join(', ')}.`)
  if (matrix.strategy && (!text(opening?.identity)||!normalizeText(opening?.identity).includes(normalizeText(matrix.strategy.identity))))
    invalid(`opening.identity=${received(opening?.identity)}; esperado nome identificável: ${received(matrix.strategy.identity)}.`)
  const openingEvidence=[opening?.offer,opening?.audience,opening?.need,opening?.next]
  if (openingEvidence.every(text) && new Set(openingEvidence.map(normalizeText)).size !== 4)
    invalid('a primeira dobra deve usar evidências distintas para oferta, público, necessidade e ação.')
  if (!fields(cta,['region','label','href']) || cta?.region !== coverage.get('cta')?.region)
    invalid(`CTA principal (cta=${received(cta)}); esperados label e href não vazios, na região ${received(coverage.get('cta')?.region)}.`)
  if (text(cta?.href) && !matrix.principalAction && (!/^#[a-zA-Z][a-zA-Z0-9_-]*$/.test(cta?.href) ||
       ![...regions.values()].some(region=>region.selector === cta?.href && region.id !== cta?.region)))
    invalid('sem canal comprovado, use uma ação interna para outra região planejada.')
  if (text(cta?.href) && matrix.principalAction && !sameAction(cta?.href,matrix.principalAction)) invalid('destino do CTA diverge do canal factual.')
  if (matrix.strategy && matrix.principalAction && (cta?.region!==opening?.region || opening?.actionHref!==undefined))
    invalid('A primeira dobra precisa apresentar o CTA principal de contato; âncoras internas são secundárias.')
  if (opening?.actionHref !== undefined &&
      (!text(opening?.actionHref) || ![...regions.values()].some(region=>
        region.selector === opening?.actionHref && region.selector.startsWith('#') && region.id !== opening?.region)))
    invalid('ação alternativa da abertura deve navegar para outra região planejada.')

  validateDecision(navbar,navbarText,coverage.get('navigation')?.region,'navbar',invalid)
  if (!menus.includes(navbar?.menu) || !Array.isArray(navbar?.destinations))
    invalid('navbar sem decisão de menu/destinos.')
  const destinations = new Set<string>()
  for (const destination of Array.isArray(navbar?.destinations)?navbar.destinations:[]) {
    const region = regions.get(destination?.region)
    if (!region || !text(destination.label) || !text(region.selector)||!region.selector.startsWith('#') ||
        region.id === navbar?.region || destinations.has(region.id))
      invalid(`navbar.destinations: ${received(destination)} na região ${received(navbar?.region)}; esperado ID de região navegável e único com rótulo não vazio.`)
    else destinations.add(region.id)
  }
  validateDecision(footer,footerText,coverage.get('closing')?.region,'footer',invalid)
  if (matrix.strategy && (!text(footer?.next)||!text(footer?.identity)||!normalizeText(footer.identity).includes(normalizeText(matrix.strategy.identity))))
    invalid('footer.identity e footer.next exigem a identidade profissional e o rótulo do próximo passo.')
  if (matrix.strategy && text(footer?.closing)&&text(opening?.offer)&&normalizeText(footer.closing)===normalizeText(opening.offer))
    invalid('footer.closing repete literalmente a oferta da abertura; descreva um fechamento próprio.')
  if(matrix.productVersion===6){
    const ids=PRODUCT.roles.map(role=>plan?.substantive?.[role])
    if(new Set(ids).size!==PRODUCT.roles.length||ids.some(id=>!id||!regions.has(id)||
      [opening?.region,footer?.region,navbar?.region].includes(id)))
      invalid('V6: substantive exige seis regiões comerciais distintas e planejadas.')
    if(Array.isArray(navbar?.destinations)&&[...destinations].filter(id=>ids.includes(id)).length<PRODUCT.minimum.navigation)
      invalid('V6: '+productNavigationRequirement())
    for(const [role,region] of Object.entries(PRODUCT.bindings))
      if(coverage.get(role as Role)?.region!==plan?.substantive?.[region])
        invalid(`V6: ${role} deve estar vinculado à região substantiva ${region}.`)
  }
  if ((navbar?.region && navbar.region === footer?.region) ||
      (text(footer?.identity)&&text(footer?.closing)&&normalizeText(footer.identity) === normalizeText(footer.closing)))
    invalid('navbar e footer precisam de decisões próprias e de fechamento além da identidade.')
  return issues
}

export function validateCommercialPlan(matrix:CommercialMatrix,candidate:unknown):CommercialPlan {
  const issues=commercialPlanIssues(matrix,candidate)
  if(issues.length)invalid(issues.join('\n'))
  return candidate as CommercialPlan
}

function validateDecision(decision:Decision|undefined, extra:string[], region:string|undefined, label:string, invalid:(reason:string)=>void) {
  if (!fields(decision,[...decisionText,...extra]) || decision?.region !== region)
    invalid(label+' sem decisão de composição, identidade e comportamento móvel.')
}

export const normalizeText = (value:string) => value.normalize('NFC').toLocaleLowerCase('pt-BR').replace(/\s+/g,' ').trim()
export const sameAction = (actual:string, expected:string) =>
  actual === expected || (!!whatsappDestination(expected) && /^https:\/\//i.test(actual) &&
    whatsappDestination(actual) === whatsappDestination(expected))

// Only reference formatting is recoverable. Never change a commercial role or evidence claim.
export function normalizeCommercialReferences(candidate:unknown) {
  const plan = structuredClone(candidate) as CommercialPlan
  if (!Array.isArray(plan?.regions)) return plan
  const ids = new Set(plan.regions.map(region=>region?.id))
  const aliases = new Map<string,string[]>()
  for (const region of plan.regions) {
    if (!text(region?.id) || !safeId.test(region.id) || !text(region.selector) || !/^[.#]/.test(region.selector)) continue
    const matches = aliases.get(region.selector) ?? []
    matches.push(region.id)
    aliases.set(region.selector,matches)
  }
  function normalize(reference:{region:string}|undefined) {
    if (!text(reference?.region)) return
    const value = reference.region.trim()
    const matches = aliases.get(value) ?? []
    if (ids.has(value)) reference.region=value
    else if (matches.length===1) reference.region=matches[0]
  }
  if (Array.isArray(plan.coverage)) plan.coverage.forEach(normalize)
  for (const decision of [plan.opening,plan.cta,plan.navbar,plan.footer]) normalize(decision)
  if (Array.isArray(plan.navbar?.destinations)) plan.navbar.destinations.forEach(normalize)
  return plan
}

export function normalizeCommercialPlan(matrix:CommercialMatrix,candidate:unknown){
  const plan=normalizeCommercialReferences(candidate)
  if(Array.isArray(plan?.omissions)&&Array.isArray(plan.coverage)){
    for(const row of matrix.functions){
      if(row.applicability==='not-applicable'&&!row.evidence.length&&row.omissionReason&&
        !plan.omissions.some(item=>item?.role===row.role)&&!plan.coverage.some(item=>item?.role===row.role))
        plan.omissions.push({role:row.role,reason:row.omissionReason})
    }
  }
  return plan
}

export const COMMERCIAL_STRATEGY_PROMPT=`ESTRATÉGIA COMERCIAL DEMONSTRATIVA
Use strategy da matriz para apresentar a identidade profissional, uma proposta de valor específica e um próximo passo. Com cadastro escasso, proponha posicionamento jurídico geral, apresentação institucional e jornada ilustrativa sujeitos à aprovação. Sem atribuir especialidade, serviços ou procedimentos não confirmados. Orientação e FAQ apoiam a decisão de contato quando úteis.
Atribua contribuição distinta a cada região. Hero identifica quem é apresentado, contexto, necessidade e ação. O meio esclarece atuação confirmada, contexto institucional ou como iniciar a conversa. FAQ só responde perguntas novas. Encerramento conclui a experiência com identidade e ação. Cada papel relevante precisa de conteúdo próprio, mesmo quando regiões são combinadas.
Use o canal principal resolvido no hero e no footer. Telefone com tel: exatamente como resolvido, com rótulo Ligar, Entrar em contato ou Falar por telefone. WhatsApp explícito com ícone reconhecível; avalie CTA flutuante se ajudar em telas pequenas sem competir com controles. Use a URL preparada ou mensagem inicial neutra sem dados sensíveis. Não prometa resposta imediata. Sem canal, escolha uma ação interna útil.
Navbar com identidade, destinos reais, foco e teclado. Inclua CTA de contato quando fizer sentido no percurso e justifique quando não incluir. Footer tem composição própria: editorial com CTA, institucional em níveis, grupos de contato e navegação, assimétrico ou compacto quando adequado. Sem quotas de links, regiões, imagens ou colunas.
Repertório opcional: ação primária distinta da exploração, imagens que revelam contexto, navegação agrupada pela intenção, variação de ritmo e escala, fechamento que repete a ação com informação nova. Use os mecanismos para resolver o briefing, com React/CSS livres e composição original.`

export function commercialPlanningPrompt(matrix:CommercialMatrix, example:unknown=contractExample(matrix)) {
  const sample = validateCommercialPlan(matrix,example)
  const record = (keys:string[]) => keys.join(',')
  return `PLANEJAMENTO COMERCIAL V1
Leia ${COMMERCIAL_MATRIX} uma vez como dados protegidos. Antes do React, grave ${COMMERCIAL_PLAN} (version:1), artefato privado também autorizado. Use estes campos obrigatórios:
regions:[{${record(regionText)},primary,secondary:[],data:[]}], coverage:[{role,region,excerpt}], omissions:[{role,reason}].
ID de região (${safeId.source}) é usado em referências region. selector é o seletor DOM único (${safeSelector.source}). role é função da matriz. Cubra cada função required uma vez em coverage, com excerpt literal visível e role presente no primary ou secondary da região. Registre uma decisão para cada função. Para cada not-applicable, inclua uma omissão com a justificativa da matriz. Funções com omissão: ${matrix.functions.filter(row=>row.applicability==='not-applicable').map(row=>row.role).join(', ')||'nenhuma'}. Funções required: ${requiredRoles(matrix).join(', ')}.
data é a lista de funções cujos dados factuais da matriz a região usa. Aceitos: ${evidenceRoles(matrix).join(', ')||'nenhum'}. Nunca copie primary/secondary para data automaticamente. Funções propostas continuam em primary/secondary e coverage mesmo com data:[]. Exemplo validado de formato, não de layout: ${JSON.stringify(sample.regions.find(region=>region.id===sample.opening.region))}.
Mostre todos os requiredText de serviços/áreas confirmados na região service; indícios são apenas contexto temático.
opening:{${record(openingText)},actionHref?}. Quatro trechos visíveis distintos na primeira dobra em 1440/768/390, com ação visível sem abrir menu.
cta:{region,label,href}. Use o canal principal preparado pela matriz ou, sem canal, âncora para outra região planejada. O CTA deve estar acessível no estado inicial.
navbar:{${record([...decisionText,...navbarText])},menu:${menus.join('|')},destinations:[{label,region}]}. Destinos internos úteis apontam para IDs de regiões com seletor #id.
footer:{${record([...decisionText,...footerText])}}. Apresente identidade, fechamento visível próprio e decisões sobre contato e dados institucionais. O QA reconcilia plano com DOM. O plano não concede aprovação.
${matrix.strategy?`Inclua a identidade integral de strategy.identity em opening.identity e no texto visível da primeira dobra. Preserve o nome factual completo também em footer.identity e no rodapé. Com canal externo, plan.cta fica na região da abertura, opening.next é o rótulo literal desse contato e opening.actionHref fica ausente. Use âncoras como ações secundárias no DOM. footer.next é o rótulo literal do próximo passo para o mesmo canal principal ou para o destino interno escolhido quando não houver canal externo.
${matrix.productVersion===6?'Preencha substantive e siga o contrato de produto V6.':COMMERCIAL_STRATEGY_PROMPT}`:''}`
}

function contractExample(matrix:CommercialMatrix):CommercialPlan {
  const roles = requiredRoles(matrix).filter(role=>role!=='navigation' && role!=='closing')
  const region = (id:string,selector:string,primary:Role,secondary:Role[] = []):Region =>
    ({id,selector,primary,secondary,data:[],content:'Texto visível',composition:'Descrição da composição',
      journey:'Papel na jornada',action:'Próxima ação',reason:'Justificativa da decisão'})
  const regions = [region('abertura','#abertura',roles[0],roles.slice(1)),
    region('navegacao','header','navigation'),region('encerramento','#encerramento','closing')]
  const substantive=matrix.productVersion===6?Object.fromEntries(PRODUCT.roles.map((role,i)=>{
    const id='conteudo-'+(i+1)
    regions.push(region(id,'#'+id,'value'))
    return [role,id]
  })):undefined
  const coverageRegions=regions.slice(0,3)
  if(substantive)for(const [role,key] of Object.entries(PRODUCT.bindings)){
    const typedRole=role as Role
    regions[0].secondary=regions[0].secondary.filter(value=>value!==typedRole)
    const target=regions.find(item=>item.id===substantive[key])!
    target.primary=typedRole
    coverageRegions.push(target)
  }
  const decision = (region:string):Decision =>
    ({region,identity:'Identidade visível',composition:'Composição',mobile:'Adaptação móvel',reason:'Justificativa'})
  return {version:1,regions,substantive,
    coverage:coverageRegions.flatMap(region=>[region.primary,...region.secondary].map(role=>({role,region:region.id,excerpt:'Trecho visível'}))),
    omissions:matrix.functions.filter(row=>row.applicability==='not-applicable').map(row=>({role:row.role,reason:row.omissionReason!})),
    opening:{region:'abertura',offer:'Tema da página',audience:'Público',need:'Necessidade do leitor',next:'Ver próximos passos',identity:matrix.strategy?.identity},
    cta:{region:'abertura',label:'Ver próximos passos',href:matrix.principalAction??'#encerramento'},
    navbar:{...decision('navegacao'),alignment:'Alinhamento',hierarchy:'Hierarquia',ctaDecision:'Ação na abertura',menu:'inline',destinations:Object.values(substantive??{}).slice(0,PRODUCT.minimum.navigation).map(region=>({label:region,region}))},
    footer:{...decision('encerramento'),identity:matrix.strategy?.identity??'Identidade visível',next:'Próximo passo do rodapé',closing:'Orientação final',contactDecision:'Canal factual se disponível',institutionalDecision:'Identidade verificável'}}
}

export function readCommercialMatrix(directory:string, matrixHash:string|undefined):CommercialMatrix|null {
  if (!matrixHash) return null // Runs prepared before this contract preserve their original gates.
  const bytes = readFileSync(join(directory,COMMERCIAL_MATRIX))
  if (commercialDigest(bytes) !== matrixHash) throw Error('Matriz comercial protegida alterada.')
  return JSON.parse(bytes.toString()) as CommercialMatrix
}

export function readCommercialContract(directory:string, matrixHash:string|undefined) {
  const matrix = readCommercialMatrix(directory,matrixHash)
  if (!matrix) return null
  const path = join(directory,COMMERCIAL_PLAN)
  return {matrix,plan:existsSync(path) ? validateCommercialPlan(matrix,read(path)) : null}
}

export function requireCommercialCoverage(directory:string, hash:string, reportPath?:string) {
  const state = read(join(directory,'factory.json'))
  const contract = readCommercialContract(directory,state.commercialMatrixHash)
  if (!contract) return
  const path = reportPath ?? state.qa?.report
  if (!contract.plan || !/^qa\/[a-z0-9-]+\/report\.json$/.test(path ?? '') || !existsSync(join(directory,path)))
    throw Error('Cobertura comercial pendente: plano ou relatório de QA ausente.')
  const report = read(join(directory,path))
  if((state.product||contract.matrix.productVersion)&&(report.productVersion!==6||matrixProductFailed(report)))
    throw Error('Entrega comercial V6 exige evidência atual de todos os requisitos de produto.')
  if (report.hash !== hash || report.result !== 'PASS' || report.commercial?.status !== 'passed' ||
      report.commercial?.matrixHash !== state.commercialMatrixHash ||
      report.structuralRefinement?.commercial?.status === 'failed' ||
      (state.refinement?.structuralBaseline && (
        report.structuralRefinement?.baseline?.sha256 !== state.refinement.structuralBaseline.sha256 ||
        report.structuralRefinement?.comparison?.evidence?.beforeHash !== state.refinement.beforeHash ||
        report.structuralRefinement?.comparison?.evidence?.afterHash !== hash
      )) ||
      ![1440,768,390].every(width=>report.views?.some((view:any)=>view.width===width && view.commercial?.status==='passed')))
    throw Error('Cobertura comercial pendente, reprovada ou desatualizada. Consulte o QA desta versão.')
}
function matrixProductFailed(report:any){
 return ![1440,768,390].every(width=>report.views?.some((view:any)=>view.width===width&&view.product?.status==='passed'))
}
