import {strict as assert} from 'node:assert'
import {existsSync,mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve,sep} from 'node:path'
import {centralStatus,initializeCentral,normalizePublicSlug,setPublicSlug,validatePublicSlug} from './lib/central-manifest.ts'
const temp=resolve(tmpdir()),root=mkdtempSync(join(temp,'factory-central-'));assert(root.startsWith(temp+sep))
try{
 const p=join(root,'clients/_operacao/final04');mkdirSync(p,{recursive:true})
 writeFileSync(join(p,'operation.json'),JSON.stringify({clients:{'cliente-a':{id:'cliente-a',selected:'run-1'},'cliente-b':{id:'cliente-b',selected:'run-2'}}}),'utf8')
 assert.equal(normalizePublicSlug('Advocácia São Paulo'),'advocacia-sao-paulo')
 for(const value of ['../outro','assets','a/b','_vercel','-inicio','x'.repeat(61)])assert.throws(()=>validatePublicSlug(value))
 initializeCentral(root);assert.throws(()=>initializeCentral(root),/preservado/)
 assert.throws(()=>setPublicSlug(root,'cliente-b','cliente-a'),/utilizado/)
 setPublicSlug(root,'cliente-a','marca-a');let state=centralStatus(root)
 assert.equal(state.clients['cliente-a'].selectedRun,'run-1');assert.equal(state.clients['cliente-a'].publishedVersion,null);assert.equal(state.clients['cliente-a'].deployment,null)
 const operation=JSON.parse(readFileSync(join(p,'operation.json'),'utf8'));operation.clients['cliente-a'].selected='run-3';writeFileSync(join(p,'operation.json'),JSON.stringify(operation),'utf8')
 state=centralStatus(root);assert.equal(state.clients['cliente-a'].slug,'marca-a');assert.equal(state.clients['cliente-a'].selectedRun,'run-3')
 assert(existsSync(join(root,'clients/_operacao/final04b/manifest.json')))
 console.log('central-manifest: PASS stable slug, reserved names, collision, selected/published separation')
}finally{rmSync(root,{recursive:true,force:true})}
