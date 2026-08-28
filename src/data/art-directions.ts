import type { ModelId } from './component-catalog.ts'
import type { ArtDirection, MobileComposition } from '../types/art-direction.ts'

export const artDirections:Record<ModelId,ArtDirection>={
 jonatas:{id:'editorial-architectural',name:'Editorial arquitetônico',mood:'editorial',density:'airy',geometry:'sharp',contrast:'high',typography:'expressive-serif',imagery:'architectural',alignment:'asymmetric',decoration:'editorial-lines',motion:'editorial',surfaceUsage:'low',radiusUsage:'low',iconStyle:'editorial'},
 erica:{id:'specialist-organic',name:'Especialista orgânica',mood:'direct',density:'medium',geometry:'organic',contrast:'balanced',typography:'expressive-serif',imagery:'portrait-led',alignment:'dynamic',decoration:'moderate',motion:'soft',surfaceUsage:'medium',radiusUsage:'high',iconStyle:'indexed'},
 leticia:{id:'warm-balanced',name:'Humana equilibrada',mood:'warm-human',density:'medium',geometry:'soft',contrast:'soft',typography:'mixed-editorial',imagery:'portrait-led',alignment:'balanced',decoration:'minimal',motion:'subtle',surfaceUsage:'medium',radiusUsage:'medium',iconStyle:'outline'},
}

export const defaultMobileCompositions:Record<ModelId,MobileComposition>={
 jonatas:{order:'image-first',hideDecorations:true,imageMode:'bleed',headingScale:'compact',surfaceMode:'line',collapseSecondaryContent:true},
 erica:{order:'content-first',hideDecorations:true,imageMode:'contained',headingScale:'compact',surfaceMode:'flat',collapseSecondaryContent:true},
 leticia:{order:'content-first',hideDecorations:true,imageMode:'bleed',headingScale:'compact',surfaceMode:'flat',collapseSecondaryContent:true},
}

export const artDirectionFor=(family:ModelId)=>({...artDirections[family]})
export const mobileCompositionFor=(family:ModelId)=>({...defaultMobileCompositions[family]})
