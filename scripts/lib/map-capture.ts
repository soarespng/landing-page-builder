import type {Page,Frame} from 'playwright'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {resolveBusinessMap,type MapBusiness} from '../fixtures/BusinessMap.tsx'

// Check the raster actually delivered, including offscreen compositor omissions.
export async function mapPixels(page:Page,bytes:Buffer,box?:{x:number;y:number;width:number;height:number}){
 return page.evaluate(async({data,box})=>{
  const image=new Image()
  image.src='data:image/png;base64,'+data
  await image.decode()
  const rect=box??{x:0,y:0,width:image.width,height:image.height}
  const canvas=document.createElement('canvas')
  canvas.width=120;canvas.height=60
  const ctx=canvas.getContext('2d')!
  ctx.drawImage(image,rect.x,rect.y,rect.width,rect.height,0,0,120,60)
  const pixels=ctx.getImageData(0,0,120,60).data
  const cells=Array.from({length:6},()=>new Set<number>())
  for(let i=0;i<pixels.length;i+=4){
   const x=i/4%120,y=Math.floor(i/480)
   cells[Math.floor(x/40)+3*Math.floor(y/30)].add((pixels[i]<<16)+(pixels[i+1]<<8)+pixels[i+2])
  }
  const varied=cells.filter(c=>c.size>=24).length
  return {varied,painted:varied>=4}
 },{data:bytes.toString('base64'),box})
}

/** Browser automation inspects the provider's own frame context. Client code never reads it. */
export async function inspectBusinessMap(page:Page,business:MapBusiness,directory:string,path:string,required=true,waitMs=7000,verifyPixels=false){
 const expected=resolveBusinessMap(business),widget=page.locator('[data-location-map]')
 const errors:string[]=[]
 const count=await widget.count()
 if(!expected||count!==1){
  if(count!==0||expected&&required)errors.push('Location must match one normalized map widget')
  return {status:'absent',errors,evidence:null,probe:null}
 }
 if(!await widget.isVisible()||!await widget.evaluate(element=>element.checkVisibility({opacityProperty:true,visibilityProperty:true}))){
  return {status:'hidden',errors:['O mapa preparado precisa estar visível.'],evidence:null,probe:null}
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
  frameMatches=framePresent&&await iframe.isVisible()&&
   await iframe.evaluate(element=>element.checkVisibility({opacityProperty:true,visibilityProperty:true}))&&
   await iframe.getAttribute('src')===expected.src&&await iframe.getAttribute('loading')===(automatic?'eager':'lazy')&&!!await iframe.getAttribute('title')
  if(!frameMatches)errors.push('Google Maps iframe differs from normalized data or lazy/accessible contract')
  else{
   await iframe.scrollIntoViewIfNeeded({timeout:waitMs}).catch(()=>{})
   const frame=await(await iframe.elementHandle({timeout:400}).catch(()=>null))?.contentFrame()
   decoded=await frame?.waitForFunction(()=>{
    const tiles=[...document.images].filter(img=>{
     const box=img.getBoundingClientRect()
     return /^(?:https:\/\/[^/]+\.google(?:apis)?\.com\/|https:\/\/www\.google\.com\/)maps\/vt\?/.test(img.currentSrc||img.src)&&
      img.checkVisibility({opacityProperty:true,visibilityProperty:true})&&
      box.width>0&&box.height>0&&box.right>0&&box.bottom>0&&box.left<innerWidth&&box.top<innerHeight
    })
    return new Set(tiles.filter(img=>img.complete&&img.naturalWidth>0).map(img=>img.currentSrc||img.src)).size>=2
   },null,{timeout:waitMs}).then(()=>true,()=>false)??false
  }
  frameState=await widget.getAttribute('data-map-state')
  if(decoded&&await iframe.isVisible()){
   for(let attempt=0;attempt<(verifyPixels?4:1);attempt++){
    const bytes=await iframe.screenshot({path:join(directory,path),timeout:2000,animations:'disabled'}).catch(()=>null)
    if(bytes&&(!verifyPixels||(await mapPixels(page,bytes)).painted)){
     evidence={path,sha256:createHash('sha256').update(bytes).digest('hex'),
      method:verifyPixels?'Decoded Google tiles and spatial pixel variation in native capture. Location unconfirmed.':'Decoded visible Google tile images and native screenshot; marker/location require visual review.'}
     break
    }
    if(verifyPixels)await page.waitForTimeout(400)
   }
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
