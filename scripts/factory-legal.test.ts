import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {prepareFactory as prepareWithReferences,read,siteHash,factoryPrompt} from './lib/factory.ts'
import {referenceFixture} from './fixtures/reference-fixture.ts'
const referenceRepository=referenceFixture()
const prepareFactory=(...args:Parameters<typeof prepareWithReferences>)=>{args[3]={referenceRepository,...args[3]};return prepareWithReferences(...args)}
import {LEGAL_CONTEXT,LEGAL_FILE,LEGAL_POLICY,legalHash,professionalBrief,scanLegalText,requireLegalApproval,recordLegalReview,type ProfessionalBrief} from './lib/legal-factory.ts'
import {normalizeBusiness} from '../src/studio/data/normalize-business.ts'
import {buildBusinessBriefing} from '../src/studio/data/business-briefing.ts'
const root=process.cwd(),base=mkdtempSync(join(tmpdir(),'factory-legal-'))
const brief=buildBusinessBriefing(normalizeBusiness({placeId:'legal',title:'Advocacia de teste',categories:['Advogado de família'],description:'Tema educativo: inventário'}))
assert.equal(Object.keys(LEGAL_CONTEXT).length,11)
const missing=professionalBrief(brief)
assert.equal(missing.confirmed.services.length,0);assert.equal(missing.confirmed.areas.length,0);assert(missing.pending.includes('Confirmar registration'))
const profile:ProfessionalBrief={version:1,businessId:brief.businessId,fields:{},areas:[],services:[],credentials:[],media:[]}
assert.throws(()=>professionalBrief(brief,{...profile,businessId:'another'}),/incompatível/)
assert.throws(()=>professionalBrief(brief,{...profile,services:[{value:'Inventário',source:'test',status:'confirmed'}]}),/responsável/)
assert.throws(()=>professionalBrief(brief,{...profile,areas:[{key:'unknown' as any,value:'Área',source:'test',status:'declared'}]}),/desconhecida/)
for(const area of ['familia','empresarial','trabalhista','imobiliario','previdenciario'] as const){
 const dir=join(base,area);prepareFactory(root,dir,{placeId:'legal',title:'Advocacia de teste'},{professionalBrief:{...profile,areas:[{key:area,value:LEGAL_CONTEXT[area].label,source:'Cenário sintético',status:'declared'}]}})
 const legal=read(join(dir,LEGAL_FILE));assert.equal(legal.context[0].key,area);assert.equal(legal.confirmed.services.length,0)
 assert(factoryPrompt(dir).includes('Só a seção confirmed'));assert.throws(()=>requireLegalApproval(dir,siteHash(dir)),/pendências/)
 const hash=siteHash(dir);legal.pending.push('Changed');writeFileSync(join(dir,LEGAL_FILE),JSON.stringify(legal));assert.notEqual(siteHash(dir),hash)
}
assert(scanLegalText('Resultado garantido. Consulta gratuita. Melhor advogado. Especialista OAB. Depoimentos.').findings.length>=5)
assert.equal(scanLegalText('Explicação sobre a garantia contratual. Entre em contato.').findings.length,0)
const dir=join(base,'review');prepareFactory(root,dir,{placeId:'legal',title:'Advocacia de teste'})
const hash=siteHash(dir),record={id:'test',hash,briefHash:legalHash(read(join(dir,LEGAL_FILE))),policyVersion:LEGAL_POLICY.version,reviewer:'Synthetic test only',role:'responsible-professional',inspected:true,sourceCurrencyChecked:true,decision:'approve',findings:[],limitations:['Synthetic unit test, no actual professional approval.']}
mkdirSync(join(dir,'qa/mock'),{recursive:true});writeFileSync(join(dir,'qa/mock/report.json'),JSON.stringify({result:'PASS',hash,views:[1440,768,390].map(width=>({width,legal:scanLegalText('Fixture without claims')}))}))
const state=read(join(dir,'factory.json'));state.qa={status:'PASS',hash,report:'qa/mock/report.json'};writeFileSync(join(dir,'factory.json'),JSON.stringify(state))
assert.throws(()=>recordLegalReview(dir,record,hash),/Pendências/)
assert.throws(()=>recordLegalReview(dir,{...record,role:'agent'},hash),/responsável/)
assert.throws(()=>prepareFactory(root,join(base,'nonlegal'),{title:'Oficina mecânica',categoryName:'Mecânico'}),/não jurídico/)
const approvedDir=join(base,'mock-approved'),ev={value:'Synthetic unit-test field, never real professional data',source:'Explicit unit-test fixture',status:'confirmed' as const,confirmedBy:'Mock reviewer; not real professional approval',confirmedAt:'2026-11-03'}
const full:ProfessionalBrief={...profile,fields:Object.fromEntries(['professionalName','region','audience','bio','registration','positioning','visualPreferences','primaryAction','contact','attendance'].map(k=>[k,ev])),areas:[{...ev,key:'familia'}],services:[ev]}
prepareFactory(root,approvedDir,{placeId:'legal',title:'Advocacia de teste'},{professionalBrief:full})
const current=siteHash(approvedDir),qaPath='qa/mock/report.json';mkdirSync(join(approvedDir,'qa/mock'),{recursive:true})
const qa={result:'PASS',hash:current,views:[1440,768,390].map(width=>({width,legal:scanLegalText('Especialista')}))};writeFileSync(join(approvedDir,qaPath),JSON.stringify(qa))
const currentState=read(join(approvedDir,'factory.json'));currentState.qa={status:'PASS',hash:current,report:qaPath};writeFileSync(join(approvedDir,'factory.json'),JSON.stringify(currentState))
const valid={...record,id:'mock-only',hash:current,briefHash:legalHash(read(join(approvedDir,LEGAL_FILE)))}
assert.throws(()=>recordLegalReview(approvedDir,valid,current),/decisão contextual/)
const withRisk={...valid,riskDispositions:[{rule:'credencial-revisar',status:'reviewed',reason:'Mock-only contextual decision for testing the release gate; no actual credential or approval.'}]}
recordLegalReview(approvedDir,withRisk,current);requireLegalApproval(approvedDir,current)
assert.throws(()=>recordLegalReview(approvedDir,withRisk,current),/EEXIST/)
assert.throws(()=>recordLegalReview(approvedDir,{...withRisk,id:'old-policy',policyVersion:'old'},current),/atuais/)
assert.throws(()=>requireLegalApproval(approvedDir,'changed'),/atuais/)
console.log('factory-legal: PASS evidence states, eleven discovery contexts, five legal paths, no inferred services, policy risks, pending/stale/role release gates; no legal compliance certification')
