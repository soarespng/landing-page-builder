import assert from 'node:assert/strict'
import {normalizeBusiness} from '../src/studio/data/normalize-business.ts'
import {buildBusinessBriefing,classifyBusinessLink} from '../src/studio/data/business-briefing.ts'
import {selectClient} from '../src/studio/data/select-client.ts'
import {contentPlan} from './lib/content-plan.ts'
const source={title:'Cliente sintético | Advocacia',placeId:'fixture-id',categoryName:'Advogado',categories:['Advogado'],phone:'+55 11 99999-0000',website:'https://www.instagram.com/fixture',description:'Texto cadastral fornecido',reviews:[{name:'Avaliador',text:'Fala original, sem reescrita. OAB do avaliador não é do cliente.',stars:5}],imageUrl:'https://lh3.googleusercontent.com/example',ownerUpdates:[{text:'Tema educativo; não comprova serviço.'}]}
const before=JSON.stringify(source),business=normalizeBusiness(source),brief=buildBusinessBriefing(business)
assert.equal(JSON.stringify(source),before)
assert.equal(classifyBusinessLink(source.website).kind,'social')
assert.equal(brief.contact.whatsapp,undefined)
assert.equal(brief.reviews[0].text,source.reviews[0].text);assert.equal(brief.reviews[0].name,'Avaliador');assert.equal(brief.reviews[0].stars,5)
assert(brief.serviceSignals.every(s=>s.status==='signal'));assert.equal(brief.mediaPolicy,'own-assets-only')
assert.equal(brief.contextPolicy?.verification,'unverified');assert(brief.pending.length>0)
assert.throws(()=>selectClient([source,{...source,placeId:'second'}]),/exatamente um/)
assert.equal(selectClient([source,{...source,placeId:'second'}],business.id).placeId,'fixture-id')
assert.throws(()=>selectClient({title:' '}),/title/)
const explicit=buildBusinessBriefing(normalizeBusiness({...source,bookingLinks:[{url:'https://wa.me/5511999990000'}]}));assert(explicit.contact.whatsapp?.includes('5511999990000'))
for(const segment of ['Advocacia familiar','Advocacia empresarial','Advocacia trabalhista','Advocacia imobiliária','Advocacia previdenciária']){
 const plan=contentPlan(buildBusinessBriefing(normalizeBusiness({title:'Fixture '+segment,categoryName:segment,phone:'+55 11 99999-0000',reviews:[{name:'Synthetic',text:'Long synthetic review. '.repeat(30),stars:5}]})))
 assert(plan.evidence.every(e=>e.mayAssertService===false));assert.equal(plan.principalAction,null);assert.equal(plan.reviews[0].presentation,'full-text-disclosure');assert.equal(plan.quality.minimumSecondaryPx,12)
}
assert(brief.pending.some(p=>p.includes('sem derivar URL do telefone')))
console.log('factory-data: PASS (immutable source, explicit selection/contact, literal reviews, unverified signals and own-media policy)')
