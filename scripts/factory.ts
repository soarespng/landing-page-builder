import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {freeDirectory,prepareFactory,generateFactory,buildFactory,factoryPrompt,read,siteHash} from './lib/factory.ts'
import {prepareVisualReview,prepareRefinement,applyVisualRefinement,resumeVisualRefinement} from './lib/factory-review.ts'
import {qaFactory} from './lib/factory-qa.ts'
import {recordArtReview} from './lib/art-direction.ts'
import {recordLegalReview} from './lib/legal-factory.ts'
import {recordReferenceCritique} from './lib/visual-references.ts'
const [command,...args]=process.argv.slice(2),options:Record<string,string>={}
for(let i=0;i<args.length;i+=2){if(!args[i].startsWith('--')||!args[i+1]||args[i+1].startsWith('--'))throw Error('Use --opção valor');options[args[i].slice(2)]=args[i+1]}
const allowed=['client','run','input','business-id','references','motion-version','minutes','max-tools','label','port','review','professional-brief','visual-assets','reference-repository','reference-query','build-ms','qa-ms','review-ms','max-refinements','max-patch-files','from']
for(const name of Object.keys(options))if(!allowed.includes(name))throw Error('Opção desconhecida: '+name)
const root=process.cwd(),directory=freeDirectory(root,options.client,options.run)
if(command==='prepare'||command==='run'){
 if(!options.input)throw Error('--input obrigatório')
 const stageLimits=Object.fromEntries([['build-ms','buildMs'],['qa-ms','qaMs'],['review-ms','reviewMs'],['max-refinements','maxRefinements'],['max-patch-files','maxPatchFiles']].filter(([flag])=>options[flag]!==undefined).map(([flag,key])=>[key,Number(options[flag])]))
 prepareFactory(root,directory,read(resolve(options.input)),{stageLimits,businessId:options['business-id'],referenceRepository:options['reference-repository']?resolve(options['reference-repository']):undefined,referenceQuery:options['reference-query']?read(resolve(options['reference-query'])):undefined,professionalBrief:options['professional-brief']?read(resolve(options['professional-brief'])):undefined,visualAssets:options['visual-assets']?read(resolve(options['visual-assets'])):undefined,references:options.references?readFileSync(resolve(options.references),'utf8'):undefined,motionVersion:options['motion-version'],minutes:options.minutes?Number(options.minutes):undefined,maxTools:options['max-tools']?Number(options['max-tools']):undefined})
}
if(command==='generate'||command==='run')await generateFactory(root,directory)
if(['build','run','resume'].includes(command)) {
 if(command==='resume'&&!existsSync(join(directory,'site/src/App.tsx')))throw Error('Criação interrompida sem App.tsx; arquivos/logs preservados. Resume não faz nova chamada de IA.')
 await buildFactory(root,directory)
}
if(['qa','run','resume'].includes(command)){
 const label=options.label||'initial',previous=join(directory,'qa',label,'report.json')
 const reuse=command==='resume'&&existsSync(previous)&&read(previous).hash===siteHash(directory)
 const report=reuse?read(previous):await qaFactory(directory,label)
 if(reuse){const state=read(join(directory,'factory.json'));state.qa={status:report.result,hash:report.hash,report:`qa/${label}/report.json`};const {writeFileSync}=await import('node:fs');writeFileSync(join(directory,'factory.json'),JSON.stringify(state,null,2)+'\n');console.log('QA preservado e reutilizado por hash; nenhuma geração ou captura repetida.')}
 if(report.result!=='PASS')process.exitCode=1
}
else if(command==='preview'){const {preview}=await import('vite');const server=await preview({root:join(directory,'site'),configFile:false,preview:{host:'127.0.0.1',port:Number(options.port||4195)}});server.printUrls()}
else if(command==='art-review'){if(!options.review)throw Error('--review obrigatório');console.log(recordArtReview(directory,read(resolve(options.review)),siteHash(directory)))}
else if(command==='visual-critique'){if(!options.review)throw Error('--review obrigatório');console.log(recordReferenceCritique(directory,read(resolve(options.review)),siteHash(directory)))}
else if(command==='legal-review'){if(!options.review)throw Error('--review obrigatório');console.log(recordLegalReview(directory,read(resolve(options.review)),siteHash(directory)))}
else if(command==='status')console.log(read(join(directory,'factory.json')))
else if(command==='prompt'){const path=join(directory,'creation-prompt.md');writeFileSync(path,factoryPrompt(directory),{flag:'wx'});console.log(path)}
else if(command==='review-prepare')console.log(prepareVisualReview(directory,options.label||'review'))
else if(command==='refinement-prepare')console.log(prepareRefinement(directory).path)
else if(command==='refine'){if(!options.from)throw Error('--from obrigatório');console.log(await applyVisualRefinement(root,directory,resolve(options.from)))}
else if(command==='refine-resume')console.log(await resumeVisualRefinement(root,directory))
else if(!['prepare','generate','build'].includes(command))throw Error('Comandos: prepare | prompt | generate | run | resume | build | qa | preview | review-prepare | visual-critique | refinement-prepare | refine | refine-resume | art-review | legal-review | status')
console.log(directory)
