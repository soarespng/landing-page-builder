import {closeSync,copyFileSync,existsSync,mkdirSync,mkdtempSync,openSync,readFileSync,readdirSync,realpathSync,rmSync,unlinkSync,writeFileSync} from 'node:fs'
import {dirname,isAbsolute,join,relative,resolve} from 'node:path'
import {constants as fsConstants} from 'node:fs'
import {tmpdir} from 'node:os'
import {createHash,randomUUID} from 'node:crypto'
import {chromium} from 'playwright'
import {expandZip,zipFolder} from '../fixtures/acceptance-zip.ts'
import {normalizeUsage} from './performance.ts'
import {renderBatchGallery} from './batch-gallery.ts'

const captures={
 'desktop-full':'1440-full.png','desktop-hero':'1440-opening.png','tablet-full':'768-full.png',
 'mobile-full':'390-full.png','mobile-hero':'390-opening.png',
} as const
type Capture=keyof typeof captures
type Job={name:string;client:string;directory:string;businessId:string;status:string;attempted:boolean;generated:boolean;build:string|null;qa:string|null;qaReport?:string|null;tokens:number|null;generationMs:number|null;failures?:{stage:string;message:string}[]}
type Batch={id:string;model?:string;jobs:Job[]}
type QA={result?:string;productFindings?:{problem?:string}[];errors?:string[];views?:{errors?:string[]}[]}
type Run={liteStrategy?:string;generation?:{model?:string;executor?:{model?:string};status?:string;startedAt?:string;usage?:unknown;durationMs?:number};qa?:{report?:string;status?:string};build?:{result?:string}}
type Screens=Partial<Record<Capture,{image:string;thumb?:string}>>
export type AuditRow={key:string;name:string;category:string|null;run:string;status:string;model:string|null;requestedModel:string|null;tokens:number|null;generationMs:number|null;build:string|null;qa:string|null;initialQA:string|null;firstReportAvailable:boolean;qaAttempt:string|null;captureAttempt:string|null;findings:string[]|null;reason:string|null;screens:Screens;report:string;attempted:boolean;generated:boolean}
const read=<T>(path:string):T=>JSON.parse(readFileSync(path,'utf8'))
function optional<T>(path:string):T|undefined{
 try{return read<T>(path)}catch(error){if(error instanceof SyntaxError)return undefined;throw error}
}
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/
function inside(root:string,path:string){
 const rel=relative(root,realpathSync(path))
 return rel!==''&&!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('../')&&!rel.startsWith('..\\')
}
function existing(root:string,path:string){
 return existsSync(path)&&inside(root,path)?path:undefined
}
const numeric=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&n>=0?n:null
const strings=(values:unknown[])=>[...new Set(values.filter((value):value is string=>typeof value==='string'&&!!value.trim()))]
const stats=(values:(number|null)[])=>{
 if(!values.length||values.some(value=>value===null))return {total:null,mean:null,median:null}
 const numbers=(values as number[]).sort((a,b)=>a-b),total=numbers.reduce((sum,n)=>sum+n,0)
 return {total,mean:total/numbers.length,median:(numbers[Math.floor(numbers.length/2)]+numbers[Math.floor((numbers.length-1)/2)])/2}
}
function metrics(rows:AuditRow[],elapsedMs:number|null){
 const attempted=rows.filter(row=>row.attempted)
 const initial=rows.filter(row=>row.firstReportAvailable)
 return {selected:rows.length,generated:rows.filter(row=>row.generated).length,
  buildPassed:rows.some(row=>row.build)?rows.filter(row=>row.build==='PASS').length:null,
  initialPassed:initial.length?initial.filter(row=>row.initialQA==='PASS').length:null,initialObserved:initial.length,
  qaFailed:rows.some(row=>row.qa)?rows.filter(row=>row.qa==='FAIL').length:null,
  tokens:stats(attempted.map(row=>row.tokens)),generationMs:stats(attempted.map(row=>row.generationMs)),elapsedMs}
}
export type AuditMetrics=ReturnType<typeof metrics>
const write=(path:string,value:string)=>writeFileSync(path,value,'utf8')
const csvCell=(value:unknown)=>{
 let text=value==null?'Indisponível':String(value)
 if(typeof value==='string'&&/^[\s]*[=+\-@\t\r]/.test(text))text="'"+text
 return '"'+text.replaceAll('"','""')+'"'
}
const mdCell=(value:unknown)=>String(value??'Indisponível').replace(/([\\|<>`*_\[\]])/g,'\\$1').replace(/[\r\n]+/g,' ')

export async function auditLiteBatch(root:string,id:string,exportZip=false){
 if(!slug.test(id||''))throw Error('Informe --batch-id como slug.')
 const base=realpathSync(root),central=join(base,'clients','_batches',id)
 if(!existing(base,central))throw Error('Lote não encontrado dentro do workspace.')
 const manifest=existing(base,join(central,'batch-manifest.json'))
 if(!manifest)throw Error('Manifesto de lote indisponível.')
 const batch=read<Batch>(manifest)
 if(batch.id!==id||!Array.isArray(batch.jobs))throw Error('Manifesto de lote incompatível.')
 const lock=join(central,'.audit.lock')
 closeSync(openSync(lock,'wx'))
 try{
 // Preserve the previous operational gallery and its small derived files before updating it.
 // Original full-size screenshots stay in place; they are never copied into this snapshot.
 const previous=['gallery.html','audit-summary.csv','audit-summary.md'].filter(p=>existsSync(join(central,p)))
 const collect=(folder:string):string[]=>{
  const absolute=join(central,folder);if(!existsSync(absolute))return []
  return readdirSync(absolute,{withFileTypes:true}).flatMap(entry=>{
   const path=join(folder,entry.name),full=join(central,path)
   if(entry.isSymbolicLink()||!inside(realpathSync(central),full))return []
   return entry.isDirectory()?collect(path):entry.isFile()&&(folder.startsWith('reports')?entry.name.endsWith('.json'):entry.name.endsWith('-thumb.jpg'))?[path]:[]
  })
 }
 previous.push(...collect('reports'),...collect('screenshots'))
 if(previous.length){
  const ordered=[...new Set(previous)].sort(),hash=createHash('sha256')
  for(const file of ordered)hash.update(file+'\0').update(readFileSync(join(central,file)))
  const snapshot=join(central,'audit-snapshots',hash.digest('hex'))
  for(const file of ordered){
   const target=join(snapshot,file),source=join(central,file);mkdirSync(dirname(target),{recursive:true})
   if(existsSync(target)){if(!readFileSync(target).equals(readFileSync(source)))throw Error('Snapshot anterior divergente preservado: '+target)}
   else copyFileSync(source,target,fsConstants.COPYFILE_EXCL)
  }
 }
 const outputs=new Set<string>()
 const pathFor=(file:string)=>{
  const path=join(central,file)
  let ancestor=path
  while(!existsSync(ancestor))ancestor=dirname(ancestor)
  if(ancestor!==central&&!inside(realpathSync(central),ancestor))throw Error('Saída fora da auditoria: '+file)
  mkdirSync(dirname(path),{recursive:true})
  outputs.add(file)
  return path
 }
 const rows:AuditRow[]=batch.jobs.map((job,index)=>{
  if(!slug.test(job.client))throw Error('Cliente inválido no manifesto.')
  const expected=`clients/${job.client}/runs/${id}`
  if(job.directory&&job.directory.replaceAll('\\','/')!==expected)throw Error('Referência de run incompatível: '+job.client)
  const key=String(index+1).padStart(2,'0')+'-'+job.client
  const run=existing(base,resolve(base,expected))
  const runRoot=run?realpathSync(run):null
  const file=(path:string)=>runRoot?existing(runRoot,join(runRoot,path)):undefined
  const readRun=<T>(path:string)=>{const source=file(path);return source?optional<T>(source):undefined}
  const state=readRun<Run>('factory.json')
  const record=readRun<{categoryName?:string;categories?:string[]}>('entrada.json')
  const qaRoot=file('qa')
  const labels=qaRoot?readdirSync(qaRoot,{withFileTypes:true}).filter(e=>e.isDirectory()&&/^lite-(?:initial|recovery-\d+)$/.test(e.name))
   .map(e=>e.name).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})):[]
  const preferred=(state?.qa?.report??job.qaReport)?.replaceAll('\\','/').match(/^qa\/(lite-(?:initial|recovery-\d+))\/report\.json$/)?.[1]
  const latest=[...labels].reverse()
  const ordered=[...new Set([...(preferred?[preferred]:[]),...latest])]
  const initial=readRun<QA>('qa/lite-initial/report.json')
  const qaAttempt=ordered.find(label=>file(`qa/${label}/report.json`))??null
  const report=qaAttempt?readRun<QA>(`qa/${qaAttempt}/report.json`):undefined
  const captureAttempt=latest.find(label=>Object.values(captures).some(name=>file(`qa/${label}/${name}`)))??null
  const screens:Screens={}
  if(captureAttempt)for(const [slot,name] of Object.entries(captures) as [Capture,string][]){
   const original=file(`qa/${captureAttempt}/${name}`)
   if(!original)continue
   const image=relative(central,original).replaceAll('\\','/')
   screens[slot]={image}
  }
  const findings=report?strings([...(report.productFindings??[]).map(f=>f.problem),...(report.errors??[]),...(report.views??[]).flatMap(view=>view.errors??[])]):null
  const reason=!Object.keys(screens).length?job.failures?.at(-1)?.message??(run?'A run ainda não tem capturas de QA.':'Diretório da run indisponível.'):null
  return {key,name:job.name,category:strings([record?.categoryName,...(Array.isArray(record?.categories)?record.categories:[])])[0]??null,
   run:expected,status:job.status,model:state?.generation?.model??null,requestedModel:state?.generation?.executor?.model??(job.attempted?batch.model??null:null),
   tokens:numeric(job.tokens)??(state?.liteStrategy==='studio'?null:normalizeUsage(state?.generation?.usage).totalTokens),
   generationMs:numeric(job.generationMs)??numeric(state?.generation?.durationMs),build:state?.build?.result??job.build??(job.status==='build-failed'?'FAIL':null),
   qa:state?.qa?.status==='stale'?null:report?.result??state?.qa?.status??job.qa??(job.status==='qa-failed'?'FAIL':null),
   initialQA:initial?.result??null,firstReportAvailable:['PASS','FAIL'].includes(initial?.result??''),qaAttempt,captureAttempt,findings,reason,screens,
   report:`reports/${key}.json`,attempted:job.attempted||!!state?.generation?.startedAt,generated:job.generated||state?.generation?.status==='completed'}
 })
 let thumbnailNotice:string|null=null
 if(rows.some(row=>Object.keys(row.screens).length)){
  try{
   const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
   try{
    const page=await browser.newPage()
    for(const row of rows)for(const [slot,screen] of Object.entries(row.screens)){
     const bytes=readFileSync(join(central,screen.image)).toString('base64')
     const jpeg=await page.evaluate(async({bytes,slot})=>{
      const img=new Image();img.src='data:image/png;base64,'+bytes;await img.decode()
      const scale=Math.min(1,(slot.startsWith('mobile')?260:560)/img.width,1600/img.height)
      const canvas=document.createElement('canvas')
      canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale))
      const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height)
      return canvas.toDataURL('image/jpeg',.76).split(',')[1]
     },{bytes,slot})
     const thumb=`screenshots/${row.key}/${slot}-thumb.jpg`
     writeFileSync(pathFor(thumb),Buffer.from(jpeg,'base64'));screen.thumb=thumb
    }
   }finally{await browser.close()}
  }catch{thumbnailNotice='Algumas miniaturas estão indisponíveis. A galeria abre as capturas originais.'}
 }
 for(const row of rows)write(pathFor(row.report),JSON.stringify(row,null,2)+'\n')
 const summaryPath=existing(realpathSync(central),join(central,'batch-summary.json'))
 const totals=metrics(rows,summaryPath?numeric(optional<{elapsedMs?:number}>(summaryPath)?.elapsedMs):null)
 const headers=['Estabelecimento','Categoria','Run','Estado','Modelo efetivo','Modelo solicitado','Tokens','Tempo de geração (ms)','Build','QA inicial','QA atual','Tentativa do relatório','Findings','Motivo sem capturas']
 const data=rows.map(row=>[row.name,row.category,row.run,row.status,row.model,row.requestedModel,row.tokens,row.generationMs,
  row.build,row.initialQA,row.qa,row.qaAttempt,row.findings?.length,row.reason])
 write(pathFor('audit-summary.csv'),'\uFEFF'+[headers,...data].map(values=>values.map(csvCell).join(',')).join('\r\n')+'\r\n')
 const line=(values:unknown[])=>'| '+values.map(mdCell).join(' | ')+' |'
 write(pathFor('audit-summary.md'),`# Auditoria do lote ${id}\n\nSeleção: ${totals.selected} · Gerações: ${totals.generated} · Builds aprovados: ${totals.buildPassed??'Indisponível'} · QA inicial aprovado: ${totals.initialPassed??'Indisponível'} · QA atual reprovado: ${totals.qaFailed??'Indisponível'}\n\nTokens totais: ${totals.tokens.total??'Indisponível'} · Média: ${totals.tokens.mean??'Indisponível'} · Mediana: ${totals.tokens.median??'Indisponível'} · Tempo médio/total de geração (ms): ${totals.generationMs.mean??'Indisponível'} / ${totals.generationMs.total??'Indisponível'} · Tempo decorrido do lote (ms): ${totals.elapsedMs??'Indisponível'}\n\n${[line(headers),line(headers.map(()=> '---')),...data.map(line)].join('\n')}\n\nAvaliação técnica e visual. Aprovação factual e publicação dependem do processo humano.\n`)
 write(pathFor('gallery.html'),renderBatchGallery(id,rows,totals,thumbnailNotice))
 let zip:string|undefined
 if(exportZip){
  const tempRoot=realpathSync(tmpdir()),stage=mkdtempSync(join(tempRoot,'factory-audit-')),verified=mkdtempSync(join(tempRoot,'factory-audit-check-'))
  let intact=false
  try{
   for(const entry of outputs){const dest=join(stage,entry);mkdirSync(dirname(dest),{recursive:true});copyFileSync(join(central,entry),dest)}
   const portable=structuredClone(rows)
   for(const row of portable){
    for(const [slot,screen] of Object.entries(row.screens)){
     const source=resolve(central,screen.image)
     if(!existing(base,source))throw Error('Captura original indisponível ou fora do workspace.')
     const image=`screenshots/${row.key}/${slot}.png`,dest=join(stage,image)
     mkdirSync(dirname(dest),{recursive:true});copyFileSync(source,dest);screen.image=image
    }
    write(join(stage,row.report),JSON.stringify(row,null,2)+'\n')
   }
   write(join(stage,'gallery.html'),renderBatchGallery(id,portable,totals,thumbnailNotice))
   zip=join(central,`audit-${id}-${randomUUID().slice(0,8)}.zip`)
   if(existsSync(zip))throw Error('ZIP existente preservado: '+zip)
   zipFolder(stage,zip)
   expandZip(zip,verified)
   const check=(dir:string):string[]=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?check(join(dir,e.name)):[join(dir,e.name)])
   const digest=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex')
   const staged=check(stage),restored=check(verified)
   if(staged.length!==restored.length||staged.some(file=>{const target=join(verified,relative(stage,file));return !existsSync(target)||digest(file)!==digest(target)}))throw Error('Verificação do ZIP falhou; montagem temporária preservada em '+stage)
   intact=true
  }finally{
   if(intact&&dirname(realpathSync(stage))===tempRoot&&dirname(realpathSync(verified))===tempRoot){rmSync(stage,{recursive:true});rmSync(verified,{recursive:true})}
  }
 }
 return {gallery:join(central,'gallery.html'),csv:join(central,'audit-summary.csv'),markdown:join(central,'audit-summary.md'),zip,metrics:totals,thumbnailNotice}
 }finally{unlinkSync(lock)}
}
