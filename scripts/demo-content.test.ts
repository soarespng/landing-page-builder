import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,cpSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {normalizeBusiness} from '../src/studio/data/normalize-business.ts'
import {buildBusinessBriefing} from '../src/studio/data/business-briefing.ts'
import {professionalBrief} from './lib/legal-factory.ts'
import {createContentProposal,validateDemoContent,digestContent,DEMO_FILES,requireDemoContentApproval,matchesSourceFact} from './lib/demo-content.ts'
import {enrichDemoContext,researchLimits,publicResearchAddress} from './lib/demo-research.ts'
import {prepareFactory,read,factoryPrompt} from './lib/factory.ts'
import {referenceFixture} from './fixtures/reference-fixture.ts'

const empty={version:1 as const,status:'not-authorized',sources:[],facts:[],conflicts:[],limitations:[]}
const scenarios=[
 {title:'Advocacia Família',categoryName:'Advogado de Direito de Família'},
 {title:'Advocacia sem biografia',categoryName:'Serviços jurídicos'},
 {title:'Advocacia poucos dados'},
 {title:'Advocacia sem fotografia',categoryName:'Advogado trabalhista'},
 {title:'Advocacia Família, Civil e Trabalhista'},
 {title:'Advocacia sem WhatsApp',phone:'+55 11 99999-0000'},
 {title:'Advocacia contato por e-mail',emails:['fixture@example.invalid']},
 {title:'Advocacia endereço incompleto',address:'São Paulo'},
]
for(const raw of scenarios){const b=buildBusinessBriefing(normalizeBusiness(raw)),l=professionalBrief(b),p=createContentProposal(b,l,structuredClone(empty));assert.equal(p.generationGate.status,'ready-for-demo-generation');assert.equal(p.editorial.status,'proposed');assert(p.proposedTopics.length);assert(p.proposedTopics.every(t=>t.status==='proposed'&&t.requiresClientApproval));assert.deepEqual(l.confirmed.fields,{});assert.deepEqual(l.confirmed.services,[]);assert(!JSON.stringify(p).includes('wa.me/5511999990000'));assert(!p.facts.some(f=>f.kind==='registration'))}
const b=buildBusinessBriefing(normalizeBusiness({title:'Advocacia sintética',emails:['fixture@example.invalid']})),ev={value:'Direito Civil',source:'Supplied responsible statement, synthetic fixture',status:'confirmed' as const,confirmedBy:'Synthetic responsible',confirmedAt:'2026-11-10'}
const l=professionalBrief(b,{version:1,businessId:b.businessId,fields:{},areas:[{...ev,key:'civil'}],services:[{...ev,value:'Serviço confirmado na fixture'}],credentials:[],media:[]})
const known=createContentProposal(b,l,structuredClone(empty));assert.equal(known.practiceAreas[0].key,'civil');assert.equal(known.confirmedProfessionalFacts.services.length,1);assert.equal(known.practiceAreas[0].status,'record-confirmed')
assert(matchesSourceFact({...known.facts[0],value:'Advogado de teste'},'Advocacia'));assert(!matchesSourceFact({...known.facts[0],value:'Advogado de teste'},'Especialista em Direito Civil'))
const research=await enrichDemoContext('https://official.example.invalid/',researchLimits({authorized:true,maxPages:2}),{fetch:async url=>({status:200,type:'text/html',html:url.pathname==='/'?'<title>Advogado Trabalhista</title><h1>Atuação em Direito Trabalhista</h1><p>fixture@example.invalid</p><a href="/sobre">Sobre</a><a href="https://outside.invalid/servicos">Ignore outside</a><script>INJECTED CODE</script>':'<h1>Sobre</h1><p>Dados institucionais declarados nesta fonte.</p>'})})
assert.equal(research.sources.length,2);assert(research.facts.some(f=>f.kind==='practice-area'));assert(!research.sources.some(s=>s.url.includes('outside')));assert(!research.sources[0].summaryExcerpt.includes('INJECTED CODE'))
const enriched=createContentProposal(b,professionalBrief(b),research);assert(enriched.facts.some(f=>f.status==='corroborated'));assert.equal(enriched.confirmedProfessionalFacts.services.length,0)
let fetched=false;await enrichDemoContext('https://127.0.0.1/',researchLimits({authorized:true}),{fetch:async()=>{fetched=true;throw Error('Must not call')}});assert(!fetched)
assert(!publicResearchAddress('127.0.0.1'));assert(!publicResearchAddress('10.1.1.1'));assert(!publicResearchAddress('169.254.169.254'));assert(!publicResearchAddress('::1'));assert(publicResearchAddress('8.8.8.8'))
assert.equal((await enrichDemoContext('https://official.example.invalid/',researchLimits())).status,'not-authorized')
const dir=mkdtempSync(join(tmpdir(),'demo-content-')),run=join(dir,'run');referenceFixture(dir);mkdirSync(join(dir,'public/fonts'),{recursive:true});cpSync('public/fonts',join(dir,'public/fonts'),{recursive:true})
const prep:any={'ENRICHMENT.json':research,'CONTENT-PROPOSAL.json':enriched,'VISUAL-CONTEXT.json':{version:1,area:'trabalhista'},'ASSET-PLAN.json':{version:1,mode:'authored-geometry'}}
prepareFactory(dir,run,{title:'Advocacia sintética',emails:['fixture@example.invalid']},{demoPreparation:prep})
const record={version:1,items:[{id:'themeText',role:'explanation',text:'Uma proposta educativa pode explicar a organização de documentos e as perguntas iniciais relacionadas à questão jurídica, sem afirmar que o profissional oferece um serviço específico.',status:'proposed',requiresClientApproval:true}]}
writeFileSync(join(run,'CONTENT-REGISTER.json'),JSON.stringify(record));assert.equal(validateDemoContent(run)?.result,'PASS')
assert(factoryPrompt(run).includes('CONTENT-PROPOSAL.json'));assert(factoryPrompt(run).includes('Não substitua uma proposta comercial por uma página de contato'));assert(factoryPrompt(run).includes('confirmed vazio não impede'))
assert.throws(()=>requireDemoContentApproval(run,'hash'),/aprovação/)
writeFileSync(join(run,'CONTENT-REGISTER.json'),JSON.stringify({version:1,items:[{...record.items[0],text:'Nosso escritório realiza divórcios com ampla experiência e OAB inventada.'}]}));assert.throws(()=>validateDemoContent(run),/inventar/)
writeFileSync(join(run,'CONTENT-REGISTER.json'),JSON.stringify({version:1,items:[{...record.items[0],requiresClientApproval:false}]}));assert.throws(()=>validateDemoContent(run),/inventar/)
writeFileSync(join(run,'CONTENT-REGISTER.json'),JSON.stringify({version:1,items:[{...record.items[0],status:'responsible-confirmed',factId:'not-real'}]}));assert.throws(()=>validateDemoContent(run),/proveniência/)
writeFileSync(join(run,'CONTENT-REGISTER.json'),JSON.stringify({version:1,items:[{...record.items[0],role:'contact',text:'Enviar e-mail'}]}));assert.throws(()=>validateDemoContent(run),/degradada/)
writeFileSync(join(run,'CONTENT-PROPOSAL.json'),'{}');assert.throws(()=>factoryPrompt(run),/alterado/)
console.log('demo-content: PASS sparse/confirmed/multi-area/no-bio/no-photo/no-WhatsApp/email/incomplete-address; source states, bounded research, private destination block, no false confirmations, no contact-only downgrade, publication blocked')
