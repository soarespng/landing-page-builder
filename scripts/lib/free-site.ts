import {existsSync,mkdirSync,writeFileSync,copyFileSync,realpathSync} from 'node:fs'
import {join,resolve,relative,isAbsolute} from 'node:path'

// Shared by the generation prompt, scaffold instructions and validator.
export const CONTENT_FILE='src/content.json'
export const CONTENT_CONTRACT=`${CONTENT_FILE} é o arquivo obrigatório de textos, links, contatos e imagens. A raiz deve ser um objeto JSON; chaves e estrutura interna são livres por página. Importe esses dados no React. Módulos auxiliares podem derivar valores, mas não substituem este arquivo.`
export const CONTENT_FREE_CONTRACT='Conteúdo e composição livres em React/TypeScript, CSS, módulos locais ou JSON opcional. Não criar schema, propriedades editáveis ou compatibilidade com editor; nenhuma abstração para edição futura é exigida.'
export const FREE_MAIN_SOURCE="import React from 'react';\nimport {createRoot} from 'react-dom/client';\nimport App from './App';\ncreateRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);\n"

export function freeDirectory(root:string,client:string,run:string) {
  if(![client,run].every(v=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v||''))) throw new Error('Informe --client e --run como slugs.')
  const target=resolve(root,'clients',client,'runs',run)
  let ancestor=target
  while(!existsSync(ancestor)) ancestor=resolve(ancestor,'..')
  const rel=relative(realpathSync(root),realpathSync(ancestor))
  if(rel.startsWith('..')||isAbsolute(rel)) throw new Error('Pasta fora do workspace.')
  return target
}
export function scaffoldFreeSite(root:string,directory:string,contentMode:'free'|'legacy-json'='legacy-json',includeLegacyMap=true) {
  const site=join(directory,'site')
  mkdirSync(join(site,'src'),{recursive:true});mkdirSync(join(site,'public','fonts'),{recursive:true})
  const files:Record<string,string>={
    'package.json':JSON.stringify({name:'client-landing-page',private:true,version:'0.1.0',type:'module',scripts:{dev:'vite --host 127.0.0.1',build:'tsc --noEmit && vite build',preview:'vite preview --host 127.0.0.1'},dependencies:{react:'18.3.1','react-dom':'18.3.1'},devDependencies:{'@types/react':'18.3.31','@types/react-dom':'18.3.7',typescript:'5.6.3',vite:'5.4.21'}},null,2)+'\n',
    'index.html':'<!doctype html><html lang="pt-BR"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/><meta name="robots" content="noindex,nofollow"/><title>Prévia conceitual</title></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>\n',
    'tsconfig.json':JSON.stringify({compilerOptions:{target:'ES2022',lib:['ES2022','DOM','DOM.Iterable'],module:'ESNext',moduleResolution:'Bundler',jsx:'react-jsx',strict:true,skipLibCheck:true,esModuleInterop:true,resolveJsonModule:true,noEmit:true},include:['src']},null,2),
    'src/main.tsx':FREE_MAIN_SOURCE,
    'README.md':`# Site independente — preview\n\nInstale com pnpm install. Execute pnpm dev ou pnpm build. Publique somente após aprovação e confirmação factual. Não depende do Studio/Puck. ${contentMode==='free'?CONTENT_FREE_CONTRACT:CONTENT_CONTRACT} Composição própria em src/. Preserve revisões manuais; gere outra execução para uma nova proposta.\n`
  }
  for(const [name,value] of Object.entries(files)) if(!existsSync(join(site,name))) writeFileSync(join(site,name),value)
  const mapSource=join(site,'src','LocationMap.tsx')
  if(includeLegacyMap&&!existsSync(mapSource))copyFileSync(new URL('../fixtures/LocationMap.tsx',import.meta.url),mapSource)
  for(const file of ['CormorantGaramond-Variable.ttf','CormorantGaramond-OFL.txt','Manrope-Variable.ttf','Manrope-OFL.txt']) {
    const dest=join(site,'public','fonts',file)
    if(!existsSync(dest)) copyFileSync(join(root,'public','fonts',file),dest)
  }
  return site
}
