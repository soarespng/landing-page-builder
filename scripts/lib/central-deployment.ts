import {createHash} from 'node:crypto'
import {cpSync,existsSync,mkdirSync,readFileSync,readdirSync,realpathSync,renameSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {dirname,isAbsolute,join,relative,resolve,sep} from 'node:path'
import {validatePublicSlug} from './central-manifest.ts'

type Entry={slug:string,source:string}
const digest=(value:Buffer|string)=>createHash('sha256').update(value).digest('hex')
const portable=(root:string,target:string)=>{const base=resolve(root),resolved=resolve(base,isAbsolute(target)?target:target);if(resolved===base||!resolved.startsWith(base+sep))throw Error('Caminho fora da área permitida.');return resolved}
function list(root:string){const base=realpathSync(root),walk=(folder:string):string[]=>readdirSync(folder,{withFileTypes:true}).flatMap(item=>{const path=join(folder,item.name);if(item.isSymbolicLink())throw Error('Links simbólicos não são aceitos no artefato central.');return item.isDirectory()?walk(path):[path]}).sort();return walk(base)}
function copyChecked(source:string,destination:string){
 const root=realpathSync(source);if(!statSync(root).isDirectory()||!existsSync(join(root,'index.html')))throw Error('Cada entrada central exige um build estático com index.html.')
 for(const file of list(root)){const rel=relative(root,file).replaceAll('\\','/');if(/(^|\/)(?:\.env|factory\.json|operation\.json|VISUAL-CONTEXT\.json|package-lock\.json)$/i.test(rel))throw Error('Arquivo privado recusado: '+rel);const to=join(destination,rel);mkdirSync(dirname(to),{recursive:true});cpSync(file,to)}
}
export function buildCentralArtifact(root:string,output:string,entries:Entry[]){
 if(!Array.isArray(entries)||entries.length===0)throw Error('A central exige ao menos uma fixture ou demonstração elegível.')
 const seen=new Set<string>();for(const entry of entries){validatePublicSlug(entry.slug);if(seen.has(entry.slug))throw Error('Slug duplicado no artefato central.');seen.add(entry.slug);if(typeof entry.source!=='string'||!entry.source)throw Error('Fonte da entrada inválida.')}
 const dest=portable(root,output);if(existsSync(dest))throw Error('Staging existente preservado; escolha um diretório novo.')
 const tmp=dest+'.tmp-'+Date.now();mkdirSync(tmp,{recursive:true})
 try{
  writeFileSync(join(tmp,'index.html'),'<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="robots" content="noindex,nofollow,noarchive"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Central de demonstrações</title><main><h1>Central de demonstrações</h1><p>Entrada técnica privada. Nenhuma demonstração é listada nesta página.</p></main>','utf8')
  writeFileSync(join(tmp,'robots.txt'),'User-agent: *\nDisallow: /\n','utf8')
  const files:any[]=[]
  for(const entry of entries){const source=portable(root,entry.source);copyChecked(source,join(tmp,entry.slug));for(const file of list(join(tmp,entry.slug))){const rel=relative(tmp,file).replaceAll('\\','/');files.push({path:rel,sha256:digest(readFileSync(file))})}}
  writeFileSync(join(tmp,'vercel.json'),JSON.stringify({headers:[{source:'/(.*)',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow, noarchive'},{key:'X-Content-Type-Options',value:'nosniff'}]}]},null,2)+'\n','utf8')
  writeFileSync(join(tmp,'PUBLIC-MANIFEST.json'),JSON.stringify({version:1,kind:'fixture-or-authorized-demo-artifact',entries:entries.map(x=>({slug:x.slug})),files},null,2)+'\n','utf8')
  renameSync(tmp,dest)
 }catch(error){rmSync(tmp,{recursive:true,force:true});throw error}
 return {directory:dest,entries:entries.map(x=>x.slug),files:list(dest).length,hash:digest(list(dest).map(f=>relative(dest,f)+'\0'+digest(readFileSync(f))).join('\n'))}
}
