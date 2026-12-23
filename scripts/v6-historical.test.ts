import assert from 'node:assert/strict'
import {copyFileSync,existsSync,mkdirSync,mkdtempSync,readFileSync,symlinkSync,writeFileSync} from 'node:fs'
import {dirname,join,relative} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import {build,preview} from 'vite'
import {chromium} from 'playwright'
import {files,read} from './lib/factory.ts'
import {inspectProductPage,observeProductSurface} from './lib/commercial-reconciliation.ts'
import {buildCommercialMatrix} from './lib/commercial-plan.ts'
import {businessMapData,resolveProductContact} from './lib/contact-location.ts'
import {inspectBusinessMap} from './lib/map-capture.ts'
import {professionalBrief} from './lib/legal-factory.ts'
import {createContentProposal} from './lib/demo-content.ts'
import {buildBusinessBriefing} from '../src/studio/data/business-briefing.ts'
import {normalizeBusiness} from '../src/studio/data/normalize-business.ts'
import {commercialFixturePlan} from './fixtures/commercial-plan-fixture.ts'

const project=process.cwd(),root=mkdtempSync(join(tmpdir(),'v6-historical-'))
const fixtures=[
 ['gabriella-azul','gabriella-ferreira','demo-v5-20261123-cli'],
 ['gabriella-vinho','gabriella-ferreira','demo-v5-fix03-controlled'],
 ['josue','josue-louzeiro','quality-audit-20261117'],
 ['dna-penal','dna-penal','quality-audit-20261117'],
]
const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
const results=[]
try{
 for(const [id,client,run] of fixtures){
  const started=Date.now(),original=join(project,'clients',client,'runs',run),site=join(root,id)
  const source=join(original,'site'),paths=files(source)
  const sourceHash=()=>createHash('sha256').update(Buffer.concat(paths.map(file=>readFileSync(file)))).digest('hex')
  const before=sourceHash()
  for(const file of paths){const dest=join(site,relative(source,file));mkdirSync(dirname(dest),{recursive:true});copyFileSync(file,dest)}
  symlinkSync(join(project,'node_modules'),join(site,'node_modules'),'junction')
  await build({root:site,configFile:false,base:'./',logLevel:'error'})
  const server=await preview({root:site,configFile:false,preview:{host:'127.0.0.1',port:0},logLevel:'error'})
  const url='http://127.0.0.1:'+(server.httpServer!.address() as {port:number}).port
  try{
   const record=read(join(original,'entrada.json'))
   const brief=buildBusinessBriefing(normalizeBusiness(record)),legal=professionalBrief(brief)
   const proposal=createContentProposal(brief,legal,{version:1,status:'local-test',sources:[],facts:[],conflicts:[],limitations:[]})
   const matrix=buildCommercialMatrix(brief,legal,resolveProductContact(brief,proposal.facts).primary)
   const planPath=join(original,'COMMERCIAL-PLAN.json'),plan=existsSync(planPath)?read(planPath):commercialFixturePlan(matrix)
   const assetsPath=join(original,'VISUAL-ASSETS.json'),photos=existsSync(assetsPath)?read(assetsPath).assets:[]
   const widths=[]
   for(const width of [1440,768,390]){
    const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'})
    await page.route('**/*',route=>route.request().url().startsWith(url)?route.continue():route.abort())
    await page.goto(url,{waitUntil:'networkidle'})
    await page.locator('h1').waitFor()
    await page.locator('img[loading="lazy"]').evaluateAll(images=>images.forEach(img=>img.setAttribute('loading','eager')))
    await page.waitForFunction(()=>[...document.images].every(img=>img.complete),undefined,{timeout:3000})
    const observed=await observeProductSurface(page)
    const product=await inspectProductPage(page,matrix,plan,{photos,minimumImages:3,address:brief.location?.address,proposedTexts:[]})
    const map=await inspectBusinessMap(page,{...businessMapData(brief,record),automatic:true},root,id+'-'+width+'.png',true,600)
    assert.equal(product.status,'failed',id+'/'+width)
    if(id==='gabriella-vinho'){
     assert(observed.calling>0)
     assert.equal(observed.whatsapp,0)
     assert.equal(observed.mapFrames,0)
     assert(map.errors.some(error=>error.includes('automaticamente')))
     assert(observed.regions<6&&observed.images<3&&observed.faq<4)
    }
    widths.push({width,...observed,errors:[...product.errors,...map.errors]})
    await page.close()
   }
   results.push({id,elapsedMs:Date.now()-started,widths})
  }finally{await server.close()}
  assert.equal(sourceHash(),before,id)
 }
}finally{await browser.close()}
writeFileSync(join(root,'historical.json'),JSON.stringify({calls:0,results},null,2))
console.log(JSON.stringify({evidence:join(root,'historical.json'),results:results.map(item=>({
 id:item.id,elapsedMs:item.elapsedMs,observed:item.widths.map(({errors,...details})=>({...details,blockers:errors.length})),
}))},null,2))
