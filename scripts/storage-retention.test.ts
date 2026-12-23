import {strict as assert} from 'node:assert'
import {classifyRetention} from './lib/storage-retention.ts'
const current='qa/lite-recovery-2/report.json'
assert.equal(classifyRetention(current,current).archiveEligible,false)
assert.equal(classifyRetention('qa/lite-recovery-2/1440-full.png',current).archiveEligible,false)
assert.equal(classifyRetention('qa/lite-initial/report.json',current).archiveEligible,false)
assert.equal(classifyRetention('qa/lite-initial/1440-full.png',current).archiveEligible,true)
assert.equal(classifyRetention('qa/lite-initial/1440-full.png').archiveEligible,false)
assert.equal(classifyRetention('qa/lite-initial/1440-full.png','invalido').archiveEligible,false)
assert.equal(classifyRetention('snapshots/version-123/src/App.tsx',current).archiveEligible,true)
assert.equal(classifyRetention('site/src/App.tsx',current).archiveEligible,false)
console.log('storage-retention: PASS advisory classification; reports and final evidence protected')
