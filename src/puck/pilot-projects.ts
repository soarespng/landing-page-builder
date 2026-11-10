import {applyCreativePackage} from './creative-package'
import {preparePuckData, type PuckPreviewPayload, type PuckPageData} from './runtime'
import {migrateBuilderDocument} from '../types/builder'

export const previewStorageKey='advocacia-builder-preview'
const prefix='advocacia-pilot-v1:'
export const pilotProjectId=(payload:PuckPreviewPayload)=>payload.pipeline?`${payload.lead.id}:run:${payload.pipeline.client}:${payload.pipeline.runId}`:payload.lead.id
export type PilotSummary={id:string;name:string;concept:string}
export function listPilots(storage:Storage):PilotSummary[]{
 const result:PilotSummary[]=[]
 for(let i=0;i<storage.length;i++){
  const key=storage.key(i)
  if(!key?.startsWith(prefix))continue
  try{const p=JSON.parse(storage.getItem(key)!);if(typeof p.lead?.id==='string'&&typeof p.lead?.name?.value==='string')result.push({id:pilotProjectId(p),name:p.lead.name.value+(p.pipeline?` · ${p.pipeline.runId}`:''),concept:p.creative?.concept||'Montagem base'})}catch{/* Keep unreadable backups for recovery. */}
 }
 return result.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'))
}
export function savePilot(storage:Storage,payload:PuckPreviewPayload){
 const json=JSON.stringify(payload)
 const key=prefix+pilotProjectId(payload)
 const previous=storage.getItem(key)
 storage.setItem(key,json)
 try{storage.setItem(previewStorageKey,json)}catch(error){
  if(previous===null)storage.removeItem(key);else storage.setItem(key,previous)
  throw error
 }
}
export function readPilot(storage:Storage,id:string):PuckPreviewPayload|undefined{
 const value=storage.getItem(prefix+id)
 try{return value?JSON.parse(value):undefined}catch{return undefined}
}
export async function validatePilot(input:unknown):Promise<PuckPreviewPayload>{
 const p=input as PuckPreviewPayload
 if(!p||typeof p!=='object'||!p.lead?.id||typeof p.lead.name?.value!=='string'||!p.document||!p.content||!Array.isArray(p.puckData?.content))throw new Error('Selecione o piloto.json finalizado pela rotina do projeto ou um backup do editor.')
 if(!['warm-burgundy','editorial-forest','navy-mint'].includes(p.document.identityId))throw new Error('Identidade do piloto não reconhecida.')
 if(p.pipeline&&(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.pipeline.client)||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.pipeline.runId)||typeof p.pipeline.reviewedAt!=='string'))throw new Error('Identificação de execução inválida.')
 const payload={...p,document:migrateBuilderDocument(p.document),resolvePuckData:false}
 const baseline=await preparePuckData({...payload,puckData:undefined})
 const puckData=applyCreativePackage(payload,{version:1,businessId:p.lead.id,artDirection:{concept:p.creative?.concept||'Projeto recuperado'},provenance:p.creative?.provenance||[],root:p.puckData.root.props,sections:p.puckData.content.map(item=>({type:item.type,id:item.props.id,props:item.props}))},baseline,{allowEmpty:true})
 return {...payload,puckData:await preparePuckData({...payload,puckData})}
}
export const creativeHeroTypes=['hero.editorial-offset','hero.panorama-band','hero.typographic-rail'] as const
export function changeCreativeHero(data:PuckPageData,target:typeof creativeHeroTypes[number]):PuckPageData{
 if(!creativeHeroTypes.includes(target))throw new Error('Composição não reconhecida.')
 return {...data,content:data.content.map(item=>creativeHeroTypes.includes(item.type as typeof creativeHeroTypes[number])?{...item,type:target}:item)} as PuckPageData
}
