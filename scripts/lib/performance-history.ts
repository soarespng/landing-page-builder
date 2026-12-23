import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync,statSync} from 'node:fs'
import {join,basename,dirname} from 'node:path'
import {createHash} from 'node:crypto'
import {normalizeUsage,summarizePerformance,type PerformanceConfig,PERF_TRACE} from './performance.ts'
import {codexSessionMetadata} from './codex-usage.ts'

const read=(p:string)=>JSON.parse(readFileSync(p,'utf8'))
const digest=(s:string)=>createHash('sha256').update(s).digest('hex')
/** Reconstruct only measured/dated evidence. Never write the old run, copy prompts, or invent missing stage times. */
export function auditPerformanceHistory(source:string,output:string,config:PerformanceConfig){
 if(existsSync(output))throw Error('Historical audit output already exists; preserve evidence.')
 const state=read(join(source,'factory.json')),runId=basename(source),clientId=digest(basename(dirname(dirname(source)))).slice(0,16),events:any[]=[],calls:any[]=[],unavailable:any[]=[]
 const push=(value:any)=>events.push({version:1,eventId:digest(JSON.stringify(value)),runId,clientId,...value})
 for(const [key,call] of Object.entries(state.demo?.calls||{}) as [string,any][]){
  const log=join(source,key==='creation'?'creation.jsonl':'demo-agents/'+key+'/events.jsonl'),lines=existsSync(log)?readFileSync(log,'utf8').split('\n').flatMap(l=>{try{return [JSON.parse(l)]}catch{return []}}):[]
  const reported=[...lines].reverse().find((e:any)=>e.type==='turn.completed')?.usage||call.usage,metadata=codexSessionMetadata(call.threadId,call.startedAt),spanId=digest(key).slice(0,24),stage=key==='creation'?'generation':key.startsWith('visual-review')?'visual-critique':key
  const model=metadata.model,provider=metadata.provider
  if(call.startedAt&&call.finishedAt){push({event:'start',timestamp:call.startedAt,startedAt:call.startedAt,spanId,stage,operationId:key,kind:'agent-turn',attempt:1,status:'running'});push({event:'finish',timestamp:call.finishedAt,finishedAt:call.finishedAt,spanId,stage,operationId:key,status:call.status,usage:normalizeUsage(reported),model,provider,reasoningEffort:metadata.reasoningEffort,responseUsage:metadata.responseUsage,billingMode:'unknown',requestId:null,requestIdUnavailableReason:'Historical exec events expose thread ID only',threadId:call.threadId})}
  else unavailable.push({stage,metric:'durationMs',reason:'Start/end timestamps absent'})
  const toolCalls=lines.filter(e=>e.type==='item.started'&&['command_execution','file_change','mcp_tool_call','collab_tool_call','web_search','image_generation_call'].includes(e.item?.type)).length
  calls.push({stage,key,threadId:call.threadId,model,provider,startedAt:call.startedAt||null,finishedAt:call.finishedAt||null,durationMs:call.startedAt&&call.finishedAt?Date.parse(call.finishedAt)-Date.parse(call.startedAt):null,toolCalls,usage:normalizeUsage(reported),usageMatchesManifest:JSON.stringify(reported)===JSON.stringify(call.usage),nativeSessionFound:!!metadata.path})
  // Native response item timestamps recover tool boundary intervals, not exclusive process/CPU time.
  if(metadata.path){const active=new Map<string,any>();for(const line of readFileSync(metadata.path,'utf8').split('\n')){let e:any;try{e=JSON.parse(line)}catch{continue}const p=e.payload;if(e.type!=='response_item'||!e.timestamp)continue
    if(['function_call','custom_tool_call'].includes(p?.type)&&p.call_id){const id=digest(key+':'+p.call_id).slice(0,24);active.set(p.call_id,{id,at:e.timestamp});push({event:'start',timestamp:e.timestamp,startedAt:e.timestamp,spanId:id,parentId:spanId,stage:'historical-agent-tool',operationId:id,kind:'tool',attempt:1,status:'running'})}
    if(['function_call_output','custom_tool_call_output'].includes(p?.type)&&active.has(p.call_id)){const t=active.get(p.call_id);push({event:'finish',timestamp:e.timestamp,finishedAt:e.timestamp,spanId:t.id,stage:'historical-agent-tool',operationId:t.id,status:'completed'});active.delete(p.call_id)}
   }}
 }
 const qaRoot=join(source,'qa'),artifacts=existsSync(qaRoot)?readdirSync(qaRoot).filter(n=>existsSync(join(qaRoot,n,'report.json'))).map(label=>{const file=join(qaRoot,label,'report.json'),q=read(file);return {label,result:q.result,artifactModifiedAt:statSync(file).mtime.toISOString(),durationMs:null,reason:'Filesystem timestamp is not stage duration; old report has no stage start/end'}}):[]
 for(const stage of ['factual-preparation','editorial-proposal','reference-retrieval','asset-preparation','build','technical-qa','browser-screenshots','delivery','operator-code-work'])unavailable.push({stage,metric:'durationMs',reason:'No instrumented start/end in V4; not inferred from file timestamps'})
 mkdirSync(output,{recursive:true});writeFileSync(join(output,PERF_TRACE),events.map(e=>JSON.stringify(e)).join('\n')+'\n')
 const summary={...summarizePerformance(events,config),historical:true,billingModeAtHistoricalExecution:'unavailable',currentAuthenticationNotHistoricalProof:true,userApproximateBaselineMs:47*60000,baselineProvenance:'User-reported approximate task duration, not a measured run interval',toolCallsFromExec: calls.reduce((n,c)=>n+c.toolCalls,0),calls,qaArtifacts:artifacts,refinementCycles:state.refinement?.attempts||0,fullTaskDurationMs:null,unavailable}
 writeFileSync(join(output,'PERFORMANCE-SUMMARY.json'),JSON.stringify(summary,null,2)+'\n')
 const rows=calls.map(c=>`| ${c.key} | ${c.durationMs??'unavailable'} | ${c.toolCalls} | ${c.usage.inputTokens} / ${c.usage.cachedInputTokens} / ${c.usage.outputTokens} / ${c.usage.reasoningTokens} |`).join('\n')
 writeFileSync(join(output,'PERFORMANCE-REPORT.md'),`# Historical performance audit\n\nRun ${runId}; client ${clientId}. The approximately 47-minute baseline is user-reported, not measured telemetry. Full task duration unavailable.\n\n| CLI stage | Measured host interval ms | Tool starts in exec log | Official tokens input/cache/output/reasoning |\n| --- | ---: | ---: | ---: |\n${rows}\n\nCLI turns: ${calls.length}. Refinement cycles: ${summary.refinementCycles}. QA artifacts: ${artifacts.length} (not stage durations).\n\nActual invoice/marginal cost and historical billing mode unavailable. Configured short-context API-equivalent scenario: ${summary.estimatedApiEquivalentUsd??'unavailable'} USD, not actual spend.\n\nThree largest recoverable model intervals: ${[...calls].sort((a,b)=>(b.durationMs||0)-(a.durationMs||0)).slice(0,3).map(c=>c.key+': '+c.durationMs+'ms').join('; ')}. Native tool intervals overlap model turns and must not be added as wall time. Reading/planning/model computation/network cannot be separated completely.\n\nUnavailable metrics: ${unavailable.map(x=>x.stage+'.'+x.metric).join(', ')}.\n\nOld run untouched; only whitelisted IDs/timestamps/usage/provider metadata were exported.\n`)
 return summary
}
