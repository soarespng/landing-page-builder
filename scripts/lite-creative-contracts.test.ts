import assert from 'node:assert/strict'
import {resolve,join} from 'node:path'
import {readFileSync} from 'node:fs'
import {factoryPrompt} from './lib/factory.ts'

const root=resolve('clients/fernandes-augusto-advocacia-7025ec9e56ab/runs/lite-overnight-20261202-01')
process.env.FACTORY_LITE_BRIEF_VARIANT='creative-contracts-v2'
const prompt=factoryPrompt(root)
const data=JSON.parse(prompt.split('\nDADOS DO CLIENTE\n')[1])
assert.equal(data.factualIdentity,JSON.parse(readFileSync(join(root,'COMMERCIAL-MATRIX.json'),'utf8')).strategy.identity)
assert.ok(data.segment)
assert.ok(!('references' in data)&&!('direction' in data)&&!prompt.includes('heroCandidate'))
for(const part of ['@import remoto','Google Fonts','WhatsApp pendente','disabled','BusinessMap','WhatsAppIcon','data-product-segment','data-product-offer','data-product-proposal','data-product-proposed','contraste AA','12px','/assets/'])assert.ok(prompt.includes(part),part)
console.log('lite-creative-contracts: PASS factual data, no creative direction/references, output and technical contracts')
