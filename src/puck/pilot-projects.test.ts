import {contentFor,demoLead} from '../data/defaults'
import {createBuilderDocument} from '../types/builder'
import {preparePuckData,type PuckPageData} from './runtime'
import {savePilot,readPilot,listPilots,validatePilot,changeCreativeHero} from './pilot-projects'
function assert(value:unknown,message:string):asserts value{if(!value)throw new Error(message)}
const values=new Map<string,string>()
const storage:Storage={get length(){return values.size},key:index=>[...values.keys()][index]??null,getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)},removeItem:key=>{values.delete(key)},clear:()=>values.clear()}
const p={lead:demoLead,content:contentFor(demoLead),document:createBuilderDocument('erica')}
const baseline=await preparePuckData(p)
const data={...baseline,content:[{type:'hero.editorial-offset',props:{id:'creative',sectionId:'topo',headline:'Texto editado',introduction:'Introdução própria',context:'',image:'',imageAlt:'',imageCaption:'',cta:'Ligar',ctaHref:'tel:+5511999999999'}}]} as PuckPageData
const pilot={...p,puckData:data}
savePilot(storage,pilot)
savePilot(storage,{...pilot,lead:{...p.lead,id:'outro',name:{...p.lead.name,value:'Outro nome'}}})
assert(listPilots(storage).length===2,'dois clientes devem permanecer separados')
assert(readPilot(storage,p.lead.id)?.lead.name.value===p.lead.name.value,'voltar cliente deve preservar identidade')
const switched=changeCreativeHero(data,'hero.panorama-band')
assert(JSON.stringify(switched.content[0].props)===JSON.stringify(data.content[0].props),'trocar composição mantém todos campos')
assert(data.content[0].type==='hero.editorial-offset','troca não muta documento original para desfazer')
const checked=await validatePilot({...pilot,puckData:switched})
assert(checked.puckData?.content[0].props.id==='creative','backup deve reabrir no mesmo bloco')
assert(checked.puckData?.content[0].type==='hero.panorama-band','backup mantém composição')
let rejected=false
try{await validatePilot({})}catch{rejected=true}
assert(rejected,'entrada inválida deve ser rejeitada')
storage.setItem('advocacia-pilot-v1:broken','{"lead":{}}')
storage.setItem('advocacia-pilot-v1:unreadable','{')
assert(listPilots(storage).length===2,'backup malformado não deve derrubar editor')
assert(readPilot(storage,'unreadable')===undefined,'backup inválido deve ter recuperação explícita')
const before=storage.getItem('advocacia-pilot-v1:'+p.lead.id)
const fullStorage:Storage={...storage,setItem:(key,value)=>{if(key==='advocacia-builder-preview')throw new Error('Quota');storage.setItem(key,value)}}
try{savePilot(fullStorage,{...pilot,content:{...pilot.content,headline:'Não salvo'}})}catch{}
assert(storage.getItem('advocacia-pilot-v1:'+p.lead.id)===before,'falha de quota reverte gravação parcial')
console.log('pilot-projects: PASS')
