import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pilotDevApi } from './scripts/lib/pilot-dev-api.mjs'

const families=['jonatas','erica','leticia'] as const
const viewports=[{id:'mobile',width:390,height:844},{id:'tablet',width:820,height:1180},{id:'desktop',width:1440,height:1000}]
const menuButton={jonatas:'.ja-menu-button',erica:'.eb-menu',leticia:'.los-menu-btn'}
const menuPanel={jonatas:'#ja-mobile-menu',erica:'#eb-generated-menu',leticia:'#los-generated-menu'}

function captureApi(){
 const install=(server:{middlewares:{use:(handler:(request:any,response:any,next:()=>void)=>void)=>void}})=>{server.middlewares.use((request,response,next)=>{
  if(request.url!=='/__capture-preview'||request.method!=='POST'){next();return}
  let raw='';request.on('data',(chunk:Buffer)=>{raw+=chunk;if(raw.length>8_000_000)request.destroy()})
  request.on('end',async()=>{
   try{
    const body=JSON.parse(raw) as {identifier?:string;data?:unknown}
    const identifier=(body.identifier||'').toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/^-|-$/g,'').slice(0,64)
    if(!identifier||!body.data)throw new Error('Identificador ou dados do preview ausentes.')
    const runId=new Date().toISOString().replace(/[:.]/g,'-')
    const relativeFolder=path.join('exports','preview-captures',identifier,runId)
    const outputRoot=path.resolve(relativeFolder)
    await mkdir(outputRoot,{recursive:true})
    const host=request.headers.host||'127.0.0.1:5173';const origin=`http://${host}`
    const browser=await chromium.launch({headless:true});const report=[]
    try{
     const context=await browser.newContext()
     await context.addInitScript(data=>localStorage.setItem('advocacia-builder-preview',JSON.stringify(data)),body.data)
     for(const family of families)for(const viewport of viewports){
      const page=await context.newPage();const errors:string[]=[]
      page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});page.on('pageerror',error=>errors.push(error.message))
      await page.setViewportSize({width:viewport.width,height:viewport.height})
      await page.goto(`${origin}/?generatedPreview=1&family=${family}&capture=1`,{waitUntil:'networkidle',timeout:30_000})
      await page.evaluate(()=>document.fonts.ready)
      const metrics=await page.evaluate(()=>({overflow:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth),brokenImages:[...document.images].filter(image=>!image.complete||!image.naturalWidth).length,h1:document.querySelectorAll('h1').length}))
      const familyFolder=path.join(outputRoot,family);await mkdir(familyFolder,{recursive:true})
      const pageFile=path.join(familyFolder,`${viewport.id}-${viewport.width}x${viewport.height}.png`)
      await page.screenshot({path:pageFile,fullPage:true,animations:'disabled'})
      const navbar={mode:viewport.width<=900?'mobile':'desktop',triggerVisible:false,closed:true,opened:false,escaped:false,bodyUnlocked:true,panelFits:true}
      const trigger=page.locator(menuButton[family]);navbar.triggerVisible=await trigger.isVisible()
      if(viewport.width<=900){
       const panel=page.locator(menuPanel[family]);navbar.closed=!(await panel.isVisible().catch(()=>false))
       if(navbar.triggerVisible){await trigger.click();await page.waitForTimeout(350);navbar.opened=await panel.isVisible().catch(()=>false);navbar.panelFits=await panel.evaluate(element=>{const box=element.getBoundingClientRect();return box.left>=-1&&box.right<=innerWidth+1&&box.width<=innerWidth+1});await page.screenshot({path:path.join(familyFolder,`${viewport.id}-${viewport.width}x${viewport.height}-navbar-open.png`),animations:'disabled'});await page.keyboard.press('Escape');await page.waitForTimeout(350);navbar.escaped=!(await panel.isVisible().catch(()=>false));navbar.bodyUnlocked=await page.evaluate(()=>document.body.style.overflow!=='hidden')}
      }else navbar.closed=!navbar.triggerVisible
      report.push({family,viewport:viewport.id,file:path.relative(process.cwd(),pageFile),metrics,navbar,consoleErrors:errors})
      await page.close()
     }
     await context.close()
    }finally{await browser.close()}
    const failures=report.filter(item=>item.metrics.overflow||item.metrics.brokenImages||item.metrics.h1!==1||item.consoleErrors.length||!item.navbar.closed||(item.navbar.mode==='mobile'&&(!item.navbar.triggerVisible||!item.navbar.opened||!item.navbar.escaped||!item.navbar.bodyUnlocked||!item.navbar.panelFits)))
    await writeFile(path.join(outputRoot,'report.json'),`${JSON.stringify({identifier,createdAt:new Date().toISOString(),failures:failures.length,captures:report},null,2)}\n`)
    response.statusCode=200;response.setHeader('Content-Type','application/json');response.end(JSON.stringify({ok:true,folder:relativeFolder,failures:failures.length}))
   }catch(error){response.statusCode=500;response.setHeader('Content-Type','application/json');response.end(JSON.stringify({ok:false,message:error instanceof Error?error.message:'Falha inesperada na captura.'}))}
  })
 })}
 return{name:'preview-capture-api',configureServer:install,configurePreviewServer:install}
}

export default defineConfig({ plugins: [react(),captureApi(),pilotDevApi()] })
