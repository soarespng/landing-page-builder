import {existsSync,readdirSync,readFileSync,realpathSync,statSync} from 'node:fs'
import {dirname, isAbsolute, join, relative, resolve} from 'node:path'
import {compareStructuralReports} from './structural-evidence.ts'

const read=(file:string)=>JSON.parse(readFileSync(file,'utf8'))
const client=(run:string)=>dirname(dirname(run))
// Older Lite runs have no GENERATION-TRACE. Read their private QA in place.
function liteRecords(base:string){
  if(!existsSync(base))return []
  function folders(dir:string){
    try{return readdirSync(dir,{withFileTypes:true}).filter(d=>d.isDirectory()&&!d.name.startsWith('_')).map(d=>join(dir,d.name))}
    catch{return []}
  }
  return folders(base).flatMap(dir=>{
    const runs=join(dir,'runs')
    if(!existsSync(runs))return []
    return folders(runs).flatMap(run=>{
      try{
        const file=join(run,'factory.json'),state=read(file)
        if(state.mode!=='factory-lite'||state.qa?.status!=='PASS')return []
        return [{run,hash:state.qa.hash,at:state.generation?.finishedAt??statSync(file).mtime.toISOString()}]
      }catch{return []}
    })
  })
}

type EditorialReport={editorial?:string[];contentEvidence?:{items:{text:string}[]}}
function phrases(report:EditorialReport){
  const texts=[...(report.editorial??[]),...(report.contentEvidence?.items?.map(i=>i.text)??[])]
  return new Set(texts.flatMap(text=>{
    const words=text.toLowerCase().match(/[\p{L}\d]+/gu)??[]
    return words.slice(4).map((_,i)=>words.slice(i,i+5).join(' '))
  }))
}
export function structuralPeerReview(root:string,directory:string,report:Parameters<typeof compareStructuralReports>[1]&EditorialReport) {
  const folder=join(root,'clients','_visual-history')
  const indexed=(existsSync(folder)?readdirSync(folder):[]).filter(name=>/^[a-f0-9]{64}\.json$/.test(name)).flatMap(name=>{
    try{
      return [read(join(folder,name))]
    }catch{return []}
  })
  const current=phrases(report)
  const records=[...indexed,...liteRecords(join(root,'clients'))].flatMap(record=>{
    try{
      const run=realpathSync(resolve(record.run)),path=relative(realpathSync(join(root,'clients')),run)
      if(path.startsWith('..')||isAbsolute(path)||client(run)===client(realpathSync(directory)))return []
      return [{record,run,path}]
    }catch{return []}
  }).sort((a,b)=>String(b.record.at).localeCompare(String(a.record.at)))
  const seen=new Set<string>()
  const peers=[]
  for(const {record,run,path} of records){
    if(seen.has(client(run)))continue
    try{
      const peer=read(join(run,'factory.json')),qa=peer.qa
      if(qa?.status!=='PASS'||qa.hash!==record.hash||!/^qa\/[a-z0-9-]+\/report\.json$/.test(qa.report))continue
      const evidence=read(join(run,qa.report))
      if(evidence.hash!==record.hash||evidence.result!=='PASS'||!Array.isArray(evidence.views))continue
      const previous=phrases(evidence)
      const sharedPhrases=[...current].filter(p=>previous.has(p)).length
      const comparison=compareStructuralReports(evidence,report)
      const alerts=[
        ...(sharedPhrases>=3?['Trechos editoriais repetidos']:[]),
        ...((comparison.score??0)>=85||comparison.suspiciousSimilarities.length?['Estrutura ou composição recorrente']:[]),
      ]
      seen.add(client(run))
      peers.push({run:path.replaceAll('\\','/'),report:qa.report,
        captures:(evidence.captures??[]).map(({path,sha256}:{path:string;sha256:string})=>({path,sha256})),
        comparison,sharedPhrases,alerts,automaticRejection:false})
      if(peers.length===3)break
    }catch{continue}
  }
  return {status:peers.some(peer=>peer.comparison.status==='measured')?'measured':'unknown',
    reason:peers.length?undefined:'No current same-workspace peer report available.',peers}
}
