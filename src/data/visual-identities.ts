import type { ModelId } from './component-catalog.ts'

export type VisualIdentityId='warm-burgundy'|'editorial-forest'|'navy-mint'

export type VisualIdentityDefinition={
 id:VisualIdentityId
 name:string
 legacyFamily:ModelId
 capabilities:string[]
}

export const visualIdentities:Record<VisualIdentityId,VisualIdentityDefinition>={
 'warm-burgundy':{id:'warm-burgundy',name:'Warm Burgundy',legacyFamily:'erica',capabilities:['organic-shape','warm-surface','display-serif','soft-card']},
 'editorial-forest':{id:'editorial-forest',name:'Editorial Forest',legacyFamily:'jonatas',capabilities:['flat-surface','editorial-serif','fine-divider','full-bleed-media']},
 'navy-mint':{id:'navy-mint',name:'Navy Mint',legacyFamily:'leticia',capabilities:['structured-grid','mint-surface','display-serif','minimal-radius']},
}

export const identityForFamily:Record<ModelId,VisualIdentityId>={erica:'warm-burgundy',jonatas:'editorial-forest',leticia:'navy-mint'}
export const familyForIdentity=(identity:VisualIdentityId):ModelId=>visualIdentities[identity].legacyFamily
export const normalizeIdentity=(value:unknown,fallback:ModelId='leticia'):VisualIdentityId=>{
 if(typeof value==='string'&&value in visualIdentities)return value as VisualIdentityId
 if(value==='erica'||value==='jonatas'||value==='leticia')return identityForFamily[value]
 return identityForFamily[fallback]
}
