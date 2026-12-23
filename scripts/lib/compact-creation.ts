import {copyFileSync,existsSync,mkdirSync,mkdtempSync,readFileSync,realpathSync,rmSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {basename,dirname,isAbsolute,join,relative,resolve,sep} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {ReferenceRepository,type ReferencePacket} from './visual-references.ts'
import {COMMERCIAL_MATRIX,COMMERCIAL_PLAN} from './commercial-plan.ts'
import {ART_FILE} from './art-direction.ts'
import {ASSET_FILE} from './visual-assets.ts'
import type {VisualCard} from './creation-visuals.ts'
import {REGISTER_FILE} from './demo-content.ts'

const hash=(file:string)=>createHash('sha256').update(readFileSync(file)).digest('hex')
export const creationOutputs=[COMMERCIAL_PLAN,ART_FILE,'GENERATION-TRACE.json',REGISTER_FILE,'semantic-plan.md','factual-review.md','RESULTS.md']
const inputFiles=[COMMERCIAL_MATRIX,ASSET_FILE]
const textAssets=['.json','.md','.html','.tsx','.ts','.css','.txt','.cjs']

export function compactReferences(repository:string,packet:ReferencePacket){
 const library=new ReferenceRepository(repository)
 return packet.references.map((reference,index)=>{
  const options=reference.captures.filter(c=>c.region==='opening')
  const captures=[options.find(c=>c.width>=1000),options.find(c=>c.width<=500)].map((capture,view)=>{
   if(!capture)throw Error('Referência sem abertura desktop/mobile: '+reference.id)
   return {source:library.capture(capture),path:'references/'+(index+1)+'-'+(view?'mobile':'desktop')+'.png',sha256:capture.sha256}
  })
  return {id:reference.id,url:reference.url,techniques:reference.techniques,rights:reference.rights.scope,notes:reference.observation.notes,captures}
 })
}

export function creationVisualGroups(workspace:string,references:ReturnType<typeof compactReferences>){
 const manifest=join(workspace,ASSET_FILE)
 const assets=existsSync(manifest)?JSON.parse(readFileSync(manifest,'utf8')).assets:[]
 const referenceCards:VisualCard[]=references.flatMap(ref=>ref.captures.map(capture=>({
  label:ref.id+' · '+(capture.path.includes('-mobile')?'mobile':'desktop'),
  original:capture.path,sha256:capture.sha256,source:ref.url,license:ref.rights,
 })))
 const photoCards:VisualCard[]=assets.filter((asset:any)=>asset.kind!=='font').map((asset:any)=>({
  label:asset.target,original:'site/public/assets/'+asset.target,sha256:asset.sha256,source:asset.sourceUrl,
  license:[asset.license,asset.licenseUrl,asset.author].filter(Boolean).join(' · '),
 }))
 return [{name:'references',cards:referenceCards},{name:'photos',cards:photoCards}]
}

export function prepareCompactWorkspace(directory:string,state:any,files:(directory:string)=>string[],
 references:ReturnType<typeof compactReferences>,includePlans=false,lite=false){
 const temp=realpathSync(tmpdir()),workspace=mkdtempSync(join(temp,'factory-creation-'))
 const dispose=()=>{
  if(dirname(workspace)!==temp||!basename(workspace).startsWith('factory-creation-'))throw Error('Workspace de criação fora do espaço temporário.')
  rmSync(workspace,{recursive:true,force:true})
 }
 try{
  const copy=(source:string,target:string)=>{
   const dest=join(workspace,target)
   mkdirSync(dirname(dest),{recursive:true})
   copyFileSync(source,dest)
  }
  const protectedFiles=new Map<string,string>()
  const protect=(source:string,target:string)=>{
   copy(source,target)
   protectedFiles.set(target,hash(join(workspace,target)))
  }
  for(const name of lite?[]:inputFiles)if(existsSync(join(directory,name)))protect(join(directory,name),name)
  for(const reference of references)for(const capture of reference.captures)protect(capture.source,capture.path)
  for(const file of files(join(directory,'site'))){
   const name=relative(directory,file)
   protect(file,name)
  }
  if(includePlans)for(const name of [COMMERCIAL_PLAN,ART_FILE])if(existsSync(join(directory,name)))copy(join(directory,name),name)
  const write=(name:string,data:string)=>{
   const file=join(workspace,name)
   writeFileSync(file,data,{flag:'wx'})
   protectedFiles.set(name,hash(file))
  }
  if(!lite){
   const {pipelineVersion,visualQualityVersion,commercialMatrixHash,artDirectionRequired}=state
   write('factory.json',JSON.stringify({pipelineVersion,visualQualityVersion,commercialMatrixHash,artDirectionRequired}))
   const checker=fileURLToPath(new URL('../compact-plan-check.ts',import.meta.url))
   const tsx=fileURLToPath(new URL('../../node_modules/tsx/dist/cli.mjs',import.meta.url))
   write('CHECK-PLANS.cjs',"const {spawnSync}=require('node:child_process');\n"+
     "const result=spawnSync(process.execPath,"+JSON.stringify([tsx,checker])+",{cwd:__dirname,stdio:'inherit'});\n"+
     "if(result.error)throw result.error;\nprocess.exitCode=result.status??1;\n")
  }
  const sizes=()=>{
   const staged=files(workspace)
   return {files:staged.length,bytes:staged.reduce((n,f)=>n+readFileSync(f).length,0),
     textBytes:staged.filter(f=>textAssets.some(ext=>f.endsWith(ext))).reduce((n,f)=>n+readFileSync(f).length,0)}
  }
  const importOutputs=()=>{
   if(lite)throw Error('Saídas Lite são entregues somente pelo JSON estruturado.')
   // Enumerate once before writing to avoid copying from a staging tree containing symlinks.
   const staged=files(workspace).map(f=>relative(workspace,f))
   const mayEdit=(name:string)=>name.startsWith(join('site','src')+sep)&&
     !['BusinessMap.tsx','business-location.json','WhatsAppIcon.tsx'].includes(relative(join('site','src'),name))
   for(const [name,digest] of protectedFiles){
    if(mayEdit(name))continue
    const file=join(workspace,name)
    if(!existsSync(file)||hash(file)!==digest)throw Error('Insumo protegido do workspace alterado: '+name)
   }
   for(const name of staged){
    if(name!=='creation-result.md'&&!creationOutputs.includes(name)&&!mayEdit(name)&&!name.startsWith(join('site','public','assets')+sep))continue
    const source=join(workspace,name),target=resolve(directory,name),rel=relative(directory,target)
    if(rel.startsWith('..')||isAbsolute(rel))throw Error('Saída fora da execução: '+name)
    if(protectedFiles.get(name)===hash(source))continue
    mkdirSync(dirname(target),{recursive:true})
    copyFileSync(source,target)
   }
  }
  return {directory:workspace,dispose,importOutputs,sizes}
 }catch(error){dispose();throw error}
}

