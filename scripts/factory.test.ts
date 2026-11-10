import {referenceFixture,completeReferenceFixture} from './fixtures/reference-fixture.ts'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,cpSync,symlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {prepareFactory,factoryPrompt,generateFactory,buildFactory,validateFactory,read,freeDirectory,siteHash} from './lib/factory.ts'
import {selectClient} from '../src/studio/data/select-client.ts'
import {qaFactory} from './lib/factory-qa.ts'
const root=process.cwd(),sandbox=mkdtempSync(join(tmpdir(),'factory-test-'))
referenceFixture(sandbox)
mkdirSync(join(sandbox,'public/fonts'),{recursive:true});cpSync(join(root,'public/fonts'),join(sandbox,'public/fonts'),{recursive:true})
const input={title:'Advocacia sintética',placeId:'synthetic',address:'Rua de teste, 10',phone:'+55 11 99999-0000',bookingLinks:[{url:'https://wa.me/5511999990000'}],reviews:[{name:'Autoria sintética',text:'Avaliação sintética de teste que permanece exatamente igual.',stars:5}]}
assert.throws(()=>selectClient([input,{...input,title:'Outro'}]),/exatamente um/)
assert.throws(()=>freeDirectory(sandbox,'../outside','run'),/slugs/)
const dir=freeDirectory(sandbox,'synthetic','run-01');prepareFactory(sandbox,dir,input,{minutes:1,maxTools:2})
cpSync('scripts/fixtures/art-direction.json',join(dir,'ART-DIRECTION.json'));completeReferenceFixture(dir)
assert.throws(()=>prepareFactory(sandbox,dir,input),/existente/)
assert.equal(read(join(dir,'CONTENT-PLAN.json')).principalAction.kind,'whatsapp');assert(read(join(dir,'CONTENT-PLAN.json')).evidence.every((e:any)=>!e.mayAssertService));
const prompt=factoryPrompt(dir);assert(!prompt.includes('contentCapabilities'));assert(!prompt.includes('editorialGuide'));assert(prompt.includes('prefers-reduced-motion'));assert(prompt.includes('sem subagentes'))
let calls=0
const run=async(_cmd:any,_args:any,opts:any)=>{calls++;opts.onLine(JSON.stringify({type:'turn.completed',usage:{input_tokens:100,cached_input_tokens:25,output_tokens:50}}));writeFileSync(join(dir,'site/src/App.tsx'),"import React from 'react';import './styles.css';import data from './content.json';export default function App(){return <main><h1>{data.title}</h1></main>}");writeFileSync(join(dir,'site/src/styles.css'),'body{margin:0}');writeFileSync(join(dir,'site/src/content.json'),JSON.stringify({title:input.title}));return {output:''}}
await generateFactory(sandbox,dir,{check:async()=>({command:['fake'],version:'test'}),run});assert.equal(calls,1);assert.equal(read(join(dir,'factory.json')).generation.usage.output_tokens,50)
await assert.rejects(()=>generateFactory(sandbox,dir,{run}),/já tentada/)
validateFactory(dir)
writeFileSync(join(dir,'site/src/forbidden.ts'),"import bad from '../../../private'")
assert.throws(()=>validateFactory(dir),/fora do site/)
writeFileSync(join(dir,'site/src/forbidden.ts'),'export const safe=1')
const original=readFileSync(join(dir,'entrada.json'),'utf8');writeFileSync(join(dir,'entrada.json'),'{}');assert.throws(()=>validateFactory(dir),/Fonte original/);writeFileSync(join(dir,'entrada.json'),original)
symlinkSync(join(root,'node_modules'),join(dir,'site/node_modules'),'junction')
// Real local compiler/Vite; no model/network. Resume rebuilds edited code, never creation.
await buildFactory(root,dir);const before=siteHash(dir);writeFileSync(join(dir,'site/src/styles.css'),'body{margin:4px}');assert.notEqual(siteHash(dir),before);await buildFactory(root,dir);assert.equal(calls,1)
const packageFile=join(dir,'site/package.json'),packageOriginal=readFileSync(packageFile,'utf8');writeFileSync(packageFile,'{}');assert.throws(()=>validateFactory(dir),/Scaffold protegido/);writeFileSync(packageFile,packageOriginal)
if(process.argv.includes('--browser')){const report=await qaFactory(dir,'synthetic');assert.equal(report.result,'PASS');assert.deepEqual(report.views.map((v:any)=>v.width),[1440,768,390]);await assert.rejects(()=>qaFactory(dir,'synthetic'),/existente/);writeFileSync(join(dir,'site/src/styles.css'),'body{margin:8px}');await assert.rejects(()=>qaFactory(dir,'stale'),/desatualizado/);console.log('factory browser: PASS (synthetic fixture only; desktop/mobile, immutable evidence, stale-build rejection)')}
const failed=freeDirectory(sandbox,'synthetic','failed');prepareFactory(sandbox,failed,input)
await assert.rejects(()=>generateFactory(sandbox,failed,{check:async()=>({command:['fake'],version:'test'}),run:async()=>{throw Error('interrupted')}}),/interrupted/)
await assert.rejects(()=>generateFactory(sandbox,failed),/já tentada/)
const motion=freeDirectory(sandbox,'synthetic','motion');prepareFactory(sandbox,motion,input,{motionVersion:'12.0.0'});assert.equal(read(join(motion,'site/package.json')).dependencies.motion,'12.0.0');assert(factoryPrompt(motion).includes('motion/react'))
console.log('factory: PASS (selection, isolation, no catalog, single paid-attempt boundary, interrupted resume guard, source integrity, import safety, real local rebuild, optional Motion)')
