import {appendFileSync,readFileSync,writeFileSync,existsSync,mkdirSync,openSync,readSync,closeSync,statSync} from 'node:fs'
import {join,basename,dirname,resolve} from 'node:path'
import {createHash,randomUUID} from 'node:crypto'

export type PriceRate={provider:string;model:string;effectiveAt:string;source:string;input:number;cachedInput:number;output:number;currency:'USD';scenario:string;additionalModalities?:{kind:string;unit:string;usdPerUnit:number}[]}
export type PerformanceConfig={version:1;rates:PriceRate[];billingMode?:'api'|'chatgpt-plan-or-credits'|'unknown'}
export const PERF_TRACE='PERFORMANCE-TRACE.jsonl'
const sha=(s:string)=>createHash('sha256').update(s).digest('hex')
const contexts=new Map<string,{config:PerformanceConfig;pending:any[];attempts:Map<string,number>;error:string|null}>()
const safeId=(v:unknown)=>typeof v==='string'&&/^[a-zA-Z0-9._:-]{1,160}$/.test(v)?v:null
const read=(f:string)=>JSON.parse(readFileSync(f,'utf8').replace(/^\uFEFF/,''))
const spool=(directory:string)=>join(dirname(directory),'.performance-'+sha(basename(directory)).slice(0,16)+'.jsonl')
function appendEvent(file:string,e:any){
 // A killed append may leave a partial row. Keep it, separate the next event and skip it on read.
 if(existsSync(file)&&statSync(file).size){const fd=openSync(file,'r');try{const last=Buffer.alloc(1);readSync(fd,last,0,1,statSync(file).size-1);if(last[0]!==10)appendFileSync(file,'\n')}finally{closeSync(fd)}}
 appendFileSync(file,JSON.stringify(e)+'\n')
}
export function validatePerformanceConfig(c:PerformanceConfig){
 if(c.version!==1||!Array.isArray(c.rates)||c.rates.length>100)throw Error('Invalid performance pricing configuration')
 for(const r of c.rates)if(!safeId(r.provider)||!safeId(r.model)||!/^\d{4}-\d\d-\d\d/.test(r.effectiveAt)||!r.scenario||r.currency!=='USD'||[r.input,r.cachedInput,r.output].some(n=>!Number.isFinite(n)||n<0)||!/^https:\/\/[^@\s?#]+$/.test(r.source))throw Error('Invalid dated price rate')
 return {version:1 as const,billingMode:['api','chatgpt-plan-or-credits','unknown'].includes(c.billingMode||'')?c.billingMode:'unknown',rates:c.rates.map(r=>({provider:r.provider,model:r.model,effectiveAt:r.effectiveAt,source:r.source,input:r.input,cachedInput:r.cachedInput,output:r.output,currency:'USD' as const,scenario:r.scenario.slice(0,600),additionalModalities:r.additionalModalities?.map(a=>({kind:a.kind,unit:a.unit,usdPerUnit:a.usdPerUnit}))}))}
}
export function initPerformance(directory:string,config?:PerformanceConfig){
 try{
  const key=resolve(directory);if(contexts.has(key))return
  const stored=join(directory,'PERFORMANCE-CONFIG.json');if(!config&&!existsSync(stored))return
  const c=validatePerformanceConfig(config||read(stored)),attempts=new Map<string,number>()
  for(const e of performanceEvents(directory))if(e.event==='start')attempts.set(e.operationId,Math.max(attempts.get(e.operationId)||0,e.attempt||1))
  contexts.set(key,{config:c,pending:!existsSync(join(directory,PERF_TRACE))?performanceEvents(directory):[],attempts,error:null});flushPerformance(directory)
 }catch{/* Metrics are best effort and never authorize, stop or change generation. */}
}
function context(directory:string){if(!contexts.has(resolve(directory)))initPerformance(directory);return contexts.get(resolve(directory))}
function event(directory:string,payload:any){
 const c=context(directory);if(!c)return
 const e={version:1,eventId:randomUUID(),timestamp:new Date().toISOString(),runId:safeId(basename(directory))||sha(basename(directory)).slice(0,16),clientId:sha(basename(dirname(dirname(directory)))).slice(0,16),...payload}
 try{if(!existsSync(directory)){mkdirSync(dirname(directory),{recursive:true});appendEvent(spool(directory),e);c.pending.push(e);return}flushPerformance(directory);appendEvent(join(directory,PERF_TRACE),e)}
 catch(error){c.error=sha(String(error))}
}
export function flushPerformance(directory:string){const c=contexts.get(resolve(directory));if(!c||!existsSync(directory))return;try{if(!existsSync(join(directory,'PERFORMANCE-CONFIG.json')))writeFileSync(join(directory,'PERFORMANCE-CONFIG.json'),JSON.stringify(c.config,null,2)+'\n');for(const e of c.pending)appendEvent(join(directory,PERF_TRACE),e);c.pending=[]}catch(error){c.error=sha(String(error))}}
export function performanceEvents(directory:string){
 try{return readFileSync(existsSync(join(directory,PERF_TRACE))?join(directory,PERF_TRACE):spool(directory),'utf8').split('\n').flatMap(line=>{try{return [JSON.parse(line)]}catch{return []}})}catch{return []}
}
export function normalizeUsage(u:any){
 const n=(v:any)=>Number.isSafeInteger(v)&&v>=0?v:null
 const input=n(u?.input_tokens),output=n(u?.output_tokens),cached=n(u?.cached_input_tokens),reasoning=n(u?.reasoning_output_tokens)
 return {inputTokens:input,cachedInputTokens:cached,outputTokens:output,reasoningTokens:reasoning,totalTokens:input!==null&&output!==null?input+output:null,source:'provider-reported CLI turn usage',reason:!u?'Provider did not return usage':null,unavailableFields:Object.entries({inputTokens:input,cachedInputTokens:cached,outputTokens:output,reasoningTokens:reasoning}).filter(([,v])=>v===null).map(([field])=>({field,reason:'Not exposed in provider event; no text-size estimate substituted'})),accounting:'Cached input is a subset of input; reasoning is a subset of output. Never add either twice.'}
}
export function startPerformance(directory:string,stage:string,options:{operationId?:string;parentId?:string;kind?:string;attempt?:number}={}){
 const c=context(directory),operationId=safeId(options.operationId)||safeId(stage)||'stage',attempt=options.attempt||((c?.attempts.get(operationId)||0)+1),spanId=randomUUID(),startedAt=new Date().toISOString()
 c?.attempts.set(operationId,attempt);event(directory,{event:'start',spanId,stage:safeId(stage),operationId,parentId:options.parentId||null,kind:options.kind||'stage',attempt,startedAt,status:'running',model:null,provider:null,toolCalls:null,error:null})
 let closed=false
 return {id:spanId,finish(status='completed',metadata:any={}){if(closed)return;closed=true;event(directory,{event:'finish',spanId,stage:safeId(stage),operationId,attempt,finishedAt:new Date().toISOString(),durationMs:Date.now()-Date.parse(startedAt),status:safeId(status),model:safeId(metadata.model),provider:safeId(metadata.provider),toolCalls:Number.isInteger(metadata.toolCalls)?metadata.toolCalls:null,threadId:safeId(metadata.threadId),requestId:safeId(metadata.requestId),requestIdUnavailableReason:metadata.requestId?null:'CLI exposes thread IDs, not individual provider HTTP request IDs',reasoningEffort:safeId(metadata.reasoningEffort),...(metadata.executor?{executor:metadata.executor}:{}),billingMode:metadata.billingMode||null,responseUsage:metadata.responseUsage??null,usage:metadata.usage?normalizeUsage(metadata.usage):null,error:metadata.error?{name:safeId(metadata.error?.name)||'Error',messageHash:sha(String(metadata.error)),detail:'Diagnostic content omitted from telemetry'}:null})}}
}
export async function measurePerformance<T>(d:string,stage:string,work:()=>Promise<T>|T,options:{operationId?:string;parentId?:string;kind?:string}={}){const s=startPerformance(d,stage,options);try{const result=await work();s.finish();return result}catch(error){s.finish('failed',{error});throw error}}
export function measurePerformanceSync<T>(d:string,stage:string,work:()=>T){const s=startPerformance(d,stage);try{const result=work();s.finish();return result}catch(error){s.finish('failed',{error});throw error}}
export function agentPerformance(directory:string,stage:string,operationId:string,direct=false){
 const outer=startPerformance(directory,stage,{operationId,kind:'agent-turn'}),tools=new Map<string,ReturnType<typeof startPerformance>>();let count=0,usage:any=null,threadId:string|null=null
 let planWindow=stage==='generation'&&!direct?startPerformance(directory,'visual-plan-observation-window',{parentId:outer.id,kind:'phase-window'}):null,implementationWindow:ReturnType<typeof startPerformance>|null=null
 return {id:outer.id,observe(e:any){
  if(e.type==='thread.started')threadId=safeId(e.thread_id)
  if(e.type==='turn.completed')usage=e.usage
  if(planWindow&&existsSync(join(directory,'ART-DIRECTION.json'))){planWindow.finish('artifact-observed');planWindow=null;implementationWindow=startPerformance(directory,'implementation-observation-window',{parentId:outer.id,kind:'phase-window'})}
  const item=e.item,id=safeId(item?.id)
  if(!id)return
  const tool=['command_execution','file_change','mcp_tool_call','collab_tool_call','image_generation_call','web_search'].includes(item.type)
  if(e.type==='item.started'&&tool&&!tools.has(id)){
   const paths=(item.changes||[]).map((c:any)=>String(c.path||'')).join(' '),command=String(item.command||'')
   const category=item.type==='file_change'?(/ART-DIRECTION|GENERATION-TRACE|semantic-plan/.test(paths)?'visual-planning-tool':'implementation-tool'):/Get-Content|\bcat\b|\brg\b|view_image|image.open/.test(command)?'context-read-tool':'agent-tool'
   tools.set(id,startPerformance(directory,category,{parentId:outer.id,operationId:operationId+':'+id,kind:'tool'}));count++
  }
  if(e.type==='item.completed'&&tools.has(id)){tools.get(id)!.finish(item.status==='failed'?'failed':'completed');tools.delete(id)}
 },finish(status:string,metadata:any={}){for(const s of tools.values())s.finish('interrupted');planWindow?.finish('artifact-unavailable');implementationWindow?.finish(status);outer.finish(status,{...metadata,usage:usage||metadata.usage,threadId:threadId||metadata.threadId,toolCalls:count})}}
}
/** Actual spawn/close observer: no command, args, stdout, prompt or environment is persisted. */
export function processPerformance(directory:string,parentId:string,stage:string){let span:ReturnType<typeof startPerformance>|undefined;return (e:any)=>{try{if(e.event==='spawn')span=startPerformance(directory,stage,{parentId,kind:'process'});if(e.event==='close')span?.finish(e.timedOut?'timeout':e.code===0?'completed':'failed')}catch{}}}
export function intervalUnion(intervals:number[][]){const sorted=intervals.filter(([a,b])=>Number.isFinite(a)&&Number.isFinite(b)&&b>=a).sort((a,b)=>a[0]-b[0]);let total=0,end=-Infinity;for(const [a,b] of sorted){total+=Math.max(0,b-Math.max(a,end));end=Math.max(end,b)}return total}
export function estimateTokenCost(usage:any,model:string|null,provider:string|null,at:string,config:PerformanceConfig){
 const rate=config.rates.filter(r=>r.model===model&&r.provider===provider&&r.effectiveAt<=at).sort((a,b)=>b.effectiveAt.localeCompare(a.effectiveAt))[0]
 if(!rate||usage?.inputTokens===null||usage?.outputTokens===null||usage?.cachedInputTokens===null||!usage)return {apiEquivalentUsd:null,estimatedCashUsd:null,actualUsd:null,marginalUsd:null,reason:!rate?'Exact model/provider/dated rate unavailable':'Provider usage incomplete'}
 const apiEquivalentUsd=(Math.max(0,usage.inputTokens-usage.cachedInputTokens)*rate.input+usage.cachedInputTokens*rate.cachedInput+usage.outputTokens*rate.output)/1e6
 return {apiEquivalentUsd,estimatedCashUsd:config.billingMode==='api'?apiEquivalentUsd:null,actualUsd:null,marginalUsd:null,rate,reason:config.billingMode==='api'?'Scenario estimate, not invoice; additional services excluded':'API-equivalent scenario only; ChatGPT plan/credits marginal invoice is not exposed'}
}
export function summarizePerformance(events:any[],config:PerformanceConfig){
 const unique=[...new Map(events.map(e=>[e.eventId,e])).values()],starts=new Map(unique.filter(e=>e.event==='start').map(e=>[e.spanId,e])),finishes=new Map(unique.filter(e=>e.event==='finish').map(e=>[e.spanId,e]))
 const spans=[...starts.values()].map(s=>({...s,...finishes.get(s.spanId),startedAt:s.startedAt,kind:s.kind,parentId:s.parentId,durationMs:finishes.has(s.spanId)?Math.max(0,Date.parse(finishes.get(s.spanId).finishedAt)-Date.parse(s.startedAt)):null,status:finishes.has(s.spanId)?finishes.get(s.spanId).status:'interrupted-or-open'}))
 const intervals=(rows:any[])=>rows.filter(s=>s.durationMs!==null).map(s=>[Date.parse(s.startedAt),Date.parse(s.finishedAt)])
 const allTimes=unique.flatMap(e=>[e.timestamp,e.startedAt,e.finishedAt].filter(Boolean).map(Date.parse)),first=allTimes.length?Math.min(...allTimes):null,last=allTimes.length?Math.max(...allTimes):null,wall=first!==null&&last!==null?last-first:null
 const active=intervalUnion(intervals(spans.filter(s=>s.stage==='orchestration'))),agents=spans.filter(s=>s.kind==='agent-turn'),tools=spans.filter(s=>s.kind==='tool'),usageRows=agents.filter(s=>!!s.usage)
 const sum=(k:string)=>usageRows.length===agents.length&&usageRows.every(s=>s.usage[k]!==null)?usageRows.reduce((n,s)=>n+s.usage[k],0):null
 const stageNames=[...new Set(spans.map(s=>s.stage))],stages=stageNames.map(stage=>{const rows=spans.filter(s=>s.stage===stage),durationMs=intervalUnion(intervals(rows));return {stage,executions:rows.length,complete:rows.every(r=>r.durationMs!==null),accumulatedMs:rows.reduce((n,s)=>n+(s.durationMs||0),0),durationMs,wallPercent:wall?100*durationMs/wall:null,agentTurns:rows.filter(s=>s.kind==='agent-turn').length,toolCalls:rows.filter(s=>s.kind==='tool').length+tools.filter(t=>rows.some(r=>r.kind==='agent-turn'&&t.parentId===r.spanId)).length}})
 const costs=agents.map(s=>({spanId:s.spanId,stage:s.stage,model:s.model||null,provider:s.provider||null,usage:s.usage||null,responseUsage:s.responseUsage??null,cost:estimateTokenCost(s.usage,s.model,s.provider,s.startedAt,{...config,billingMode:s.billingMode||config.billingMode})}))
 const measured=agents.map(s=>s.responseUsage)
 const responseUsage=measured.length&&measured.every(Boolean)?{
  initialInputTokens:measured[0].initialInputTokens,maxInputTokens:Math.max(...measured.map(s=>s.maxInputTokens)),
  observedResponses:measured.reduce((n,s)=>n+s.observedResponses,0),
  observedTotalTokens:measured.reduce((n,s)=>n+s.observedTotalTokens,0),
 }:null
 const billingModes=[...new Set(agents.map(s=>s.billingMode).filter(Boolean))],billingMode=billingModes.length===1?billingModes[0]:billingModes.length?'mixed':config.billingMode||'unknown'
 const stageDetails=stages.map(s=>{const calls=costs.filter(c=>c.stage===s.stage);const field=(k:string)=>calls.length&&calls.every(c=>c.usage?.[k]!==null&&c.usage?.[k]!==undefined)?calls.reduce((n,c)=>n+c.usage[k],0):null;return {...s,inputTokens:field('inputTokens'),cachedInputTokens:field('cachedInputTokens'),outputTokens:field('outputTokens'),reasoningTokens:field('reasoningTokens'),estimatedApiEquivalentUsd:calls.length&&calls.every(c=>c.cost.apiEquivalentUsd!==null)?calls.reduce((n,c)=>n+c.cost.apiEquivalentUsd!,0):null}})
 const retried=spans.filter(s=>s.attempt>1&&spans.some(p=>p.operationId===s.operationId&&p.attempt<s.attempt&&['failed','timeout','interrupted'].includes(p.status))),retryIds=new Set(retried.map(s=>s.spanId)),byId=new Map(spans.map(s=>[s.spanId,s]))
 const retryRecoveries=retried.filter(s=>{let parent=s.parentId;const visited=new Set<string>();while(parent&&!visited.has(parent)){if(retryIds.has(parent))return false;visited.add(parent);parent=byId.get(parent)?.parentId}return true})
 return {version:1,runId:unique[0]?.runId||null,clientId:unique[0]?.clientId||null,startedAt:first===null?null:new Date(first).toISOString(),finishedAt:last===null?null:new Date(last).toISOString(),durationMs:wall,activeWallMs:active,unobservedGapMs:wall===null?null:Math.max(0,wall-active),orchestrationResidualMs:Math.max(0,active-intervalUnion(intervals(spans.filter(s=>s.stage!=='orchestration')))),agentTurns:agents.length,responseUsage,providerRequestCount:null,providerRequestCountReason:'One CLI turn can contain multiple provider requests; request-level counts are not exposed by exec JSONL',toolCalls:tools.length,retries:retryRecoveries.length,retriedSpanCount:retried.length,retryOperations:retryRecoveries.map(s=>({spanId:s.spanId,stage:s.stage,attempt:s.attempt})),retryMeaning:'Recovery roots only; nested browser/capture retries belong to their QA recovery, not extra independent retries. Provider internal retries unavailable.',openSpans:spans.filter(s=>s.durationMs===null).length,tokens:{inputTokens:sum('inputTokens'),cachedInputTokens:sum('cachedInputTokens'),outputTokens:sum('outputTokens'),reasoningTokens:sum('reasoningTokens'),totalTokens:sum('totalTokens')},billingMode,costs,estimatedApiEquivalentUsd:costs.length&&costs.every(c=>c.cost.apiEquivalentUsd!==null)?costs.reduce((n,c)=>n+c.cost.apiEquivalentUsd!,0):null,actualCostUsd:null,marginalCostUsd:null,externalServiceCostUsd:null,stages:stageDetails,spans,agentUnattributedMs:agents.map(a=>({spanId:a.spanId,durationMs:a.durationMs===null?null:Math.max(0,a.durationMs-intervalUnion(intervals(tools.filter(t=>t.parentId===a.spanId)))),meaning:'Model computation, transport and unobserved waiting combined; not a measured reasoning duration'})),limitations:['Stage percentages may overlap because spans are nested; do not add them as wall time.','Missing/open intervals are not fabricated.','No prompts, commands, credentials or client text in this telemetry.','Cash invoice, marginal subscription usage and additional service charges unavailable.']}
}
export function writePerformanceReport(directory:string){
 try{flushPerformance(directory);const c=context(directory);if(!c)return null;const summary=summarizePerformance(performanceEvents(directory),c.config)
 const state=existsSync(join(directory,'factory.json'))?read(join(directory,'factory.json')):{},cycles=[] as any[]
 for(let index=1;index<=(state.refinement?.attempts||0);index++){const file=join(directory,'refinements',String(index),'plan.json');if(!existsSync(file))continue;const plan=read(file),critiqueFile=join(directory,'visual-critiques','visual-review-'+index+'.json'),critique=existsSync(critiqueFile)?read(critiqueFile):null,agent=summary.spans.find(s=>s.kind==='agent-turn'&&s.operationId==='visual-refine-'+index),cost=summary.costs.find(s=>s.spanId===agent?.spanId)
  cycles.push({index,problems:(plan.findings||[]).map((f:any)=>({criterion:safeId(f.criterion),viewport:f.viewport,actionHash:sha(String(f.action||''))})),targetFileIds:(plan.targetFiles||[]).map((f:string)=>sha(f).slice(0,16)),changedFileIds:(plan.targetFiles||[]).filter((f:string)=>existsSync(join(directory,'refinements',String(index),'patch',f))).map((f:string)=>sha(f).slice(0,16)),cycleDurationMs:summary.spans.find(s=>s.operationId==='refinement-cycle-'+index)?.durationMs??null,agentDurationMs:agent?.durationMs??null,tokens:agent?.usage||null,cost:cost?.cost||null,reassessment:critique?{disposition:critique.disposition,improved:critique.refinementOutcome?.improved??null,reasonHash:critique.refinementOutcome?sha(critique.refinementOutcome.reason):null}:null,privatePlan:'refinements/'+index+'/plan.json'})
 }
 const primaryStages=['factual-preparation','editorial-proposal','reference-context','asset-selection','asset-preparation','generation','dependency-install','build','technical-qa','visual-critique','visual-refine-1','visual-refine-2','delivery']
 const enriched=Object.assign(summary,{refinementCycles:cycles,bottlenecks:summary.stages.filter(s=>primaryStages.includes(s.stage)).sort((a,b)=>b.durationMs-a.durationMs).slice(0,3),explicitWaitMs:intervalUnion(summary.spans.filter(s=>s.kind==='wait'&&s.durationMs!==null).map(s=>[Date.parse(s.startedAt),Date.parse(s.finishedAt)])),unattributedWaitMs:null,exclusiveReasoningDurationMs:null,phaseWindowMeaning:'Plan/implementation observation windows include model, context reads and tools; token split inside a CLI turn unavailable.'})
 writeFileSync(join(directory,'PERFORMANCE-SUMMARY.json'),JSON.stringify({...summary,metricsStorageErrorHash:c.error},null,2)+'\n')
 const fmt=(v:any)=>v===null?'unavailable':String(Math.round(v)),rows=summary.stages.map(s=>`| ${s.stage} | ${fmt(s.durationMs)} | ${s.wallPercent?.toFixed(1)||'unavailable'}% | ${fmt(s.inputTokens)} / ${fmt(s.cachedInputTokens)} / ${fmt(s.outputTokens)} / ${fmt(s.reasoningTokens)} | ${s.estimatedApiEquivalentUsd===null?'unavailable':s.estimatedApiEquivalentUsd.toFixed(6)} |`).join('\n')
 writeFileSync(join(directory,'PERFORMANCE-REPORT.md'),`# Performance — ${summary.runId}\n\nWall: ${fmt(summary.durationMs)} ms. Active sessions: ${fmt(summary.activeWallMs)} ms. Unobserved gaps: ${fmt(summary.unobservedGapMs)} ms.\n\n| Stage | Interval union ms | Wall share (overlapping) | Tokens input / cache / output / reasoning | API-equivalent USD |\n| --- | ---: | ---: | ---: | ---: |\n${rows}\n\nRespostas com uso observável: ${JSON.stringify(summary.responseUsage)}. Métricas por turno no JSON.\n\nProvider-reported tokens: ${JSON.stringify(summary.tokens)}. Cached/reasoning tokens are subsets, never extra totals.\n\nCLI agent turns: ${summary.agentTurns}; provider HTTP request count unavailable. Tools: ${summary.toolCalls}; retries after observed failure: ${summary.retries}; open spans: ${summary.openSpans}. Refinement cycles: ${cycles.length}, with per-cycle problem/action hashes, file IDs, model duration, tokens, estimate and re-evaluation in JSON. Full problem/action text remains in private refinement plans.\n\nAPI-equivalent scenario: ${summary.estimatedApiEquivalentUsd===null?'unavailable':summary.estimatedApiEquivalentUsd.toFixed(6)+' USD'}. Actual invoice and marginal plan cost unavailable. Billing mode: ${summary.billingMode}. Rates/scenario and per-turn breakdown are in PERFORMANCE-SUMMARY.json.\n\nLargest primary work groups: ${enriched.bottlenecks.map(s=>s.stage+': '+s.durationMs+'ms').join('; ')}.\n\nArtifact-observation windows are not exclusive reasoning/editing times. Provider queue/transport/reasoning split unavailable; explicit host waits are measured separately.\n\n${summary.limitations.map(s=>'- '+s).join('\n')}\n`);return enriched
 }catch{return null}
}
