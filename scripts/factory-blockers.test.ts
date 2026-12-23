import {referenceFixture,completeReferenceFixture} from './fixtures/reference-fixture.ts'
﻿import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,cpSync,writeFileSync,readFileSync,symlinkSync,renameSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,relative} from 'node:path'
import {createHash} from 'node:crypto'
import {secretKinds,assertNoSecrets} from './lib/secret-scan.ts'
import {prepareFactory,buildFactory,validateFactory,factoryPrompt,siteHash,files} from './lib/factory.ts'
import {mapConfiguration} from './fixtures/LocationMap.tsx'
import {CONTENT_FILE,CONTENT_CONTRACT,CONTENT_FREE_CONTRACT} from './lib/free-site.ts'
import {exportPreview,exportBatch} from './lib/factory-batch.ts'
import {preview} from 'vite'
import {chromium} from 'playwright'
import {visualMetrics} from './lib/visual-metrics.ts'

assert.equal(mapConfiguration('',true),'insufficient-address');assert.equal(mapConfiguration('Rua Ficticia, 10',false),'insufficient-address');assert.equal(mapConfiguration('Rua Ficticia, 10'),'not-configured');assert.equal(mapConfiguration('Rua Ficticia, 10',true,'https://evil.example/maps'),'invalid-configuration');assert.equal(mapConfiguration('Rua Ficticia, 10',true,'https://www.google.com/maps?q=Rua%20Ficticia%2010&output=embed'),'configured');
const root=process.cwd(),sandbox=mkdtempSync(join(tmpdir(),'factory-blockers-')),directory=join(sandbox,'run')
referenceFixture(sandbox)
mkdirSync(join(sandbox,'public/fonts'),{recursive:true});cpSync('public/fonts',join(sandbox,'public/fonts'),{recursive:true})
prepareFactory(sandbox,directory,{title:'Synthetic advocacia blocker fixture'})
cpSync('scripts/fixtures/art-direction.json',join(directory,'ART-DIRECTION.json'))
// This suite exercises legacy export/security compatibility; the strict new art gate is covered by factory-art.test.ts.
const legacyState=JSON.parse(readFileSync(join(directory,'factory.json'),'utf8'));delete legacyState.pipelineVersion;delete legacyState.commercialMatrixHash;delete legacyState.mapPolicyVersion;delete legacyState.mapScaffoldHash;legacyState.referenceRequired=false;legacyState.artDirectionRequired=false;legacyState.legalReviewRequired=false;legacyState.contentMode='legacy-json';writeFileSync(join(directory,'factory.json'),JSON.stringify(legacyState))
writeFileSync(join(directory,'site/README.md'),readFileSync(join(directory,'site/README.md'),'utf8').replace(CONTENT_FREE_CONTRACT,CONTENT_CONTRACT))
const site=join(directory,'site'),source=join(site,'src')
cpSync('scripts/fixtures/LocationMap.tsx',join(source,'LocationMap.tsx'))
writeFileSync(join(source,'App.tsx'),"import data from './content.json';import LocationMap from './LocationMap';import './styles.css';export default function App(){return <main><h1>{data.title}</h1><LocationMap address={data.address} embedUrl={data.embedUrl} timeoutMs={3000}/></main>}")
writeFileSync(join(source,'styles.css'),'body{margin:0;font-family:Arial}');const content={title:'First editable title',address:'Fictional street, 10',embedUrl:'https://www.google.com/maps?q=Fictional%20street%2C%2010&output=embed'}
writeFileSync(join(site,CONTENT_FILE),JSON.stringify(content));symlinkSync(join(root,'node_modules'),join(site,'node_modules'),'junction')
assert(factoryPrompt(directory).includes(CONTENT_CONTRACT));assert(!factoryPrompt(directory).includes('ou módulo equivalente'));assert(readFileSync(join(site,'README.md'),'utf8').includes(CONTENT_CONTRACT))
writeFileSync(join(site,CONTENT_FILE),'[]');assert.throws(()=>validateFactory(directory),/objeto JSON/);writeFileSync(join(site,CONTENT_FILE),JSON.stringify(content));validateFactory(directory)
renameSync(join(site,CONTENT_FILE),join(site,CONTENT_FILE+'.saved'))
try{writeFileSync(join(source,'content.ts'),'export default {}');assert.throws(()=>validateFactory(directory),/Arquivo ausente: src\/content.json/)}finally{renameSync(join(site,CONTENT_FILE+'.saved'),join(site,CONTENT_FILE))}
const samples=[['aws-access-key-id','AKIA'+'A'.repeat(16)],['aws-access-key-id','ASIA'+'B'.repeat(16)],['aws-secret-access-key','aws_secret_access_key="'+'c'.repeat(40)+'"'],['openai-token','sk-proj-'+'d'.repeat(24)],['github-token','ghp_'+'e'.repeat(24)],['private-key','-----BEGIN PRIVATE KEY-----']]
for(const [kind,value] of samples){assert(secretKinds(value).includes(kind),'Expected credential signature');let message='';try{assertNoSecrets(value,'fixture.txt')}catch(e){message=String(e)}assert(message.includes('valores omitidos'));assert(!message.includes(value),'Diagnostic must redact full credential')}
for(const safe of ['AWS_REGION=sa-east-1','aws_account_id="123456789012"','AKIA','AKIA'+'A'.repeat(15),'AKIA'+'A'.repeat(17),'prefixAKIA'+'A'.repeat(16),'a'.repeat(40),'secret_access_key="<configure locally>"','const publicKey="public-demo-key"'])assert.equal(secretKinds(safe).length,0,'Public/short/nonmatching data must not trigger')
await buildFactory(root,directory)
const sha=(v:string|Buffer)=>createHash('sha256').update(v).digest('hex'),dist=join(site,'dist')
const distHash=()=>sha(files(dist).map(f=>relative(dist,f)+'\0'+sha(readFileSync(f))).join('\n'))
const job=()=>({directory,retries:{},validatedHash:siteHash(directory),review:{decision:'approve',hash:siteHash(directory)},stages:{build:{result:{distHash:distHash()}}}})
// A demo notice is required only on export. Keep scaffold protected by modifying built fixture only.
const index=join(dist,'index.html');writeFileSync(index,readFileSync(index,'utf8').replace('<body>','<body><aside>Demonstração não oficial</aside>'))
for(const [,value] of samples){writeFileSync(join(site,'public/probe.txt'),value);assert.throws(()=>exportPreview(job()),/sensível/)}
writeFileSync(join(site,'public/probe.txt'),'AWS_REGION=sa-east-1')
const delivery=exportPreview(job());writeFileSync(join(delivery.output,'project/src/poison.txt'),samples[0][1]);assert.throws(()=>exportPreview(job()),/sensível/)
const batch=join(sandbox,'cached-batch');mkdirSync(batch);const cachedJob=job();writeFileSync(join(batch,'batch.json'),JSON.stringify({jobs:[{...cachedJob,id:'fixture',stages:{...cachedJob.stages,export:{status:'done',result:delivery}}}]}));await assert.rejects(()=>exportBatch(batch,'fixture'),/sensível/)
writeFileSync(join(delivery.output,'project/src/poison.txt'),'safe')
writeFileSync(join(dist,'built-secret.txt'),samples[1][1]);assert.throws(()=>exportPreview(job()),/sensível/);writeFileSync(join(dist,'built-secret.txt'),'safe')
console.log('blockers: PASS signatures, negative cases, redacted diagnostics, source/build/cached export scan, shared JSON contract')

if(process.argv.includes('--browser')){
 const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
 let server=await preview({root:site,configFile:false,preview:{host:'127.0.0.1',port:0},logLevel:'error'})
 const url=()=>`http://127.0.0.1:${(server.httpServer!.address() as any).port}`
 try{
  const negative=await browser.newPage();await negative.setContent('<p style="font-size:9px;color:#eee;background:white">Broken encod?ng</p><a href="javascript:void(0)">Bad destination</a><button></button>');await negative.evaluate('globalThis.__name = (value) => value');const defects=await negative.evaluate(visualMetrics);assert(defects.smallText.length);assert(defects.contrastIssues.length);assert(defects.invalidLinks.length);assert(defects.inaccessibleControls.length);assert(defects.encodingIssues.length);await negative.close()
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:900}})
   // Real browser with controlled network; successful frame is synthetic, not Google homologation.
   await page.route('https://www.google.com/maps?**',route=>route.fulfill({contentType:'text/html',body:'<body style="background:#b5d9b5"><h1>Synthetic map document</h1></body>'}))
   await page.goto(url());await page.locator('[data-map-state="frame-loaded"]').waitFor();assert(await page.locator('iframe').isVisible());assert(await page.locator('[data-map-fallback] address').isVisible());assert.equal(await page.locator('h1').first().innerText(),content.title)
   await page.close()
   const failed=await browser.newPage({viewport:{width,height:900}});await failed.route('https://www.google.com/maps?**',()=>{});await failed.goto(url(),{waitUntil:'domcontentloaded'});await failed.locator('[data-map-state="fallback"]').waitFor();assert.equal(await failed.locator('iframe').count(),0);assert.equal(await failed.locator('address').innerText(),content.address);assert(new URL((await failed.locator('[data-map-fallback] a').getAttribute('href'))!).searchParams.get('destination')===content.address);assert.equal(await failed.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);await failed.getByRole('button',{name:'Ver mapa aqui'}).click();await failed.locator('[data-map-state="fallback"]').waitFor();await failed.close()
  }
  await server.close();writeFileSync(join(site,CONTENT_FILE),JSON.stringify({...content,title:'Edited through JSON only'}));await buildFactory(root,directory);server=await preview({root:site,configFile:false,preview:{host:'127.0.0.1',port:0},logLevel:'error'});const page=await browser.newPage();await page.route('https://www.google.com/maps?**',r=>r.abort());await page.goto(url(),{waitUntil:'domcontentloaded'});assert.equal(await page.locator('h1').first().innerText(),'Edited through JSON only');await page.close()
  console.log('blockers browser: PASS 1440/390 synthetic frame success, timed-out frame fallback/retry, route/address, JSON edit rendered without React changes')
 }finally{await browser.close();await server.close()}
}


