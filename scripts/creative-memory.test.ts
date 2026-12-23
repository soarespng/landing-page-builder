import {strict as assert} from 'node:assert'
import {mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {creativeEntries,creativeSummary,recordCreative} from './lib/creative-memory.ts'

const root=mkdtempSync(join(tmpdir(),'creative-memory-'))
process.env.FACTORY_CREATIVE_HISTORY='clients/history'
try{
 const make=(i:number,measured:boolean)=>{
  const dir=join(root,'clients','client-'+i,'runs','test');mkdirSync(join(dir,'site/src'),{recursive:true})
  writeFileSync(join(dir,'site/src/App.tsx'),'<h1>Headline local</h1>','utf8')
  writeFileSync(join(dir,'factory.json'),JSON.stringify({generation:{startedAt:`2026-01-${String(i%28+1).padStart(2,'0')}T00:00:00Z`},qa:{report:'qa.json'}}),'utf8')
  if(measured)writeFileSync(join(dir,'qa.json'),JSON.stringify({views:[{composition:{regions:[{roles:['hero'],layouts:[{type:'grid',columns:2}],media:['img:right'],appearance:{typography:['H1|Georgia, serif|20px'],surfaces:[]}}]},images:[]}]}),'utf8')
  recordCreative(root,dir);return dir
 }
 const first=make(0,false);assert.equal(creativeEntries(root)[0].layout,null)
 writeFileSync(join(first,'qa.json'),JSON.stringify({views:[{composition:{regions:[{roles:['hero'],layouts:[{type:'grid',columns:2}],media:['img:right'],appearance:{typography:['H1|Georgia, serif|20px']}}]},images:[]}]}),'utf8')
 recordCreative(root,first);assert.equal(creativeEntries(root).length,1)
 for(let i=1;i<150;i++)make(i,true)
 const summary=creativeSummary(root);assert.equal(summary.total,150);assert.equal(summary.heroLayouts[0].count,150);assert.equal(summary.recent.length,6)
 assert.ok(Buffer.byteLength(JSON.stringify(summary))<3000);assert.ok(!JSON.stringify(summary).includes('Headline local'))
 assert.equal(JSON.parse(readFileSync(join(root,'clients/history/entries',creativeEntries(root)[0].id+'.json'),'utf8')).version,1)
 console.log('creative memory: PASS')
}finally{delete process.env.FACTORY_CREATIVE_HISTORY;rmSync(root,{recursive:true,force:true})}
