import {existsSync,mkdirSync,writeFileSync,readFileSync,openSync,closeSync,unlinkSync,renameSync,realpathSync} from 'node:fs'
import {join,resolve,relative,isAbsolute,dirname} from 'node:path'
import {createHash} from 'node:crypto'
import {lookup} from 'node:dns/promises'
import {isIP} from 'node:net'
import {request} from 'node:https'
import {selectClient} from '../../src/studio/data/select-client.ts'
import {normalizeBusiness} from '../../src/studio/data/normalize-business.ts'
import {buildBusinessBriefing} from '../../src/studio/data/business-briefing.ts'
import {listSites} from './site-tracking.mjs'
import {assertLegalScope} from './legal-factory.ts'

export const statuses=['identified','qualified','preview_ready','approved_for_outreach','contacted','replied','negotiating','won','lost']
const digest=(s:string)=>createHash('sha256').update(s).digest('hex')
export const read=(f:string)=>JSON.parse(readFileSync(f,'utf8').replace(/^\uFEFF/,''))
const now=()=>new Date().toISOString()
const save=(f:string,v:any)=>{writeFileSync(f+'.tmp',JSON.stringify(v,null,2)+'\n');renameSync(f+'.tmp',f)}
const slug=(s:string)=>{if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s||''))throw Error('ID inválido');return s}
export function commercialDirectory(root:string){const dir=resolve(root,'clients','_operacao','commercial');let ancestor=dir;while(!existsSync(ancestor))ancestor=dirname(ancestor);const rel=relative(realpathSync(root),realpathSync(ancestor));if(rel.startsWith('..')||isAbsolute(rel))throw Error('CRM fora do workspace');mkdirSync(dir,{recursive:true});return dir}
function transact(root:string,action:(db:any)=>any){const dir=commercialDirectory(root),lock=join(dir,'.lock'),fd=openSync(lock,'wx');closeSync(fd);try{const file=join(dir,'crm.json'),db=existsSync(file)?read(file):{version:1,leads:{},suppression:{},contacts:{}};db.suppressionIdentity||={};const result=action(db);save(file,db);return result}finally{unlinkSync(lock)}}
export function crm(root:string){const f=join(commercialDirectory(root),'crm.json');return existsSync(f)?read(f):{leads:{},suppression:{},contacts:{}}}
const event=(lead:any,type:string,data:any={})=>{lead.events.push({at:now(),type,...data});lead.updatedAt=now()}
function endpoint(raw:any){
  const emails=[raw.email,...(raw.emails||[]),...(raw.facebookProfiles||[]).map((p:any)=>p.email)].filter((s:any)=>typeof s==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s))
  const wa=[raw.website,...(raw.bookingLinks||[]).map((v:any)=>v.url)].filter(Boolean).find((s:any)=>{try{return ['wa.me','api.whatsapp.com'].includes(new URL(s).hostname)}catch{return false}})
  if(emails[0])return {channel:'email',address:emails[0].trim().toLowerCase()}
  if(wa){const u=new URL(wa),digits=u.hostname==='wa.me'?u.pathname.replace(/\D/g,''):u.searchParams.get('phone')?.replace(/\D/g,'');if(digits&&digits.length>=10)return {channel:'whatsapp',address:digits}}
  return null
}
export function identify(root:string,id:string,input:any,retentionDays=90){
  slug(id);if(!Number.isInteger(retentionDays)||retentionDays<1||retentionDays>365)throw Error('Retenção deve ser 1–365 dias.')
  const raw=selectClient(input),brief=buildBusinessBriefing(normalizeBusiness(raw)),contact=endpoint(raw),identity=digest(String(raw.placeId||raw.businessProfileId||`${raw.title}|${raw.city||''}|${raw.website||''}`))
  assertLegalScope(raw)
  return transact(root,db=>{
    const same=Object.values(db.leads).find((l:any)=>l.identity===identity) as any
    if(same){if(same.id!==id)throw Error('Negócio já registrado: '+same.id);return same}
    if(db.leads[id])throw Error('ID já pertence a outro negócio')
    const key=contact?digest(contact.channel+':'+contact.address):null
    if(key&&db.contacts[key])throw Error('Contato já associado a outro lead: '+db.contacts[key])
    const legacyContact=listSites(root).filter((r:any)=>r.client===id&&['enviado','respondeu','interessado','fechado','sem-interesse'].includes(r.contactStatus)).map((r:any)=>({run:r.runId,status:r.contactStatus,sentAt:r.sentAt||null}))
    const lead={id,identity,status:'identified',createdAt:now(),updatedAt:now(),retainUntil:new Date(Date.now()+retentionDays*86400000).toISOString(),source:{title:raw.title,description:raw.description||null,website:brief.contact.website||null,social:brief.social||{},city:brief.location?.city||raw.city||null,collectedAt:raw.scrapedAt||null},name:brief.name.suggested,contact,contactKey:key,optOut:!!(key&&db.suppression[key]||db.suppressionIdentity[identity]),legacyContact,research:[],versions:[],events:[],responses:[],purpose:'preparação de proposta de site; sem envio automático'}
    db.leads[id]=lead;if(key)db.contacts[key]=id;event(lead,'identified');return lead
  })
}
function leadFor(db:any,id:string){const l=db.leads[id];if(!l)throw Error('Lead inexistente');return l}
const active=(db:any,l:any)=>{if(l.optOut||l.contactKey&&db.suppression[l.contactKey])throw Error('Opt-out: contato bloqueado');if(Date.parse(l.retainUntil)<=Date.now())throw Error('Retenção vencida; revisar ou eliminar dados antes de prosseguir')}
export function addResearch(root:string,id:string,record:any){return transact(root,db=>{
  const lead=leadFor(db,id);active(db,lead)
  if(!record.sourceUrl||!record.observedAt||!Number.isFinite(Date.parse(record.observedAt))||!Array.isArray(record.observations)||!record.observations.length)throw Error('Pesquisa exige URL, data e observações')
  const url=new URL(record.sourceUrl);if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error('URL de pesquisa inválida')
  for(const o of record.observations)if(!['booking','location','topics','navigation','mobile'].includes(o.kind)||!o.evidence||!o.opportunity||!o.value||!o.messageAngle||!o.alternativeAngle||[o.evidence,o.opportunity,o.value,o.messageAngle,o.alternativeAngle].some(t=>typeof t!=='string'||t.length>600))throw Error('Observação requer evidência, oportunidade, valor e dois ângulos específicos')
  const value={...record,sourceUrl:url.toString(),hash:digest(JSON.stringify(record))};if(!lead.research.some((r:any)=>r.hash===value.hash)){lead.research.push(value);event(lead,'research-added',{hash:value.hash})}
  return lead
})}
function publicAddress(address:string){if(isIP(address)===4){const [a,b]=address.split('.').map(Number);return !(a===0||a===10||a===127||a>=224||a===169&&b===254||a===172&&b>=16&&b<=31||a===192&&b===168||a===100&&b>=64&&b<=127||a===198&&(b===18||b===19))}return false} // IPv6 rejected conservatively, including mapped private addresses.
function fetchPinned(url:URL,resolved:any[]):Promise<Response>{return new Promise((accept,reject)=>{
  const req=request(url,{method:'GET',headers:{'User-Agent':'LandingPageFactory-Research/1.0'},lookup:((_host:any,options:any,callback:any)=>options?.all?callback(null,[{address:resolved[0].address,family:4}]):callback(null,resolved[0].address,4)) as any},response=>{
    const chunks:Buffer[]=[];let length=0
    response.on('data',chunk=>{length+=chunk.length;if(length>512000){req.destroy(Error('HTML excede limite de pesquisa'));return}chunks.push(chunk)})
    response.on('error',reject);response.on('end',()=>{const headers=new Headers();for(const [key,value] of Object.entries(response.headers))if(value)headers.set(key,Array.isArray(value)?value.join(','):value);accept(new Response(Buffer.concat(chunks),{status:response.statusCode||500,headers}))})
  });req.setTimeout(15000,()=>req.destroy(Error('Timeout de pesquisa')));req.on('error',reject);req.end()
})}
export async function researchWebsite(root:string,id:string,dependencies:any={}){
  const db=crm(root),lead=leadFor(db,id);active(db,lead);if(!lead.source.website)throw Error('Registro não informa website; importar evidência pública específica sem inferir ausência de site.')
  let url=new URL(lead.source.website),html=''
  for(let hop=0;hop<4;hop++){
    if(url.protocol!=='https:'||url.username||url.password||url.port&&url.port!=='443')throw Error('Pesquisa aceita HTTPS público na porta padrão.')
    const resolved=await(dependencies.lookup||lookup)(url.hostname,{all:true});if(!resolved.length||resolved.some((a:any)=>!publicAddress(a.address)))throw Error('Destino privado/não suportado bloqueado')
    const response=dependencies.fetch?await dependencies.fetch(url,{redirect:'manual',signal:AbortSignal.timeout(15000)}):await fetchPinned(url,resolved)
    if([301,302,303,307,308].includes(response.status)){if(!response.headers.get('location'))throw Error('Redirecionamento sem URL');url=new URL(response.headers.get('location'),url);continue}
    if(response.status!==200||!response.headers.get('content-type')?.includes('text/html'))throw Error('Página HTML pública indisponível: '+response.status)
    const reader=response.body?.getReader();if(!reader)throw Error('Resposta vazia');const chunks:Uint8Array[]=[];let length=0
    try{while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>512000)throw Error('HTML excede limite de pesquisa');chunks.push(value)}}finally{await reader.cancel()}
    html=Buffer.concat(chunks).toString('utf8');break
  }
  if(!html)throw Error('Limite de redirecionamentos atingido')
  const title=(html.match(/<title[^>]*>([^<]*)/i)?.[1]||'').trim(),obs:any[]=[]
  if(/wa\.me|whatsapp\.com/i.test(html))obs.push({kind:'booking',evidence:`HTML público de ${url.hostname} contém link de WhatsApp.`,opportunity:'Aproximar a explicação do atendimento do acesso ao contato, preservando o canal já oferecido.',value:'Apresentar o contexto antes do clique de contato.',messageAngle:`o contato por WhatsApp já aparece na página pública da ${lead.name}`,alternativeAngle:`uma página que apresente ${lead.name} e conduza ao WhatsApp já informado`})
  if(!/name\s*=\s*["']viewport["']/i.test(html))obs.push({kind:'mobile',evidence:'Não foi encontrada declaração viewport no HTML recebido; renderização JavaScript não foi avaliada.',opportunity:'Verificar comportamento mobile e propor página com leitura e navegação em telas pequenas.',value:'Facilitar a leitura das informações do negócio no celular.',messageAngle:`uma verificação do HTML de ${lead.name} deixou a apresentação no celular como ponto a conferir`,alternativeAngle:`uma proposta para facilitar a leitura das informações de ${lead.name} no celular`})
  if(!obs.length)throw Error('Sem oportunidade concreta automatizável no HTML; registrar observação de navegação inspecionada. Nenhuma deficiência foi inventada.')
  return addResearch(root,id,{sourceUrl:url.toString(),observedAt:now(),method:'HTML público, sem browser/JS; não é auditoria visual',title,observations:obs})
}
export function draftProposal(root:string,id:string,sender:string){return transact(root,db=>{
  const lead=leadFor(db,id);active(db,lead);if(!sender?.trim()||sender.length>100)throw Error('Identificação do remetente obrigatória')
  const research=lead.research.at(-1);if(!research)throw Error('Pesquisa rastreável necessária; não gerar abordagem genérica')
  const chosen=research.observations[0],context=lead.source.description||`${lead.source.title}${lead.source.city?' — '+lead.source.city:''}`
  const preview=lead.preview?.url
  const finish=(s:string)=>s.replace(/[.!?]+$/,'')+'.'
  const messages={initial:`Olá, ${lead.name}. Sou ${sender}. Ao consultar ${research.sourceUrl}, observei que ${finish(chosen.messageAngle)} Proponho ${finish(chosen.opportunity.charAt(0).toLowerCase()+chosen.opportunity.slice(1))} ${preview?`Demonstração não oficial: ${preview}. `:''}Faz sentido eu apresentar essa ideia?`,alternative:`Olá, ${lead.name}. Sou ${sender}. Pensei em ${finish(chosen.alternativeAngle.charAt(0).toLowerCase()+chosen.alternativeAngle.slice(1))} ${chosen.value} ${preview?`A demonstração é conceitual e não oficial: ${preview}. `:''}Posso explicar como ficaria?`}
  const proposal={version:lead.versions.length+1,createdAt:now(),businessSummary:context,publicPresence:{website:lead.source.website,social:lead.source.social,observedUrl:research.sourceUrl,observedAt:research.observedAt,method:research.method||'observação fornecida pelo operador'},opportunities:research.observations.map((o:any)=>({evidence:o.evidence,opportunity:o.opportunity,sourceUrl:research.sourceUrl})),valueProposition:chosen.value,messages,preview:preview||null,sourceHash:research.hash,copyStatus:'draft-requires-human-review'}
  const hash=digest(JSON.stringify(proposal));lead.versions.push({...proposal,hash});delete lead.approval;if(lead.status==='approved_for_outreach')lead.status=lead.preview?'preview_ready':'qualified';event(lead,'draft-created',{version:proposal.version,hash});return proposal
})}
export function qualify(root:string,id:string,note:string){return transact(root,db=>{const lead=leadFor(db,id);active(db,lead);if(lead.status!=='identified'||!lead.versions.length||!note)throw Error('Qualificação exige proposta e motivo; estado identified');lead.status='qualified';event(lead,'qualified',{note});return lead})}
export function attachPreview(root:string,id:string,batchFile:string,jobId:string){return transact(root,db=>{
  const lead=leadFor(db,id);active(db,lead);if(!['qualified','preview_ready'].includes(lead.status))throw Error('Qualificar antes de anexar preview')
  const batch=read(batchFile),job=batch.jobs?.find((j:any)=>j.id===jobId)
  if(!job||job.client!==id||job.status!=='published-preview'||job.review?.decision!=='approve'||job.authorization?.authorized!==true||job.authorization?.hash!==job.validatedHash||job.mode!=='preview'||job.stages.verify?.status!=='done'||job.stages.verify?.result?.url!==job.url||job.review.hash!==job.validatedHash)throw Error('Preview exige job do mesmo cliente, aprovado, autorizado e verificado')
  const url=new URL(job.url);if(url.protocol!=='https:')throw Error('Preview HTTPS obrigatório')
  lead.preview={url:url.toString(),hash:job.validatedHash,batch:batch.id,job:jobId};lead.status='preview_ready';delete lead.approval;event(lead,'preview-linked');return lead
})}
export function approveOutreach(root:string,id:string,record:any){return transact(root,db=>{
  const lead=leadFor(db,id);active(db,lead);const version=lead.versions.at(-1)
  if(lead.legacyContact?.length||listSites(root).some((r:any)=>r.client===id&&r.contactStatus!=='nao-enviado'))throw Error('Contato já registrado no acompanhamento anterior; não duplicar abordagem inicial.')
  if(lead.preview&&version?.preview!==lead.preview.url)throw Error('Regenerar mensagem após anexar preview.')
  if(!['qualified','preview_ready'].includes(lead.status)||!version||record.messageHash!==version.hash||!['initial','alternative'].includes(record.variant)||record.humanApproved!==true||!record.approvedBy||!record.basisReview||record.channelRulesChecked!==true||!record.channel||!lead.contact||record.channel!==lead.contact.channel)throw Error('Aprovação humana exige versão atual, variante, canal factual, revisão de base/finalidade e regras do canal')
  lead.approval={...record,at:now(),endpoint:lead.contact.address};lead.status='approved_for_outreach';event(lead,'outreach-approved',{version:version.version,variant:record.variant,channel:record.channel});return lead
})}
export function recordContact(root:string,id:string,at:string){return transact(root,db=>{
  const lead=leadFor(db,id);active(db,lead);const version=lead.versions.at(-1)
  if(listSites(root).some((r:any)=>r.client===id&&r.contactStatus!=='nao-enviado'))throw Error('Contato duplicado no acompanhamento anterior.')
  if(lead.status!=='approved_for_outreach'||!lead.approval||lead.approval.messageHash!==version.hash||lead.events.some((e:any)=>e.type==='contacted'))throw Error('Contato duplicado ou sem aprovação atual')
  if(!Number.isFinite(Date.parse(at))||Date.parse(at)>Date.now())throw Error('Data real do contato inválida')
  lead.status='contacted';lead.contactedAt=at;event(lead,'contacted',{occurredAt:at,channel:lead.approval.channel,version:version.version,variant:lead.approval.variant,messageHash:version.hash});return lead
})}
export function recordResponse(root:string,id:string,text:string,at:string){return transact(root,db=>{
  const lead=leadFor(db,id);if(!['contacted','replied','negotiating'].includes(lead.status)||!text?.trim()||text.length>2000||!Number.isFinite(Date.parse(at))||Date.parse(at)>Date.now())throw Error('Resposta exige contato registrado, texto mínimo e data válida')
  lead.responses.push({text,occurredAt:at,recordedAt:now(),channel:lead.approval?.channel||lead.contact?.channel,inReplyToMessageHash:lead.events.find((e:any)=>e.type==='contacted')?.messageHash});lead.status='replied';event(lead,'response-recorded');if(/\b(n[aã]o (?:me )?contat|remov[ae]|opt.out|pare de|n[aã]o envie|n[aã]o quero (?:mais )?(?:receber|contato))\b/i.test(text)){lead.optOut=true;delete lead.approval;if(lead.contactKey)db.suppression[lead.contactKey]={at:now(),reason:'opt-out registrado na resposta'}}return lead
})}
export function setStatus(root:string,id:string,status:string,note:string){return transact(root,db=>{const lead=leadFor(db,id);active(db,lead);const next:Record<string,string[]>={replied:['negotiating','lost'],negotiating:['won','lost'],qualified:['lost'],preview_ready:['lost']};if(!next[lead.status]?.includes(status)||!note)throw Error('Transição inválida; usar comandos próprios para qualificação/aprovação/contato/resposta');lead.status=status;event(lead,'status-changed',{status,note});return lead})}
export function optOut(root:string,id:string,reason:string){return transact(root,db=>{const lead=leadFor(db,id);if(!reason)throw Error('Motivo necessário');lead.optOut=true;delete lead.approval;db.suppressionIdentity[lead.identity]={at:now(),reason};if(lead.contactKey)db.suppression[lead.contactKey]={at:now(),reason};event(lead,'opt-out',{reason});return lead})}
export function erase(root:string,id:string){return transact(root,db=>{const l=leadFor(db,id);db.suppressionIdentity[l.identity]={at:now(),reason:'erasure/suppression'};if(l.contactKey){db.suppression[l.contactKey]={at:now(),reason:'erasure/suppression'};delete db.contacts[l.contactKey]}delete db.leads[id];return {erased:id,suppressionRetained:true}})}
export function recommendations(root:string){return Object.values(crm(root).leads).map((l:any)=>({id:l.id,status:l.status,nextAction:l.optOut?'Não contatar; respeitar bloqueio.':Date.parse(l.retainUntil)<=Date.now()?'Revisar retenção ou eliminar dados.':l.status==='identified'?'Pesquisar evidência específica e qualificar.':l.status==='qualified'?'Revisar proposta; preparar preview se útil.':l.status==='preview_ready'?'Revisar mensagem e autorização do canal.':l.status==='approved_for_outreach'?'Contato manual autorizado para a versão registrada; nenhum envio automático.':l.status==='contacted'?'Aguardar retorno; lembrete interno, sem novo contato automático.':l.status==='replied'?'Ler resposta e avaliar negociação; respeitar eventual recusa.':l.status==='negotiating'?'Registrar escopo, condições e próxima decisão combinada.':'Encerrar acompanhamento.',due:l.status==='contacted'&&l.contactedAt&&!l.optOut?new Date(Date.parse(l.contactedAt)+7*86400000).toISOString():null}))}
