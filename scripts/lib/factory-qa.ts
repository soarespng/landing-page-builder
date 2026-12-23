import {assessStructuralRefinement} from './structural-evidence.ts'
import {structuralPeerReview} from './structural-peer-review.ts'
import {recordVisualHistory} from './visual-references.ts'
import {readCommercialContract} from './commercial-plan.ts'
import {inspectProductPage,reconcileCommercialCoverage} from './commercial-reconciliation.ts'
import {resolveBusinessMap} from '../fixtures/BusinessMap.tsx'
import {mkdirSync,existsSync,writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {preview} from 'vite'
import {chromium,type Browser,type Page} from 'playwright'
import {read,siteHash} from './factory.ts'
import {visualMetrics} from './visual-metrics.ts'
import {scanLegalText} from './legal-factory.ts'
import {compositionHints,measureComposition} from './visual-composition.ts'
import {digest,pngSize} from './visual-review-contract.ts'
import {recordGenerationHistory} from './generation-history.ts'
import {REGISTER_FILE,unsupportedRenderedCredentials} from './demo-content.ts'
import {inspectExperience,inspectContentPanels} from './experience-qa.ts'
import {sourcedWhatsappLink,whatsappDestination} from './contact-location.ts'
import {canvasTileEvidence,captureFullPage,inspectBusinessMap,mapPixels} from './map-capture.ts'
import {startPerformance,writePerformanceReport,measurePerformance} from './performance.ts'
import {LITE_COMMERCIAL_PLAN,validLiteCommercialPlan} from './lite-output.ts'
import {minimumImages,productFailure,PRODUCT} from './factory-product.ts'
import {unlabeledContextualMedia} from './visual-assets.ts'

export async function qaFactory(directory:string,label='initial',configurePage?:(page:Page)=>Promise<void>) {
  if(!/^[a-z0-9-]+$/.test(label))throw Error('Rótulo QA inválido.')
  const state=read(join(directory,'factory.json')),fingerprint=siteHash(directory)
  if(state.build?.result!=='PASS'||state.build.hash!==fingerprint)throw Error('Build ausente/desatualizado; execute build antes de QA.')
  const lite=state.mode==='factory-lite'
  const individual=lite&&state.contactPolicyVersion===4
  const location=individual?resolveBusinessMap(read(join(directory,'site/src/business-location.json'))):null
  const commercial=readCommercialContract(directory,state.commercialMatrixHash), hints=compositionHints(commercial?.plan)
  const resolved=state.commercialStrategyVersion||state.visualQualityVersion>=4?read(join(directory,'VISUAL-CONTEXT.json')).contacts:null
  const channels=resolved?[resolved.primary,...resolved.secondary]:[]
  const telephoneLinks=state.commercialStrategyVersion?channels.filter(c=>c?.channel==='phone').map(c=>c.url):[]
  const contextualTargets=state.mapPolicyVersion&&existsSync(join(directory,'VISUAL-ASSETS.json'))
    ?read(join(directory,'VISUAL-ASSETS.json')).assets.filter((a:any)=>a.kind==='context').map((a:any)=>a.target):[]
  const output=join(directory,'qa',label);if(existsSync(output))throw Error('Captura existente preservada; escolha outro --label.')
  mkdirSync(output,{recursive:true});const report:any={result:'FAIL',hash:fingerprint,captureSource:lite&&configurePage?'playwright-browser-configured':'playwright-browser',captures:[],visualApproval:'pending-human-review',views:[],errors:[],limitations:['No semantic factual or aesthetic approval. Contrast requires visual review.']}
  if(lite){
    const path=join(directory,LITE_COMMERCIAL_PLAN)
    report.liteCommercialPlan='missing'
    if(existsSync(path)){
      try{report.liteCommercialPlan=validLiteCommercialPlan(read(path))?'recorded':'invalid'}
      catch{report.liteCommercialPlan='invalid'}
    }
    if(state.litePlanRequired&&report.liteCommercialPlan!=='recorded')
      report.errors.push('Plano comercial da criação Lite ausente ou inválido.')
  }
  if(state.product)report.productVersion=state.product.version
  if(individual){
    const proposal=read(join(directory,'CONTENT-PROPOSAL.json'))
    const source=read(join(directory,'entrada.json'))
    const preparedLocation=read(join(directory,'site/src/business-location.json'))
    report.pendingInputs=[
      ...(resolved?.pending??[]),
      ...(['whatsapp','whatsappUrl'].some(key=>source[key]!=null&&source[key]!==''&&
        (typeof source[key]!=='string'||!whatsappDestination(source[key])))?['WhatsApp inválido no cadastro. Revisar a fonte.']:[]),
      ...(!location?['Endereço ausente ou insuficiente para integrar o Google Maps. Confirmar localização.']:[]),
      ...(source.googleMapsEmbedUrl&&!preparedLocation.googleMapsEmbedUrl?['Embed Google Maps inválido no cadastro. Revisar URL e localização.']:[]),
      ...(proposal.conflicts??[]),
    ]
  }
  const perf=startPerformance(directory,'technical-qa',{operationId:'qa:'+fingerprint}),browserPerf=startPerformance(directory,'browser-screenshots',{parentId:perf.id,operationId:'browser:'+fingerprint})
  const server=await preview({root:join(directory,'site'),configFile:false,preview:{host:'127.0.0.1',port:0},logLevel:'error'})
  let browser:Browser|undefined
  let timedOut=false
  const timer=setTimeout(()=>{timedOut=true;void browser?.close()},state.stageLimits?.qaMs||180000)
  try {
    browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
    if(timedOut)throw Error('Limite de QA atingido.')
    for(const width of [1440,768,390]) {
      const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'}),errors:string[]=[]
      await configurePage?.(page)
      page.on('pageerror',e=>errors.push(e.message))
      const failedResources:string[]=[]
      page.on('response',r=>{if(r.status()>=400&&['image','font','stylesheet','script'].includes(r.request().resourceType())&&(!state.mapPolicyVersion||r.url().startsWith('http://127.0.0.1:'+(server.httpServer!.address() as any).port+'/')))failedResources.push(`${r.status()} ${r.url()}`)})
      const navigationPerf=startPerformance(directory,'browser-navigation',{parentId:browserPerf.id,operationId:'navigation-'+width+':'+fingerprint})
      await page.goto(`http://127.0.0.1:${(server.httpServer!.address() as any).port}`,{waitUntil:state.mapPolicyVersion?'domcontentloaded':'networkidle'})
      await page.evaluate(()=>document.fonts.ready)
      await page.locator('h1').waitFor()
      if(individual){
        const scrollBehavior=()=>page.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior)
        if(await scrollBehavior()!=='auto')errors.push('navegação: respeite prefers-reduced-motion no scroll')
        await page.emulateMedia({reducedMotion:'no-preference'})
        if(await scrollBehavior()!=='smooth')errors.push('navegação: smooth scroll ausente')
        await page.emulateMedia({reducedMotion:'reduce'})
        if(location){
          const route=page.locator('main [data-product-contact] a').filter({visible:true})
          const hrefs=await route.evaluateAll(links=>links.map(link=>link.getAttribute('href')))
          if(!hrefs.includes(location.external))errors.push('mapa: link de rota visível para o endereço preparado é obrigatório')
        }
      }
      const mapInitiallyMounted=state.product?await page.locator('[data-location-map] iframe').count():null
      navigationPerf.finish()
      await page.evaluate('globalThis.__name = (value) => value')
      const interactions:Array<{kind:string;index:number;composition:ReturnType<typeof measureComposition>;capture:{path:string;sha256:string}}>=[]
      const observeState=async(kind:string)=>{
        const index=interactions.filter(item=>item.kind===kind).length
        if(index>=2)return // Bounded sampling, not an acceptance limit on controls.
        const path=`qa/${label}/${width}-state-${kind}-${index}.png`
        const composition=await page.evaluate(measureComposition,hints)
        const bytes=await page.screenshot({path:join(directory,path),animations:'disabled'})
        interactions.push({kind,index,composition,capture:{path,sha256:digest(bytes)}})
      }

      for(const detail of await page.locator('details').all()){
        if(!await detail.isVisible())continue
        const before=await detail.evaluate(e=>(e as HTMLDetailsElement).open),summary=detail.locator('summary')
        if(before)await observeState('accordion')
        await summary.click()
        if(await detail.evaluate(e=>(e as HTMLDetailsElement).open)===before)errors.push('Disclosure does not toggle')
        if(!before&&await detail.evaluate(e=>(e as HTMLDetailsElement).open))await observeState('accordion')
        await summary.click()
      }
      for(const button of await page.locator('button[aria-expanded][aria-controls]:not([data-map-toggle])').all())if(await button.isVisible()){
        const before=await button.getAttribute('aria-expanded')
        const kind=await button.evaluate(e=>e.closest('header,nav,[role="navigation"],[role="banner"]')?'navbar':'disclosure')
        if(before==='true')await observeState(kind)
        await button.click()
        const expanded=await button.getAttribute('aria-expanded')
        if(expanded===before)errors.push('Expanded control did not toggle')
        if(before!=='true'&&expanded==='true')await observeState(kind)
        await page.keyboard.press('Escape')
        if(await button.getAttribute('aria-expanded')!==before)await button.click()
      }
      await page.evaluate(async()=>{document.documentElement.style.scrollBehavior='auto';for(let y=0;y<document.documentElement.scrollHeight;y+=700){scrollTo({top:y,behavior:'instant'});await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))}})
      // Lazy media starts after scrolling; networkidle from the initial navigation does not cover it.
      await page.waitForFunction(()=>[...document.images].every(e=>e.complete),null,{timeout:12000}).catch(()=>{})
      const metrics=await page.evaluate(()=>({height:document.documentElement.scrollHeight,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),h1:document.querySelectorAll('h1').length,robots:document.querySelector('meta[name="robots"]')?.getAttribute('content'),links:[...document.querySelectorAll<HTMLAnchorElement>('a[href]')].map(e=>e.getAttribute('href')||''),quotes:[...document.querySelectorAll('blockquote')].map(e=>e.textContent?.trim()),images:[...document.images].map(e=>({src:e.currentSrc,loaded:e.complete&&e.naturalWidth>0,renderedWidth:e.getBoundingClientRect().width,alt:e.alt})),emptySections:[...document.querySelectorAll('section')].filter(e=>!e.textContent?.trim()&&!e.querySelector('svg,img,iframe')).length,brokenAnchors:[...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')].filter(e=>e.hash.length>1&&!document.getElementById(decodeURIComponent(e.hash.slice(1)))).map(e=>e.hash),duplicateIds:[...document.querySelectorAll('[id]')].map(e=>e.id).filter((v,i,a)=>a.indexOf(v)!==i),smallText:[...document.querySelectorAll('p,a,button,small')].filter(e=>e.textContent?.trim()&&e.getBoundingClientRect().height>0&&parseFloat(getComputedStyle(e).fontSize)<12).map(e=>e.textContent?.slice(0,90)),activeAnimations:document.getAnimations().filter(e=>e.playState==='running').length}))
      await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
      const quality=await page.evaluate(visualMetrics,telephoneLinks)
      const composition=await page.evaluate(measureComposition,hints)
      const panels=state.visualQualityVersion>=4?await inspectContentPanels(page,state.visualQualityVersion===5,observeState):null
      if(panels)errors.push(...panels.errors)
      const legal=state.legalReviewRequired?scanLegalText(panels?panels.texts.join('\n'):await page.locator('body').innerText()):null
      let renderedEditorialIds:string[]=[]
      if(state.pipelineVersion===3&&!lite){
        const normalizeText=(s:string)=>s.replace(/\s+/g,' ').trim(),bodyText=normalizeText((panels?panels.texts.join(' '):await page.locator('body').innerText())+' '+(await page.locator('details').allTextContents()).join(' ')),registry=read(join(directory,REGISTER_FILE))
        const missing=registry.items.filter((i:any)=>i.status==='proposed'&&!bodyText.includes(normalizeText(i.text))).map((i:any)=>i.id)
        renderedEditorialIds=registry.items.filter((i:any)=>i.status==='proposed'&&bodyText.includes(normalizeText(i.text))).map((i:any)=>i.id)
        if(missing.length&&state.visualQualityVersion!==5)errors.push('Proposed editorial content absent from rendered page: '+missing.join(', '))
        if(!bodyText.includes('Demonstração')&&!bodyText.includes('demonstração'))errors.push('Demo disclosure absent')
      }
      if(legal&&metrics.quotes.length)legal.findings.push({rule:'depoimento-revisar',excerpt:'blockquote renderizado: '+metrics.quotes.length,offset:0,disposition:'human-review-required'})
      if(quality.smallText.length)errors.push('Secondary text below 12px')
      if(quality.contrastIssues.length)errors.push('Measured text contrast below AA')
      if(quality.invalidLinks.length||quality.inaccessibleControls.length||quality.clippedText.length)errors.push('Link, accessible-name or clipped-text defect')
      if(quality.encodingIssues.length)errors.push('Possible text encoding corruption')
      if(metrics.overflow||metrics.h1!==1||metrics.emptySections||metrics.brokenAnchors.length||metrics.duplicateIds.length)errors.push('Geometry/content/media defect')
      if(!metrics.robots?.includes('noindex'))errors.push('Preview must use noindex')
      const brief=read(join(directory,'briefing.json')),normalize=(s:string)=>s.replace(/\s+/g,' ').trim()
      for(const quote of metrics.quotes)if(!brief.reviews.some((r:any)=>normalize(r.text)===normalize(quote||'')))errors.push('Review text differs from source')
      const reviewLabels=await page.locator('blockquote').evaluateAll(elements=>elements.map(e=>({text:e.textContent,author:e.getAttribute('data-review-author'),stars:e.getAttribute('data-review-stars')})))
      for(const review of reviewLabels){const original=brief.reviews.find((r:any)=>normalize(r.text)===normalize(review.text||''));if(review.author!==null&&review.author!==original?.name||review.stars!==null&&Number(review.stars)!==original?.stars)errors.push('Review attribution/rating differs from source')}
      for(const href of metrics.links){
        if(/^tel:/i.test(href)&&!telephoneLinks.includes(href))
          errors.push('Telephone destination differs from sourced resolver')
        if(state.commercialStrategyVersion&&/^mailto:/i.test(href)&&!channels.some(c=>c?.channel==='email'&&c.url===href))
          errors.push('Email destination differs from sourced resolver')
        if(!/wa\.me|whatsapp\.com/i.test(href))continue
        if(individual&&resolved?.verification!=='confirmed'){
          errors.push('WhatsApp ativo sem confirmação')
          continue
        }
        if(resolved){
          if(!channels.some(c=>c?.channel==='whatsapp'&&(state.commercialStrategyVersion?sourcedWhatsappLink(href,c.url):c.url===whatsappDestination(href))))
            errors.push('WhatsApp differs from explicit sourced resolver or neutral message')
        }else try{
          const actual=new URL(href),expected=new URL(brief.contact.whatsapp||'')
          if(actual.hostname!==expected.hostname||actual.pathname!==expected.pathname||actual.searchParams.get('phone')!==expected.searchParams.get('phone'))
            errors.push('WhatsApp differs from explicit source')
        }catch{errors.push('Invalid WhatsApp destination')}
      }
      let map='absent',mapUnproven=false,mapEvidence:any=null,mapProbe:any=null
      if(state.mapPolicyVersion){
        if(!state.product&&await page.locator('iframe').count())errors.push('Unexpected iframe in initial location state')
        const result=await inspectBusinessMap(page,read(join(directory,'site/src/business-location.json')),directory,
          `qa/${label}/${width}-map.png`,state.pipelineVersion===3,7000,lite&&!configurePage)
        map=result.status;mapEvidence=result.evidence;mapProbe=result.probe;errors.push(...result.errors)
        if(mapProbe)mapProbe.providerEvidence=configurePage?'configured-test':!mapEvidence?'unproven':lite?'decoded-and-painted':'decoded'
        if(state.product&&resolveBusinessMap(read(join(directory,'site/src/business-location.json')))&&mapInitiallyMounted!==1)
          errors.push('V6: localização deve montar o iframe antes do scroll.')
      }else{
      for(const widget of await page.locator('[data-location-map]').all()){
        await widget.scrollIntoViewIfNeeded()
        await widget.evaluate(e=>new Promise<void>(done=>{if(e.getAttribute('data-map-state')!=='loading')return done();const observer=new MutationObserver(()=>{if(e.getAttribute('data-map-state')!=='loading'){observer.disconnect();done()}});observer.observe(e,{attributes:true});setTimeout(()=>{observer.disconnect();done()},10000)}))
        const fallback=widget.locator('[data-map-fallback]')
        const address=await fallback.locator('address').innerText()
        const route= fallback.locator('a[href*="/maps/dir/"], a[href*="/maps/search/"]').first()
        const routeHref=await route.count()?await route.getAttribute('href'):null
        let validRoute=false
        try {
          const url=new URL(routeHref||'')
          if(url.origin==='https://www.google.com'&&!url.username&&!url.password){
            if(url.pathname==='/maps/search/'){
              const expected=resolveBusinessMap(read(join(directory,'site/src/business-location.json')))
              validRoute=!!expected&&routeHref===expected.external&&address.trim()===expected.address
              const frame=widget.locator('iframe')
              if(expected&&await frame.count()&&await frame.getAttribute('src')!==expected.src)errors.push('Google Maps iframe differs from normalized location')
            }else if(url.pathname==='/maps/dir/'){
              validRoute=url.searchParams.get('destination')===address.trim()
            }
          }
        }catch{}
        if(await fallback.isVisible()&&address&&validRoute)map='address-route-fallback'
        else errors.push('Map widget without visible address/route fallback')
        if(await widget.locator('.map-raster').count()){
          const painted=await widget.locator('.map-raster').evaluate(e=>{const images=[...e.querySelectorAll<HTMLImageElement>('img[data-map-tile]')];return images.length>=2&&images.every(i=>i.complete&&i.naturalWidth>0&&i.src.startsWith('https://tile.openstreetmap.org/'))})
          if(painted)map='tiles-loaded';else errors.push('Raster map painting not proven; address/route remains available')
        }
        if(state.visualQualityVersion>=4&&await widget.locator('[data-map-provider="openstreetmap"] img').count()){
          const tiles=widget.locator('[data-map-provider="openstreetmap"] img')
          const ready=await tiles.evaluateAll(es=>es.length>=2&&es.every(e=>{const i=e as HTMLImageElement;return i.complete&&i.naturalWidth===256&&i.currentSrc.startsWith('https://tile.openstreetmap.org/')}))
          if(ready){map='tiles-loaded';const path=`qa/${label}/${width}-map.png`;await widget.screenshot({path:join(directory,path)});mapEvidence={path,sha256:digest(readFileSync(join(directory,path))),method:'Source OpenStreetMap raster images decoded at native 256px; real browser screenshot with attribution; semantic painting reviewed independently.'}}
          else errors.push('Source raster map images not loaded')
        }
      }
      const maps=page.locator('iframe[src*="google"]')
      for(const element of await maps.all()){
        if(!await element.isVisible())continue
        await element.scrollIntoViewIfNeeded();const frame=await(await element.elementHandle())?.contentFrame()
        const tiles=await frame?.waitForFunction((v4:boolean)=>{const tiles=[...document.images].filter(e=>e.src.includes('/maps/vt?'));return v4?tiles.length>=2&&tiles.every(e=>e.complete&&e.naturalWidth>0):tiles.some(e=>e.complete&&e.naturalWidth>0)},state.visualQualityVersion>=4,{timeout:state.visualQualityVersion>=4?8000:3000}).then(()=>true).catch(()=>false)
        if(tiles){map='tiles-loaded';if(state.visualQualityVersion>=4){await measurePerformance(directory,'provider-stabilization',()=>page.waitForTimeout(1800),{parentId:browserPerf.id,kind:'wait'});const path=`qa/${label}/${width}-map.png`;await element.screenshot({path:join(directory,path)});mapEvidence={path,sha256:digest(readFileSync(join(directory,path))),method:'Google native iframe: multiple source tiles loaded + bounded provider transition settling + real browser screenshot; no onLoad painting assertion.'}}}
        else if(map!=='address-route-fallback'){map='painting-not-proven';errors.push('Map painting not proven and no visible address/route fallback')}
        else if(state.visualQualityVersion>=4){mapUnproven=true;map='painting-not-proven-fallback-visible'}
      }
      for(const element of await page.locator('iframe[data-map-provider="openstreetmap"]').all()){
        if(!await element.isVisible())continue
        await element.scrollIntoViewIfNeeded();const frame=await(await element.elementHandle())?.contentFrame()
        const painted=await frame?.waitForFunction(()=>{const tiles=[...document.querySelectorAll<HTMLImageElement>('img.leaflet-tile')].filter(e=>{const r=e.getBoundingClientRect();return r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight});return tiles.length>=2&&tiles.every(e=>e.complete&&e.naturalWidth>0&&e.src.startsWith('https://tile.openstreetmap.org/'))},null,{timeout:10000}).then(()=>true).catch(()=>false)
        let canvas:any=null
        if(!painted&&state.visualQualityVersion>=4&&frame){canvas=await canvasTileEvidence(frame);if(!canvas.tiles.length){await page.waitForTimeout(1000);canvas=await canvasTileEvidence(frame)}}
        if(painted||canvas?.canvases.some((c:any)=>c.visible&&c.width>0&&c.height>0)&&canvas.tiles.filter((t:any)=>t.finished).length>=2){
          map=painted?'tiles-loaded':'canvas-tiles-loaded-visual-evidence-required'
          const path=`qa/${label}/${width}-map.png`;await element.screenshot({path:join(directory,path)});mapEvidence={path,sha256:digest(readFileSync(join(directory,path))),method:painted?'DOM raster tiles loaded':'Canvas dimensions + completed source-tile resource responses + native browser screenshot; visual painting inspected by critic',canvas}
        }else if(state.visualQualityVersion>=4&&map==='address-route-fallback'){map='painting-not-proven-fallback-visible';mapUnproven=true}else errors.push('OpenStreetMap painting not proven; address/route remains available')
      }
      }
      metrics.images=await page.evaluate(()=>[...document.images].map(e=>({src:e.currentSrc,loaded:e.complete&&e.naturalWidth>0,alt:e.alt,naturalWidth:e.naturalWidth,naturalHeight:e.naturalHeight,renderedWidth:e.getBoundingClientRect().width,renderedHeight:e.getBoundingClientRect().height,objectFit:getComputedStyle(e).objectFit,objectPosition:getComputedStyle(e).objectPosition})))
      if(state.contactPolicyVersion!==3)for(const target of await unlabeledContextualMedia(page,contextualTargets))errors.push('Contextual media without visible illustrative caption: '+target)
      if(metrics.images.some(e=>!e.loaded))errors.push('Media unavailable after load/fallback checks')
      // Blur focus left by tests and wait for instant scroll; smooth-scroll previously mislabeled mid-page images as opening.
      const capturePerf=startPerformance(directory,'capture-and-region-checks',{parentId:browserPerf.id,operationId:'capture-'+width+':'+fingerprint})
      await page.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';document.body.style.scrollBehavior='auto';(document.activeElement as HTMLElement)?.blur();scrollTo({top:0,behavior:'instant'})})
      await page.waitForFunction(()=>window.scrollY===0)
      const openingScrollY=await page.evaluate(()=>window.scrollY)
      await page.screenshot({path:join(output,`${width}-opening.png`)})
      // Exercise lazy content, then capture at the original width and recorded viewport height.
      await page.evaluate(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=700){scrollTo(0,y);await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))}})
      await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.waitForFunction(()=>window.scrollY===0)
      const fullCapture=state.visualQualityVersion>=4?await captureFullPage(page,join(output,`${width}-full.png`),!!mapEvidence&&(!state.mapPolicyVersion||!!state.product)):null
      if(!fullCapture)await page.screenshot({path:join(output,`${width}-full.png`),fullPage:true,animations:'disabled'})
      if(lite&&mapEvidence&&state.mapPolicyVersion&&!configurePage){
        const box=await page.locator('[data-location-map] iframe').boundingBox()
        const file=join(output,`${width}-full.png`)
        if(box){
          for(let attempt=0;attempt<3;attempt++){
            mapProbe.fullCapture=await mapPixels(page,readFileSync(file),box)
            if(mapProbe.fullCapture.painted)break
            if(attempt<2)await captureFullPage(page,file,true)
          }
        }
        if(!mapProbe.fullCapture?.painted)errors.push('Mapa sem pintura comprovada na captura integral.')
      }
      if(failedResources.length)errors.push('Resource HTTP failure')
      for(const kind of ['opening','full']){const path=`qa/${label}/${width}-${kind}.png`,bytes=readFileSync(join(directory,path));report.captures.push({path,sha256:digest(bytes),...pngSize(bytes)})}
      const backgroundAssets=await page.evaluate(()=>[...document.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0).flatMap(e=>[getComputedStyle(e).backgroundImage,getComputedStyle(e).maskImage]).filter(v=>v&&v!=='none'))
      const experienceContext=state.visualQualityVersion>=4?read(join(directory,'VISUAL-CONTEXT.json')):null
      if(experienceContext&&[2,3].includes(state.contactPolicyVersion))experienceContext.contactPolicyVersion=state.contactPolicyVersion
      if(experienceContext&&state.mapPolicyVersion)experienceContext.mapOnDemand=true
      if(experienceContext&&commercial?.matrix.strategy){
        const binding=commercial.plan?.coverage.find(item=>item.role==='contact')
        experienceContext.contactRequired=commercial.matrix.functions.some(row=>row.role==='contact'&&row.applicability==='required')
        experienceContext.contactSelector=commercial.plan?.regions.find(region=>region.id===binding?.region)?.selector
      }
      if(lite&&experienceContext)experienceContext.contactSelector=individual?'[data-product-contact]':'[data-product-wa="final"]'
      if(individual&&experienceContext&&resolved?.verification!=='confirmed'){
        experienceContext.contacts={...experienceContext.contacts,primary:null,secondary:[]}
        experienceContext.contactRequired=false
      }
      if(state.visualQualityVersion===5&&!lite)experienceContext.secondaryMomentSelector=read(join(directory,'ART-DIRECTION.json')).composition.secondaryMoment.selector
      const experience=experienceContext?await inspectExperience(page,experienceContext,width,output):null
      if(experience)errors.push(...experience.errors)
      const plan=commercial?.plan
      const heroSelector=plan?.regions.find(region=>region.id===plan.opening.region)?.selector
      const middleSelector=plan?.regions.find(region=>region.id!==plan.opening.region&&
        [region.primary,...region.secondary].includes('attendance'))?.selector
      const structuralCaptures=[]
      const targets=[
        ['hero',heroSelector?page.locator(heroSelector):page.locator('main section:has(h1), main article:has(h1)').first()],
        ['middle',middleSelector?page.locator(middleSelector):page.locator('main > section').nth(1)],
        ['footer',page.locator('footer,[role="contentinfo"]').first()],
        ['location',page.locator('[data-location-map]').first()],
      ] as const
      for(const [region,target] of targets){
        if(await target.count()!==1||!await target.isVisible())continue
        const path=`qa/${label}/${width}-structure-${region}.png`
        const bytes=await target.screenshot({path:join(directory,path),animations:'disabled'})
        structuralCaptures.push({region,path,sha256:digest(bytes)})
      }
      const commercialView=commercial?.plan ? await reconcileCommercialCoverage(page,commercial.matrix,commercial.plan) : undefined
      if(lite&&state.liteContractVersion===2&&!report.editorial){
        report.liteContractVersion=2
        report.editorial=await page.locator('main h1,main h2,main h3,main p,main summary').filter({visible:true}).allInnerTexts()
      }
      const directContent=lite?await page.locator('[data-product-proposed], [data-product-proposal] [data-product-offer]').evaluateAll(
        elements=>elements.filter(element=>element.checkVisibility({visibilityProperty:true,opacityProperty:true})).map(element=>({
          text:(element as HTMLElement).innerText.trim(),
          regionId:element.closest('[data-product-region]')?.id,
          role:element.hasAttribute('data-product-offer')?'service-offer':'editorial',
          status:'proposed',requiresClientApproval:true,
        })).filter(item=>item.text)):undefined
      const proposed=directContent??(state.product?read(join(directory,REGISTER_FILE)).items.filter((item:any)=>item.status==='proposed'&&item.requiresClientApproval):[])
      const directSurface=lite?{
        regions:[{id:'hero',selector:'main [data-product-hero]'},{id:'navbar',selector:'nav[data-product-navbar]'},{id:'footer',selector:'footer'},
          ...PRODUCT.roles.map(role=>({id:role,selector:'[data-product-region="'+role+'"]'}))],
        opening:{region:'hero'},navbar:{region:'navbar',menu:'expandable' as const},footer:{region:'footer'},
        substantive:Object.fromEntries(PRODUCT.roles.map(role=>[role,role])),
      }:undefined
      const surface=directSurface??commercial?.plan
      const product=state.product&&commercial&&surface?await inspectProductPage(page,commercial.matrix,surface,{
        direct:lite,free:lite&&state.liteContractVersion===2,
        contactStructure:state.contactStructure===true,
        contactVerification:[2,3,4].includes(state.contactPolicyVersion)?read(join(directory,'site/src/whatsapp-contact.json')).status:undefined,contactPolicyVersion:state.contactPolicyVersion,
        portfolioDemo:state.portfolioDemo===true,
        photos:existsSync(join(directory,'VISUAL-ASSETS.json'))?read(join(directory,'VISUAL-ASSETS.json')).assets:[],
        minimumImages:minimumImages(state.product,commercial.matrix.businessId),
        address:resolveBusinessMap(read(join(directory,'site/src/business-location.json')))?.address,
        proposedTexts:proposed.map((item:any)=>item.text),
        singleDemoNotice:!!read(join(directory,'VISUAL-CONTEXT.json')).visualContext?.directionContext,
        proposedOffers:lite?(proposed.some((item:any)=>item.role==='service-offer')||!commercial.matrix.functions.find(row=>row.role==='service')?.evidence.some(item=>item.state==='confirmed'||item.state==='source-declared')
          ?proposed.filter((item:any)=>item.role==='service-offer').map((item:any)=>item.text):undefined):read(join(directory,'CONTENT-PROPOSAL.json')).commercialEditorial?
         proposed.filter((item:any)=>['practice-area','service-offer'].includes(item.role)).map((item:any)=>item.text):undefined,
      }):undefined
      if(state.product){
        report.productVersion=state.product.version
        const confirmed=read(join(directory,'LEGAL-BRIEF.json')).confirmed
        const credentials=[...Object.values(confirmed.fields),...confirmed.credentials].map((item:any)=>item.value)
        if(unsupportedRenderedCredentials(panels?.texts.join('\n')??await page.locator('body').innerText(),credentials).length)
          errors.push('V6: credencial profissional renderizada sem confirmação.')
        if(!product)errors.push('V6: commercial plan required')
        else errors.push(...product.errors)
        if(!lite&&commercialView?.status!=='passed')errors.push(...(commercialView?.errors??['V6: commercial coverage required']))
      }
      capturePerf.finish(errors.length?'failed':'completed')
      report.views.push({width,...metrics,quality,composition,interactions,structuralCaptures,legal,backgroundAssets,failedResources,map,mapUnproven,mapEvidence,mapProbe,fullCapture,openingScrollY,experience,commercial:commercialView,product,contentPanels:panels?.states||[],renderedEditorialIds,directContent,errors});await page.close()
    }
    if(lite){
      const entries=report.views.flatMap((view:any)=>view.directContent??[])
      if(commercial&&state.liteContractVersion===2&&report.liteCommercialPlan==='recorded'){
        report.offerReview={status:'pending-human-review',plan:read(join(directory,LITE_COMMERCIAL_PLAN)).offer,
          evidence:commercial.matrix.functions.find(row=>row.role==='service')?.evidence,
          rendered:entries.filter((item:any)=>item.role==='service-offer').map((item:any)=>item.regionId).filter((id:any,i:number,list:any[])=>id&&list.indexOf(id)===i)}
      }
      report.contentEvidence={status:'pending-human-review',items:[...new Map(entries.map((item:any)=>[item.role+':'+item.text,item])).values()]}
    }
    if(state.visualQualityVersion===5&&!lite){const seen=new Set(report.views.flatMap((v:any)=>v.renderedEditorialIds)),missing=read(join(directory,REGISTER_FILE)).items.filter((i:any)=>i.status==='proposed'&&!seen.has(i.id)).map((i:any)=>i.id);report.editorialCoverage={scope:'Visible rendered states across viewports, including keyboard-operated responsive menu and local checkboxes; not hidden DOM text',missing};if(missing.length)report.errors.push('Proposed editorial content absent across rendered states: '+missing.join(', '))}
    if(commercial)report.commercial={
      status:lite||!commercial.plan?'pending':report.views.every((view:any)=>view.commercial?.status==='passed')?'passed':'failed',
      matrixHash:state.commercialMatrixHash,
      reason:lite?'Human factual and commercial review pending.':!commercial.plan?'Plano comercial ainda não registrado.':undefined,
    }
    report.structuralRefinement=assessStructuralRefinement(directory,state.refinement,report)
    report.diversity=structuralPeerReview(state.factoryRoot??process.cwd(),directory,report)
    report.result=!report.errors.length&&report.views.every((v:any)=>!v.errors.length)?'PASS':'FAIL'
  }catch(error){report.errors.push(String(error));throw error}
  finally{clearTimeout(timer);await browser?.close();await server.close();if(timedOut){report.result='FAIL';report.errors.push('QA time budget reached; partial captures preserved.')}browserPerf.finish(report.result==='PASS'?'completed':'failed');perf.finish(report.result==='PASS'?'completed':'failed');if(state.product)report.productFindings=[
    ...report.views.flatMap((view:any)=>view.errors.map((message:string)=>productFailure(message,view.width,`qa/${label}/report.json`))),
    ...report.errors.map((message:string)=>productFailure(message,1440,`qa/${label}/report.json`)),
  ];const simulated=lite&&configurePage&&report.result==='PASS'
  state.qa={status:simulated?'SIMULATED':report.result,hash:fingerprint,report:`qa/${label}/report.json`}
  state.status=simulated?'qa-simulated':report.result==='PASS'?(!lite&&state.artDirectionRequired?'awaiting-art-review':'awaiting-human-review'):'qa-failed'
  if(lite)state.demo.status=state.status
  writeFileSync(join(output,'report.json'),JSON.stringify(report,null,2)+'\n')
  writeFileSync(join(directory,'factory.json'),JSON.stringify(state,null,2)+'\n')}
  if(lite&&state.liteContractVersion===2&&state.qa.status==='PASS'){
    try{recordVisualHistory(state.factoryRoot,directory,fingerprint)}
    catch(error){
      report.limitations.push('Índice visual indisponível: '+String(error))
      writeFileSync(join(output,'report.json'),JSON.stringify(report,null,2)+'\n')
    }
  }
  if(report.result==='PASS'&&state.pipelineVersion>=2&&!lite){
    if(state.pipelineVersion===3){
      const assets=existsSync(join(directory,'VISUAL-ASSETS.json'))?read(join(directory,'VISUAL-ASSETS.json')).assets:[]
      const usage={version:1,hash:fingerprint,qa:state.qa.report,assets:assets.map((a:any)=>({target:a.target,sha256:a.sha256,viewports:report.views.filter((v:any)=>v.images.some((i:any)=>i.loaded&&new URL(i.src).pathname.endsWith('/assets/'+a.target))||v.backgroundAssets.some((b:string)=>b.includes('/assets/'+a.target))).map((v:any)=>v.width)})),authoredGeometry:'Inspect SVG/CSS, screenshots and ART-DIRECTION in visual critique; no raster quota.'}
      writeFileSync(join(directory,'ASSET-USAGE.json'),JSON.stringify(usage,null,2)+'\n')
    }
    try{const {prepareVisualReview}=await import('./factory-review.ts');report.review=prepareVisualReview(directory,label);recordGenerationHistory(state.factoryRoot,directory,fingerprint);recordVisualHistory(state.factoryRoot,directory,fingerprint);if(state.pipelineVersion===3){const s=read(join(directory,'factory.json'));s.status='awaiting-visual-review';s.demo.status='awaiting-visual-review';writeFileSync(join(directory,'factory.json'),JSON.stringify(s,null,2)+'\n')}}
    catch(error){const partial=read(join(directory,'factory.json'));partial.status='needs-review-packet';partial.reviewPreparation={status:'FAIL',error:String(error)};writeFileSync(join(directory,'factory.json'),JSON.stringify(partial,null,2)+'\n');throw error}
  }
  writePerformanceReport(directory);return report
}
