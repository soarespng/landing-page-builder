import {createHash,randomBytes,timingSafeEqual} from 'node:crypto'
import {createServer} from 'node:http'
import {copyFileSync,existsSync,mkdirSync,readFileSync,readdirSync,realpathSync,renameSync,statSync,writeFileSync} from 'node:fs'
import {extname,isAbsolute,join,relative,resolve,sep} from 'node:path'
import {files,siteHash} from './factory.ts'
import {assertNoSecrets} from './secret-scan.ts'

const slug=(x:string)=>{if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x??''))throw Error('Identificador inválido.');return x}
const data=(p:string)=>JSON.parse(readFileSync(p,'utf8'))
const dir=(root:string)=>join(root,'clients/_operacao/final04')
const file=(root:string)=>join(dir(root),'operation.json')
const stamp=(s:string)=>createHash('sha256').update(s).digest('hex')
function crmBlocked(root:string,id:string){const path=join(root,'clients/_operacao/commercial/crm.json');if(!existsSync(path))return false;const crm=data(path),lead=crm.leads?.[id];if(!lead)return false;return !!(lead.optOut||lead.contactKey&&crm.suppression?.[lead.contactKey]||lead.identity&&crm.suppressionIdentity?.[lead.identity]||lead.retainUntil&&Date.parse(lead.retainUntil)<=Date.now())}
function endpointBlocked(root:string,id:string,channel:string,address:string){const path=join(root,'clients/_operacao/commercial/crm.json');if(crmBlocked(root,id))return true;if(!existsSync(path))return false;const crm=data(path),key=stamp(channel+':'+address);return !!(crm.suppression?.[key]||crm.contacts?.[key]&&crm.contacts[key]!==id)}
export const checks=['identity','facts','proposals','visual','desktop','tablet','mobile','navigation','whatsapp','map','images','license','copy','console'] as const
export function readOperation(root:string){if(!existsSync(file(root)))throw Error('Execute init primeiro.');return data(file(root))}
function save(root:string,db:any){mkdirSync(dir(root),{recursive:true});const p=file(root),tmp=p+'.'+randomBytes(8).toString('hex')+'.tmp';writeFileSync(tmp,JSON.stringify(db,null,2)+'\n',{encoding:'utf8',flag:'wx'});renameSync(tmp,p)}
export function initializeOperation(root:string){
 if(existsSync(file(root)))throw Error('Registro existente preservado.')
 const b=data(join(root,'clients/_batches/lite-overnight-20261202-01/batch-manifest.json'))
 const now=new Date().toISOString()
 const priority=['acs-advocacia-c7d6d5c356cb','advocacia-jacinto-piovesan-em-ipiranga-s-570c1a667311','santos-yazaki-advocacia-advogada-de-fami-c11ffb038c1d','advogada-em-pinheiros-d4bfcc9550cf','fernandes-augusto-advocacia-7025ec9e56ab']
 const db={version:1,clients:Object.fromEntries(b.jobs.map((j:any)=>{
  const experimental=existsSync(join(root,'clients',j.client,'runs/creative-diversity-20261209-01/factory.json'))
  const input=join(root,'clients',j.client,'runs/lite-overnight-20261202-01/entrada.json'),raw=existsSync(input)?data(input):{}
  return [j.client,{id:j.client,name:j.name,segment:raw.categoryName??raw.categories?.[0]??null,source:'lote lite-overnight-20261202-01',selected:experimental?'creative-diversity-20261209-01':'lite-overnight-20261202-01',priority:priority.indexOf(j.client)+1||null,review:null,commercialStatus:'aguardando-revisao',prospectingContact:null,prospectingAuthorized:false,portfolioCandidate:false,publicExposureAuthorized:false,contracted:false,deployment:null,createdAt:now,updatedAt:now}]
 }))};save(root,db);return db
}
export function versions(root:string,client:string){
 slug(client);const base=join(root,'clients',client,'runs');if(!existsSync(base))throw Error('Cliente sem runs.')
 const allowed=realpathSync(join(root,'clients')),clientRoot=realpathSync(join(root,'clients',client)),resolved=realpathSync(base)
 const normalize=(x:string)=>process.platform==='win32'?x.toLowerCase():x
 if(normalize(relative(allowed,clientRoot))!==normalize(client)||normalize(relative(clientRoot,resolved))!=='runs')throw Error('Runs fora do cliente indicado.')
 return readdirSync(base,{withFileTypes:true}).filter(e=>e.isDirectory()&&existsSync(join(base,e.name,'factory.json'))).map(e=>{
  const path=join(base,e.name),state=data(join(path,'factory.json')),context=existsSync(join(path,'VISUAL-CONTEXT.json'))?data(join(path,'VISUAL-CONTEXT.json')):null
  const actual=existsSync(join(path,'site/src/App.tsx'))?siteHash(path):null
  const reportPath=typeof state.qa?.report==='string'&&/^qa\/[a-z0-9-]+\/report\.json$/.test(state.qa.report)?join(path,state.qa.report):null
  const report=reportPath&&existsSync(reportPath)?data(reportPath):null
  const dist=join(path,'site/dist'),distHash=existsSync(dist)?stamp(files(dist).map(f=>relative(dist,f)+'\0'+stamp(readFileSync(f).toString('base64'))).join('\n')):null
  return {run:e.name,official:e.name==='lite-overnight-20261202-01',build:state.build?.result??null,qa:state.qa?.status??null,current:!!actual&&state.build?.hash===actual&&state.qa?.hash===actual&&report?.hash===actual&&report?.result==='PASS',hash:actual,distHash,report:state.qa?.report??null,contact:context?.contacts?.verification??'unknown',contactPolicy:state.contactPolicyVersion??1}
 })
}
function selected(root:string,db:any,id:string){slug(id);const c=db.clients[id];if(!c)throw Error('Cliente não registrado.');const v=versions(root,id).find(x=>x.run===c.selected);if(!v)throw Error('Run selecionada indisponível.');return {c,v}}
export function selectVersion(root:string,id:string,run:string){slug(run);const db=readOperation(root),c=db.clients[slug(id)];if(!c||!versions(root,id).some(x=>x.run===run))throw Error('Cliente ou run inexistente.')
 c.selected=run;c.review=c.reviews?.[run]??null;c.commercialStatus='aguardando-revisao';c.updatedAt=new Date().toISOString();save(root,db);return c}
export function recordReview(root:string,id:string,review:any){const db=readOperation(root),{c,v}=selected(root,db,id)
 if(!['aprovado','reprovado','aguardando','ajustes'].includes(review?.decision)||typeof review.reviewer!=='string'||!review.reviewer.trim()||typeof review.observations!=='string')throw Error('Revisão exige decisão, responsável e observações.')
 if(review.decision==='aprovado'&&(!v.current||!v.distHash||v.build!=='PASS'||v.qa!=='PASS'||checks.some(k=>review.checks?.[k]!==true)))throw Error('Aprovação exige build/QA atuais e todos os itens revisados.')
 c.review={decision:review.decision,reviewer:review.reviewer,observations:review.observations,checks:review.checks??{},run:v.run,hash:v.hash,distHash:v.distHash,at:new Date().toISOString()};c.reviews??={};c.reviews[v.run]=c.review;c.commercialStatus='aguardando-revisao';c.updatedAt=c.review.at;save(root,db);return c.review}
export function setCommercial(root:string,id:string,changes:any){const db=readOperation(root),{c,v}=selected(root,db,id)
 if(!changes||typeof changes!=='object'||Array.isArray(changes)||Object.keys(changes).some(k=>!['status','portfolioCandidate','notes','prospecting','contracted','contractEvidence'].includes(k))||changes.contractEvidence!==undefined&&changes.contracted===undefined)throw Error('Alteração comercial desconhecida ou incompleta.')
 const allowed=['aguardando-revisao','aprovado-demonstracao','demonstracao-disponibilizada','aguardando-abordagem','contato-realizado','aguardando-resposta','negociacao','venda-concluida','sem-interesse']
 if(changes.status!==undefined){if(!allowed.includes(changes.status))throw Error('Estado comercial inválido.');if(changes.status==='aprovado-demonstracao'&&!(v.current&&v.distHash&&c.review?.decision==='aprovado'&&c.review.run===v.run&&c.review.hash===v.hash&&c.review.distHash===v.distHash))throw Error('Aprovação humana atual necessária.');if(changes.status==='demonstracao-disponibilizada'&&!c.deployment?.verified)throw Error('Demonstração externa não verificada.');if(changes.status==='contato-realizado'&&(c.doNotContact||!c.prospectingAuthorized||!c.prospectingContact||endpointBlocked(root,id,c.prospectingContact.channel,c.prospectingContact.address)))throw Error('Contato comercial sem autorização válida ou bloqueado no CRM.');if(changes.status==='sem-interesse')c.doNotContact=true;c.commercialStatus=changes.status}
 if(changes.portfolioCandidate!==undefined){if(typeof changes.portfolioCandidate!=='boolean')throw Error('Candidatura deve ser booleana.');c.portfolioCandidate=changes.portfolioCandidate}
 if(changes.notes!==undefined){if(typeof changes.notes!=='string'||changes.notes.length>3000)throw Error('Observações inválidas.');c.notes=changes.notes}
 if(changes.prospecting!==undefined){const p=changes.prospecting;if(!p||p.authorized!==true||!['email','whatsapp'].includes(p.channel)||typeof p.address!=='string'||typeof p.source!=='string'||!p.source.trim()||typeof p.basis!=='string'||!p.basis.trim())throw Error('Contato de prospecção exige canal, endereço, origem e autorização explícita da finalidade.');const address=p.channel==='email'?p.address.trim().toLowerCase():p.address.trim().replace(/^https:\/\/wa\.me\//,'');if(c.doNotContact||!(p.channel==='email'?/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address):/^55\d{10,11}$/.test(address))||endpointBlocked(root,id,p.channel,address))throw Error('Contato de prospecção inválido ou bloqueado no CRM.');c.prospectingContact={channel:p.channel,address,source:p.source,basis:p.basis};c.prospectingAuthorized=true}
 if(changes.contracted!==undefined){if(typeof changes.contracted!=='boolean'||changes.contracted&&!(typeof changes.contractEvidence==='string'&&changes.contractEvidence.trim()))throw Error('Venda exige evidência informada pelo operador.');c.contracted=changes.contracted;c.contractEvidence=changes.contracted?changes.contractEvidence:null}
 // Exposure authorization and prospecting contacts are never inferred from these fields.
 c.updatedAt=new Date().toISOString();save(root,db);return c}
export function localPreview(root:string,id:string){
 const db=readOperation(root),{c,v}=selected(root,db,id)
 if(!v.current||v.build!=='PASS'||v.qa!=='PASS')throw Error('Preview exige build e QA atuais aprovados.')
 if(![2,3].includes(v.contactPolicy)&&v.contact!=='unavailable')throw Error('Contato histórico sem política protegida; revisão técnica obrigatória.')
 const run=realpathSync(join(root,'clients',slug(id),'runs',slug(c.selected))),base=realpathSync(join(run,'site/dist'))
 if(!base.startsWith(run+sep))throw Error('Build fora da run.')
 if(v.contactPolicy!==3&&v.contact!=='confirmed'&&files(base).filter(f=>/\.(js|html)$/i.test(f)).some(f=>/https?:\/\/wa\.me\/\d{10,}|api\.whatsapp\.com\/send\?phone=/i.test(readFileSync(f,'utf8'))))throw Error('Contato candidato detectado no build; preview bloqueado.')
 const token=randomBytes(32).toString('hex'),cookie=randomBytes(32).toString('hex')
 const types:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.ico':'image/x-icon'}
 const server=createServer((req,res)=>{
  res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY')
  const address=server.address();if(!address||typeof address==='string'||req.headers.host!==`127.0.0.1:${address.port}`){res.writeHead(403);res.end('Acesso negado');return}
  const u=new URL(req.url??'/','http://127.0.0.1')
  if(req.method==='GET'&&u.pathname==='/access'&&u.searchParams.get('token')===token){res.writeHead(303,{'Set-Cookie':`factory_preview=${cookie}; HttpOnly; SameSite=Strict; Path=/`,'Location':'/'});res.end();return}
  const supplied=(req.headers.cookie??'').split(';').map(x=>x.trim()).find(x=>x.startsWith('factory_preview='))?.slice(16)??''
  if(!/^[0-9a-f]{64}$/.test(supplied)||!timingSafeEqual(Buffer.from(supplied),Buffer.from(cookie))){res.writeHead(403);res.end('Acesso negado');return}
  if(!['GET','HEAD'].includes(req.method??'')){res.writeHead(405);res.end();return}
  let name:string;try{name=decodeURIComponent(u.pathname)}catch{res.writeHead(400);res.end();return}
  const target=resolve(base,'.'+(name==='/'?'/index.html':name)),rel=relative(base,target)
  if(!rel||rel.startsWith('..')||isAbsolute(rel)||!types[extname(target).toLowerCase()]||!existsSync(target)||!statSync(target).isFile()||!realpathSync(target).startsWith(base+'\\')&& !realpathSync(target).startsWith(base+'/')){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type',types[extname(target).toLowerCase()]);res.writeHead(200);res.end(req.method==='HEAD'?undefined:readFileSync(target))
 })
 return {server,token,client:id,run:c.selected,hash:v.hash,reviewCurrent:!!c.review&&c.review.hash===v.hash,localOnly:true}
}
export function prepareDemoPackage(root:string,id:string,authorization:any){
 const db=readOperation(root),{c,v}=selected(root,db,id)
 if(c.doNotContact||crmBlocked(root,id))throw Error('Cliente bloqueado no CRM; pacote não preparado.')
 if(!v.current||!v.distHash||v.build!=='PASS'||v.qa!=='PASS'||c.review?.decision!=='aprovado'||c.review.run!==v.run||c.review.hash!==v.hash||c.review.distHash!==v.distHash)throw Error('Pacote exige revisão humana e build/QA atuais vinculados à versão.')
 if(authorization?.authorizePackage!==true||typeof authorization.approvedBy!=='string'||!authorization.approvedBy.trim()||authorization.privateHostingRequired!==true||authorization.mapPrivacyReviewed!==true)throw Error('Autorização explícita de pacote, responsável, privacidade do mapa e hospedagem privada obrigatórios.')
 if(![2,3].includes(v.contactPolicy))throw Error('Pacote exige política centralizada de contato.')
 const run=realpathSync(join(root,'clients',slug(id),'runs',slug(v.run))),dist=realpathSync(join(run,'site/dist'))
 if(!dist.startsWith(run+sep))throw Error('Build fora da run.')
 const state=data(join(run,'factory.json')),context=data(join(run,'VISUAL-CONTEXT.json')).contacts,src=join(run,'site/src')
 const contact=data(join(src,'whatsapp-contact.json')),sha=(p:string)=>createHash('sha256').update(readFileSync(p)).digest('hex')
 const protectedHash=createHash('sha256').update(['WhatsAppAction.tsx','whatsapp-contact.json'].map(n=>sha(join(src,n))).join('\n')).digest('hex')
 if(protectedHash!==state.contactScaffoldHash||contact.status!==context.verification||contact.url!==(v.contactPolicy===3?context.primary?.url??null:context.verification==='confirmed'?context.primary?.url??null:null))throw Error('Contrato protegido de contato divergente.')
 const items=files(dist),extensions=new Set(['.html','.js','.css','.png','.jpg','.jpeg','.webp','.svg','.woff','.woff2','.ttf','.ico','.txt'])
 if(!items.some(f=>relative(dist,f)==='index.html'))throw Error('Build exige index.html.')
 const index=readFileSync(join(dist,'index.html'),'utf8')
 if(!/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(index)||!/data-product-demo-notice/i.test(index)||!/demonstração não oficial/i.test(index))throw Error('Build exige noindex e aviso de demonstração não oficial.')
 for(const f of items){const ext=extname(f).toLowerCase(),rel=relative(dist,f).replaceAll('\\','/');if(!extensions.has(ext)||ext==='.txt'&&!/^fonts\/[^/]+-OFL\.txt$/i.test(rel))throw Error('Arquivo não permitido no pacote: '+rel)
  if(['.html','.js','.css','.svg','.txt'].includes(ext)){const text=readFileSync(f,'utf8');assertNoSecrets(text,rel);if(v.contactPolicy!==3&&context.verification!=='confirmed'&&/https?:\/\/wa\.me\/\d{10,}/i.test(text))throw Error('Contato candidato ativo detectado no build.')}
 }
 const output=join(root,'clients/_operacao/final04/packages',slug(id),slug(v.run),v.distHash)
 if(existsSync(output))throw Error('Pacote existente preservado.')
 mkdirSync(output,{recursive:true})
 const manifest=[]
 for(const f of items){const rel=relative(dist,f),dest=join(output,rel);mkdirSync(join(dest,'..'),{recursive:true});copyFileSync(f,dest);manifest.push({path:rel.replaceAll('\\','/'),sha256:sha(dest)})}
 if(versions(root,id).find(x=>x.run===v.run)?.distHash!==v.distHash)throw Error('Build alterado durante o empacotamento; pacote preservado para inspeção.')
 const info={client:id,run:v.run,sourceHash:v.hash,distHash:v.distHash,review:c.review,authorization:{approvedBy:authorization.approvedBy,privateHostingRequired:true,mapPrivacyReviewed:true},files:manifest,publication:'blocked',createdAt:new Date().toISOString()}
 writeFileSync(join(output,'..',v.distHash+'-manifest.json'),JSON.stringify(info,null,2)+'\n',{encoding:'utf8',flag:'wx'})
 return {directory:output,manifest:join(output,'..',v.distHash+'-manifest.json'),files:manifest.length,publication:'blocked',externalDeployment:false}
}
