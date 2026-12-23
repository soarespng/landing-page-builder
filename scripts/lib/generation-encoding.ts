import {readFileSync,writeFileSync,existsSync,mkdirSync,cpSync,readdirSync,lstatSync,realpathSync} from 'node:fs'
import {join,relative} from 'node:path'
import {createHash} from 'node:crypto'
import ts from 'typescript'

const sha=(s:string|Buffer)=>createHash('sha256').update(s).digest('hex')
/** Recover only literal Unicode lost by Windows PowerShell's ASCII pipe to Node.
 * Parse tool-log scripts as data; NEVER execute/replay commands or invent replacement copy.
 * Ambiguous mappings and prepared factual contracts are never touched.
 */
export function recoverGenerationEncoding(directory:string){
 const log=join(directory,'creation.jsonl'),report=join(directory,'ENCODING-RECOVERY.json')
 if(!existsSync(log)||existsSync(report))return
 const candidates=new Map<string,Set<string>>()
 const add=(original:string)=>{const damaged=original.replace(/[^\x00-\x7f]/g,'?');if(original.length<4||damaged===original)return;const set=candidates.get(damaged)||new Set<string>();set.add(original);candidates.set(damaged,set)}
 for(const line of readFileSync(log,'utf8').split('\n')){
  let event:any;try{event=JSON.parse(line)}catch{continue}
  if(event.type!=='item.completed'||event.item?.type!=='command_execution'||event.item.exit_code!==0)continue
  const command=event.item.command||'',script=command.match(/@'\r?\n([\s\S]*?)\r?\n'@\s*\|\s*node\b/)
  if(!script)continue
  const ast=ts.createSourceFile('transport.js',script[1],ts.ScriptTarget.Latest,true,ts.ScriptKind.JS)
  const visit=(n:ts.Node)=>{if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)){add(n.text);add(JSON.stringify(n.text).slice(1,-1))}ts.forEachChild(n,visit)};visit(ast)
 }
 const pairs=[...candidates].filter(([,v])=>v.size===1).map(([from,v])=>({from,to:[...v][0]})).sort((a,b)=>b.from.length-a.from.length)
 const allowed=['ART-DIRECTION.json','GENERATION-TRACE.json','CONTENT-REGISTER.json','semantic-plan.md','factual-review.md','RESULTS.md']
 const walk=(d:string):string[]=>{if(!existsSync(d))return [];if(relative(realpathSync(directory),realpathSync(d)).startsWith('..'))throw Error('Fonte fora da execução.');return requireFiles(d)}
 // Enumerate only generator-owned source files; never input/brief/approvals/configuration.
 const paths=[...allowed.filter(f=>existsSync(join(directory,f))).map(f=>join(directory,f)),...walk(join(directory,'site/src'))]
 const recovered:any[]=[]
 for(const file of paths){if(lstatSync(file).isSymbolicLink())throw Error('Fonte vinculada rejeitada na recuperação.');const before=readFileSync(file,'utf8');let after=before,count=0
  for(const p of pairs)if(after.includes(p.from)){after=after.split(p.from).join(p.to);count++}
  if(after===before)continue
  const path=relative(directory,file),backup=join(directory,'snapshots','encoding-before',path);mkdirSync(join(backup,'..'),{recursive:true});cpSync(file,backup)
  writeFileSync(file,after,'utf8');recovered.push({path,beforeSha256:sha(before),afterSha256:sha(after),literalMappings:count})
 }
 if(recovered.length)writeFileSync(report,JSON.stringify({version:1,method:'Exact unambiguous literals from successful Node tool commands, parsed as data; no code replay or model call',sourceLogSha256:sha(readFileSync(log)),files:recovered,ambiguousMappingsSkipped:[...candidates.values()].filter(s=>s.size>1).length},null,2)+'\n')
 return recovered
}
function requireFiles(dir:string):string[]{return readdirSync(dir,{withFileTypes:true}).flatMap(e=>{if(e.isSymbolicLink())throw Error('Fonte vinculada rejeitada na recuperação.');return e.isDirectory()?requireFiles(join(dir,e.name)):/\.(tsx?|css|svg|json)$/.test(e.name)?[join(dir,e.name)]:[]})}
