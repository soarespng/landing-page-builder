import assert from 'node:assert/strict'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {resolve,dirname,join,relative} from 'node:path'
import ts from 'typescript'
const walk=(dir:string):string[]=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)])
const pkg=JSON.parse(readFileSync('package.json','utf8'))
for(const dependency of ['@puckeditor/core','lucide-react','@vitejs/plugin-react'])assert(!pkg.dependencies?.[dependency]&&!pkg.devDependencies?.[dependency])
const dependencies=new Set([...Object.keys(pkg.dependencies||{}),...Object.keys(pkg.devDependencies||{})])
for(const file of [...walk('scripts'),...walk('src')].filter(f=>/\.(?:tsx?|mjs)$/.test(f))){
 for(const reference of ts.preProcessFile(readFileSync(file,'utf8'),true,true).importedFiles){const name=reference.fileName
  if(name.startsWith('.')){const target=resolve(dirname(file),name);assert(!relative(process.cwd(),target).startsWith('archive'),`Runtime imports archive: ${file}`);assert([target,target+'.ts',target+'.tsx',target+'.mjs'].some(existsSync),`Missing import ${file}: ${name}`)}
  else if(!name.startsWith('node:')){const key=name.startsWith('@')?name.split('/').slice(0,2).join('/'):name.split('/')[0];assert(dependencies.has(key),`Undeclared ${name}`)}
 }
}
for(const command of Object.values(pkg.scripts) as string[])for(const path of command.match(/scripts\/[a-zA-Z0-9/_.-]+/g)||[])assert(existsSync(path),`Missing CLI target ${path}`)
assert(!existsSync('src/App.tsx'));assert(!existsSync('vite.config.ts'))
for(const file of ['README.md',...walk('docs').filter(f=>f.endsWith('.md'))]){
 const content=readFileSync(file,'utf8');for(const match of content.matchAll(/\]\(([^)]+)\)/g)){
  const link=match[1].split('#')[0];if(!link||/^(?:https?:|mailto:)/.test(link))continue
  const target=resolve(dirname(file),link)
  const historicalRun=relative(process.cwd(),target).split(/[\\/]/)
  if(historicalRun[0]==='clients'&&historicalRun[2]==='runs'&&historicalRun[3]&&
    !existsSync(join(...historicalRun.slice(0,4))))continue
  assert(existsSync(target),`Missing documentation link ${file}: ${link}`)
 }
}
console.log('factory-structure: PASS (no active builder dependencies/archive imports; CLI/doc links verified; previous projects outside workspace)')
