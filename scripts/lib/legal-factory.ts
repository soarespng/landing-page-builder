import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import type {BusinessBriefing} from '../../src/studio/data/business-briefing.ts'

const read=(path:string)=>JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''))
export const legalHash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
export const LEGAL_FILE='LEGAL-BRIEF.json'
export const LEGAL_POLICY={version:'2026-11-03.1',consultedAt:'2026-11-03',sources:[
  {id:'provimento',url:'https://www.oab.org.br/leisnormas/legislacao/provimentos/205-2021',scope:'Publicidade informativa, veracidade, sobriedade e restrições à captação.'},
  {id:'ced',url:'https://www.oab.org.br/leisnormas/legislacao/resolucoes/02-2015',scope:'Código de Ética, especialmente publicidade profissional.'},
  {id:'identificacao',url:'https://www.oab.org.br/leisnormas/legislacao/resolucoes/07-2016',scope:'Redação do art. 44: identificação profissional e inscrição.'},
  {id:'orientacao-sp',url:'https://www.oabsp.org.br/noticia/25-07-24-1612-marketing-juridico-sem-riscos-um-guia-da-publicidade-etica-na-advocacia',scope:'Orientação seccional sobre imagens e manifestações espontâneas; não é norma nacional autônoma.'}
],automation:'Triagem heurística; não certifica conformidade. Revisar vigência e contexto com profissional responsável antes de liberar.'}

/** Questions for discovery, never an automatic list of services or legal advice. */
export const LEGAL_CONTEXT={
  familia:{label:'Direito de Família',questions:['Quais demandas familiares são atendidas?','Atende pessoas em negociação, processo ou ambos?','Como preserva a privacidade no contato inicial?'],topics:['organização familiar','documentação e atendimento reservado']},
  sucessoes:{label:'Direito das Sucessões',questions:['Realiza inventários ou planejamento sucessório?','Quais modalidades foram confirmadas?'],topics:['patrimônio e sucessão','documentos e participantes']},
  imobiliario:{label:'Direito Imobiliário',questions:['Atende proprietários, compradores, locadores ou empresas?','Quais operações ou conflitos são efetivamente atendidos?'],topics:['imóvel e documentação','etapas da operação']},
  trabalhista:{label:'Direito Trabalhista',questions:['Atende trabalhadores, empregadores ou ambos?','Oferece orientação preventiva, atuação em processos ou ambos?'],topics:['relação de trabalho','cronologia e documentos']},
  previdenciario:{label:'Direito Previdenciário',questions:['Atende RGPS, regime próprio ou ambos?','Quais benefícios e etapas são oferecidos?'],topics:['histórico contributivo','documentos e análise individual']},
  empresarial:{label:'Direito Empresarial',questions:['Qual porte e perfil de empresa é atendido?','Há atuação consultiva, societária ou contenciosa confirmada?'],topics:['rotina da empresa','decisões e responsabilidades']},
  tributario:{label:'Direito Tributário',questions:['Quais contribuintes e esferas tributárias são atendidos?','Quais serviços estão confirmados?'],topics:['obrigações tributárias','documentos e situação fiscal']},
  civil:{label:'Direito Civil',questions:['Quais relações e conflitos civis são atendidos?','Qual público e modalidade de atuação?'],topics:['relações privadas','análise dos fatos e documentos']},
  consumidor:{label:'Direito do Consumidor',questions:['Atende consumidores, fornecedores ou ambos?','Quais demandas foram confirmadas?'],topics:['relação de consumo','registros da contratação']},
  contratual:{label:'Direito Contratual',questions:['Quais tipos de contratos são atendidos?','Elaboração, revisão e negociação foram confirmadas?'],topics:['obrigações e condições','contexto da contratação']}
} as const
export type LegalArea=keyof typeof LEGAL_CONTEXT
export type Evidence={value:string,source:string,status:'declared'|'confirmed',confirmedBy?:string,confirmedAt?:string}
export type ProfessionalBrief={version:1,businessId:string,fields:Partial<Record<'professionalName'|'region'|'audience'|'bio'|'registration'|'positioning'|'visualPreferences'|'primaryAction'|'contact'|'attendance',Evidence>>,areas:Array<Evidence&{key:LegalArea}>,services:Evidence[],credentials:Evidence[],media:Array<Evidence&{path:string,kind:'portrait'|'team'|'office'|'context',license:string,permission:string}>,synthetic?:boolean}
export function assertLegalScope(raw:any,profile?:ProfessionalBrief){
  if(!/advoga|advocacia|jur[ií]dic|direito\s+(?:de|do|civil|tribut|empres|imobil|contrat|previd|trabalh)/i.test(JSON.stringify([raw.title,raw.categoryName,raw.categories,raw.description]))&&!profile?.areas?.length)throw Error('Factory especializada em advocacia: segmento não jurídico ou identificação profissional insuficiente.')
}
const fieldNames=['professionalName','region','audience','bio','registration','positioning','visualPreferences','primaryAction','contact','attendance'] as const
function evidence(item:any){
  if(!item||typeof item.value!=='string'||!item.value.trim()||typeof item.source!=='string'||!item.source.trim()||!['declared','confirmed'].includes(item.status))throw Error('Evidência jurídica exige valor, origem e estado explícitos.')
  if(item.status==='confirmed'&&(!item.confirmedBy?.trim()||!/^\d{4}-\d{2}-\d{2}/.test(item.confirmedAt||'')||!Number.isFinite(Date.parse(item.confirmedAt))))throw Error('Confirmação exige responsável e data válida; não equivale a verificação automática.')
}
export function professionalBrief(brief:BusinessBriefing,input?:ProfessionalBrief){
  const p:ProfessionalBrief=input?JSON.parse(JSON.stringify(input)):{version:1,businessId:brief.businessId,fields:{},areas:[],services:[],credentials:[],media:[]}
  if(p.version!==1||p.businessId!==brief.businessId||!p.fields||!Array.isArray(p.areas)||!Array.isArray(p.services)||!Array.isArray(p.credentials)||!Array.isArray(p.media))throw Error('Briefing profissional incompatível com o cliente selecionado.')
  for(const [key,item] of Object.entries(p.fields)){if(!fieldNames.includes(key as any))throw Error('Campo profissional desconhecido: '+key);evidence(item)}
  for(const item of [...p.areas,...p.services,...p.credentials,...p.media])evidence(item)
  for(const area of p.areas)if(!Object.hasOwn(LEGAL_CONTEXT,area.key))throw Error('Área jurídica desconhecida.')
  for(const asset of p.media)if(!asset.path||!asset.license||!asset.permission||!['portrait','team','office','context'].includes(asset.kind))throw Error('Mídia exige caminho, licença, autorização e função.')
  const pending=fieldNames.filter(k=>p.fields[k]?.status!=='confirmed').map(k=>'Confirmar '+k)
  if(!p.areas.some(a=>a.status==='confirmed'))pending.push('Confirmar áreas de atuação')
  if(!p.services.some(s=>s.status==='confirmed'))pending.push('Confirmar serviços efetivamente oferecidos')
  if(p.synthetic)pending.push('Perfil sintético: proibida liberação comercial como cliente real')
  return {version:1,profile:p,sourceHints:{name:brief.name,serviceSignals:brief.serviceSignals,contact:brief.contact,location:brief.location},confirmed:{fields:Object.fromEntries(Object.entries(p.fields).filter(([,v])=>v?.status==='confirmed')),areas:p.areas.filter(a=>a.status==='confirmed'),services:p.services.filter(s=>s.status==='confirmed'),credentials:p.credentials.filter(c=>c.status==='confirmed'),media:p.media.filter(m=>m.status==='confirmed')},pending,context:p.areas.map(a=>({key:a.key,...LEGAL_CONTEXT[a.key],purpose:'Perguntas de descoberta; não publicar como serviços presumidos.'})),policy:LEGAL_POLICY}
}
export const LEGAL_PROMPT=`Esta Factory é especializada em advocacia brasileira. Leia LEGAL-BRIEF.json. Só a seção confirmed autoriza afirmações profissionais; sourceHints são indícios, nunca confirmação. Não derive serviços das perguntas de contexto. Sem título de especialista, OAB, anos, equipe, biografia ou procedimentos inventados. Explique quem atende, questões/serviços confirmados, modalidade e local de atendimento e canal factual. Não substitua essas informações por slogans. Ausências ficam privadas, sem placeholders no site. Pode criar rascunho incompleto, sem liberar publicação.
Fotografias reais autorizadas têm prioridade quando úteis. Fotografia contextual licenciada deve ser identificada como ilustrativa, jamais como instalação/equipe real. Não criar retratos falsos. Não trocar imagens relevantes por abstração decorativa. A tese visual deve explicar como a composição reforça o posicionamento profissional, sem ícones jurídicos ou paletas obrigatórias. Capacidades livres: biografia com imagem, serviços, conteúdo, FAQ, jornada, contato; nenhuma sequência obrigatória.
Publicidade jurídica: informativa e sóbria, sem garantia de resultado, superioridade, urgência comercial, gratuidade/descontos para captação ou resultados de casos como oferta. Omitir avaliações por padrão; preservá-las literalmente na fonte privada não autoriza publicidade. Uso excepcional exige revisão específica do responsável. CTA de contato informativo. Revisão jurídica/profissional humana obrigatória e vinculada à versão antes de liberação. Não declarar conformidade automática.`

export function scanLegalText(text:string){
  const rules=[
    {id:'promessa',pattern:/\b(?:resultado|vitória|indenização|aposentadoria)\s+(?:garantid[oa]|cert[oa])\b|\b(?:garantimos|garanto)\s+(?:seu|sua|o|a)\b/giu},
    {id:'captacao',pattern:/consulta\s+(?:grátis|gratuita)|\b(?:desconto|promoção|últimas vagas|contrate agora)\b/giu},
    {id:'superioridade',pattern:/\b(?:melhor advogado|melhor escritório|número um|100% de sucesso)\b/giu},
    {id:'credencial-revisar',pattern:/\b(?:especialista|especialização|OAB)\b|\d+\s+anos\s+de\s+experiência/giu},
    {id:'depoimento-revisar',pattern:/\b(?:depoimentos|avaliações|clientes satisfeitos)\b/giu}
  ]
  return {policyVersion:LEGAL_POLICY.version,automatedApproval:false,findings:rules.flatMap(rule=>Array.from(text.matchAll(rule.pattern),m=>({rule:rule.id,excerpt:m[0],offset:m.index,disposition:'human-review-required'})))}
}
export function requireLegalApproval(directory:string,currentHash:string){
  const state=read(join(directory,'factory.json'));if(!state.legalReviewRequired)return
  const brief=read(join(directory,LEGAL_FILE)),review=state.legalReview
  if(brief.pending.length)throw Error('Briefing jurídico com pendências impede liberação comercial.')
  if(!review||!/^legal-reviews\/[a-z0-9-]+\.json$/.test(review.path||''))throw Error('Revisão jurídica/profissional humana obrigatória.')
  const record=read(join(directory,review.path))
  validateLegalReview(directory,record,currentHash)
  if(record.decision!=='approve')throw Error('Revisão jurídica não aprovada.')
}
export function validateLegalReview(directory:string,record:any,currentHash:string){
  if(!/^[a-z0-9-]+$/.test(record.id||'')||!record.reviewer||!['approve','fix','reject'].includes(record.decision)||record.inspected!==true||record.role!=='responsible-professional'||record.sourceCurrencyChecked!==true||!Array.isArray(record.findings)||!Array.isArray(record.limitations)||!record.limitations.length)throw Error('Revisão exige identificação do responsável, inspeção, vigência, achados e limitações.')
  const brief=read(join(directory,LEGAL_FILE)),state=read(join(directory,'factory.json'))
  if(record.hash!==currentHash||record.briefHash!==legalHash(brief)||record.policyVersion!==LEGAL_POLICY.version||state.qa?.hash!==currentHash||state.qa?.status!=='PASS')throw Error('Revisão exige briefing, política e QA atuais.')
  if(!/^qa\/[a-z0-9-]+\/report\.json$/.test(state.qa.report||''))throw Error('Revisão jurídica exige relatório QA atual.')
  const qa=read(join(directory,state.qa.report))
  if(qa.hash!==currentHash||qa.result!=='PASS'||![1440,768,390].every(w=>qa.views?.some((v:any)=>v.width===w&&v.legal?.policyVersion===LEGAL_POLICY.version)))throw Error('Triagem jurídica renderizada ausente ou desatualizada.')
  const rules=new Set<string>(qa.views.flatMap((v:any)=>v.legal.findings.map((f:any)=>f.rule)))
  if(record.decision==='approve')for(const rule of rules){const disposition=record.riskDispositions?.find((r:any)=>r.rule===rule);if(!disposition||disposition.status!=='reviewed'||typeof disposition.reason!=='string'||disposition.reason.trim().length<24)throw Error('Achado de triagem exige decisão contextual explícita: '+rule)}
  if(record.decision==='approve'&&(brief.pending.length||record.findings.length))throw Error('Pendências e achados impedem aprovação jurídica.')
}
export function recordLegalReview(directory:string,record:any,currentHash:string){
  validateLegalReview(directory,record,currentHash)
  const state=read(join(directory,'factory.json'))
  const folder=join(directory,'legal-reviews');mkdirSync(folder,{recursive:true});writeFileSync(join(folder,record.id+'.json'),JSON.stringify({...record,recordedAt:new Date().toISOString()},null,2)+'\n',{flag:'wx'})
  state.legalReview={path:`legal-reviews/${record.id}.json`,hash:currentHash,decision:record.decision};writeFileSync(join(directory,'factory.json'),JSON.stringify(state,null,2)+'\n')
  return state.legalReview
}
