import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const registrySource=await readFile(new URL('../src/data/component-registry.ts',import.meta.url),'utf8')
const configSource=await readFile(new URL('../src/puck/config.ts',import.meta.url),'utf8')

const registryIds=[...registrySource.matchAll(/registration\('([^']+)'/g)].map(match=>match[1])
const configIds=[...configSource.matchAll(/^\s*'([^']+)'\s*:\s*\{/gm)].map(match=>match[1])
const uniqueConfigIds=[...new Set(configIds)]
const missing=registryIds.filter(id=>!uniqueConfigIds.includes(id))
const unexpected=uniqueConfigIds.filter(id=>!registryIds.includes(id))

assert.equal(registryIds.length,24,'The legacy registry should contain the expected 24 migration targets')
assert.equal(new Set(registryIds).size,registryIds.length,'Registry component IDs must be unique')
assert.deepEqual(missing,[],'Every registered component must have a Puck component config')
assert.deepEqual(unexpected,[],'The Puck config must not expose unregistered migration components')

for(const id of registryIds){
 const occurrences=configIds.filter(candidate=>candidate===id).length
 assert.equal(occurrences,1,`${id} must have exactly one config.components implementation`)
}

console.log(JSON.stringify({status:'PASS',registry:registryIds.length,puck:uniqueConfigIds.length,missing,unexpected},null,2))
