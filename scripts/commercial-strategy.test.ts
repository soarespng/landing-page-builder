import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {buildBusinessBriefing} from '../src/studio/data/business-briefing.ts'
import {normalizeBusiness} from '../src/studio/data/normalize-business.ts'
import {commercialCopy,commercialFixturePlan} from './fixtures/commercial-plan-fixture.ts'
import {buildCommercialMatrix,commercialPlanningPrompt,validateCommercialPlan} from './lib/commercial-plan.ts'
import {reconcileCommercialCoverage} from './lib/commercial-reconciliation.ts'
import {NEUTRAL_WHATSAPP_MESSAGE,resolveContacts,sourcedWhatsappLink,telephoneDestination} from './lib/contact-location.ts'
import {createContentProposal,digestContent,validateDemoContent,validateOfferClaim,type Enrichment} from './lib/demo-content.ts'
import {COMMERCIAL_CRITIQUE,PRODUCT_COMMERCIAL_CRITIQUE} from './lib/demo-critique.ts'
import {inspectExperience} from './lib/experience-qa.ts'
import {professionalBrief,type ProfessionalBrief} from './lib/legal-factory.ts'
import {demoQualityCriteria} from './lib/visual-review-contract.ts'
import {validateV4Quality} from './lib/visual-quality-v4.ts'
import {visualMetrics} from './lib/visual-metrics.ts'

const empty:Enrichment={version:1,status:'not-authorized',sources:[],facts:[],conflicts:[],limitations:[]}
function prepare(raw:Record<string,unknown>,profile?:ProfessionalBrief){
 const brief=buildBusinessBriefing(normalizeBusiness(raw))
 const legal=professionalBrief(brief,profile),proposal=createContentProposal(brief,legal,structuredClone(empty))
 const contacts=resolveContacts(brief,proposal.facts)
 return {brief,legal,proposal,contacts,matrix:buildCommercialMatrix(brief,legal,contacts.primary)}
}
const sparse={title:'Advogada de teste',categoryName:'Advogada',countryCode:'BR',phone:'(11) 3999-0100',
 address:'Rua de teste, 80, São Paulo - SP',city:'São Paulo',state:'SP'}
const phone=prepare(sparse),tel='tel:+551139990100'
assert.equal(phone.contacts.primary?.url,tel)
assert.equal(phone.contacts.primary?.status,'source-declared')
assert.equal(phone.contacts.availability,'requires-validation')
assert.match(phone.contacts.primary!.sourcePath,/phoneDisplay/)
assert(!phone.contacts.secondary.some(c=>c.channel==='whatsapp'))
assert.equal(phone.matrix.principalAction,tel)
assert.equal(phone.matrix.strategy?.identity,sparse.title)
assert.match(phone.proposal.proposedTopics[0].title,/Apresentação/)
assert.match(commercialPlanningPrompt(phone.matrix),/Tel[eE]fone com tel:/)
assert.equal(telephoneDestination('11 3999-0100'),null)
assert.equal(telephoneDestination('11 3999-0100','US'),null)
assert.equal(telephoneDestination('+55 00 99999-0000'),null)
assert.equal(telephoneDestination('+55 11 3999-0100 ramal 2','BR'),null)
assert.equal(telephoneDestination('+55 11 3999-0100'),tel)

const confirmed={value:'Direito Penal',source:'Perfil de teste',status:'confirmed',confirmedBy:'Responsável sintético',
 confirmedAt:'2026-11-23',confirmationRole:'responsible-professional'} as const
const criminal=prepare({title:'Escritório criminal sintético',placeId:'criminal-fixture'},
 {version:1,businessId:'criminal-fixture',fields:{},areas:[{...confirmed,key:'criminal'}],services:[],credentials:[],media:[]})
assert.deepEqual(criminal.matrix.functions.find(row=>row.role==='service')?.requiredText,['Direito Penal'])
const labour=prepare({title:'Advogada Trabalhista de teste',categoryName:'Direito Trabalhista'})
assert.equal(labour.proposal.practiceAreas[0].status,'source-indicated')
assert.deepEqual(labour.matrix.functions.find(row=>row.role==='service')?.requiredText,[])

const wa='https://wa.me/5511999990100'
const mixed=prepare({...sparse,website:'https://legal.example',emails:['test@example.invalid']})
const explicit={...mixed.proposal.facts[0],id:'confirmed-wa',kind:'whatsapp',value:wa,status:'responsible-confirmed' as const}
const selected=resolveContacts(mixed.brief,[...mixed.proposal.facts,explicit])
assert.equal(selected.primary?.url,wa)
assert.equal(selected.primary?.status,'responsible-confirmed')
assert.deepEqual(selected.secondary.map(c=>c.channel),['phone','email','website'])
assert(sourcedWhatsappLink(wa,wa))
assert(sourcedWhatsappLink(wa+'?text='+encodeURIComponent(NEUTRAL_WHATSAPP_MESSAGE),wa))
assert(!sourcedWhatsappLink(wa+'?text=CPF%20de%20teste',wa))
assert.equal(prepare({title:'Advocacia de teste',website:'https://legal.example',emails:['test@example.invalid']}).contacts.primary?.channel,'email')
assert.equal(prepare({title:'Advocacia de teste',website:'https://legal.example'}).contacts.primary?.channel,'website')
assert.equal(prepare({title:'Advocacia de teste',website:'https://www.instagram.com/teste/'}).contacts.primary,null)
const unavailable=prepare({title:'Advocacia de teste'})
assert.equal(unavailable.matrix.principalAction,null)
assert.equal(unavailable.matrix.functions.find(row=>row.role==='contact')?.applicability,'not-applicable')
assert.equal(validateCommercialPlan(unavailable.matrix,commercialFixturePlan(unavailable.matrix)).cta.href,'#middle')

const temp=mkdtempSync(join(tmpdir(),'commercial-strategy-'))
const contracts={'CONTENT-PROPOSAL.json':phone.proposal,'VISUAL-CONTEXT.json':{contacts:phone.contacts},'ASSET-PLAN.json':{},'ENRICHMENT.json':empty}
for(const [name,value] of Object.entries(contracts))writeFileSync(join(temp,name),JSON.stringify(value))
writeFileSync(join(temp,'factory.json'),JSON.stringify({pipelineVersion:3,commercialStrategyVersion:1,
 demoContracts:Object.fromEntries(Object.entries(contracts).map(([name,value])=>[name,digestContent(value)]))}))
const proposed={id:'institutional',role:'explanation',status:'proposed',requiresClientApproval:true,
 text:'Uma apresentação profissional clara ajuda a reconhecer de quem é o site e a localizar o canal para iniciar uma conversa sobre uma questão jurídica.'}
const factual={id:'call',role:'contact',status:'source-declared',factId:'input-phone',text:'Ligar',sourceValue:sparse.phone}
const register=(text:string)=>writeFileSync(join(temp,'CONTENT-REGISTER.json'),JSON.stringify({version:1,items:[{...proposed,text},factual]}))
register(proposed.text)
assert.equal(validateDemoContent(temp)?.result,'PASS')
for(const credential of ['OAB 000000','Especialista em Direito Penal','20 anos de experiência']){
 register(credential+'. '+proposed.text)
 assert.throws(()=>validateDemoContent(temp),/credenciais/)
}

const copy={...commercialCopy,brand:sparse.title,next:'Ligar',contact:sparse.address}
const plan=commercialFixturePlan(phone.matrix,false,copy)
const internal=structuredClone(plan)
internal.cta.href='#middle'
assert.throws(()=>validateCommercialPlan(phone.matrix,internal),/canal factual/)
const guided=structuredClone(plan)
guided.opening.actionHref='#middle'
assert.throws(()=>validateCommercialPlan(phone.matrix,guided),/primeira dobra/i)
const noFooter=structuredClone(plan)
delete noFooter.footer.next
assert.throws(()=>validateCommercialPlan(phone.matrix,noFooter),/footer.next/)
const repeated=structuredClone(plan)
repeated.footer.closing=plan.opening.offer.toUpperCase()
assert.throws(()=>validateCommercialPlan(phone.matrix,repeated),/repete literalmente/)

const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
try{
 const page=await browser.newPage({viewport:{width:390,height:800}})
 const link=`<a href="${tel}">${copy.next}</a>`
 const render=(identity=true,footer=true,action=link)=>`
  <header><strong>${copy.brand}</strong><nav><a href="#opening">Início</a><a href="#middle">Preparação</a></nav></header>
  <main><section id="opening">${identity?`<strong>${copy.brand}</strong>`:''}<h1>${copy.offer}</h1><p>${copy.audience}</p><p>${copy.need}</p>${action}</section>
  <section id="middle"><h2>Preparação</h2><p>${copy.attendance}</p></section><section id="contact"><p>${copy.contact}</p>${link}</section></main>
  <footer><strong>${copy.brand}</strong><p>${copy.closing}</p>${footer?link:''}</footer>`
 const inspect=async(markup:string)=>{
  await page.setContent(markup)
  return reconcileCommercialCoverage(page,phone.matrix,validateCommercialPlan(phone.matrix,plan))
 }
 assert.equal((await inspect(render())).status,'passed')
 assert((await inspect(render(false))).errors.some(error=>error.includes('identidade profissional')))
 assert((await inspect(render(true,false))).errors.some(error=>error.includes('Footer sem próximo passo')))
 assert((await inspect(render(true,true,'<a href="#middle">Ligar</a>'))).errors.some(error=>error.includes('ação verificável')))
 const unrelated='tel:+551139990102'
 await page.setContent(`${link}<a href="${unrelated}">Outro número</a>`)
 await page.evaluate('globalThis.__name = (value) => value')
 assert.deepEqual((await page.evaluate(visualMetrics,[tel])).invalidLinks,[unrelated])
 assert.deepEqual((await page.evaluate(visualMetrics)).invalidLinks,[tel,unrelated])
 await page.setContent('<header>Advocacia de teste</header><main><h1>Apresentação</h1></main><footer>Encerramento</footer>')
 const experience=await inspectExperience(page,{contacts:unavailable.contacts,location:{reliable:false},contactRequired:false},390,temp)
 assert(!experience.errors.some(error=>error.includes('region missing: contact')))
}finally{await browser.close()}

// The independent reviewer compares meanings. The contract ensures a recorded fix cannot ship.
const guideHeadings=['Prepare sua primeira conversa','Organize os fatos antes do contato','Reúna informações para a primeira conversa']
assert.match(COMMERCIAL_CRITIQUE,/Compare headlines.*pelo significado/)
const criteria=demoQualityCriteria({visualQualityVersion:5,commercialStrategyVersion:1}),capture='qa/synthetic/390-full.png'
assert(!demoQualityCriteria({visualQualityVersion:5}).includes('commercialStrategy'))
const critique={disposition:'ship',quality:criteria.map(criterion=>({criterion,status:criterion==='commercialStrategy'?'fix':'pass',
 observation:criterion==='commercialStrategy'?`Hero e região seguinte repetem a preparação: ${guideHeadings.slice(0,2).join(' / ')}.`:
  `Observação sintética de ${criterion}, vinculada à captura e ao contexto técnico do cenário.`,captures:[capture]})),findings:[],
 regions:{header:{status:'pass'},footer:{status:'pass'},contact:{status:'pass'}}}
assert.throws(()=>validateV4Quality(critique,new Set([capture]),criteria),/commercialStrategy/)

for(const [category,scenario,segments] of [
 ['Advogada','category-only',[]],
 ['Advogado criminalista','known-segment',['criminal']],
 ['Advogado trabalhista','known-segment',['trabalhista']],
] as const){
 const {brief,legal,contacts}=prepare({...sparse,categoryName:category})
 const proposal=createContentProposal(brief,legal,structuredClone(empty),true)
 assert.equal(proposal.commercialEditorial?.scenario,scenario)
 assert.deepEqual(proposal.commercialEditorial?.segments.map(s=>s.key),segments)
 assert.equal(proposal.confirmedProfessionalFacts.services.length,0)
 const matrix=buildCommercialMatrix(brief,legal,contacts.primary,proposal.commercialEditorial)
 assert.equal(matrix.functions.find(row=>row.role==='service')?.editorialStrategy,proposal.commercialEditorial?.direction)
 assert(!matrix.functions.find(row=>row.role==='service')?.evidence.some(e=>e.state==='confirmed'))
}
const area={id:'familia',role:'practice-area',text:'Direito de Família',status:'proposed',requiresClientApproval:true}
const multiSegment=prepare({...sparse,title:'Advocacia de teste | Direito de Família | Direito Trabalhista',categoryName:'Advogado trabalhista'})
const multiProposal=createContentProposal(multiSegment.brief,multiSegment.legal,structuredClone(empty),true)
assert.deepEqual(multiProposal.commercialEditorial?.segments.map(segment=>segment.key),['trabalhista','familia'])
assert(multiProposal.practiceAreas.every(area=>area.status==='source-indicated'))
assert.doesNotThrow(()=>validateOfferClaim(area))
assert.throws(()=>validateOfferClaim({...area,text:'Atua em Direito de Família'}),/linguagem demonstrativa/)
assert.throws(()=>validateOfferClaim({...area,status:'responsible-confirmed'}),/sem confirmação correspondente/)

// These fixtures exercise the review gate with synthetic editorial verdicts.
const verdicts=[
 {status:'fix',observation:'A região Atuação só propõe leitura de documentos e perguntas para o contato. Os cartões não descrevem áreas nem serviços profissionais.'},
 {status:'fix',observation:'Seis regiões repetem reunir documentos, resumir fatos e formular perguntas. A atuação não apresenta campos de trabalho.'},
 {status:'fix',observation:'O institucional repete o nome da navbar e não explica o posicionamento de Gabriella nem por que conhecer sua proposta.'},
 {status:'fix',observation:'O hero promete orientação, mas o restante só ensina a montar um relato. A oferta de advocacia permanece sem explicação.'},
 {status:'pass',observation:'O hero identifica a advocacia, o institucional apresenta Gabriella e sua abordagem, a atuação sinaliza possibilidades e a FAQ esclarece dúvidas distintas.'},
] as const
assert.match(PRODUCT_COMMERCIAL_CRITIQUE,/ainda que existam seis regiões/)
assert.match(PRODUCT_COMMERCIAL_CRITIQUE,/só repete o nome da navbar/)
assert.match(PRODUCT_COMMERCIAL_CRITIQUE,/áreas e serviços descrevem trabalho profissional/)
for(const verdict of verdicts){
 const review={...critique,quality:critique.quality.map(entry=>entry.criterion==='commercialStrategy'?{...entry,...verdict}:entry)}
 if(verdict.status==='fix')assert.throws(()=>validateV4Quality(review,new Set([capture]),criteria),/commercialStrategy/)
 else assert.doesNotThrow(()=>validateV4Quality(review,new Set([capture]),criteria))
}
console.log('commercial-strategy: PASS contact priority, custody of facts, objective DOM and editorial critique contract')
