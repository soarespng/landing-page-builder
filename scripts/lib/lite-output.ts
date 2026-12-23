import {linkSync,lstatSync,mkdtempSync,readFileSync,realpathSync,statSync,unlinkSync,rmdirSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import ts from 'typescript'
import {validateLiteAssetReferences} from './visual-assets.ts'

export const LITE_OUTPUT_SCHEMA={
 type:'object',
 properties:{appTsx:{type:'string'},stylesCss:{type:'string'}},
 required:['appTsx','stylesCss'],
 additionalProperties:false,
}

export function persistLiteOutput(directory:string,response:string,telemetry:{bytes:number;parsing:string}){
 const raw=readFileSync(response)
 telemetry.bytes=raw.length
 let value:unknown
 try{value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw))}
 catch{telemetry.parsing='invalid-json';throw Error('Resposta Lite JSON inválida ou truncada.')}
 telemetry.parsing='invalid-output'
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==2||
   !('appTsx' in value)||typeof value.appTsx!=='string'||!value.appTsx.trim()||
   !('stylesCss' in value)||typeof value.stylesCss!=='string'||!value.stylesCss.trim())
  throw Error('Resposta Lite deve conter somente appTsx e stylesCss completos.')
 const {appTsx,stylesCss}=value
 const app=ts.createSourceFile('App.tsx',appTsx,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)
 const hasDefault=app.statements.some(node=>ts.isExportAssignment(node)&&!node.isExportEquals||
  ts.canHaveModifiers(node)&&ts.getModifiers(node)?.some(m=>m.kind===ts.SyntaxKind.DefaultKeyword)||
  ts.isExportDeclaration(node)&&!node.moduleSpecifier&&node.exportClause&&ts.isNamedExports(node.exportClause)&&
  node.exportClause.elements.some(specifier=>specifier.name.text==='default'))
 const diagnostics=ts.transpileModule(appTsx,{fileName:'App.tsx',reportDiagnostics:true,
  compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.ESNext}}).diagnostics
 if(!hasDefault||diagnostics?.some(d=>d.category===ts.DiagnosticCategory.Error))
  throw Error('Resposta Lite contém App.tsx inválido ou sem export default.')
 // Use the same CSS parser already supplied by Vite.
 const require=createRequire(import.meta.url)
 const {parse}=createRequire(require.resolve('vite/package.json'))('postcss')
 let css
 try{css=parse(stylesCss)}
 catch{throw Error('Resposta Lite contém styles.css inválido.')}
 if(!css.nodes.some((node:{type:string})=>node.type!=='comment'))
  throw Error('Resposta Lite contém styles.css sem estilos.')
 telemetry.parsing='valid'

 const src=join(realpathSync(directory),'site','src')
 if(realpathSync(src)!==src)throw Error('Diretório Lite de saída fora do caminho esperado.')
 const outputs=[['App.tsx',appTsx],['styles.css',stylesCss]]
 const staging=mkdtempSync(join(src,'.lite-output-'))
 const staged:string[]=[],committed:string[]=[]
 try{
  for(const [name,content] of outputs){
   const path=join(staging,name)
   staged.push(name)
   writeFileSync(path,content,{flag:'wx'})
  }
  for(const name of staged){
   // Creating a hard link publishes the complete file and fails if an edit arrived meanwhile.
   linkSync(join(staging,name),join(src,name))
   committed.push(name)
  }
 }catch(error){
  for(const name of committed){
   const target=join(src,name)
   const published=lstatSync(target,{throwIfNoEntry:false,bigint:true})
   const original=statSync(join(staging,name),{bigint:true})
   if(published?.dev===original.dev&&published.ino===original.ino)unlinkSync(target)
  }
  throw error
 }finally{
  for(const name of staged)if(lstatSync(join(staging,name),{throwIfNoEntry:false}))unlinkSync(join(staging,name))
  rmdirSync(staging)
 }
 validateLiteAssetReferences(directory)
}
