import {readFileSync,existsSync,mkdirSync,copyFileSync,realpathSync,writeFileSync} from 'node:fs'
import {resolve,relative,isAbsolute,join,dirname,win32} from 'node:path'
import {createHash} from 'node:crypto'
import type {Page} from 'playwright'

export const ASSET_FILE='VISUAL-ASSETS.json'
export type VisualAsset={file:string,target:string,sourceUrl:string,author:string,license:string,licenseUrl:string,verifiedAt:string,usage:string,alt:string,kind:'context'|'authorized-professional'|'font',permission?:string}
export type AssetInput={version:1,assets:VisualAsset[]}
const forbidden=/googleusercontent\.com|streetviewpixels|maps\.google|google\.com\/maps/i
export function inspectVisualAsset(root:string,a:VisualAsset,directory?:string){
  for(const key of ['file','target','sourceUrl','author','license','licenseUrl','verifiedAt','usage','alt','kind'] as const)
    if(typeof a[key]!=='string'||!a[key].trim())throw Error('Asset sem proveniência: '+key)
  if(!['context','authorized-professional','font'].includes(a.kind)||a.kind==='authorized-professional'&&!a.permission?.trim())throw Error('Foto profissional exige autorização explícita.')
  for(const value of [a.sourceUrl,a.licenseUrl]){const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||forbidden.test(value))throw Error('Origem visual não permitida.')}
  if(!/^\d{4}-\d{2}-\d{2}$/.test(a.verifiedAt)||!Number.isFinite(Date.parse(a.verifiedAt)))throw Error('Data de verificação visual inválida.')
  if(!/^[a-z0-9][a-z0-9/_-]*\.(?:jpg|jpeg|png|webp|avif|woff2?|ttf|txt)$/i.test(a.target)||a.target.includes('..'))throw Error('Destino visual inválido.')
  const workspace=realpathSync(root)
  const parts=(path:string)=>path.toLowerCase().split(/[\\/]/)
  const owner=directory?parts(relative(workspace,resolve(directory))):[]
  const validatePath=(path:string)=>{
    const segments=parts(path)
    if(isAbsolute(path)||win32.isAbsolute(path)||segments.includes('..')||/^[a-z]:/i.test(path))
      throw Error('Caminho de asset visual inválido: '+a.file)
    if(segments.some(segment=>['runs','snapshots','archive','_audits','exports'].includes(segment))||
      (segments[0]==='clients'&&(owner[0]!=='clients'||segments[1]!==owner[1]||segments[1]?.startsWith('_'))))
      throw Error('Asset visual depende de outro cliente ou de artefato de execução: '+a.file+'. Use visual-assets/ ou mídia permanente do próprio cliente.')
  }
  validatePath(a.file)
  let source:string
  try{source=realpathSync(resolve(workspace,a.file))}
  catch(error){
    if((error as NodeJS.ErrnoException).code==='ENOENT')
      throw Error('Arquivo visual não encontrado: '+a.file+' (destino: '+a.target+'). Confira o manifesto antes de gerar.',{cause:error})
    throw error
  }
  validatePath(relative(workspace,source))
  const bytes=readFileSync(source),ext=a.target.split('.').pop()!.toLowerCase()
  if(['jpg','jpeg'].includes(ext)&&!(bytes[0]===255&&bytes[1]===216)||ext==='png'&&bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||ext==='webp'&&bytes.subarray(8,12).toString()!=='WEBP')throw Error('Asset não corresponde ao formato declarado.')
  return {source,bytes,ext,sha256:createHash('sha256').update(bytes).digest('hex')}
}

/** Automated curation accepts JPEG and PNG with readable dimensions; browsers check decoding on use. */
export function catalogRasterDimensions(bytes:Buffer,ext:string){
  if(ext==='png'&&bytes.length>=45&&bytes.subarray(12,16).toString()==='IHDR'&&bytes.subarray(-8,-4).toString()==='IEND')
    return {width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)}
  if(!['jpg','jpeg'].includes(ext)||bytes.subarray(-2).toString('hex')!=='ffd9')return null
  for(let i=2;i+8<bytes.length;){
    if(bytes[i++]!==255)return null
    while(bytes[i]===255)i++
    if(i+2>=bytes.length)return null
    const marker=bytes[i++],length=bytes.readUInt16BE(i)
    if(length<2||i+length>bytes.length)return null
    if([0xc0,0xc1,0xc2].includes(marker)&&length>=8)return {width:bytes.readUInt16BE(i+5),height:bytes.readUInt16BE(i+3)}
    if(marker===0xda)return null
    i+=length
  }
  return null
}
export async function unlabeledContextualMedia(page:Page,targets:string[]){
 if(!targets.length)return []
 return page.evaluate(targets=>{
  const missing=new Set<string>()
  for(const element of document.querySelectorAll('body *')){
   if(!element.checkVisibility({visibilityProperty:true,opacityProperty:true})||!element.getBoundingClientRect().width)continue
   const source=element instanceof HTMLImageElement?element.currentSrc:getComputedStyle(element).backgroundImage
   const caption=element.closest('figure')?.querySelector('figcaption')
   for(const target of targets){
    if(!source.includes('/assets/'+target))continue
    if(!caption?.checkVisibility({visibilityProperty:true,opacityProperty:true})||
      !caption.getBoundingClientRect().height||!/ilustrativ[ao]/iu.test(caption.textContent??''))missing.add(target)
   }
  }
  return [...missing]
 },targets)
}
export function stageVisualAssets(root:string,directory:string,input:AssetInput){
  if(input.version!==1||!Array.isArray(input.assets))throw Error('Manifesto visual inválido.')
  const targets=new Set<string>(),assets=input.assets.map(a=>{
    const {source,bytes,sha256}=inspectVisualAsset(root,a,directory)
    if(targets.has(a.target.toLowerCase()))throw Error('Destino visual inválido ou duplicado.')
    targets.add(a.target.toLowerCase())
    const destination=join(directory,'site/public/assets',a.target)
    if(existsSync(destination))throw Error('Asset existente preservado: '+a.target)
    return {...a,source,destination,bytes,sha256}
  })
  // Validate the entire input before copying any asset. No network, generation or image alteration here.
  for(const a of assets){mkdirSync(dirname(a.destination),{recursive:true});copyFileSync(a.source,a.destination)}
  return {version:1,verification:'Operator-supplied license/provenance; not automatic rights certification.',assets:assets.map(({source,destination,bytes,...a})=>({...a,url:'./assets/'+a.target,availability:'local-file-verified'}))}
}

/** Public assets are URLs, never TypeScript modules. Repair only an exact authorised legacy import. */
export function validateLiteAssetReferences(directory:string){
 const manifest=join(directory,ASSET_FILE)
 if(!existsSync(manifest))return {repaired:0}
 const targets=new Set(JSON.parse(readFileSync(manifest,'utf8')).assets.map((a:VisualAsset)=>a.target))
 const app=join(directory,'site','src','App.tsx')
 if(!existsSync(app))return {repaired:0}
 let source=readFileSync(app,'utf8'),repaired=0
 source=source.replace(/^(\s*)import\s+([A-Za-z_$][\w$]*)\s+from\s+['"](?:\.\.\/|\.\/)+assets\/([^'"\\/]+)['"];?\s*$/gm,(_line,indent,name,target)=>{
   if(!targets.has(target))throw Error('Import de asset não autorizado: '+target)
   repaired++
   return `${indent}const ${name} = '/assets/${target}';`
 })
 const invalid=[...source.matchAll(/from\s+['"](?:\.\.\/|\.\/)+assets\/([^'"\\/]+)['"]/g)]
 if(invalid.length)throw Error('Import de asset Lite inválido ou ambíguo: '+invalid.map(m=>m[1]).join(', '))
 const urls=[...source.matchAll(/\/assets\/([^'"`\\/]+)/g)].map(m=>m[1])
 for(const target of urls)if(!targets.has(target))throw Error('URL de asset não autorizado: '+target)
 if(repaired)writeFileSync(app,source,'utf8')
 return {repaired}
}
