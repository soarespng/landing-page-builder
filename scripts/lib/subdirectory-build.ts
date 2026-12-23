import {readFileSync,readdirSync,realpathSync} from 'node:fs'
import {isAbsolute,join,relative,resolve,sep} from 'node:path'
import ts from 'typescript'
import {build,type Plugin} from 'vite'
import {validatePublicSlug} from './central-manifest.ts'

/** Rewrites only parsed string literals that name public asset roots. */
export function prefixAssetLiterals(code:string,file:string,slug:string){
 validatePublicSlug(slug)
 const source=ts.createSourceFile(file,code,ts.ScriptTarget.Latest,true,/\.[jt]sx$/i.test(file)?ts.ScriptKind.TSX:ts.ScriptKind.TS)
 const edits:Array<{start:number;end:number;value:string}>=[]
 const visit=(node:ts.Node)=>{
  if((ts.isStringLiteral(node)||ts.isNoSubstitutionTemplateLiteral(node))&&/^\/(?:assets|fonts)\//.test(node.text))
   edits.push({start:node.getStart(source),end:node.end,value:JSON.stringify('/'+slug+node.text)})
  ts.forEachChild(node,visit)
 };visit(source)
 for(const edit of edits.sort((a,b)=>b.start-a.start))code=code.slice(0,edit.start)+edit.value+code.slice(edit.end)
 return code
}
/** Build into an operator-created empty staging directory; never modifies the original run. */
export async function buildSubdirectory(site:string,output:string,slug:string){
 validatePublicSlug(slug)
 const root=realpathSync(site),dest=realpathSync(output)
 if(root===dest||dest.startsWith(root+sep)||root.startsWith(dest+sep)||readdirSync(dest).length)throw Error('Staging deve ser vazio e separado da origem.')
 const plugin:Plugin={name:'factory-public-asset-base',enforce:'pre',transform(code,id){
  const path=id.split('?')[0],rel=relative(root,resolve(path))
  if(!rel||rel.startsWith('..')||isAbsolute(rel)||rel.split(/[\\/]/).includes('node_modules')||!/\.[jt]sx?$/i.test(path))return null
  return {code:prefixAssetLiterals(code,path,slug),map:null}
 }}
 await build({root,base:'/'+slug+'/',configFile:false,plugins:[plugin],logLevel:'error',build:{outDir:dest,emptyOutDir:false}})
 const inspect=(folder:string)=>{for(const e of readdirSync(folder,{withFileTypes:true}) as any[]){const p=join(folder,e.name);if(e.isSymbolicLink())throw Error('Link simbólico não permitido no build.');if(e.isDirectory())inspect(p);else if(/\.(?:html|js|css)$/i.test(e.name)){const text=readFileSync(p,'utf8');if(/(?:["'`]|url\(\s*)\/(?:assets|fonts)\//.test(text))throw Error('Recurso absoluto sem namespace no build: '+relative(dest,p))}}}
 inspect(dest)
 return {slug,output:dest,base:'/'+slug+'/',reviewRequired:true,remoteDeployment:false}
}
