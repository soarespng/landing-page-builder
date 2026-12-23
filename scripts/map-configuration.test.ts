import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,copyFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {configureNativeMap} from './lib/map-configuration.ts'
import {read,siteHash,mapScaffoldHash} from './lib/factory.ts'
const directory=mkdtempSync(join(tmpdir(),'map-config-'));mkdirSync(join(directory,'site/src'),{recursive:true})
const old='https://www.openstreetmap.org/export/embed.html?marker=1,2&bbox=1,2,3,4',url='https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!fixture-native-only',address='Rua de teste, 230, São Paulo'
writeFileSync(join(directory,'briefing.json'),JSON.stringify({location:{address,city:'São Paulo',lat:-23.4,lng:-46.6}}));writeFileSync(join(directory,'entrada.json'),'{}')
writeFileSync(join(directory,'VISUAL-CONTEXT.json'),JSON.stringify({location:{embedUrl:old}}));writeFileSync(join(directory,'factory.json'),JSON.stringify({pipelineVersion:3,visualQualityVersion:4,demoContracts:{},demo:{calls:{creation:{status:'completed'}}}}))
const source=`export const url='${old}'`,css='body{color:#123456}'
writeFileSync(join(directory,'site/src/App.tsx'),source);writeFileSync(join(directory,'site/src/LocationMap.tsx'),'export default function Map(){return null}');writeFileSync(join(directory,'site/src/styles.css'),css)
const before=siteHash(directory)
assert.throws(()=>configureNativeMap(directory,{embedUrl:url,address:'Different',source:'fixture',authorized:true},'wrong'),/correspondente/);assert.equal(siteHash(directory),before)
const receipt=configureNativeMap(directory,{iframeHtml:`<iframe src="${url}" width="600" height="450" loading="lazy"></iframe>`,address,source:'Synthetic explicit operator configuration',authorized:true},'native')
assert.equal(receipt.beforeHash,before);assert.notEqual(receipt.afterHash,before);assert.equal(receipt.modelCalls,0)
assert.equal(read(join(directory,'VISUAL-CONTEXT.json')).location.provider,'google');assert(readFileSync(join(directory,'site/src/App.tsx'),'utf8').includes(url))
assert.equal(readFileSync(join(directory,'configuration-revisions/native/before/site/src/App.tsx'),'utf8'),source);assert.equal(readFileSync(join(directory,'site/src/styles.css'),'utf8'),css)
assert.equal(readFileSync(join(directory,'entrada.json'),'utf8'),'{}');assert.equal(read(join(directory,'factory.json')).qa.status,'stale');assert.equal(Object.keys(read(join(directory,'factory.json')).demo.calls).length,1)
assert(existsSync(join(directory,'configuration-revisions/native/receipt.json')))
const onDemand=mkdtempSync(join(tmpdir(),'map-config-demand-'))
mkdirSync(join(onDemand,'site/src'),{recursive:true})
for(const file of ['briefing.json','entrada.json','VISUAL-CONTEXT.json'])copyFileSync(join(directory,file),join(onDemand,file))
copyFileSync('scripts/fixtures/BusinessMap.tsx',join(onDemand,'site/src/BusinessMap.tsx'))
const data=join(onDemand,'site/src/business-location.json')
const initial=JSON.stringify({address})
writeFileSync(data,initial)
const manifest=join(onDemand,'factory.json')
writeFileSync(manifest,JSON.stringify({pipelineVersion:3,visualQualityVersion:4,mapPolicyVersion:1,mapScaffoldHash:mapScaffoldHash(onDemand),demoContracts:{}}))
const integration={embedUrl:url,address,source:'fixture',authorized:true}
writeFileSync(data,JSON.stringify({address:'Alteração manual'}))
assert.throws(()=>configureNativeMap(onDemand,integration,'tampered'),/protegido alterado/)
writeFileSync(data,initial)
assert.throws(()=>configureNativeMap(onDemand,{...integration,embedUrl:url+'&key=example'},'key'),/válido/)
configureNativeMap(onDemand,integration,'official')
assert.equal(read(data).googleMapsEmbedUrl,url)
assert.equal(read(manifest).mapScaffoldHash,mapScaffoldHash(onDemand))
assert.equal(read(join(onDemand,'VISUAL-CONTEXT.json')).location.previewMode,'automatic')
assert.equal(readFileSync(join(onDemand,'configuration-revisions/official/before/site/src/business-location.json'),'utf8'),initial)
console.log('map-configuration: PASS explicit iframe/URL revision, exact address validation, before snapshot, only map capability/literal changed, source/CSS/model ledger preserved, previous QA invalidated, no paid call or publication.')
