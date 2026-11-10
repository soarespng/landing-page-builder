import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {identify,addResearch,draftProposal,qualify,approveOutreach,recordContact,recordResponse,optOut,erase,crm,recommendations,setStatus,attachPreview,researchWebsite} from './lib/factory-commercial.ts'
const root=mkdtempSync(join(tmpdir(),'commercial-test-'));const cases=JSON.parse(readFileSync('scripts/fixtures/commercial/legal-cases.json','utf8'))
const proposals:any[]=[]
for(const c of cases){identify(root,c.id,c.business);addResearch(root,c.id,{sourceUrl:c.business.website,observedAt:new Date().toISOString(),method:'cenário fictício; sem consulta externa',observations:[c.observation]});const p=draftProposal(root,c.id,'Pessoa de teste — criação de sites');assert(p.messages.initial.includes(c.observation.messageAngle));assert(p.messages.alternative.includes(c.observation.value));assert(!/site moderno|aumentar (?:faturamento|convers)|já conversamos|última chance/i.test(JSON.stringify(p)));qualify(root,c.id,'Cenário sintético: oportunidade sustentada pela evidência.');proposals.push({id:c.id,...p,statusAtDraftCreation:'qualified',recommendedNextAction:recommendations(root).find(r=>r.id===c.id)?.nextAction})}
assert.equal(new Set(proposals.map(p=>p.messages.initial)).size,5)
const id=cases[0].id;let lead=crm(root).leads[id];assert.throws(()=>recordContact(root,id,new Date().toISOString()),/sem aprovação/)
const approval={messageHash:lead.versions.at(-1).hash,variant:'initial',humanApproved:true,approvedBy:'Operador de teste',basisReview:'Teste sintético, finalidade e minimização revisadas; não é autorização de contato real.',channelRulesChecked:true,channel:'email'}
assert.throws(()=>approveOutreach(root,id,{...approval,humanApproved:'true'}),/Aprovação humana/)
approveOutreach(root,id,approval);draftProposal(root,id,'Pessoa de teste');assert.throws(()=>recordContact(root,id,new Date().toISOString()),/sem aprovação/)
lead=crm(root).leads[id];approveOutreach(root,id,{...approval,messageHash:lead.versions.at(-1).hash});recordContact(root,id,new Date().toISOString());assert.throws(()=>recordContact(root,id,new Date().toISOString()),/duplicado/)
recordResponse(root,id,'Podemos conversar sobre o escopo.',new Date().toISOString());setStatus(root,id,'negotiating','Revisão manual');setStatus(root,id,'won','Cenário fictício encerrado');assert.throws(()=>setStatus(root,id,'contacted','invalid'),/Transição/)
const second=cases[1].id;optOut(root,second,'Pedido de não contato no cenário de teste');assert.throws(()=>draftProposal(root,second,'Teste'),/Opt-out/);assert.throws(()=>identify(root,'duplicado',{...cases[1].business,title:'Outro negócio'}),/Contato já/)
erase(root,second);identify(root,second,cases[1].business);assert.equal(crm(root).leads[second].optOut,true)
const third=cases[2].id;assert.throws(()=>attachPreview(root,third,'missing','a'));assert(recommendations(root).some(r=>r.nextAction.includes('Não contatar')))
const legacyFolder=join(root,'clients/_operacao/registros');mkdirSync(legacyFolder,{recursive:true});writeFileSync(join(legacyFolder,'legacy.json'),JSON.stringify({client:third,runId:'legacy',contactStatus:'enviado',updatedAt:new Date().toISOString()}));assert.throws(()=>approveOutreach(root,third,{...approval,messageHash:crm(root).leads[third].versions.at(-1).hash}),/acompanhamento anterior/)
const dup=identify(root,cases[4].id,cases[4].business);assert.equal(dup.id,cases[4].id)
const previewId=cases[4].id,batchFile=join(root,'batch.json'),previewUrl='https://preview-synthetic.example.invalid/'
writeFileSync(batchFile,JSON.stringify({id:'mock-batch',jobs:[{id:'preview',client:previewId,status:'published-preview',mode:'preview',url:previewUrl,validatedHash:'synthetic-hash',review:{decision:'approve',hash:'synthetic-hash'},authorization:{authorized:true,hash:'synthetic-hash'},stages:{verify:{status:'done',result:{url:previewUrl}}}}]}))
attachPreview(root,previewId,batchFile,'preview');assert.throws(()=>approveOutreach(root,previewId,approval),/Regenerar/)
const linked=draftProposal(root,previewId,'Pessoa de teste');assert(linked.messages.initial.includes(previewUrl));assert(linked.messages.initial.includes('não oficial'))
const previewApproval={...approval,messageHash:crm(root).leads[previewId].versions.at(-1).hash};approveOutreach(root,previewId,previewApproval);recordContact(root,previewId,new Date().toISOString());recordResponse(root,previewId,'Não quero receber mensagens.',new Date().toISOString());assert.equal(crm(root).leads[previewId].optOut,true)
// Automated public HTML research with injected fetch/DNS; never actual network.
const fetched=await researchWebsite(root,cases[3].id,{lookup:async()=>[{address:'93.184.216.34',family:4}],fetch:async()=>new Response('<html><title>Teste</title><a href="https://wa.me/5511999999999">Contato</a></html>',{status:200,headers:{'content-type':'text/html'}})});assert(fetched.research.at(-1).method.includes('sem browser'))
await assert.rejects(()=>researchWebsite(root,cases[3].id,{lookup:async()=>[{address:'127.0.0.1',family:4}],fetch:async()=>{throw Error('must not fetch')}}),/privado/)
const output=process.argv.includes('--evidence')?'clients/_commercial-validation':join(root,'evidence');mkdirSync(output,{recursive:true});writeFileSync(join(output,'five-proposals.json'),JSON.stringify({synthetic:true,messagesSent:0,proposals},null,2)+'\n')
writeFileSync(join(output,'crm-synthetic.json'),JSON.stringify({synthetic:true,messagesSent:0,db:crm(root),recommendations:recommendations(root)},null,2)+'\n')
console.log('factory-commercial: PASS (5 fictitious prospects; source-specific drafts, transitions, manual approval, version invalidation, dedup, opt-out/suppression, no external requests/messages)')
