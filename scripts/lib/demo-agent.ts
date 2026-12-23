import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {checkCodex,runProcess} from './pilot-process.mjs'
import {read} from './factory.ts'
import {agentPerformance,processPerformance} from './performance.ts'
import {codexSessionMetadata,codexModelArgs} from './codex-usage.ts'

export type DemoAgentBudget={maxCalls:number;maxReportedTokens:number;maxTools:number;timeoutMs:number;maxEstimatedUsd:number|null;pricing:null|{input:number;cached:number;output:number;source:string}}
export function demoAgentBudget(input:Partial<DemoAgentBudget>={},refinements=1):DemoAgentBudget{
 const b={maxCalls:2+2*refinements,maxReportedTokens:2000000,maxTools:8,timeoutMs:600000,maxEstimatedUsd:null,pricing:null,...input}
 if(!Number.isInteger(b.maxCalls)||b.maxCalls<1||b.maxCalls>6||!Number.isInteger(b.maxReportedTokens)||b.maxReportedTokens<1000||b.maxReportedTokens>10000000||!Number.isInteger(b.maxTools)||b.maxTools<0||b.maxTools>24||!Number.isInteger(b.timeoutMs)||b.timeoutMs<1000||b.timeoutMs>900000)throw Error('Orçamento de agentes inválido.')
 if(b.maxEstimatedUsd!==null&&(!Number.isFinite(b.maxEstimatedUsd)||b.maxEstimatedUsd<0||!b.pricing))throw Error('Teto estimado exige preços explícitos; custo desconhecido não é zero.')
 if(b.pricing&&(!b.pricing.source||[b.pricing.input,b.pricing.cached,b.pricing.output].some(n=>!Number.isFinite(n)||n<0)))throw Error('Preços explícitos inválidos.')
 return b
}
const save=(d:string,s:any)=>writeFileSync(join(d,'factory.json'),JSON.stringify(s,null,2)+'\n')
export function admitDemoCall(directory:string,key:string){
 const s=read(join(directory,'factory.json')),b=s.demo.agentBudget,calls=s.demo.calls||{}
 if(calls[key])throw Error('Etapa de IA já iniciada; inspecione saída existente, sem retry automático: '+key)
 if(existsSync(join(directory,'demo-agents',key,'events.jsonl'))||existsSync(join(directory,'demo-agents',key,'result.json')))throw Error('Artefatos anteriores sem registro de consumo; reconciliar evidência antes de admitir etapa: '+key)
 if(Object.keys(calls).length>=b.maxCalls)throw Error('Limite de chamadas do demo atingido.')
 let tokens=0,usd=0
 for(const c of Object.values(calls) as any[]){if(c.status==='completed'&&!c.usage)throw Error('Consumo anterior desconhecido; não admitir outra chamada como custo zero.');if(c.usage){tokens+=(c.usage.input_tokens||0)+(c.usage.output_tokens||0);if(b.pricing)usd+=(Math.max(0,(c.usage.input_tokens||0)-(c.usage.cached_input_tokens||0))*b.pricing.input+(c.usage.cached_input_tokens||0)*b.pricing.cached+(c.usage.output_tokens||0)*b.pricing.output)/1e6}}
 if(tokens>=b.maxReportedTokens||b.maxEstimatedUsd!==null&&usd>=b.maxEstimatedUsd)throw Error('Orçamento reportado/estimado atingido; nenhuma próxima chamada.')
 calls[key]={status:'running',startedAt:new Date().toISOString(),actualUsd:null};s.demo.calls=calls;save(directory,s)
 return b as DemoAgentBudget
}
export function demoResourceUsage(state:any){
 const calls=Object.values(state.demo.calls||{}) as any[],budget=state.demo.agentBudget,known=calls.every(c=>c.status==='completed'&&!!c.usage)
 const input=calls.reduce((n,c)=>n+(c.usage?.input_tokens||0),0),cached=calls.reduce((n,c)=>n+(c.usage?.cached_input_tokens||0),0),output=calls.reduce((n,c)=>n+(c.usage?.output_tokens||0),0)
 const estimate=known&&budget.pricing?((input-cached)*budget.pricing.input+cached*budget.pricing.cached+output*budget.pricing.output)/1e6:null
 return {calls:calls.length,usageComplete:known,inputTokens:known?input:null,cachedInputTokens:known?cached:null,outputTokens:known?output:null,reportedTotal:known?input+output:null,estimatedUsd:estimate,actualUsd:null,reportedLimitExceeded:known&&input+output>budget.maxReportedTokens||estimate!==null&&budget.maxEstimatedUsd!==null&&estimate>budget.maxEstimatedUsd,limitation:'Token and estimate thresholds are post-turn admission controls, not guaranteed provider billing caps.'}
}
export function finishDemoCall(directory:string,key:string,patch:any){const s=read(join(directory,'factory.json'));Object.assign(s.demo.calls[key],patch,{finishedAt:new Date().toISOString()});s.demo.resourceUsage=demoResourceUsage(s);save(directory,s)}
/** Explicitly budgeted, isolated CLI turn. Reviewer/refiner are read-only; host validates and applies output. */
export async function demoAgent(directory:string,key:string,prompt:string,images:string[],schema:any,dependencies:any={}){
 const budget=admitDemoCall(directory,key),folder=join(directory,'demo-agents',key);mkdirSync(folder,{recursive:true})
 writeFileSync(join(folder,'prompt.md'),prompt);writeFileSync(join(folder,'schema.json'),JSON.stringify(schema,null,2))
 const output=join(folder,'result.json');let calls=0,usage:any=null,threadId:string|undefined
 const perf=agentPerformance(directory,key.startsWith('visual-review')?'visual-critique':key,key);let cliMetadata:any={},perfStatus='failed'
 try{
  const cli=await(dependencies.check||checkCodex)(directory)
  cliMetadata=cli
  const args=[...cli.command.slice(1),'exec',...codexModelArgs(),'--disable','multi_agent','--cd',directory,'--sandbox','read-only','--json','--color','never','--output-schema',join(folder,'schema.json'),'--output-last-message',output,...images.flatMap(p=>['--image',p]),'-']
  await(dependencies.run||runProcess)(cli.command[0],args,{cwd:directory,stdin:prompt,timeoutMs:budget.timeoutMs,log:join(folder,'events'),onProcess:processPerformance(directory,perf.id,'model-executor'),onLine:(line:string)=>{
   let e:any;try{e=JSON.parse(line)}catch{return}
   try{perf.observe(e)}catch{}
   if(e.type==='thread.started')threadId=e.thread_id
   if(e.type==='turn.completed')usage=e.usage
   if(e.type==='item.started'&&['command_execution','file_change','mcp_tool_call','collab_tool_call','image_generation_call','web_search'].includes(e.item?.type)){calls++;if(e.item.type!=='command_execution'||calls>budget.maxTools)return false}
  }})
  if(!existsSync(output))throw Error('CLI não produziu saída estruturada.')
  const value=JSON.parse(readFileSync(output,'utf8'));finishDemoCall(directory,key,{status:'completed',usage,threadId,toolCalls:calls,images:images.map(p=>({path:p})),cliVersion:cli.version,output:'demo-agents/'+key+'/result.json'})
  perfStatus='completed';return value
 }catch(error){finishDemoCall(directory,key,{status:'failed',usage,threadId,toolCalls:calls,error:String(error)});throw error}
 finally{const metadata=codexSessionMetadata(threadId);perf.finish(perfStatus,{...metadata,usage,billingMode:cliMetadata.billingMode,threadId})}
}
export const objectSchema=(properties:Record<string,any>)=>({type:'object',additionalProperties:false,properties,required:Object.keys(properties)})
export const stringSchema={type:'string'}
export const stringsSchema={type:'array',items:stringSchema}
