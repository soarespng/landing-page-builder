import {mkdirSync,existsSync,writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {preview} from 'vite'
import {chromium} from 'playwright'
import {read,siteHash} from './factory.ts'
import {visualMetrics} from './visual-metrics.ts'
import {scanLegalText} from './legal-factory.ts'
import {measureComposition} from './visual-composition.ts'
import {digest,pngSize} from './visual-review-contract.ts'
import {recordGenerationHistory} from './generation-history.ts'

export async function qaFactory(directory:string,label='initial') {
  if(!/^[a-z0-9-]+$/.test(label))throw Error('Rótulo QA inválido.')
  const state=read(join(directory,'factory.json')),fingerprint=siteHash(directory)
  if(state.build?.result!=='PASS'||state.build.hash!==fingerprint)throw Error('Build ausente/desatualizado; execute build antes de QA.')
  const output=join(directory,'qa',label);if(existsSync(output))throw Error('Captura existente preservada; escolha outro --label.')
  mkdirSync(output,{recursive:true});const report:any={result:'FAIL',hash:fingerprint,captureSource:'playwright-browser',captures:[],visualApproval:'pending-human-review',views:[],errors:[],limitations:['No semantic factual or aesthetic approval. Contrast requires visual review.']}
  const server=await preview({root:join(directory,'site'),configFile:false,preview:{host:'127.0.0.1',port:0},logLevel:'error'})
  let browser
  let timedOut=false
  const timer=setTimeout(()=>{timedOut=true;void browser?.close()},state.stageLimits?.qaMs||180000)
  try {
    browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
    if(timedOut)throw Error('Limite de QA atingido.')
    for(const width of [1440,768,390]) {
      const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'}),errors:string[]=[]
      page.on('pageerror',e=>errors.push(e.message))
      const failedResources:string[]=[]
      page.on('response',r=>{if(r.status()>=400&&['image','font','stylesheet','script'].includes(r.request().resourceType()))failedResources.push(`${r.status()} ${r.url()}`)})
      await page.goto(`http://127.0.0.1:${(server.httpServer!.address() as any).port}`,{waitUntil:'networkidle'})
      await page.evaluate(()=>document.fonts.ready)
      await page.locator('h1').waitFor()
      for(const detail of await page.locator('details').all()){const before=await detail.evaluate(e=>(e as HTMLDetailsElement).open);await detail.locator('summary').click();if(await detail.evaluate(e=>(e as HTMLDetailsElement).open)===before)errors.push('Disclosure does not toggle');await detail.locator('summary').click()}
      for(const button of await page.locator('button[aria-expanded][aria-controls]').all())if(await button.isVisible()) {const before=await button.getAttribute('aria-expanded');await button.click();if(await button.getAttribute('aria-expanded')===before)errors.push('Expanded control did not toggle');await page.keyboard.press('Escape');if(await button.getAttribute('aria-expanded')!==before)await button.click()}
      await page.evaluate(async()=>{document.documentElement.style.scrollBehavior='auto';for(let y=0;y<document.documentElement.scrollHeight;y+=700){scrollTo({top:y,behavior:'instant'});await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))}})
      // Lazy media starts after scrolling; networkidle from the initial navigation does not cover it.
      await page.waitForFunction(()=>[...document.images].every(e=>e.complete),null,{timeout:12000}).catch(()=>{})
      const metrics=await page.evaluate(()=>({height:document.documentElement.scrollHeight,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),h1:document.querySelectorAll('h1').length,robots:document.querySelector('meta[name="robots"]')?.getAttribute('content'),links:[...document.querySelectorAll<HTMLAnchorElement>('a[href]')].map(e=>e.getAttribute('href')||''),quotes:[...document.querySelectorAll('blockquote')].map(e=>e.textContent?.trim()),images:[...document.images].map(e=>({src:e.currentSrc,loaded:e.complete&&e.naturalWidth>0,alt:e.alt})),emptySections:[...document.querySelectorAll('section')].filter(e=>!e.textContent?.trim()&&!e.querySelector('svg,img,iframe')).length,brokenAnchors:[...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')].filter(e=>e.hash.length>1&&!document.getElementById(decodeURIComponent(e.hash.slice(1)))).map(e=>e.hash),duplicateIds:[...document.querySelectorAll('[id]')].map(e=>e.id).filter((v,i,a)=>a.indexOf(v)!==i),smallText:[...document.querySelectorAll('p,a,button,small')].filter(e=>e.textContent?.trim()&&e.getBoundingClientRect().height>0&&parseFloat(getComputedStyle(e).fontSize)<12).map(e=>e.textContent?.slice(0,90)),activeAnimations:document.getAnimations().filter(e=>e.playState==='running').length}))
      // tsx/esbuild names nested helpers with __name; provide its identity behavior in the browser realm.
      await page.evaluate('globalThis.__name = (value) => value')
      const quality=await page.evaluate(visualMetrics)
      const composition=await page.evaluate(measureComposition)
      const legal=state.legalReviewRequired?scanLegalText(await page.locator('body').innerText()):null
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
      for(const href of metrics.links){if(href.startsWith('tel:'))errors.push('tel destination prohibited');if(/wa\.me|whatsapp\.com/.test(href)){try{const actual=new URL(href),expected=new URL(brief.contact.whatsapp||'');if(actual.hostname!==expected.hostname||actual.pathname!==expected.pathname||actual.searchParams.get('phone')!==expected.searchParams.get('phone'))errors.push('WhatsApp differs from explicit source')}catch{errors.push('Invalid WhatsApp destination')}}}
      let map='absent'
      for(const widget of await page.locator('[data-location-map]').all()){
        await widget.scrollIntoViewIfNeeded()
        await widget.evaluate(e=>new Promise<void>(done=>{if(e.getAttribute('data-map-state')!=='loading')return done();const observer=new MutationObserver(()=>{if(e.getAttribute('data-map-state')!=='loading'){observer.disconnect();done()}});observer.observe(e,{attributes:true});setTimeout(()=>{observer.disconnect();done()},10000)}))
        const fallback=widget.locator('[data-map-fallback]')
        const address=await fallback.locator('address').innerText(),routeHref=await fallback.locator('a[href*="/maps/dir/"]').getAttribute('href')
        let validRoute=false;try{const u=new URL(routeHref||'');validRoute=u.protocol==='https:'&&u.hostname==='www.google.com'&&u.searchParams.get('destination')===address.trim()}catch{}
        if(await fallback.isVisible()&&address&&validRoute)map='address-route-fallback'
        else errors.push('Map widget without visible address/route fallback')
        if(await widget.locator('.map-raster').count()){
          const painted=await widget.locator('.map-raster').evaluate(e=>{const images=[...e.querySelectorAll<HTMLImageElement>('img[data-map-tile]')];return images.length>=2&&images.every(i=>i.complete&&i.naturalWidth>0&&i.src.startsWith('https://tile.openstreetmap.org/'))})
          if(painted)map='tiles-loaded';else errors.push('Raster map painting not proven; address/route remains available')
        }
      }
      const maps=page.locator('iframe[src*="google"]')
      for(const element of await maps.all()){if(!await element.isVisible())continue;await element.scrollIntoViewIfNeeded();const frame=await(await element.elementHandle())?.contentFrame();const tiles=await frame?.waitForFunction(()=>[...document.images].some(e=>e.src.includes('/maps/vt?')&&e.complete&&e.naturalWidth>0),null,{timeout:3000}).then(()=>true).catch(()=>false);if(tiles)map='tiles-loaded';else if(map!=='address-route-fallback'){map='painting-not-proven';errors.push('Map painting not proven and no visible address/route fallback')}}
      for(const element of await page.locator('iframe[data-map-provider="openstreetmap"]').all()){
        if(!await element.isVisible())continue
        await element.scrollIntoViewIfNeeded();const frame=await(await element.elementHandle())?.contentFrame()
        const painted=await frame?.waitForFunction(()=>{const tiles=[...document.querySelectorAll<HTMLImageElement>('img.leaflet-tile')].filter(e=>{const r=e.getBoundingClientRect();return r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight});return tiles.length>=2&&tiles.every(e=>e.complete&&e.naturalWidth>0&&e.src.startsWith('https://tile.openstreetmap.org/'))},null,{timeout:10000}).then(()=>true).catch(()=>false)
        if(painted)map='tiles-loaded';else errors.push('OpenStreetMap painting not proven; address/route remains available')
      }
      metrics.images=await page.evaluate(()=>[...document.images].map(e=>({src:e.currentSrc,loaded:e.complete&&e.naturalWidth>0,alt:e.alt})))
      if(metrics.images.some(e=>!e.loaded))errors.push('Media unavailable after load/fallback checks')
      // Blur focus left by tests and wait for instant scroll; smooth-scroll previously mislabeled mid-page images as opening.
      await page.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';document.body.style.scrollBehavior='auto';(document.activeElement as HTMLElement)?.blur();scrollTo({top:0,behavior:'instant'})})
      await page.waitForFunction(()=>window.scrollY===0)
      const openingScrollY=await page.evaluate(()=>window.scrollY)
      await page.screenshot({path:join(output,`${width}-opening.png`)})
      // Exercise lazy content, then capture at the original width and recorded viewport height.
      await page.evaluate(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=700){scrollTo(0,y);await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))}})
      await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.waitForFunction(()=>window.scrollY===0);await page.screenshot({path:join(output,`${width}-full.png`),fullPage:true,animations:'disabled'})
      if(failedResources.length)errors.push('Resource HTTP failure')
      for(const kind of ['opening','full']){const path=`qa/${label}/${width}-${kind}.png`,bytes=readFileSync(join(directory,path));report.captures.push({path,sha256:digest(bytes),...pngSize(bytes)})}
      report.views.push({width,...metrics,quality,composition,legal,failedResources,map,openingScrollY,errors});await page.close()
    }
    report.result=report.views.every((v:any)=>!v.errors.length)?'PASS':'FAIL'
  }catch(error){report.errors.push(String(error));throw error}
  finally{clearTimeout(timer);await browser?.close();await server.close();if(timedOut){report.result='FAIL';report.errors.push('QA time budget reached; partial captures preserved.')}state.qa={status:report.result,hash:fingerprint,report:`qa/${label}/report.json`};state.status=report.result==='PASS'?(state.artDirectionRequired?'awaiting-art-review':'awaiting-human-review'):'qa-failed';writeFileSync(join(output,'report.json'),JSON.stringify(report,null,2)+'\n');writeFileSync(join(directory,'factory.json'),JSON.stringify(state,null,2)+'\n')}
  if(report.result==='PASS'&&state.pipelineVersion===2){recordGenerationHistory(state.factoryRoot,directory,fingerprint);const {prepareVisualReview}=await import('./factory-review.ts');report.review=prepareVisualReview(directory,label)}
  return report
}
