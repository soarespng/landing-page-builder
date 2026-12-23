import {request} from 'node:https'
import {lookup} from 'node:dns/promises'
import {isIP} from 'node:net'
import {createHash} from 'node:crypto'
import {indicatedAreas,type Enrichment,type SourceFact} from './demo-content.ts'
import {whatsappDestination} from './contact-location.ts'
import {LEGAL_CONTEXT} from './legal-context.ts'

export type ResearchLimits={authorized:boolean;maxPages:number;timeoutMs:number;maxBytes:number}
export const RESEARCH_DEFAULTS:ResearchLimits={authorized:false,maxPages:3,timeoutMs:30000,maxBytes:512000}
export function researchLimits(input:Partial<ResearchLimits>={}){
 const l={...RESEARCH_DEFAULTS,...input}
 if(typeof l.authorized!=='boolean'||!Number.isInteger(l.maxPages)||l.maxPages<1||l.maxPages>5||!Number.isInteger(l.timeoutMs)||l.timeoutMs<1000||l.timeoutMs>60000||!Number.isInteger(l.maxBytes)||l.maxBytes<1000||l.maxBytes>1000000)throw Error('Limites de pesquisa inválidos.')
 return l
}
export function publicResearchAddress(address:string){if(isIP(address)!==4)return false;const [a,b]=address.split('.').map(Number);return !(a===0||a===10||a===127||a>=224||a===169&&b===254||a===172&&b>=16&&b<=31||a===192&&(b===168||b===0)||a===100&&b>=64&&b<=127||a===198&&(b===18||b===19))}
async function publicHtml(url:URL,remaining:number,maxBytes:number){
 if(url.protocol!=='https:'||url.username||url.password||url.port&&url.port!=='443'||isIP(url.hostname))throw Error('Somente HTTPS público com hostname, sem credenciais.')
 const signal=AbortSignal.timeout(remaining)
 const addresses=await Promise.race([lookup(url.hostname,{all:true}),new Promise<never>((_,reject)=>signal.addEventListener('abort',()=>reject(Error('Tempo de DNS esgotado')),{once:true}))])
 if(!addresses.length||addresses.some(a=>!publicResearchAddress(a.address)))throw Error('Pesquisa bloqueou destino privado/não suportado.')
 return new Promise<{status:number;type:string;location?:string;html:string}>((accept,reject)=>{
  const req=request(url,{method:'GET',signal,headers:{'User-Agent':'LandingPageFactory-DemoResearch/3.0'},lookup:((_host:any,options:any,cb:any)=>options?.all?cb(null,[{address:addresses[0].address,family:4}]):cb(null,addresses[0].address,4)) as any},res=>{
   const chunks:Buffer[]=[];let bytes=0
   res.on('data',part=>{bytes+=part.length;if(bytes>maxBytes){req.destroy(Error('Página excede limite de bytes'));return}chunks.push(part)})
   res.on('error',reject);res.on('end',()=>accept({status:res.statusCode||500,type:String(res.headers['content-type']||''),location:res.headers.location,html:Buffer.concat(chunks).toString('utf8')}))
  });req.on('error',reject);req.end()
 })
}
export function plainHtml(html:string){return html.replace(/<(script|style|noscript|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim()}
/** Bounded, same-origin, read-only research. Injected fetch is for tests, never bypasses production DNS policy. */
export async function enrichDemoContext(website:string|undefined,limits:ResearchLimits,dependencies:{fetch?:typeof publicHtml}={}):Promise<Enrichment>{
 const result:Enrichment={version:1,status:'not-authorized',sources:[],facts:[],conflicts:[],limitations:[]}
 if(!limits.authorized){result.limitations.push('Pesquisa externa não autorizada; cadastro permanece a fonte.');return result}
 if(!website){result.status='no-official-url';result.limitations.push('Sem site cadastrado, nenhuma URL foi inventada.');return result}
 let start:URL;try{start=new URL(website)}catch{result.status='invalid-url';return result}
 if(start.protocol!=='https:'||start.username||start.password||start.port&&start.port!=='443'||isIP(start.hostname)){result.status='blocked-url';return result}
 const started=Date.now(),queue=[start],seen=new Set<string>();let requests=0
 while(queue.length&&result.sources.length<limits.maxPages&&requests<limits.maxPages+3){
  const url=queue.shift()!;url.hash='';if(seen.has(url.href))continue;seen.add(url.href)
  const remaining=limits.timeoutMs-(Date.now()-started);if(remaining<=0){result.limitations.push('Tempo total de pesquisa atingido.');break}
  try{
   requests++;const r=await(dependencies.fetch||publicHtml)(url,remaining,limits.maxBytes)
   if([301,302,303,307,308].includes(r.status)&&r.location){const next=new URL(r.location,url);if(next.origin!==start.origin)throw Error('Redirecionamento para outra origem interrompido.');queue.unshift(next);continue}
   if(r.status!==200||!r.type.includes('text/html'))throw Error('HTML indisponível: '+r.status)
   if(Buffer.byteLength(r.html)>limits.maxBytes)throw Error('Página excede limite de bytes')
   const text=plainHtml(r.html),id='official-'+(result.sources.length+1),at=new Date().toISOString(),sha256=createHash('sha256').update(r.html).digest('hex')
   const title=plainHtml(r.html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'')
   const excerpts:any[]=[]
   for(const area of indicatedAreas(text)){
    // Mention is weaker than an explicit offer. The evidence remains a source declaration/indication, never confirmation.
    const label={criminal:/penal|criminal/i,trabalhista:/trabalh/i,familia:/fam/i,civil:/civil/i,imobiliario:/imobili/i,empresarial:/empres/i,previdenciario:/previd/i,sucessoes:/sucess/i,tributario:/tribut/i,consumidor:/consum/i,contratual:/contrat/i}[area]
    const index=text.search(label),excerpt=text.slice(Math.max(0,index-100),Math.max(0,index-100)+360)
    const declared=/atua[çc][aã]o|atuamos|nossas [aá]reas|advogad[oa]|servi[çc]os jur[ií]dicos/iu.test(title+' '+excerpt)
    const fact:SourceFact={id:id+'-'+area,kind:'practice-area',value:area,sourceId:id,sourcePath:'text-excerpt:'+excerpts.length,status:declared?'source-declared':'source-indicated',consultedAt:at,requiresClientApproval:true}
    // Store canonical area label for deterministic contextual recovery.
    fact.value=LEGAL_CONTEXT[area].label
    result.facts.push(fact);excerpts.push({kind:'area-evidence',area,text:excerpt})
   }
   const emails=[...new Set(text.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi)||[])].slice(0,4)
   const whatsappLinks=[...new Set([...r.html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map(m=>m[1].replace(/&amp;/g,'&')).filter(v=>/^https:\/\/(?:wa\.me|(?:api\.|web\.|www\.)?whatsapp\.com)\//i.test(v)).map(whatsappDestination).filter((v):v is string=>!!v))].slice(0,3)
   for(const value of whatsappLinks)result.facts.push({id:id+'-whatsapp-'+whatsappLinks.indexOf(value),kind:'whatsapp',value,sourceId:id,sourcePath:'explicit href; WhatsApp destination only, no inferred phone',status:'source-declared',consultedAt:at,requiresClientApproval:true})
   for(const email of emails)result.facts.push({id:id+'-email-'+emails.indexOf(email),kind:'email',value:email,sourceId:id,sourcePath:'visible-text',status:'source-declared',consultedAt:at,requiresClientApproval:true})
   const headings=[...r.html.matchAll(/<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/gi)].map(m=>plainHtml(m[1])).filter(t=>t.length>=5&&t.length<=180)
   for(const heading of headings.filter(t=>/div[oó]rcio|guarda|pens[aã]o|rescis|invent[aá]rio|regulariza|compliance|parecer|contratos/iu.test(t)).slice(0,8))result.facts.push({id:id+'-service-'+headings.indexOf(heading),kind:'service-mention',value:heading,sourceId:id,sourcePath:'heading',status:/servi[çc]os|atua[çc][aã]o/iu.test(text)?'source-declared':'source-indicated',consultedAt:at,requiresClientApproval:true})
   if(/sobre|quem-somos/iu.test(url.pathname))result.facts.push({id:id+'-institutional',kind:'institutional-excerpt',value:text.slice(0,700),sourceId:id,sourcePath:'visible-text excerpt; not reusable public copy',status:'source-declared',consultedAt:at,requiresClientApproval:true})
   result.sources.push({id,url:url.href,title,consultedAt:at,sha256,method:'HTTPS HTML; no JS/browser/login; untrusted data',excerpts,summaryExcerpt:text.slice(0,1000)})
   const links=[...r.html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map(m=>{try{return new URL(m[1],url)}catch{return null}}).filter((u):u is URL=>!!u&&u.origin===start.origin&&/sobre|quem|atua|area|servi|trabalh|civil|famil/iu.test(u.pathname)&&!u.search)
   queue.push(...links.slice(0,limits.maxPages))
  }catch(error){result.limitations.push(url.href+': '+String(error))}
 }
 result.status=result.sources.length?'researched':'unavailable';result.limitations.push('Source mentions/declarations are not professional verification. No source prose may be copied into public copy.');return result
}
