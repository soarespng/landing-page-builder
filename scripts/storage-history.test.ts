import {strict as assert} from 'node:assert'
import {mkdtempSync,mkdirSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {join,resolve,sep} from 'node:path'
import {tmpdir} from 'node:os'
import {creativeEntries,creativeSummary,recordCreative} from './lib/creative-memory.ts'
const temp=resolve(tmpdir()),root=mkdtempSync(join(temp,'factory-history-retention-'))
assert(root.startsWith(temp+sep))
const old=process.env.FACTORY_CREATIVE_HISTORY
try{
 process.env.FACTORY_CREATIVE_HISTORY='clients/history'
 const dir=join(root,'clients/client/runs/run');mkdirSync(join(dir,'site/src'),{recursive:true});mkdirSync(join(dir,'site/public/assets'),{recursive:true})
 writeFileSync(join(dir,'site/src/App.tsx'),'<h1>Teste</h1>','utf8')
 writeFileSync(join(dir,'site/public/assets/context.jpg'),'fixture','utf8')
 writeFileSync(join(dir,'factory.json'),JSON.stringify({generation:{startedAt:'2026-01-01T00:00:00Z'},qa:{report:'qa.json'}}),'utf8')
 writeFileSync(join(dir,'qa.json'),JSON.stringify({views:[{composition:{regions:[]},images:[{src:'http://localhost/assets/context.jpg',loaded:true,renderedWidth:200}]}]}),'utf8')
 recordCreative(root,dir);const before=creativeSummary(root),entry=creativeEntries(root)[0]
 assert.equal(entry.images.length,1)
 const outside=join(root,'outside-run');mkdirSync(join(outside,'site/src'),{recursive:true})
 writeFileSync(join(outside,'site/src/App.tsx'),'<h1>Fora</h1>','utf8');writeFileSync(join(outside,'factory.json'),JSON.stringify({generation:{startedAt:'2026-01-02T00:00:00Z'}}),'utf8')
 assert.equal(recordCreative(root,outside),undefined);assert.deepEqual(creativeSummary(root),before)
 renameSync(join(dir,'qa.json'),join(root,'archived-qa.json'))
 assert.deepEqual(creativeSummary(root),before);assert.equal(creativeEntries(root)[0].images[0].sha256,entry.images[0].sha256)
 assert.equal(readFileSync(join(root,'archived-qa.json'),'utf8').length>0,true)
 console.log('storage-history: PASS frequency and image hash independent of archived QA')
}finally{
 if(old===undefined)delete process.env.FACTORY_CREATIVE_HISTORY;else process.env.FACTORY_CREATIVE_HISTORY=old
 rmSync(root,{recursive:true,force:true})
}
