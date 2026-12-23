import {existsSync,readdirSync,readFileSync,realpathSync} from 'node:fs'
import {dirname, isAbsolute, join, relative, resolve} from 'node:path'
import {compareStructuralReports} from './structural-evidence.ts'

const read=(file:string)=>JSON.parse(readFileSync(file,'utf8'))
const client=(run:string)=>dirname(dirname(run))
export function structuralPeerReview(root:string,directory:string,report:Parameters<typeof compareStructuralReports>[1]) {
  const folder=join(root,'clients','_visual-history')
  if(!existsSync(folder)) return {status:'unknown',reason:'No measured peer runs available.',peers:[]}
  const records=readdirSync(folder).filter(name=>/^[a-f0-9]{64}\.json$/.test(name)).flatMap(name=>{
    try{
      const record=read(join(folder,name)),run=realpathSync(resolve(record.run)),path=relative(realpathSync(join(root,'clients')),run)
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
      seen.add(client(run))
      peers.push({run:path.replaceAll('\\','/'),report:qa.report,
        captures:(evidence.captures??[]).map(({path,sha256}:{path:string;sha256:string})=>({path,sha256})),
        comparison:compareStructuralReports(evidence,report)})
      if(peers.length===3)break
    }catch{continue}
  }
  return {status:peers.some(peer=>peer.comparison.status==='measured')?'measured':'unknown',
    reason:peers.length?undefined:'No current same-workspace peer report available.',peers}
}
