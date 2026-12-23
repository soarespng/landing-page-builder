import {resolve,join} from 'node:path'
import {initBatch,batchPath,runBatch,retryJob,recordReview,applyCorrection,publishJob,exportBatch} from './lib/factory-batch.ts'
import {read} from './lib/factory.ts'
import {existsSync} from 'node:fs'
import {describeRun} from './lib/run-evidence.ts'
const [command,...args]=process.argv.slice(2),options:Record<string,string>={}
for(let i=0;i<args.length;i+=2){if(!args[i].startsWith('--')||!args[i+1]||args[i+1].startsWith('--'))throw Error('Use --opção valor');options[args[i].slice(2)]=args[i+1]}
for(const key of Object.keys(options))if(!['config','batch','job','stage','review','from','authorization','recover'].includes(key))throw Error('Opção desconhecida: '+key)
const root=process.cwd()
if(command==='init'){console.log(initBatch(root,{...read(resolve(options.config)),productVersion:6}));process.exit(0)}
const directory=batchPath(root,options.batch)
if(['run','resume','validate'].includes(command)){
 const state=await runBatch(root,directory,{}, {job:options.job,recover:options.recover==='true',validationOnly:command==='validate'});console.table(state.jobs.map((j:any)=>({id:j.id,status:j.status,url:j.url||'',error:j.lastError||''})));if(state.jobs.some((j:any)=>j.status==='failed'))process.exitCode=1
}else if(command==='retry'){await retryJob(directory,options.job,options.stage);console.log('Retry autorizado; execute resume.')}
else if(command==='review')await recordReview(directory,read(resolve(options.review)))
else if(command==='correct')await applyCorrection(root,directory,options.job,options.from)
else if(command==='export')console.log((await exportBatch(directory,options.job)).output)
else if(command==='publish')console.log((await publishJob(root,directory,options.job,read(resolve(options.authorization)))).url)
else if(command==='status'){
 const state=read(join(directory,'batch.json'))
 const jobs=state.jobs.filter((job:any)=>!options.job||job.id===options.job)
 if(options.job&&!jobs.length)throw Error('Job inexistente.')
 const evidence=jobs.map((job:any)=>existsSync(join(job.directory,'factory.json'))
   ? describeRun(job.directory,{job,artifact:join(directory,'batch.json')})
   : {job:job.id,recordedStatus:job.status,preparation:{status:job.stages?.prepare?.status==='failed'?'failed':'pending',reason:'Factory manifest not created.'}})
 console.log(JSON.stringify({budget:state.budget,spent:state.spent,evidence},null,2))
}
else throw Error('Comandos: init | run | resume | retry | validate | review | correct | export | publish | status')
