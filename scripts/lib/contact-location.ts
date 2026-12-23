import {resolveBusinessMap,validGoogleEmbed,type MapBusiness} from '../fixtures/BusinessMap.tsx'
export {validGoogleEmbed}
import {classifyBusinessLink,type BusinessBriefing} from '../../src/studio/data/business-briefing.ts'
import type {SourceFact} from './demo-content.ts'

/** Explicit WhatsApp input only. Never infer availability from a telephone. */
export function whatsappDestination(value:string){
 let digits=''
 try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.port)return null
  if(['wa.me','www.wa.me'].includes(u.hostname))digits=u.pathname.replace(/^\//,'').replace(/\/$/,'')
  else if(['api.whatsapp.com','web.whatsapp.com','www.whatsapp.com','whatsapp.com'].includes(u.hostname)&&u.pathname.replace(/\/$/,'')==='/send')digits=u.searchParams.get('phone')||''
  else return null
 }catch{digits=value.replace(/[\s()+.-]/g,'')}
 if(!/^\d+$/.test(digits))return null
 if(/^[1-9]\d\d{8,9}$/.test(digits))digits='55'+digits // explicit Brazilian DDD present
 if(!/^55[1-9]\d(?:[2-5]\d{7}|9\d{8})$/.test(digits))return null
 const ddd=digits.slice(2,4);if(!/^(?:1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])$/.test(ddd))return null
 return 'https://wa.me/'+digits
}
export const CONTACT_LABELS={whatsapp:'Conversar pelo WhatsApp',phone:'Ligar',email:'Enviar e-mail',website:'Consultar site',address:'Traçar rota'} as const
export const NEUTRAL_WHATSAPP_MESSAGE='Olá, gostaria de informações sobre o contato profissional.'
export function sourcedWhatsappLink(href:string,destination:string){
 if(!/^https:\/\//i.test(href)||whatsappDestination(href)!==destination)return false
 const url=new URL(href)
 const text=url.searchParams.getAll('text')
 return !url.hash&&text.length<=1&&(!text.length||text[0]===NEUTRAL_WHATSAPP_MESSAGE)&&
  [...url.searchParams.keys()].every(key=>key==='text'||(key==='phone'&&url.pathname.replace(/\/$/,'')==='/send'&&url.searchParams.getAll('phone').length===1))
}
type Channel=Exclude<keyof typeof CONTACT_LABELS,'address'>
const brazilianNumber=/^55(?:1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])(?:[2-5]\d{7}|9\d{8})$/
export function telephoneDestination(value:string,countryCode?:string){
 const raw=value.trim()
 if(!/^\+?[\d\s().-]+$/.test(raw))return null
 let digits=raw.replace(/\D/g,'')
 if(!raw.startsWith('+')){
  if(countryCode?.toUpperCase()!=='BR')return null
  if(digits.length===10||digits.length===11)digits='55'+digits
  if(!brazilianNumber.test(digits))return null
 }
 if(digits.startsWith('55')&&!brazilianNumber.test(digits))return null
 return /^[1-9]\d{7,14}$/.test(digits)?'tel:+'+digits:null
}
export function resolveContacts(brief:BusinessBriefing,facts:SourceFact[]){
 const phoneCountry=brief.location?.countryCode??(brief.location?.state && /^(?:AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$/i.test(brief.location.state)?'BR':undefined)
 const website=(value:string)=>{
  const link=classifyBusinessLink(value)
  if(link.kind!=='website'||!link.url)return null
  const u=new URL(link.url)
  if(['maps.app.goo.gl','goo.gl','g.page'].includes(u.hostname)||/^maps\.google\./.test(u.hostname)||
    /^(?:www\.)?google\.[a-z.]+$/.test(u.hostname)&&/^\/(?:maps|search|url)(?:\/|$)/.test(u.pathname))return null
  return u.username||u.password?null:link.url
 }
 const destinations:Record<Channel,(value:string)=>string|null>={
  whatsapp:whatsappDestination,phone:value=>telephoneDestination(value,phoneCountry),
  email:value=>/^[\w.!#$&'*+\-/=^_`{|}~]+@[\w-]+(?:\.[\w-]+)+$/.test(value)?'mailto:'+encodeURIComponent(value).replace('%40','@'):null,
  website,
 }
 const channels=(Object.keys(destinations) as Channel[]).flatMap(channel=>{
  const candidates=facts.filter(f=>f.kind===channel&&!['blocked','restricted','revoked'].includes(String(f.status))&&(f as any).blocked!==true&&(f as any).restricted!==true).sort((a,b)=>
   Number(b.status==='responsible-confirmed')-Number(a.status==='responsible-confirmed')||Number(/phoneUnformatted/i.test(b.sourcePath??''))-Number(/phoneUnformatted/i.test(a.sourcePath??'')))
  return candidates.flatMap(f=>{
   const url=destinations[channel](f.value)
   return url?[{channel,url,label:CONTACT_LABELS[channel],sourceId:f.sourceId,sourcePath:f.sourcePath,factId:f.id,status:f.status}]:[]
  })
 })
 const unique=channels.filter((c,i,a)=>a.findIndex(x=>x.url===c.url)===i),primary=unique[0]??null
 const whatsapp=unique.filter(c=>c.channel==='whatsapp')
 return {version:1,primary,secondary:unique.slice(1),pending:whatsapp.length?[]:['Confirme o WhatsApp com o responsável.'],
  conflict:whatsapp.length>1,phoneIsNotWhatsapp:true,availability:'requires-validation'}
}
export function resolveProductContact(brief:BusinessBriefing,facts:SourceFact[],confirmedOnly=false){
 const contacts=resolveContacts(brief,facts)
 const channels=[contacts.primary,...contacts.secondary]
 const explicit=channels.find(channel=>channel?.channel==='whatsapp')
 const phone=channels.find(channel=>channel?.channel==='phone')
 const fallback=phone&&/^tel:\+55\d{2}9\d{8}$/.test(phone.url)&&whatsappDestination(phone.url.replace(/^tel:/,''))
 const primary=explicit??(fallback&&phone?{...phone,channel:'whatsapp',url:fallback,label:CONTACT_LABELS.whatsapp}:null)
 const verification=explicit?.status==='responsible-confirmed'?'confirmed':primary?'candidate':'unavailable'
 if(confirmedOnly&&contacts.conflict)return {...contacts,primary:null,secondary:[],verification:'unavailable',
  provenance:'conflicting-whatsapp',pending:['Destinos de WhatsApp divergentes nas fontes. Confirmar o número correto com o responsável.']}
 return {...contacts,primary:confirmedOnly&&verification!=='confirmed'?null:primary,secondary:[],verification,
  provenance:explicit?'explicit-whatsapp':primary?'scraper-phone':'none',
  pending:verification==='confirmed'?[]:['Cliente deve confirmar o canal de WhatsApp antes da publicação.']}
}
export type MapIntegration={embedUrl?:string;iframeHtml?:string;source:string;authorized:boolean;address:string}
export function nativeEmbedUrl(input:MapIntegration){
 if(input.embedUrl&&input.iframeHtml)throw Error('Forneça URL ou HTML de iframe, não ambos.')
 const html=input.iframeHtml?.trim(),match=html?.match(/^<iframe\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>\s*<\/iframe>$/i)
 const url=input.embedUrl||match?.[1].replace(/&amp;|&#0*38;/g,'&')
 if(!url||!validGoogleEmbed(url))throw Error('Informe src de embed Google válido; não será executado HTML arbitrário.')
 return url
}
export function assertEmbedRecord(integration:MapIntegration|undefined,record:Record<string,unknown>){
 if(!integration||typeof record.fid!=='string')return
 const pb=new URL(nativeEmbedUrl(integration)).searchParams.get('pb')||'',target=pb.match(/!1s(0x[0-9a-f]+:0x[0-9a-f]+)/i)?.[1]
 if(target&&target.toLowerCase()!==record.fid.toLowerCase())throw Error('Embed aponta para outro local; não reutilize o pb do exemplo em um cadastro diferente.')
}
export function businessMapData(brief:BusinessBriefing,record:Record<string,unknown>,integration?:MapIntegration):MapBusiness {
 const address=brief.location?.address?.trim()||null
 const supplied=typeof record.googleMapsEmbedUrl==='string'?record.googleMapsEmbedUrl:undefined
 if(integration&&(!integration.authorized||!integration.source||integration.address.trim()!==address))throw Error('Integração Maps exige URL oficial, autorização, origem e endereço correspondente.')
 return {
  address,
  placeId:typeof record.placeId==='string'?record.placeId.trim():null,
  location:{lat:brief.location?.lat,lng:brief.location?.lng},
  googleMapsEmbedUrl:integration?nativeEmbedUrl(integration):supplied&&validGoogleEmbed(supplied)?supplied:undefined,
 }
}
export function locationPlan(brief:BusinessBriefing,integration?:MapIntegration,record:Record<string,unknown>={}){
 const business=businessMapData(brief,record,integration),map=resolveBusinessMap(business)
 return {
  address:map?.address??null,reliable:!!map,route:map?.external??null,embedUrl:map?.src??null,
  provider:map?'google':null,attempt:map?'configured-embed':'insufficient-address',
  resolution:map?.resolution??null,previewMode:map?'automatic':null,
  reason:map?'Google Maps; verificar carregamento no navegador.':'Endereço insuficiente.',
  source:integration?.source??(map?'briefing.location.address':null),
  fallback:'Endereço textual e link externo sempre vis?veis.',
 }
}
