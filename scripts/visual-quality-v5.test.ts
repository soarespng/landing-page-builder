import assert from 'node:assert/strict'
import {mkdtempSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {validateV5Direction,V5_CRITERIA} from './lib/visual-quality-v5.ts'
import {compareVisualPlans,diversityPlan} from './lib/diversity-plan.ts'
import {compactV5Prompt} from './lib/v5-context.ts'
import {chromium} from 'playwright'
import {inspectContentPanels} from './lib/experience-qa.ts'
import {visualMetrics} from './lib/visual-metrics.ts'

const note='Concrete synthetic explanation of content, spatial mechanism, responsive behavior and capture verification.'
const direction:any={composition:{regions:[{region:'middle'}],secondaryMoment:{region:'middle',selector:'#middle',contentAnchor:note,mechanism:note,differenceFromHero:note,desktop:note,mobile:note,verification:note}},mediaDecisions:[{asset:'photo.jpg',chosen:false,message:note,positioning:note,composition:note,cropDesktop:note,cropMobile:note,fallback:note,reason:note}]}
validateV5Direction(direction,[{target:'photo.jpg',kind:'context'}]);direction.composition.secondaryMoment.region='hero';assert.throws(()=>validateV5Direction(direction),/intermediária/);direction.composition.secondaryMoment.region='middle';direction.mediaDecisions=[];assert.throws(()=>validateV5Direction(direction,[{target:'photo.jpg',kind:'context'}]),/fotografia/)
assert(V5_CRITERIA.includes('secondaryMoment')&&V5_CRITERIA.includes('photoMeaning')&&V5_CRITERIA.includes('whatsapp'))
assert(!compactV5Prompt('Leia entrada.json, briefing.json, LEGAL-BRIEF.json, CONTENT-PLAN.json, CONTENT-PROPOSAL.json e ENRICHMENT.json.').includes('Leia entrada.json,'))
const plans=['familia','empresarial','imobiliario'].map(context=>Object.fromEntries(['context','concept','hero','secondaryMoment','typography','palette','rhythm','navbar','footer','interaction','media','signature'].map(k=>[k,k==='context'?context:note])))
assert.equal(compareVisualPlans(plans).convergenceRisk,true);assert.equal(compareVisualPlans(plans).aestheticApproval,false)
const folder=join(mkdtempSync(join(tmpdir(),'diversity-')),'plans');assert.equal((await diversityPlan(process.cwd(),folder)).status,'prepared-no-model-call');assert(!existsSync(join(folder,'demo-agents')))
const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
try{const page=await browser.newPage();await page.setContent('<body style="background:white;color:black"><header><button aria-expanded="false" aria-controls="nav">Menu</button><nav id="nav" hidden>Navigation text</nav></header><main><label><input type="checkbox">Item one</label><p id="status">Zero selected</p><button id="disabled" disabled style="color:#aaa;background:white">Inactive</button><button style="color:#aaa;background:white">Active low contrast</button></main>')
 await page.evaluate(()=>{const m=document.querySelector('header button')!;m.addEventListener('click',()=>{const open=m.getAttribute('aria-expanded')!=='true';m.setAttribute('aria-expanded',String(open));m.textContent=open?'Close':'Menu';(document.querySelector('nav') as HTMLElement).hidden=!open});addEventListener('keydown',e=>{if(e.key==='Escape'&&m.getAttribute('aria-expanded')==='true')(m as HTMLButtonElement).click()});document.querySelector('input')!.addEventListener('change',e=>{document.getElementById('status')!.textContent=(e.target as HTMLInputElement).checked?'One selected':'Zero selected'})})
 const panels=await inspectContentPanels(page,true);assert.deepEqual(panels.errors,[]);assert(panels.texts.join(' ').includes('One selected'));assert(panels.texts.join(' ').includes('Close'));assert(panels.texts.join(' ').includes('Navigation text'));assert.equal(await page.locator('input').isChecked(),false);assert.equal(await page.locator('header button').getAttribute('aria-expanded'),'false')
 await page.evaluate('globalThis.__name = (value) => value');const metrics=await page.evaluate(visualMetrics);assert(metrics.contrastExempt.includes('Inactive'));assert(metrics.contrastIssues.some(i=>i.text==='Active low contrast'));assert(!metrics.contrastIssues.some(i=>i.text==='Inactive'))
}finally{await browser.close()}
console.log('visual-quality-v5: PASS content-linked intermediate moment, per-photo meaning/omission, protected digest, diversity preflight, real-browser keyboard menu/checkbox state coverage/restoration and disabled contrast exemption without bypassing active low-contrast defects. No paid model calls.')
