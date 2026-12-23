import {strict as assert} from 'node:assert'
import {existsSync,mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve,sep} from 'node:path'
import {buildCentralArtifact} from './lib/central-deployment.ts'

const root=mkdtempSync(join(resolve(tmpdir()),'factory-central-deploy-'))
try{
 for(const [slug,color] of [['alpha','red'],['beta','blue']]){const source=join(root,'fixtures',slug);mkdirSync(join(source,'assets'),{recursive:true});writeFileSync(join(source,'index.html'),`<img src="/assets/${slug}.svg"><h1>${slug}</h1>`,'utf8');writeFileSync(join(source,'assets','shared.svg'),`<svg fill="${color}"/>`,'utf8')}
 const built=buildCentralArtifact(root,join(root,'deployment'),[{slug:'alpha',source:'fixtures/alpha'},{slug:'beta',source:'fixtures/beta'}])
 assert.equal(built.entries.length,2);assert(existsSync(join(built.directory,'alpha/assets/shared.svg')));assert.match(readFileSync(join(built.directory,'beta/assets/shared.svg'),'utf8'),/blue/);assert.match(readFileSync(join(built.directory,'index.html'),'utf8'),/Nenhuma demonstração é listada/)
 assert.throws(()=>buildCentralArtifact(root,join(root,'another'),[{slug:'assets',source:'fixtures/alpha'}]))
 console.log('central-deployment: PASS isolated fixture artifact and private root')
}finally{rmSync(root,{recursive:true,force:true})}
