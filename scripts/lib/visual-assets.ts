import {readFileSync,existsSync,mkdirSync,copyFileSync,realpathSync} from 'node:fs'
import {resolve,relative,isAbsolute,join,dirname} from 'node:path'
import {createHash} from 'node:crypto'

export const ASSET_FILE='VISUAL-ASSETS.json'
export type VisualAsset={file:string,target:string,sourceUrl:string,author:string,license:string,licenseUrl:string,verifiedAt:string,usage:string,alt:string,kind:'context'|'authorized-professional'|'font',permission?:string}
export type AssetInput={version:1,assets:VisualAsset[]}
const forbidden=/googleusercontent\.com|streetviewpixels|maps\.google|google\.com\/maps/i
export function stageVisualAssets(root:string,directory:string,input:AssetInput){
  if(input.version!==1||!Array.isArray(input.assets))throw Error('Manifesto visual inválido.')
  const targets=new Set<string>(),assets=input.assets.map(a=>{
    for(const key of ['file','target','sourceUrl','author','license','licenseUrl','verifiedAt','usage','alt','kind'] as const)if(typeof a[key]!=='string'||!a[key].trim())throw Error('Asset sem proveniência: '+key)
    if(!['context','authorized-professional','font'].includes(a.kind)||a.kind==='authorized-professional'&&!a.permission?.trim())throw Error('Foto profissional exige autorização explícita.')
    for(const value of [a.sourceUrl,a.licenseUrl]){const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||forbidden.test(value))throw Error('Origem visual não permitida.')}
    if(!/^\d{4}-\d{2}-\d{2}$/.test(a.verifiedAt)||!Number.isFinite(Date.parse(a.verifiedAt)))throw Error('Data de verificação visual inválida.')
    if(!/^[a-z0-9][a-z0-9/_-]*\.(?:jpg|jpeg|png|webp|avif|woff2?|ttf|txt)$/i.test(a.target)||a.target.includes('..')||targets.has(a.target.toLowerCase()))throw Error('Destino visual inválido ou duplicado.')
    targets.add(a.target.toLowerCase())
    const source=realpathSync(resolve(root,a.file)),rel=relative(realpathSync(root),source)
    if(rel.startsWith('..')||isAbsolute(rel))throw Error('Asset deve estar no workspace privado.')
    const bytes=readFileSync(source),ext=a.target.split('.').pop()!.toLowerCase()
    if(['jpg','jpeg'].includes(ext)&&!(bytes[0]===255&&bytes[1]===216)||ext==='png'&&bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||ext==='webp'&&bytes.subarray(8,12).toString()!=='WEBP')throw Error('Asset não corresponde ao formato declarado.')
    const destination=join(directory,'site/public/assets',a.target)
    if(existsSync(destination))throw Error('Asset existente preservado: '+a.target)
    return {...a,source,destination,bytes,sha256:createHash('sha256').update(bytes).digest('hex')}
  })
  // Validate the entire input before copying any asset. No network, generation or image alteration here.
  for(const a of assets){mkdirSync(dirname(a.destination),{recursive:true});copyFileSync(a.source,a.destination)}
  return {version:1,verification:'Operator-supplied license/provenance; not automatic rights certification.',assets:assets.map(({source,destination,bytes,...a})=>({...a,url:'./assets/'+a.target,availability:'local-file-verified'}))}
}
