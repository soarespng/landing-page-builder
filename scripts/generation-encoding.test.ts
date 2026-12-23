import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {recoverGenerationEncoding} from './lib/generation-encoding.ts'
const d=mkdtempSync(join(tmpdir(),'generation-encoding-'));mkdirSync(join(d,'site/src'),{recursive:true})
const original='Uma questão jurídica merece atenção.',damaged=original.replace(/[^\x00-\x7f]/g,'?')
const script=`const fs=require('fs');const text=${JSON.stringify(original)};fs.writeFileSync('entrada.json','never execute');fs.writeFileSync('DO-NOT-EXECUTE','danger');const ambiguous=['ação','açáo'];`
writeFileSync(join(d,'creation.jsonl'),JSON.stringify({type:'item.completed',item:{type:'command_execution',exit_code:0,command:"@'\n"+script+"\n'@ | node"}})+'\n')
writeFileSync(join(d,'entrada.json'),damaged);writeFileSync(join(d,'site/src/copy.ts'),'export const text='+JSON.stringify(damaged));writeFileSync(join(d,'ART-DIRECTION.json'),JSON.stringify({text:damaged}));writeFileSync(join(d,'site/src/ambiguous.ts'),'export const text="a??o"')
const result=recoverGenerationEncoding(d);assert.equal(result?.length,2);assert(readFileSync(join(d,'site/src/copy.ts'),'utf8').includes(original));assert.equal(JSON.parse(readFileSync(join(d,'ART-DIRECTION.json'),'utf8')).text,original);assert.equal(readFileSync(join(d,'entrada.json'),'utf8'),damaged);assert(!existsSync(join(d,'DO-NOT-EXECUTE')));assert(readFileSync(join(d,'site/src/ambiguous.ts'),'utf8').includes('a??o'));assert(existsSync(join(d,'snapshots/encoding-before/ART-DIRECTION.json')));assert.equal(recoverGenerationEncoding(d),undefined)
console.log('generation-encoding: PASS exact literal recovery only, ambiguous mappings skipped, source input immutable, original snapshot retained, scripts parsed without execution')
