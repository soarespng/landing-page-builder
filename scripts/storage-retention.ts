import {existsSync,readdirSync,readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {classifyRetention} from './lib/storage-retention.ts'
const [client,run]=process.argv.slice(2)
if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(client??'')||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(run??''))throw Error('Use: storage-retention <client> <run>')
const dir=resolve('clients',client,'runs',run),manifest=join(dir,'factory.json')
if(!existsSync(manifest))throw Error('Run ou manifesto ausente.')
const state=JSON.parse(readFileSync(manifest,'utf8'))
function list(rel:string):Array<{path:string;class:string;archiveEligible:boolean;reason:string}>{
 const path=join(dir,rel);if(!existsSync(path))return []
 return readdirSync(path,{withFileTypes:true}).flatMap(e=>{const p=rel+'/'+e.name;return e.isSymbolicLink()?[]:e.isDirectory()?list(p):[{path:p,...classifyRetention(p,state.qa?.report)}]})
}
console.log(JSON.stringify({client,run,finalReport:state.qa?.report??null,artifacts:[...list('qa'),...list('snapshots')]},null,2))
