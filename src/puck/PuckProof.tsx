import { Render, resolveAllData, type Data } from '@puckeditor/core'
import { useEffect, useState } from 'react'
import { demoLead } from '../data/defaults'
import { normalizeBusiness } from '../studio/data/normalize-business'
import type { BuilderDocument } from '../types/builder'
import type { LegalLead } from '../types/project'
import type { Geometry, MotionDirection } from '../types/art-direction'
import type { VisualIdentityId } from '../data/visual-identities'
import { puckConfigs, type ProofComponents } from './config'
import { identityRootProps, type IdentityRootProps } from './identities'

const normalizedFromLead=(lead:LegalLead)=>normalizeBusiness({...lead.raw,title:lead.name.value,categoryName:lead.category.value,categories:lead.apparentAreas.value,phone:lead.phone.value,address:lead.address.value,city:lead.city.value,imageUrl:lead.imageUrl.value,totalScore:lead.reputation.rating?.value,reviewsCount:lead.reputation.reviewsCount?.value})
const proofTypes=[
 'navigation.inline-editorial',
 'hero.full-bleed-editorial',
 'content.editorial-profile',
 'practice.editorial-accordion',
 'process.split-sequence',
 'social-proof.editorial-grid',
 'location.editorial-map',
 'footer.editorial-columns',
] as const
const warmProofTypes=['navigation.inline-warm','hero.split-portrait','practice.interactive-topic-selector','process.horizontal-timeline','social-proof.rating-summary','location.warm-map','footer.compact-brand'] as const
const structuredProofTypes=['navigation.inline-structured','hero.split-media','content.structured-statement','practice.editorial-list','process.numbered-grid','social-proof.compact-grid','faq.wide-accordion','location.structured-map','footer.structured-columns'] as const
type ProofData=Data<ProofComponents,IdentityRootProps>
const seedFor=(root:IdentityRootProps,types:readonly (keyof ProofComponents)[],document?:BuilderDocument)=>({root:{props:root},content:types.map(type=>{const selected=document?.sections.find(section=>section.componentId===type);return{type,props:{id:selected?.id||`puck-proof-${type}`}}})}) as unknown as Partial<Data>
const oneOf=<T extends string>(value:string|null,values:readonly T[],fallback:T):T=>value&&values.includes(value as T)?value as T:fallback

export function PuckProof(){
 const [data,setData]=useState<ProofData>()
 const params=new URLSearchParams(window.location.search)
 const identity=oneOf<VisualIdentityId>(params.get('identity'),['warm-burgundy','editorial-forest','navy-mint'],'editorial-forest')
 const geometry=oneOf<Geometry>(params.get('geometry'),['sharp','soft','organic','mixed'],identityRootProps[identity].geometry)
 const motion=oneOf<MotionDirection>(params.get('motion'),['none','subtle','soft','editorial'],identityRootProps[identity].motion)
 const proof=params.get('proof')
 const types=proof==='warm'?warmProofTypes:proof==='structured'?structuredProofTypes:proofTypes
 const config=puckConfigs[identity]
 useEffect(()=>{let active=true;const saved=localStorage.getItem('advocacia-builder-preview');let lead=demoLead;let document:BuilderDocument|undefined;if(saved)try{const parsed=JSON.parse(saved) as {lead?:LegalLead;document?:BuilderDocument};lead=parsed.lead||demoLead;document=parsed.document}catch{lead=demoLead}const business=normalizedFromLead(lead);const root={...identityRootProps[identity],geometry,motion};void resolveAllData<ProofComponents,IdentityRootProps>(seedFor(root,types,document),config,{business}).then(resolved=>{if(active)setData(resolved)});return()=>{active=false}},[config,geometry,identity,motion,types])
 if(!data)return <p role="status">Preparando prova de renderização…</p>
 return <main data-engine="puck"><Render config={config} data={data}/></main>
}
