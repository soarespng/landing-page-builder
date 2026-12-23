import {copyFileSync,existsSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {checks,initializeOperation,localPreview,prepareDemoPackage,readOperation,recordReview,selectVersion,setCommercial,versions} from './lib/operation.ts'
import {centralStatus,initializeCentral,setPublicSlug} from './lib/central-manifest.ts'
import {buildCentralArtifact} from './lib/central-deployment.ts'
import {exportIndependentProject} from './lib/project-export.ts'
const [command,...args]=process.argv.slice(2),o:Record<string,string>={}
for(let i=0;i<args.length;i+=2){if(!args[i]?.startsWith('--')||!args[i+1]||args[i+1].startsWith('--'))throw Error('Use --opção valor.');o[args[i].slice(2)]=args[i+1]}
for(const key of Object.keys(o))if(!['client','run','file','slug','dest'].includes(key))throw Error('Opção desconhecida: '+key)
const root=process.cwd(),read=(p:string)=>JSON.parse(readFileSync(resolve(p),'utf8').replace(/^\uFEFF/,''))
let result:any
if(command==='init')result=initializeOperation(root)
else if(command==='list')result=Object.values(readOperation(root).clients).map((c:any)=>({...c,selectedTechnical:versions(root,c.id).find(v=>v.run===c.selected)??null}))
else if(command==='versions')result=versions(root,o.client)
else if(command==='select')result=selectVersion(root,o.client,o.run)
else if(command==='review')result=recordReview(root,o.client,read(o.file))
else if(command==='update')result=setCommercial(root,o.client,read(o.file))
else if(command==='prepare')result=prepareDemoPackage(root,o.client,read(o.file))
else if(command==='central-init')result=initializeCentral(root)
else if(command==='central-status')result=centralStatus(root)
else if(command==='slug-set')result=setPublicSlug(root,o.client,o.slug)
else if(command==='central-mount'){const plan=read(o.file);if(!Array.isArray(plan?.entries))throw Error('Plano central exige entries[].');result=buildCentralArtifact(root,o.dest,plan.entries)}
else if(command==='export')result=exportIndependentProject(root,o.client,o.run,o.dest)
else if(command==='checklist')result={decision:'aguardando',reviewer:'',observations:'',checks:Object.fromEntries(checks.map(k=>[k,false]))}
else if(command==='gallery'){
 const db=readOperation(root),escape=(s:any)=>String(s??'').replace(/[&<>"']/g,(c:string)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'} as Record<string,string>)[c])
 const blocks=Object.values(db.clients).map((c:any)=>{
  const vv=versions(root,c.id),rows=vv.map(v=>{
   const qa=v.report?.replace(/report\.json$/,'')??'',base=`../../${c.id}/runs/${v.run}/`,capture=(w:string)=>qa&&existsSync(join(root,'clients',c.id,'runs',v.run,qa,`${w}-opening.png`))?`<a href="${escape(base+qa+w+'-full.png')}"><img loading="lazy" src="${escape(base+qa+w+'-opening.png')}" alt="Captura ${w}px"></a>`:''
   const record=c.reviews?.[v.run]??(c.review?.run===v.run?c.review:null)
   const review=record?(record.hash===v.hash&&record.distHash===v.distHash?record.decision:'desatualizada'):'aguardando'
   return `<article><h3>${escape(v.run)}${v.run===c.selected?' — selecionada':''}${v.official?' — oficial':''}</h3><p>Build: ${escape(v.build)} · QA: ${escape(v.qa)} · atual: ${v.current?'sim':'não'} · contato: ${escape(v.contact)} · revisão: ${escape(review)}</p><div class="images">${capture('1440')}${capture('390')}</div></article>`
  }).join('')
  return `<section><h2>${escape(c.name)}</h2><p>Segmento informado: ${escape(c.segment??'indisponível')} · prioridade: ${escape(c.priority??'—')} · comercial: ${escape(c.commercialStatus)} · portfólio candidato: ${c.portfolioCandidate?'sim':'não'} · exposição pública: ${c.publicExposureAuthorized?'autorizada':'não autorizada'} · demonstração: ${escape(c.deployment?.url??'não disponibilizada')}</p>${rows}</section>`
 }).join('')
 const html=`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Factory — operação privada</title><style>body{font:15px system-ui;background:#f2f3ef;color:#233;max-width:1400px;margin:auto;padding:2rem}section{background:white;padding:1.3rem;margin:1rem 0}article{border-top:1px solid #ddd;padding:.5rem}.images{display:flex;gap:1rem}.images img{width:100%;max-width:450px;max-height:300px;object-fit:cover;object-position:top}.images a:nth-child(2){max-width:160px}p{overflow-wrap:anywhere}</style><h1>Operação comercial privada</h1><p>QA não é aprovação humana. Publicação e contato permanecem sujeitos à autorização. Esta galeria contém dados privados.</p>${blocks}</html>`
 const dest=join(root,'clients/_operacao/final04/gallery.html')
 if(existsSync(dest)&&readFileSync(dest,'utf8')!==html){const old=join(root,'clients/_operacao/final04/gallery-before-'+Date.now()+'.html');copyFileSync(dest,old,1)}
 writeFileSync(dest,html,'utf8');result={gallery:dest}
}else if(command==='preview'){
 const p=localPreview(root,o.client);p.server.listen(0,'127.0.0.1',()=>{const port=(p.server.address() as any).port;console.log(JSON.stringify({url:`http://127.0.0.1:${port}/access?token=${p.token}`,client:p.client,run:p.run,scope:'somente computador local; não é deploy externo',publication:'blocked'}))})
}else if(command==='deploy')throw Error('Deploy externo bloqueado neste comando: a publicação deve ser feita pelo operador com a CLI Vercel, após revisão da versão final, autorização de exposição e verificação da elegibilidade do plano.')
else throw Error('Comandos: init | list | versions | select | checklist | review | update | gallery | preview | prepare | central-init | central-status | slug-set | central-mount | export | deploy.')
if(result!==undefined)console.log(JSON.stringify(result,null,2))
