import assert from 'node:assert/strict'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {auditLiteBatch} from './lib/factory-batch-audit.ts'
import {expandZip} from './fixtures/acceptance-zip.ts'

const root=mkdtempSync(join(tmpdir(),'audit-fixture-'))
const id='audit-fixture',central=join(root,'clients','_batches',id)
mkdirSync(central,{recursive:true})
const write=(path:string,value:unknown)=>writeFileSync(path,JSON.stringify(value))
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64')
const jobs=[
 {client:'primeiro',name:'Advocacia </script><script>alert(1)</script>',status:'awaiting-human-review',generated:true,build:'PASS',qa:'PASS',tokens:15000},
 {client:'recuperado',name:'=Exemplo recuperado',status:'awaiting-human-review',generated:true,build:'PASS',qa:'FAIL',tokens:30000},
 {client:'reprovado',name:'Exemplo reprovado',status:'qa-failed',generated:true,build:'PASS',qa:'FAIL',tokens:55000},
 {client:'parcial',name:'Exemplo parcial',status:'running',generated:true,build:'PASS',qa:null,tokens:null},
 {client:'falha',name:'Falha de geração',status:'generation-failed',generated:false,build:null,qa:null,tokens:2000},
 {client:'pendente',name:'Pendente',status:'pending',generated:false,build:null,qa:null,tokens:null},
].map(job=>({...job,attempted:job.status!=='pending',generationMs:job.generated?30000:null,directory:`clients/${job.client}/runs/${id}`,
 failures:job.client==='falha'?[{stage:'generation',message:'Timeout da fixture'}]:[]}))
write(join(central,'batch-manifest.json'),{id,model:'modelo-solicitado',jobs})
for(const job of jobs.slice(0,4)){
 const run=join(root,job.directory),qa=join(run,'qa','lite-initial')
 mkdirSync(qa,{recursive:true})
 write(join(run,'entrada.json'),{categoryName:job.client==='reprovado'?'Família':'Trabalhista'})
 const report=job.client==='parcial'?undefined:job.client==='recuperado'?'qa/lite-recovery-1/report.json':'qa/lite-initial/report.json'
 write(join(run,'factory.json'),{generation:{model:'modelo-fixture'},qa:{report}})
 if(job.client!=='parcial')write(join(qa,'report.json'),{result:job.client==='primeiro'?'PASS':'FAIL',productFindings:job.client==='primeiro'?[]:[{problem:'Finding da fixture'}]})
 const dest=job.client==='recuperado'?join(run,'qa/lite-recovery-1'):qa
 if(dest!==qa){mkdirSync(dest);write(join(dest,'report.json'),{result:'PASS'})}
 for(const name of ['1440-full.png','1440-opening.png','768-full.png','390-full.png','390-opening.png'])
  if(job.client!=='parcial'||name==='390-opening.png')writeFileSync(join(dest,name),png)
}
writeFileSync(join(central,'batch-events.jsonl'),'fixture')
const original=join(root,jobs[0].directory,'qa/lite-initial/1440-opening.png')
const result=await auditLiteBatch(root,id,true)
assert.deepEqual(result.metrics.tokens,{total:null,mean:null,median:null})
assert.equal(result.metrics.initialPassed,1)
assert.equal(result.metrics.initialObserved,3)
assert.equal(result.metrics.qaFailed,1)
assert.equal(result.thumbnailNotice,null)
assert(existsSync(join(central,'screenshots/01-primeiro/desktop-hero-thumb.jpg')))
assert(!existsSync(join(central,'screenshots/01-primeiro/desktop-hero.png')))
const operational=JSON.parse(readFileSync(join(central,'reports/01-primeiro.json'),'utf8'))
assert.match(operational.screens['desktop-hero'].image,/^\.\.\/\.\.\/primeiro\/runs\//)
assert.deepEqual(readFileSync(join(central,operational.screens['desktop-hero'].image)),png)
const recovered=JSON.parse(readFileSync(join(central,'reports/02-recuperado.json'),'utf8'))
assert.equal(recovered.initialQA,'FAIL')
assert.equal(recovered.qa,'PASS')
assert.equal(recovered.qaAttempt,'lite-recovery-1')
assert.equal(JSON.parse(readFileSync(join(central,'reports/04-parcial.json'),'utf8')).findings,null)
assert.match(readFileSync(result.csv,'utf8'),/'=Exemplo recuperado/)
assert.deepEqual(readFileSync(original),png)
const previousGallery=readFileSync(result.gallery)
await auditLiteBatch(root,id)
const backups=readdirSync(join(central,'audit-snapshots'))
assert.equal(backups.length,1)
assert.deepEqual(readFileSync(join(central,'audit-snapshots',backups[0],'gallery.html')),previousGallery)
assert(!existsSync(join(central,'audit-snapshots',backups[0],'screenshots/01-primeiro/desktop-hero.png')))
assert.equal(JSON.parse(readFileSync(join(central,'reports/05-falha.json'),'utf8')).reason,'Timeout da fixture')
const portable=join(root,'portable')
expandZip(result.zip!,portable)
assert(existsSync(join(portable,'gallery.html')))
assert(!existsSync(join(portable,'batch-events.jsonl')))
assert(!existsSync(join(portable,'batch-manifest.json')))
assert(!existsSync(join(portable,'clients')))
assert.deepEqual(readFileSync(join(portable,'screenshots/01-primeiro/desktop-hero.png')),png)
assert.match(JSON.parse(readFileSync(join(portable,'reports/01-primeiro.json'),'utf8')).screens['desktop-hero'].image,/^screenshots\//)

const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true})
 const errors:string[]=[],external:string[]=[]
 page.on('pageerror',error=>errors.push(error.message))
 page.on('request',request=>{if(/^https?:/.test(request.url()))external.push(request.url())})
 await page.goto(pathToFileURL(join(central,'gallery.html')).href)
 assert.equal(await page.locator('article.card').count(),6)
 await page.getByRole('button',{name:'Páginas completas'}).click()
 assert.match(await page.locator('.media a').first().getAttribute('href')??'',/^\.\.\/\.\.\/primeiro\/runs\//)
 assert.equal(await page.locator('.media img').first().evaluate(async(image:HTMLImageElement)=>{image.loading='eager';await image.decode();return image.complete&&image.naturalWidth>0}),true)
 await page.goto(pathToFileURL(join(portable,'gallery.html')).href)
 assert.equal(await page.locator('article.card').count(),6)
 await page.selectOption('#status','FAIL')
 assert.equal(await page.locator('article.card').count(),1)
 assert.match(await page.locator('article.card').innerText(),/Finding da fixture/)
 await page.selectOption('#category','Família')
 await page.selectOption('#tokens','over')
 assert.equal(await page.locator('article.card').count(),1)
 await page.getByRole('button',{name:'Páginas completas'}).click()
 assert.match(await page.locator('.media a').getAttribute('href')??'',/^screenshots\/03-reprovado\/desktop-full.png$/)
 await page.getByRole('button',{name:'Mobile',exact:true}).click()
 assert.match(await page.locator('.media a').getAttribute('href')??'',/mobile-full.png$/)
 await page.getByText('Avaliação manual',{exact:true}).click()
 await page.getByLabel('Hero',{exact:true}).fill('9')
 await page.getByLabel('Observações').fill('Nota portátil')
 await page.reload()
 await page.selectOption('#status','FAIL')
 await page.getByText('Avaliação manual',{exact:true}).click()
 assert.equal(await page.getByLabel('Hero',{exact:true}).inputValue(),'9')
 const downloaded=page.waitForEvent('download')
 await page.getByRole('button',{name:'Exportar notas JSON'}).click()
 const download=await downloaded
 const exported=JSON.parse(readFileSync((await download.path())!,'utf8'))
 assert.equal(exported.notes['03-reprovado'].scores.Hero,9)
 assert.equal(exported.notes['03-reprovado'].observations,'Nota portátil')
 await page.setViewportSize({width:390,height:844})
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
 assert.deepEqual(errors,[])
 assert.deepEqual(external,[])
}finally{await browser.close()}
write(join(central,'batch-manifest.json'),{id,jobs:jobs.slice(0,2)})
const complete=await auditLiteBatch(root,id)
assert.deepEqual(complete.metrics.tokens,{total:45000,mean:22500,median:22500})
assert.equal(complete.metrics.qaFailed,0)
console.log('factory-batch-audit: PASS QA history, missing artifacts, thumbnails, filters, notes, rebuild and offline ZIP')
