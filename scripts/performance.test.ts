import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,appendFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {initPerformance,startPerformance,agentPerformance,processPerformance,measurePerformance,performanceEvents,flushPerformance,summarizePerformance,normalizeUsage,estimateTokenCost,intervalUnion,writePerformanceReport,type PerformanceConfig} from './lib/performance.ts'
import {runProcess} from './lib/pilot-process.mjs'
import {codexSessionMetadata,codexModelArgs} from './lib/codex-usage.ts'
import {auditPerformanceHistory} from './lib/performance-history.ts'

const config:PerformanceConfig={version:1,billingMode:'chatgpt-plan-or-credits',rates:[{provider:'test',model:'exact-test',effectiveAt:'2026-01-01',currency:'USD',source:'https://example.invalid/pricing',input:2,cachedInput:1,output:4,scenario:'Synthetic deterministic rate, not vendor price'}]}
const usage=normalizeUsage({input_tokens:100,cached_input_tokens:50,output_tokens:20,reasoning_output_tokens:4})
assert.equal(usage.totalTokens,120);assert.equal(estimateTokenCost(usage,'exact-test','test','2026-11-11',config).apiEquivalentUsd,.00023);assert.equal(estimateTokenCost(usage,'exact-test','test','2026-11-11',config).estimatedCashUsd,null)
assert.equal(estimateTokenCost(usage,'exact-test','test','2026-11-11',{...config,billingMode:'api'}).estimatedCashUsd,.00023)
assert.equal(estimateTokenCost(usage,'unknown','test','2026-11-11',config).apiEquivalentUsd,null)
assert.equal(normalizeUsage({input_tokens:100,output_tokens:10}).cachedInputTokens,null);assert.equal(normalizeUsage(null).totalTokens,null)
assert.equal(intervalUnion([[0,600],[400,900],[20,70]]),900)
const t=(ms:number)=>new Date(1762819200000+ms).toISOString(),events:any[]=[]
function span(id:string,stage:string,kind:string,a:number,b:number|null,extra:any={}){events.push({eventId:id+'s',event:'start',spanId:id,stage,operationId:id,kind,attempt:1,startedAt:t(a),timestamp:t(a),runId:'test',clientId:'hash',...extra});if(b!==null)events.push({eventId:id+'e',event:'finish',spanId:id,stage,operationId:id,status:'completed',finishedAt:t(b),timestamp:t(b),...extra})}
span('run','orchestration','stage',0,1000);span('a','generation','agent-turn',10,600,{usage,model:'exact-test',provider:'test',billingMode:'chatgpt-plan-or-credits'});span('b','visual-critique','agent-turn',400,900,{usage,model:'exact-test',provider:'test'});span('tool','context-read-tool','tool',20,70,{parentId:'a'})
const summary=summarizePerformance([...events,events[3]],config)
assert.equal(summary.durationMs,1000);assert.equal(summary.agentTurns,2);assert.equal(summary.toolCalls,1);assert.equal(summary.tokens.inputTokens,200);assert.equal(summary.tokens.totalTokens,240);assert.equal(summary.tokens.reasoningTokens,8);assert.equal(summary.actualCostUsd,null)
assert.equal(summary.agentUnattributedMs[0].durationMs,540)
assert.equal(summary.stages.find(s=>s.stage==='generation')!.toolCalls,1)
span('open','build','stage',950,null);assert.equal(summarizePerformance(events,config).openSpans,1)
const retryFixture=events.slice();span('qa-first','technical-qa','stage',1000,1100,{operationId:'qa'});events.at(-1).status='failed';span('browser-first','browser-screenshots','stage',1000,1100,{operationId:'browser',parentId:'qa-first'});events.at(-1).status='failed';span('qa-recovery','technical-qa','stage',1200,1300,{operationId:'qa',attempt:2});span('browser-recovery','browser-screenshots','stage',1200,1300,{operationId:'browser',attempt:2,parentId:'qa-recovery'});const recovered=summarizePerformance(events,config);assert.equal(recovered.retries,1);assert.equal(recovered.retriedSpanCount,2);events.splice(0,events.length,...retryFixture)

const home=mkdtempSync(join(tmpdir(),'performance-rollout-'))
const thread='00000000-0000-0000-0000-000000000001'
const rolloutDir=join(home,'sessions','2026','11','25')
mkdirSync(rolloutDir,{recursive:true})
const entry=(response_id:string,input_tokens:number,output_tokens:number)=>({type:'token_usage_record',payload:{response_id,usage:{input_tokens,output_tokens}}})
writeFileSync(join(rolloutDir,thread+'.jsonl'),[
 {type:'turn_context',payload:{model:'gpt-6-astra'}},entry('one',50,5),entry('one',50,5),entry('two',80,8),
].map(e=>JSON.stringify(e)).join('\n')+'\n{')
const responses=codexSessionMetadata(thread,'2026-11-25T15:00:00Z',home).responseUsage
assert.deepEqual(responses,{initialInputTokens:50,maxInputTokens:80,observedResponses:2,observedTotalTokens:143})
assert.equal(codexSessionMetadata(undefined).responseUsage,null)
assert.deepEqual(codexModelArgs({FACTORY_CODEX_MODEL:'gpt-6-astra'}),['--model','gpt-6-astra'])
assert.deepEqual(codexModelArgs({}),[])
const responseEvents=events.map(e=>e.kind==='agent-turn'||e.event==='finish'&&['a','b'].includes(e.spanId)?{...e,responseUsage:responses}:e)
const measuredSummary=summarizePerformance(responseEvents,config)
assert.deepEqual(measuredSummary.responseUsage,{initialInputTokens:50,maxInputTokens:80,observedResponses:4,observedTotalTokens:286})
assert.deepEqual(measuredSummary.costs[0].responseUsage,responses)
assert.equal(measuredSummary.tokens.totalTokens,240)
assert.equal(summary.responseUsage,null)

const root=mkdtempSync(join(tmpdir(),'performance-')),directory=join(root,'clients','private-person','runs','test'),marker='PRIVATE_PROMPT_SECRET_SK_EXAMPLE'
initPerformance(directory,config);const initial=startPerformance(directory,'factual-preparation');initial.finish();assert(!existsSync(directory));assert.equal(performanceEvents(directory).length,2)
mkdirSync(directory,{recursive:true});flushPerformance(directory);assert.equal(performanceEvents(directory).length,2)
const run=startPerformance(directory,'orchestration'),agent=agentPerformance(directory,'generation','creation')
agent.observe({type:'thread.started',thread_id:'00000000-0000-0000-0000-000000000000'})
agent.observe({type:'item.started',item:{id:'item-1',type:'command_execution',command:'Get-Content '+marker}})
agent.observe({type:'item.completed',item:{id:'item-1',type:'command_execution',status:'completed',aggregated_output:marker}})
agent.observe({type:'turn.completed',usage:{input_tokens:100,cached_input_tokens:50,output_tokens:20,reasoning_output_tokens:4}})
agent.observe({type:'turn.completed',usage:{input_tokens:100,cached_input_tokens:50,output_tokens:20,reasoning_output_tokens:4}})
agent.finish('completed',{model:'exact-test',provider:'test',billingMode:'chatgpt-plan-or-credits'})
const child=startPerformance(directory,'process-test');await runProcess(process.execPath,['-e','process.stdout.write("safe")'],{cwd:directory,onProcess:processPerformance(directory,child.id,'test-spawn')});child.finish()
const failed=startPerformance(directory,'retryable',{operationId:'same-operation'});failed.finish('failed',{error:Error(marker)})
const retry=startPerformance(directory,'retryable',{operationId:'same-operation'});retry.finish();run.finish()
appendFileSync(join(directory,'PERFORMANCE-TRACE.jsonl'),'partial invalid row')
const after=startPerformance(directory,'resume-boundary');after.finish()
mkdirSync(join(directory,'refinements/1/patch/site/src'),{recursive:true});mkdirSync(join(directory,'visual-critiques'),{recursive:true})
writeFileSync(join(directory,'factory.json'),JSON.stringify({refinement:{attempts:1}}))
writeFileSync(join(directory,'refinements/1/plan.json'),JSON.stringify({targetFiles:['site/src/a.css','site/src/b.tsx'],findings:[{criterion:'rhythm',viewport:390,action:marker}]}))
writeFileSync(join(directory,'refinements/1/patch/site/src/a.css'),'actual changed file')
writeFileSync(join(directory,'visual-critiques/visual-review-1.json'),JSON.stringify({disposition:'fix',refinementOutcome:{improved:false,reason:marker}}))
const measured=writePerformanceReport(directory)!
assert.equal(measured.refinementCycles[0].targetFileIds.length,2);assert.equal(measured.refinementCycles[0].changedFileIds.length,1);assert.equal(measured.refinementCycles[0].reassessment.improved,false)
assert.equal(measured.agentTurns,1);assert.equal(measured.tokens.totalTokens,120);assert.equal(measured.retries,1);assert.equal(measured.toolCalls,1);assert(measured.spans.some(s=>s.stage==='test-spawn'&&s.status==='completed'))
for(const name of ['PERFORMANCE-TRACE.jsonl','PERFORMANCE-SUMMARY.json','PERFORMANCE-REPORT.md']){const text=readFileSync(join(directory,name),'utf8');assert(!text.includes(marker));assert(!text.includes('private-person'))}
const blocked=join(root,'blocked');writeFileSync(blocked,'file prevents metric storage');initPerformance(blocked,config);assert.equal(await measurePerformance(blocked,'work',()=>42),42);assert.equal(writePerformanceReport(blocked),null)

const historical=join(root,'old');mkdirSync(historical);writeFileSync(join(historical,'factory.json'),JSON.stringify({demo:{calls:{creation:{status:'completed',threadId:'00000000-0000-0000-0000-000000000000',startedAt:t(0),finishedAt:t(1000),usage:{input_tokens:100,cached_input_tokens:50,output_tokens:20},error:marker}}},refinement:{attempts:0}}))
writeFileSync(join(historical,'creation.jsonl'),[JSON.stringify({type:'item.started',item:{type:'command_execution',command:marker}}),JSON.stringify({type:'turn.completed',usage:{input_tokens:100,cached_input_tokens:50,output_tokens:20}})].join('\n'))
const original=readFileSync(join(historical,'factory.json')),audit=auditPerformanceHistory(historical,join(root,'audit'),config)
assert.equal(audit.fullTaskDurationMs,null);assert.equal(audit.agentTurns,1);assert.equal(audit.toolCallsFromExec,1);assert.equal(audit.tokens.totalTokens,120);assert(audit.unavailable.some(x=>x.stage==='build'));assert(readFileSync(join(historical,'factory.json')).equals(original));assert(!readFileSync(join(root,'audit/PERFORMANCE-SUMMARY.json'),'utf8').includes(marker))
console.log('performance: PASS official token subset/dedup accounting, overlapping interval union, model-rate scenarios versus plan invoice, process-boundary observation, retry/open spans, durable preparation spool, truncated-row recovery, telemetry storage failure isolation, privacy, partial historical reconstruction without modifying old run. No paid model calls.')
