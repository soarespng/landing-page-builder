import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {cpSync,existsSync,mkdirSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {dirname,join,relative,resolve,sep} from 'node:path'

const hash=(value:Buffer|string)=>createHash('sha256').update(value).digest('hex')
function walk(folder:string):string[]{return readdirSync(folder,{withFileTypes:true}).flatMap(item=>{if(['node_modules','dist','.git'].includes(item.name))return [];const p=join(folder,item.name);if(item.isSymbolicLink())throw Error('Exportação não aceita links simbólicos.');return item.isDirectory()?walk(p):[p]}).sort()}
function safeDestination(root:string,dest:string){const value=resolve(dest);if(value===resolve(root)||value.startsWith(resolve(root)+sep))throw Error('Destino de exportação deve ficar fora da Factory.');return value}
export function exportIndependentProject(root:string,client:string,run:string,destination:string){
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(client)||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(run))throw Error('Cliente ou run inválido.')
 const site=join(root,'clients',client,'runs',run,'site'),dest=safeDestination(root,destination)
 if(!existsSync(join(site,'package.json'))||!existsSync(join(site,'src'))||existsSync(dest))throw Error(existsSync(dest)?'Destino existente preservado.':'Run sem projeto Vite exportável.')
 const forbidden=/(^|\\|\/)(?:node_modules|dist|\.git)(?:\\|\/|$)/i
 mkdirSync(dest,{recursive:true});try{
  for(const file of walk(site)){const rel=relative(site,file);if(forbidden.test(rel))continue;const output=join(dest,rel);mkdirSync(dirname(output),{recursive:true});cpSync(file,output)}
  if(!existsSync(join(dest,'vite.config.ts')))writeFileSync(join(dest,'vite.config.ts'),"import {defineConfig} from 'vite'\nexport default defineConfig({base:'/'})\n",'utf8')
  writeFileSync(join(dest,'pnpm-workspace.yaml'),'allowBuilds:\n  esbuild: true\n','utf8')
  const lock=join(root,'pnpm-lock.yaml');if(!existsSync(lock))throw Error('pnpm-lock.yaml ausente na Factory.');cpSync(lock,join(dest,'pnpm-lock.yaml'))
  // pnpm validates the importer section against package.json. Regenerate only that
  // portable lock in the isolated destination, never in the Factory itself.
  const corepack=join(dirname(process.execPath),'node_modules','corepack','dist','corepack.js')
  if(!existsSync(corepack))throw Error('Corepack local indisponível para preparar o lockfile portátil.')
  const generated=spawnSync(process.execPath,[corepack,'pnpm','install','--lockfile-only','--ignore-scripts'],{cwd:dest,encoding:'utf8',windowsHide:true})
  if(generated.status!==0)throw Error('Falha ao gerar lockfile portátil: '+(generated.stderr||generated.stdout))
  rmSync(join(dest,'node_modules'),{recursive:true,force:true})
  if(!existsSync(join(dest,'pnpm-lock.yaml')))throw Error('Não foi possível preparar lockfile portátil.')
  const licenses=walk(join(site,'public')).filter(f=>/license|ofl/i.test(relative(site,f))).map(file=>({path:relative(site,file).replaceAll('\\','/'),sha256:hash(readFileSync(file))}))
  writeFileSync(join(dest,'ASSET-LICENSES.json'),JSON.stringify({version:1,licenses},null,2)+'\n','utf8')
  writeFileSync(join(dest,'README.md'),'# Projeto exportado\n\nProjeto React/Vite independente exportado pela Landing Page Factory.\n\n```powershell\ncorepack pnpm install --frozen-lockfile\ncorepack pnpm build\ncorepack pnpm preview\n```\n\nA exportação não autoriza publicação nem ativa contatos pendentes.\n','utf8')
 }catch(error){rmSync(dest,{recursive:true,force:true});throw error}
 return {directory:dest,files:walk(dest).length,hash:hash(walk(dest).map(f=>relative(dest,f)+'\0'+hash(readFileSync(f))).join('\n'))}
}
