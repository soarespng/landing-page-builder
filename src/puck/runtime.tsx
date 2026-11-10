import {Render, resolveAllData, type Data} from '@puckeditor/core'
import {createElement} from 'react'
import type {VisualIdentityId} from '../data/visual-identities'
import {normalizeBusiness} from '../studio/data/normalize-business'
import type {NormalizedBusiness} from '../studio/data/business-schema'
import type {BuilderDocument} from '../types/builder'
import type {LegalLead, SiteContent} from '../types/project'
import {identityRootProps, type IdentityRootProps} from './identities'
import {puckConfigs, type ProofComponents} from './config'
import {componentById,registeredComponent} from '../data/component-registry'
import type {ModelId} from '../data/component-catalog'
import {applyPresentationPolicy} from './presentation-policy'

export type PuckPageData=Data<ProofComponents,IdentityRootProps>
export type PuckPreviewPayload={lead:LegalLead;document:BuilderDocument;content:SiteContent;puckData?:PuckPageData;resolvePuckData?:boolean;pipeline?:{client:string;runId:string;reviewedAt:string};creative?:{concept:string;importedAt:string;provenance:Array<{skill:string;status:'executed';artifact:string}>}}

export function retargetPuckData(data:PuckPageData,family:ModelId):PuckPageData{
 const content=data.content.flatMap(item=>{const source=componentById(item.type);if(!source)return[];const target=registeredComponent(family,source.kind);return target?[{...item,type:target.id as keyof ProofComponents}]:[]})
 return{...data,content} as PuckPageData
}

export function normalizedFromLead(lead:LegalLead):NormalizedBusiness{
 return normalizeBusiness({...lead.raw,title:lead.name.value,categoryName:lead.category.value,categories:lead.apparentAreas.value,phone:lead.phone.value,website:lead.website.source==='user'?lead.website.value:lead.raw.website??lead.website.value,address:lead.address.value,neighborhood:lead.neighborhood.value,city:lead.city.value,location:lead.coordinates,totalScore:lead.reputation.rating?.value,reviewsCount:lead.reputation.reviewsCount?.value})
}

export function rootFromDocument(document:BuilderDocument,identity:VisualIdentityId=document.identityId):IdentityRootProps{
 const mood:IdentityRootProps['mood']=document.artDirection.mood==='warm-human'?'warm-human':document.artDirection.mood==='editorial'?'editorial':document.artDirection.mood==='direct'?'direct':'formal'
 return{...identityRootProps[identity],geometry:document.artDirection.geometry,motion:document.artDirection.motion,surfaceUsage:document.artDirection.surfaceUsage,imagery:document.artDirection.imagery,mood}
}

export function seedPuckData(document:BuilderDocument,identity:VisualIdentityId=document.identityId):Partial<PuckPageData>{
 return{root:{props:rootFromDocument(document,identity)},content:document.sections.filter(section=>section.visible&&section.componentId in puckConfigs[identity].components).map(section=>({type:section.componentId as keyof ProofComponents,props:{...section.props,id:section.id}}))} as Partial<PuckPageData>
}

export async function preparePuckData(payload:PuckPreviewPayload,identity:VisualIdentityId=payload.document.identityId):Promise<PuckPageData>{
 const data=await resolvePuckData(payload,identity)
 return applyPresentationPolicy(data,normalizedFromLead(payload.lead))
}

async function resolvePuckData(payload:PuckPreviewPayload,identity:VisualIdentityId):Promise<PuckPageData>{
 const config=puckConfigs[identity]
 if(payload.puckData&&!payload.resolvePuckData)return{...payload.puckData,root:{...payload.puckData.root,props:{...rootFromDocument(payload.document,identity),...payload.puckData.root.props,identity}}}
 if(payload.puckData){
  const source={...payload.puckData,root:{...payload.puckData.root,props:{...payload.puckData.root.props,...rootFromDocument(payload.document,identity)}}}
  const resolved=await resolveAllData<ProofComponents,IdentityRootProps>(source as Partial<Data>,config,{business:normalizedFromLead(payload.lead)})
  return{...resolved,content:resolved.content.map(item=>{const previous=source.content.find(candidate=>candidate.props.id===item.props.id);const previousProps=previous?.props as Record<string,unknown>|undefined;return previousProps?{...item,props:{...item.props,...Object.fromEntries(['headline','introduction'].flatMap(key=>typeof previousProps[key]==='string'?[[key,previousProps[key]]]:[]))}}:item})} as PuckPageData
 }
 const source=seedPuckData(payload.document,identity)
 return resolveAllData<ProofComponents,IdentityRootProps>(source as Partial<Data>,config,{business:normalizedFromLead(payload.lead)})
}

export function PuckPage(props:{identity:VisualIdentityId;data:PuckPageData}){
 return createElement(Render,{config:puckConfigs[props.identity],data:props.data})
}
