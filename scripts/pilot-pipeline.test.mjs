import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { resolve, join, dirname } from 'node:path'
import { runPipeline, jsonFile, validateCreativeArtifacts, runDirectory } from './pilot-pipeline.mjs'
import { runProcess, checkCodex } from './lib/pilot-process.mjs'
import { creativeSkills } from './lib/pilot-prompts.mjs'

const root=process.cwd(), stamp=Date.now().toString(), client=`pipeline-test-${stamp}`
const inputs=resolve(root,'test-results','pipeline-tests',stamp)
mkdirSync(inputs,{recursive:true})
const input=join(inputs,'cliente com espacos.json')
writeFileSync(input,JSON.stringify({title:'Escritório de teste',categoryName:'Advocacia',placeId:'synthetic-pipeline-test',city:'São Paulo'}))
let failOnce=false, calls=0, omitSkill=false
const fakeRun=async(command,args,options)=>{
  if(command!=='fake-codex')return runProcess(command,args,options)
  if(args.includes('--version'))return {output:'fake-codex-test-only'}
  if(args.includes('login'))return {output:'logged in (test double)'}
  calls++
  if(failOnce){failOnce=false;throw new Error('Falha simulada da CLI')}
  const directory=dirname(options.log)
  const save=(file,value)=>writeFileSync(join(directory,file),JSON.stringify(value,null,2))
  if(options.log.includes('criacao-')){
    mkdirSync(join(directory,'assets'),{recursive:true})
    writeFileSync(join(directory,'assets/test.png'),Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jF9sAAAAASUVORK5CYII=','base64'))
    for(const file of ['briefing.md','copy.md','direcao.md','imagens.md'])writeFileSync(join(directory,file),'Fixture sintética; nenhum modelo ou skill executado neste teste.')
    const skills=creativeSkills.filter(skill=>!omitSkill||skill!=='imagegen').map(skill=>({skill,status:'executed',artifact:skill==='imagegen'?'imagens.md':skill==='impeccable'?'direcao.md':'copy.md'}))
    save('skills.json',skills)
    save('direcao.json',{family:'erica',...Object.fromEntries(['concept','heroLayout','narrative','typography','media','rationale','difference'].map(key=>[key,'Fixture de teste']))})
    const businessId=jsonFile(join(directory,'briefing.json')).businessId
    // Get the normalized ID from the factual baseline rather than inventing one.
    const catalog=jsonFile(join(directory,'catalogo.json'))
    const raw=jsonFile(join(directory,'entrada.json'))
    save('pacote-criativo.json',{version:1,businessId:businessId||raw.placeId,artDirection:{concept:'Fixture de teste'},provenance:skills,sections:[{type:'hero.editorial-offset',id:'hero-test',props:{headline:'Piloto de teste',image:'assets/test.png',imageAlt:'Fixture sintética',sectionId:'inicio'}}]})
  }else{
    writeFileSync(join(directory,'revisao.md'),'Revisão simulada para testar a máquina de estados.')
    save('revisao.json',{status:'approved',issues:[],reviewedFiles:['qa/desktop.png','qa/mobile.png']})
  }
  options.onLine?.(JSON.stringify({type:'thread.started',thread_id:'test-thread'}))
  return {output:'simulated'}
}
const review=async({directory})=>{
  mkdirSync(join(directory,'qa'),{recursive:true})
  writeFileSync(join(directory,'qa/report.json'),JSON.stringify({result:'PASS',testDouble:true}))
  return {result:'PASS'}
}
const deps={root,run:fakeRun,command:['fake-codex'],review,announce:()=>{}}
const ready=await runPipeline({command:'run',client,run:'success',input},deps)
assert.equal(ready.status,'ready')
assert.equal(calls,2)
const output=jsonFile(join(runDirectory(root,client,'success'),'piloto.json'))
assert.equal(output.pipeline.runId,'success')
assert(output.puckData.content[0].props.image.startsWith('data:image/png;base64,'))
await runPipeline({command:'resume',client,run:'success'},deps)
assert.equal(calls,2,'Completed runs must not invoke Codex again')
failOnce=true
await assert.rejects(runPipeline({command:'run',client,run:'resume',input},deps),/Falha simulada/)
const recovered=await runPipeline({command:'resume',client,run:'resume'},deps)
assert.equal(recovered.status,'ready','Resume needs no repeated input argument')
omitSkill=true
await assert.rejects(runPipeline({command:'run',client,run:'missing-skill',input},deps),/imagegen/)
assert.equal(jsonFile(join(runDirectory(root,client,'missing-skill'),'pipeline.json')).status,'failed')
assert(!existsSync(join(runDirectory(root,client,'missing-skill'),'piloto.json')))
omitSkill=false
const dryCalls=calls
const planned=await runPipeline({command:'run',client,run:'dry',input,'dry-run':true},deps)
assert.equal(planned.status,'planned');assert.equal(calls,dryCalls)
assert.throws(()=>runDirectory(root,'../outside','test'))
await assert.rejects(runPipeline({command:'run',client,run:'success',input},deps),/já existe/)
await assert.rejects(checkCodex(root,async()=>{throw new Error('no auth')},['fake-codex']))
console.log('pilot-pipeline: PASS (CLI and visual review explicitly simulated; real preparation/finalization, retries, isolation and validation tested)')
