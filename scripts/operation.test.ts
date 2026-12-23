import {strict as assert} from 'node:assert'
import {existsSync,mkdtempSync,mkdirSync,readFileSync,unlinkSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve,sep} from 'node:path'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright'
import {spawnSync} from 'node:child_process'
import {siteHash} from './lib/factory.ts'
import {checks,initializeOperation,localPreview,prepareDemoPackage,readOperation,recordReview,selectVersion,setCommercial,versions} from './lib/operation.ts'
import {creativeMemoryRoot} from './lib/creative-memory.ts'
const temp=resolve(tmpdir()),root=mkdtempSync(join(temp,'factory-operation-'));assert(root.startsWith(temp+sep))
const old=process.env.FACTORY_CREATIVE_HISTORY
try{
 const central=join(root,'clients/_batches/lite-overnight-20261202-01');mkdirSync(central,{recursive:true})
 const jobs=['cliente-a','cliente-b'].map(client=>({client,name:client}));writeFileSync(join(central,'batch-manifest.json'),JSON.stringify({jobs}),'utf8')
 for(const client of ['cliente-a','cliente-b'])for(const run of client==='cliente-a'?['lite-overnight-20261202-01','creative-diversity-20261209-01']:['lite-overnight-20261202-01']){
  const d=join(root,'clients',client,'runs',run);mkdirSync(join(d,'site/src'),{recursive:true});mkdirSync(join(d,'site/dist/assets'),{recursive:true});mkdirSync(join(d,'site/dist/fonts'),{recursive:true})
  writeFileSync(join(d,'site/src/App.tsx'),'<h1>Fixture</h1>','utf8');writeFileSync(join(d,'site/dist/index.html'),'<meta name="robots" content="noindex"><h1 data-product-demo-notice>Demonstração não oficial</h1>','utf8');writeFileSync(join(d,'site/dist/assets/app.css'),'body{}','utf8')
  writeFileSync(join(d,'site/dist/fonts/Manrope-OFL.txt'),'Fixture licence','utf8')
  writeFileSync(join(d,'site/src/WhatsAppAction.tsx'),'export default null','utf8');writeFileSync(join(d,'site/src/whatsapp-contact.json'),JSON.stringify({status:'candidate',url:null}),'utf8')
  writeFileSync(join(d,'VISUAL-CONTEXT.json'),JSON.stringify({contacts:{verification:'candidate'}}),'utf8')
  const sha=(p:string)=>createHash('sha256').update(readFileSync(p)).digest('hex'),contactScaffoldHash=createHash('sha256').update(['WhatsAppAction.tsx','whatsapp-contact.json'].map(n=>sha(join(d,'site/src',n))).join('\n')).digest('hex')
  const hash=siteHash(d);mkdirSync(join(d,'qa/test'),{recursive:true});writeFileSync(join(d,'qa/test/report.json'),JSON.stringify({result:'PASS',hash}),'utf8')
  writeFileSync(join(d,'factory.json'),JSON.stringify({build:{result:'PASS',hash},qa:{status:'PASS',hash,report:'qa/test/report.json'},contactPolicyVersion:2,contactScaffoldHash}),'utf8')
 }
 delete process.env.FACTORY_CREATIVE_HISTORY;assert.equal(creativeMemoryRoot(root),join(root,'clients/_creative-history/final03b'))
 process.env.FACTORY_CREATIVE_HISTORY='off';assert.equal(creativeMemoryRoot(root),undefined)
 initializeOperation(root);assert.equal(versions(root,'cliente-a').length,2)
 assert.throws(()=>prepareDemoPackage(root,'cliente-a',{}),/revisão humana/)
 assert.throws(()=>setCommercial(root,'cliente-a',{status:'aprovado-demonstracao'}),/Aprovação humana/)
 assert.throws(()=>recordReview(root,'cliente-a',{decision:'aprovado',reviewer:'humano',observations:'',checks:{}}),/todos os itens/)
 recordReview(root,'cliente-a',{decision:'aprovado',reviewer:'humano',observations:'fixture',checks:Object.fromEntries(checks.map(k=>[k,true]))})
 setCommercial(root,'cliente-a',{status:'aprovado-demonstracao',portfolioCandidate:true})
 assert.throws(()=>prepareDemoPackage(root,'cliente-a',{}),/Autorização explícita/)
 const pkg=prepareDemoPackage(root,'cliente-a',{authorizePackage:true,approvedBy:'operador',privateHostingRequired:true,mapPrivacyReviewed:true})
 assert.equal(pkg.publication,'blocked');assert.equal(pkg.files,3);assert.equal(existsSync(join(pkg.directory,'factory.json')),false);assert(existsSync(join(pkg.directory,'fonts/Manrope-OFL.txt')))
 const crm=join(root,'clients/_operacao/commercial/crm.json');mkdirSync(join(root,'clients/_operacao/commercial'),{recursive:true});writeFileSync(crm,JSON.stringify({leads:{'cliente-a':{optOut:true}}}),'utf8')
 assert.throws(()=>prepareDemoPackage(root,'cliente-a',{authorizePackage:true,approvedBy:'operador',privateHostingRequired:true,mapPrivacyReviewed:true}),/bloqueado no CRM/)
 assert.throws(()=>setCommercial(root,'cliente-a',{prospecting:{authorized:true,channel:'email',address:'fixture@example.test',source:'fixture',basis:'fixture'}}),/bloqueado/);unlinkSync(crm)
 assert.equal(readOperation(root).clients['cliente-a'].publicExposureAuthorized,false)
 assert.throws(()=>setCommercial(root,'cliente-a',{publicExposureAuthorized:true}),/desconhecida/)
 assert.throws(()=>setCommercial(root,'cliente-a',{status:'demonstracao-disponibilizada'}),/não verificada/)
 const deploy=spawnSync(process.execPath,['--import','tsx','scripts/factory-operation.ts','deploy'],{cwd:process.cwd(),encoding:'utf8',windowsHide:true})
 assert.notEqual(deploy.status,0);assert.match(deploy.stderr,/Deploy externo bloqueado/)
 assert.throws(()=>setCommercial(root,'cliente-a',{status:'contato-realizado'}),/autorização/)
 const p=localPreview(root,'cliente-a');await new Promise<void>(done=>p.server.listen(0,'127.0.0.1',done));const port=(p.server.address() as any).port,base=`http://127.0.0.1:${port}`
 try{
  assert.equal((await fetch(base+'/')).status,403)
  const auth=await fetch(base+'/access?token='+p.token,{redirect:'manual'});assert.equal(auth.status,303);const cookie=auth.headers.get('set-cookie')!.split(';')[0]
  const page=await fetch(base+'/',{headers:{cookie}});assert.equal(page.status,200);assert.match(await page.text(),/Demonstração não oficial/);assert.match(page.headers.get('x-robots-tag')??'',/noindex/)
  assert.equal((await fetch(base+'/assets/app.css',{headers:{cookie}})).status,200)
  assert.equal((await fetch(base+'/factory.json',{headers:{cookie}})).status,404)
  assert.equal((await fetch(base+'/',{method:'POST',headers:{cookie}})).status,405)
  const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
  try{const view=await browser.newPage({viewport:{width:390,height:844}}),errors:string[]=[];view.on('pageerror',e=>errors.push(e.message));await view.goto(base+'/access?token='+p.token);assert.match(await view.locator('h1').innerText(),/Demonstração não oficial/);assert.equal(await view.evaluate(()=>document.documentElement.scrollWidth),390);assert.deepEqual(errors,[])}finally{await browser.close()}
 }finally{await new Promise<void>((done,reject)=>p.server.close(error=>error?reject(error):done()))}
 const bad=join(root,'clients/cliente-a/runs/creative-diversity-20261209-01/site/dist/assets/private.json')
 writeFileSync(bad,'{"private":true}','utf8')
 assert.throws(()=>setCommercial(root,'cliente-a',{status:'aprovado-demonstracao'}),/Aprovação humana/)
 recordReview(root,'cliente-a',{decision:'aprovado',reviewer:'humano',observations:'fixture',checks:Object.fromEntries(checks.map(k=>[k,true]))})
 assert.throws(()=>prepareDemoPackage(root,'cliente-a',{authorizePackage:true,approvedBy:'operador',privateHostingRequired:true,mapPrivacyReviewed:true}),/não permitido/)
 selectVersion(root,'cliente-a','lite-overnight-20261202-01');assert.equal(readOperation(root).clients['cliente-a'].review,null)
 assert.equal(readOperation(root).clients['cliente-b'].selected,'lite-overnight-20261202-01')
 assert.throws(()=>setCommercial(root,'cliente-a',{status:'aprovado-demonstracao'}),/Aprovação humana/)
 selectVersion(root,'cliente-a','creative-diversity-20261209-01');assert.equal(readOperation(root).clients['cliente-a'].review.decision,'aprovado')
 console.log('operation: PASS local access, isolation, selected version, review, portfolio separation, state and disable')
}finally{if(old===undefined)delete process.env.FACTORY_CREATIVE_HISTORY;else process.env.FACTORY_CREATIVE_HISTORY=old;rmSync(root,{recursive:true,force:true})}
