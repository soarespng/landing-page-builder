import type {Page,Frame} from 'playwright'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {resolveBusinessMap,type MapBusiness} from '../fixtures/BusinessMap.tsx'

/** Browser automation inspects the provider's own frame context. Client code never reads it. */
export async function inspectBusinessMap(page:Page,business:MapBusiness,directory:string,path:string,required=true,waitMs=7000){
 const expected=resolveBusinessMap(business),widget=page.locator('[data-location-map]')
 const errors:string[]=[]
 const count=await widget.count()
 if(!expected||count!==1){
  if(count!==0||expected&&required)errors.push('Location must match one normalized map widget')
  return {status:'absent',errors,evidence:null,probe:null}
 }
 await widget.scrollIntoViewIfNeeded()
 const toggle=widget.locator('[data-map-toggle]'),iframe=widget.locator('iframe')
 const addressMatches=(await page.locator('body').innerText()).includes(expected.address)
 const initialFrame=await iframe.count()
 const automatic=true
 if(!addressMatches||await widget.locator('a,button,address').count())errors.push('Endereço ausente ou conteúdo redundante no mapa')
 if(automatic&&(!initialFrame||await widget.getAttribute('data-map-mode')!=='automatic'||await toggle.count()))
  errors.push('V6: mapa deve abrir automaticamente e permanecer visível; fallback não satisfaz a pintura.')
 if(errors.length)return {status:'invalid-fallback',errors,evidence:null,probe:null}
 let started=false,networkFailure=false,decoded=false,frameMatches=false,framePresent=false,loadingStarted=false
 const requested=(request:import('playwright').Request)=>{if(request.url()===expected.src)started=true}
 const failed=(request:import('playwright').Request)=>{
  if(request.url()===expected.src&&request.failure()?.errorText!=='net::ERR_ABORTED')networkFailure=true
 }
 page.on('request',requested);page.on('requestfailed',failed)
 let frameState:string|null=null,evidence:null|{path:string;sha256:string;method:string}=null
 try{
  if(!automatic)await toggle.press('Enter')
  framePresent=await iframe.count()===1
  loadingStarted=await widget.getAttribute('data-map-state')==='loading'
  frameMatches=framePresent&&await iframe.isVisible()&&await iframe.getAttribute('src')===expected.src&&await iframe.getAttribute('loading')===(automatic?'eager':'lazy')&&!!await iframe.getAttribute('title')
  if(!frameMatches)errors.push('Google Maps iframe differs from normalized data or lazy/accessible contract')
  else{
   await iframe.scrollIntoViewIfNeeded({timeout:waitMs}).catch(()=>{})
   const frame=await(await iframe.elementHandle({timeout:400}).catch(()=>null))?.contentFrame()
   decoded=await frame?.waitForFunction(()=>{
    const tiles=[...document.images].filter(img=>{
     const box=img.getBoundingClientRect()
     return /^(?:https:\/\/[^/]+\.google(?:apis)?\.com\/|https:\/\/www\.google\.com\/)maps\/vt\?/.test(img.currentSrc||img.src)&&
      box.width>0&&box.height>0&&box.right>0&&box.bottom>0&&box.left<innerWidth&&box.top<innerHeight
    })
    return tiles.filter(img=>img.complete&&img.naturalWidth>0).length>=2
   },null,{timeout:waitMs}).then(()=>true,()=>false)??false
  }
  frameState=await widget.getAttribute('data-map-state')
  if(decoded&&await iframe.isVisible()){
   const bytes=await iframe.screenshot({path:join(directory,path),timeout:2000,animations:'disabled'}).catch(()=>null)
   if(bytes)evidence={path,sha256:createHash('sha256').update(bytes).digest('hex'),
    method:'Decoded visible Google tile images and native screenshot; marker/location require visual review.'}
  }
 }finally{
  if(!automatic&&await toggle.getAttribute('aria-expanded')==='true')await toggle.press('Enter')
  page.off('request',requested);page.off('requestfailed',failed)
 }
 if(automatic&&!evidence)errors.push('V6: sem evidência de pintura do mapa aberto.')
 return {status:evidence?'optional-preview-evidence':'address-route-fallback',errors,evidence,
  probe:{urlMatches:frameMatches,iframePresent:framePresent,lazy:!automatic&&frameMatches,automatic,loadingStarted,
   requested:automatic?(started||decoded||frameState==='frame-responded'?true:null):started,
   transportState:frameState,networkFailure,decodedTiles:decoded,visualEvidence:!!evidence,locationConfirmed:false,
   fallbackRestored:false}}
}

/** MapLibre uses canvas; DOM img absence is not proof of a blank map. Visual evidence is still required. */
export async function canvasTileEvidence(frame:Frame){
 return frame.evaluate(()=>({canvases:[...document.querySelectorAll('canvas')].map(c=>({width:c.width,height:c.height,visible:c.getBoundingClientRect().width>0&&c.getBoundingClientRect().height>0})),tiles:performance.getEntriesByType('resource').filter(e=>e.name.startsWith('https://tile.openstreetmap.org/')&&/\.png(?:\?|$)/.test(e.name)).map(e=>({url:e.name,finished:(e as PerformanceResourceTiming).responseEnd>0}))}))
}
/** Keep cross-origin map frames/GPU canvases inside the capture viewport, only when document geometry is preserved. */
export async function captureFullPage(page:Page,path:string,canvasPresent:boolean){
 const original=page.viewportSize()!,height=await page.evaluate(()=>document.documentElement.scrollHeight)
 if(canvasPresent&&height<=12000){
  await page.setViewportSize({width:original.width,height:Math.max(original.height,height)})
  await page.evaluate(()=>new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  await page.waitForTimeout(600)
  const changed=await page.evaluate(()=>document.documentElement.scrollHeight)
  if(Math.abs(changed-height)<=2){await page.screenshot({path,fullPage:true,animations:'disabled'});await page.setViewportSize(original);return {mode:'expanded-viewport-preserved-document-geometry',originalViewport:original,captureViewportHeight:height}}
  await page.setViewportSize(original)
 }
 await page.screenshot({path,fullPage:true,animations:'disabled'})
 return {mode:'native-full-page',originalViewport:original,limitation:canvasPresent?'Inspect native map detail; GPU content outside viewport may be absent from full screenshot.':null}
}
