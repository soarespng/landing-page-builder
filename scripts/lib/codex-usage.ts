import {existsSync,readdirSync,readFileSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'

/** Read only named CLI thread rollouts; never auth.json or prompt/text payloads into telemetry. */
export function codexModelArgs(env=process.env){
 const model=env.FACTORY_CODEX_MODEL
 if(model&&!/^[a-zA-Z0-9._-]+$/.test(model))throw Error('FACTORY_CODEX_MODEL inválido.')
 return model?['--model',model]:[]
}

export function liteCodexOptions(env=process.env){
 const modelArgs=codexModelArgs(env)
 if(!modelArgs.length)throw Error('Defina FACTORY_CODEX_MODEL para a criação Lite.')
 const reasoningEffort=env.FACTORY_CODEX_REASONING_EFFORT??'low'
 if(!['none','minimal','low','medium','high','xhigh','max','ultra'].includes(reasoningEffort))
  throw Error('FACTORY_CODEX_REASONING_EFFORT inválido.')
 return {model:modelArgs[1],reasoningEffort,args:[
  '--ignore-user-config','--disable','plugins','--disable','remote_plugin','--disable','apps',
  ...modelArgs,'-c','model_reasoning_effort='+JSON.stringify(reasoningEffort),
 ]}
}

export function codexSessionMetadata(threadId:string|undefined,at=new Date().toISOString(),home=process.env.CODEX_HOME||join(homedir(),'.codex')){
 const empty={model:null as string|null,provider:null as string|null,reasoningEffort:null as string|null,reason:'CLI exec events omit model/provider; matching local rollout unavailable',path:null as string|null,responseUsage:null as {initialInputTokens:number;maxInputTokens:number;observedResponses:number;observedTotalTokens:number}|null}
 if(!threadId||!/^[-a-f0-9]{36}$/.test(threadId))return empty
 try{
  for(const offset of [-1,0,1]){const date=new Date(Date.parse(at)+offset*86400000),folder=join(home,'sessions',String(date.getUTCFullYear()),String(date.getUTCMonth()+1).padStart(2,'0'),String(date.getUTCDate()).padStart(2,'0'))
   if(!existsSync(folder))continue
   const names=readdirSync(folder).filter(n=>n.endsWith('.jsonl')&&n.includes(threadId))
   for(const name of names){const path=join(folder,name);if(statSync(path).size>32*1024*1024)continue
    const responses=new Map<string,{input:number;output:number}>()
    for(const line of readFileSync(path,'utf8').split('\n')){let e:any;try{e=JSON.parse(line)}catch{continue}
     if(e.type==='token_usage_record'){
       const {response_id,usage}=e.payload??{}
       if(typeof response_id==='string'&&Number.isSafeInteger(usage?.input_tokens)&&usage.input_tokens>=0&&Number.isSafeInteger(usage?.output_tokens)&&usage.output_tokens>=0)
         responses.set(response_id,{input:usage.input_tokens,output:usage.output_tokens})
     }
     if(e.type==='session_meta'&&typeof e.payload?.model_provider==='string')empty.provider=e.payload.model_provider
     if(e.type==='turn_context'){if(typeof e.payload?.model==='string')empty.model=e.payload.model;const effort=e.payload?.effort||e.payload?.collaboration_mode?.settings?.reasoning_effort;if(typeof effort==='string')empty.reasoningEffort=effort}
    }
    const values=[...responses.values()]
    if(values.length)empty.responseUsage={initialInputTokens:values[0].input,maxInputTokens:Math.max(...values.map(v=>v.input)),
      observedResponses:values.length,observedTotalTokens:values.reduce((n,v)=>n+v.input+v.output,0)}
    return {...empty,path,reason:empty.model?null:'Model unavailable in matching rollout'}
   }
  }
 }catch{}
 return empty
}
