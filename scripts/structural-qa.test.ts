import {recordVisualHistory,visualHistory} from './lib/visual-references.ts'
﻿import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {buildBusinessBriefing} from '../src/studio/data/business-briefing.ts'
import {normalizeBusiness} from '../src/studio/data/normalize-business.ts'
import {professionalBrief} from './lib/legal-factory.ts'
import {buildCommercialMatrix,commercialDigest,COMMERCIAL_MATRIX,COMMERCIAL_PLAN,requireCommercialCoverage,validateCommercialPlan} from './lib/commercial-plan.ts'
import {reconcileCommercialCoverage} from './lib/commercial-reconciliation.ts'
import {compositionHints,measureComposition,type RegionHint} from './lib/visual-composition.ts'
import {assessStructuralRefinement,compareRefinementCoverage,compareStructuralReports,saveStructuralBaseline,structuralWidths} from './lib/structural-evidence.ts'
import {structuralPeerReview} from './lib/structural-peer-review.ts'
import {commercialCopy as c,commercialFixturePlan} from './fixtures/commercial-plan-fixture.ts'

const brief=buildBusinessBriefing(normalizeBusiness({title:c.brand,placeId:'structure-fixture',emails:['fixture@example.invalid']}))
const matrix=buildCommercialMatrix(brief,professionalBrief(brief))
const plan=commercialFixturePlan(matrix)
const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
const page=await browser.newPage({viewport:{width:1440,height:1000}})
const root=mkdtempSync(join(tmpdir(),'structure-qa-'))
const html=({color='white',columns=2,mobile=1,nav=false,footer=false,order=false,grouped=false,removed=false,padding=12}={})=>{
 const middle=`<section id="middle"><p>${removed?'Outro conteúdo.':c.attendance}</p><div class="cards"><article>Documento</article><article>Informação</article><article>Organização</article></div></section>`
 const email='<a href="mailto:fixture@example.invalid">'
 const contact=`<section id="contact"><h2>${c.contact}</h2>${email}Contato por e-mail</a>${grouped?'<p>'+c.attendance+'</p>':''}</section>`
 const opening=`<section id="opening"><h1>${c.offer}</h1><p>${c.audience}</p><p>${c.need}</p>${email}${c.next}</a></section>`
 return `<!doctype html><style>body{background:${color};margin:0;color:#222}section{padding:${padding}px}.cards{display:grid;gap:8px;grid-template-columns:repeat(${columns},1fr)}nav{display:flex;gap:16px}footer{display:${footer?'grid':'flex'};grid-template-columns:1fr 1fr;gap:8px}@media(max-width:600px){.cards{grid-template-columns:repeat(${mobile},1fr)}}</style>
 <header><strong>${c.brand}</strong><nav><a href="#opening">Início</a> ${grouped?'':'<a href="#middle">Preparação</a>'}${nav?'<a href="#contact">Contato</a>':''}</nav></header>
 <main>${opening}${order?contact+(grouped?'':middle):(grouped?'':middle)+contact}</main>
 <footer><strong>${c.brand}</strong><p>${c.closing}</p></footer>`
}
async function collect(hash:string,markup:string,hints:RegionHint[],checkPlan?:typeof plan){
 const views=[]
 for(const width of structuralWidths){
  await page.setViewportSize({width,height:1000})
  await page.setContent(markup)
  await page.evaluate('globalThis.__name = (value) => value')
  const composition=await page.evaluate(measureComposition,hints)
  const commercial=checkPlan?await reconcileCommercialCoverage(page,matrix,validateCommercialPlan(matrix,checkPlan)):undefined
  views.push({width,composition,interactions:[],commercial})
 }
 return {hash,views}
}

try{
 const hints=compositionHints(plan)
 const base=await collect('a',html(),hints,plan)
 const same=await collect('color',html({color:'#fab'}),hints)
 const appearanceOnly=compareStructuralReports(base,same)
 assert.equal(appearanceOnly.score,100)
 assert(appearanceOnly.viewports.some(view=>view.status==='measured'&&view.equivalentRegions.some(region=>region.appearance?.surfacesChanged)))
 const repeated=compareStructuralReports(base,same)
 assert.equal(repeated.score,100)
 assert.deepEqual(repeated.suspiciousSimilarities,[1440,768,390])
 assert.equal(repeated.automaticRejection,false)
 const different=compareStructuralReports(base,await collect('order',html({order:true}),hints))
 assert(different.score!<100)
 assert(different.viewports.some(view=>view.status==='measured'&&view.components.sequence<1))
 const sameCommercialRole=hints.map(hint=>['middle','contact'].includes(hint.id)?{...hint,roles:['value']}:hint)
 const marked=(markup:string)=>markup.replace('id="middle"','id="middle" data-product-region="abordagem"')
  .replace('id="contact"','id="contact" data-product-region="necessidades"')
 const productOrder=compareStructuralReports(await collect('product-a',marked(html()),sameCommercialRole),
  await collect('product-b',marked(html({order:true})),sameCommercialRole))
 assert(productOrder.viewports.every(view=>view.status==='measured'&&view.components.sequence<1))
 const navigation=compareStructuralReports(base,await collect('navbar',html({nav:true}),hints))
 assert(navigation.viewports.some(view=>view.status==='measured'&&view.components.navbar<1))
 const footer=compareStructuralReports(base,await collect('footer',html({footer:true}),hints))
 assert(footer.viewports.some(view=>view.status==='measured'&&view.components.footer<1))
 const columns=compareStructuralReports(base,await collect('columns',html({columns:3}),hints))
 assert(columns.viewports.some(view=>view.status==='measured'&&view.equivalentRegions.some(region=>region.left==='middle'&&region.layoutChanged)))
 const mobile=compareStructuralReports(base,await collect('mobile',html({mobile:2}),hints))
 assert.equal(mobile.viewports.find(view=>view.width===1440)?.score,100)
 assert(mobile.viewports.find(view=>view.width===390)!.score!<100)
 const removed=await collect('lost',html({removed:true}),hints,plan)
 assert.equal(compareRefinementCoverage(base,removed).status,'failed')
 assert(compareRefinementCoverage(base,removed).viewports.every(view=>view.lost.includes('attendance')))
 const groupedPlan=structuredClone(plan)
 groupedPlan.regions=groupedPlan.regions.filter(region=>region.id!=='middle')
 groupedPlan.regions.find(region=>region.id==='contact')!.secondary.push('attendance')
 groupedPlan.coverage.find(item=>item.role==='attendance')!.region='contact'
 groupedPlan.navbar.destinations=groupedPlan.navbar.destinations.filter(item=>item.region!=='middle')
 const grouped=await collect('grouped',html({grouped:true}),compositionHints(groupedPlan),groupedPlan)
 const merged=compareRefinementCoverage(base,grouped)
 assert.equal(merged.status,'preserved')
 assert(merged.viewports.every(view=>view.grouped.some(group=>group.region==='contact'&&group.from.includes('middle'))))
 assert.equal(compareRefinementCoverage(base,await collect('spacing',html({padding:18}),hints,plan)).status,'preserved')
 const incomplete=compareStructuralReports(base,{...same,views:same.views.slice(0,2)})
 assert.equal(incomplete.status,'unknown')
 assert.equal(incomplete.score,null)
 assert.deepEqual(incomplete.coverage.measured,[1440,768])
 const missing=compareStructuralReports(base,await collect('missing',html(),[...hints,{selector:'#missing',roles:['closing'],id:'missing'}]))
 assert.equal(missing.score,null)
 assert(missing.viewports.every(view=>view.status==='unknown'&&view.unavailable.includes('missing')))

 // The same snapshots used by QA are preserved and bound to the plan and run version.
 const run=join(root,'clients','first','runs','one'),report='qa/initial/report.json'
 mkdirSync(join(run,'qa/initial'),{recursive:true});mkdirSync(join(run,'refinements/1'),{recursive:true})
 writeFileSync(join(run,report),JSON.stringify({...base,result:'PASS'}))
 const structuralBaseline=saveStructuralBaseline(run,1,report,'a')
 const refinement={attempts:1,beforeHash:'a',structuralBaseline}
 const regression=assessStructuralRefinement(run,refinement,removed)!
 assert.equal(regression.commercial.status,'failed')
 assert.equal(regression.comparison.evidence.beforeHash,'a')
 const other=join(root,'clients','second','runs','one'),index=join(root,'clients','_visual-history')
 mkdirSync(join(other,'qa/initial'),{recursive:true});mkdirSync(index)
 const peerHash='f'.repeat(64)
 writeFileSync(join(index,peerHash+'.json'),JSON.stringify({hash:peerHash,run:other,at:'2026-11-18'}))
 writeFileSync(join(other,'factory.json'),JSON.stringify({qa:{status:'PASS',hash:peerHash,report}}))
 writeFileSync(join(other,report),JSON.stringify({...same,hash:peerHash,result:'PASS',captures:[]}))
 assert.equal(structuralPeerReview(root,run,base).peers[0].comparison.score,100)

 const litePeer=join(root,'clients','third','runs','one')
 const liteHash='c'.repeat(64)
 mkdirSync(join(litePeer,'qa/initial'),{recursive:true})
 const state={mode:'factory-lite',referenceRequired:true,qa:{status:'SIMULATED',hash:liteHash,report}}
 writeFileSync(join(litePeer,'factory.json'),JSON.stringify(state))
 writeFileSync(join(litePeer,report),JSON.stringify({...same,hash:liteHash,result:'PASS'}))
 recordVisualHistory(root,litePeer,liteHash)
 assert(!visualHistory(root).some(row=>row.hash===liteHash))
 state.qa.status='PASS'
 writeFileSync(join(litePeer,'factory.json'),JSON.stringify(state))
 recordVisualHistory(root,litePeer,liteHash)
 assert(visualHistory(root).some(row=>row.hash===liteHash))
 assert.equal(structuralPeerReview(root,run,base).peers.length,2)

 const matrixBytes=JSON.stringify(matrix),matrixHash=commercialDigest(matrixBytes)
 writeFileSync(join(run,COMMERCIAL_MATRIX),matrixBytes);writeFileSync(join(run,COMMERCIAL_PLAN),JSON.stringify(plan))
 writeFileSync(join(run,'factory.json'),JSON.stringify({commercialMatrixHash:matrixHash,qa:{report},refinement}))
 function record(hash:string,structuralRefinement:unknown){
  writeFileSync(join(run,report),JSON.stringify({hash,result:'PASS',commercial:{status:'passed',matrixHash},structuralRefinement,
    views:structuralWidths.map(width=>({width,commercial:{status:'passed'}}))}))
 }
 record('lost',regression)
 assert.throws(()=>requireCommercialCoverage(run,'lost'),/Cobertura comercial/)
 const retained=assessStructuralRefinement(run,refinement,grouped)
 record('grouped',retained)
 requireCommercialCoverage(run,'grouped')
 assert.throws(()=>requireCommercialCoverage(run,'new-hash'),/desatualizada/)
}finally{await browser.close()}
console.log('structural-qa: PASS twelve scenarios, real browser geometry, peer evidence and refinement coverage')
