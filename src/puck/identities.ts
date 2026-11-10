import type { CSSProperties } from 'react'
import type { Geometry, ImageryDirection, MotionDirection, UsageLevel } from '../types/art-direction'
import type { VisualIdentityId } from '../data/visual-identities'

export type IdentityRootProps={
 identity:VisualIdentityId
 geometry:Geometry
 motion:MotionDirection
 surfaceUsage:UsageLevel
 imagery:ImageryDirection
 mood:'direct'|'editorial'|'warm-human'|'formal'
 primary:string
 accent:string
 background:string
 surface:string
 text:string
 radius:string
 lineWeight:string
 typography?:'literary'|'urban'
}

export const identityRootProps:Record<VisualIdentityId,IdentityRootProps>={
 'warm-burgundy':{identity:'warm-burgundy',geometry:'organic',motion:'soft',surfaceUsage:'medium',imagery:'portrait-led',mood:'direct',primary:'#472033',accent:'#a93462',background:'#fff9f7',surface:'#f1dfe5',text:'#392732',radius:'32px',lineWeight:'1px'},
 'editorial-forest':{identity:'editorial-forest',geometry:'sharp',motion:'editorial',surfaceUsage:'low',imagery:'architectural',mood:'editorial',primary:'#172e31',accent:'#aa8152',background:'#f1ede4',surface:'#dcd3c5',text:'#223536',radius:'2px',lineWeight:'1px'},
 'navy-mint':{identity:'navy-mint',geometry:'soft',motion:'subtle',surfaceUsage:'medium',imagery:'portrait-led',mood:'warm-human',primary:'#1d3551',accent:'#c97864',background:'#fbf8f3',surface:'#d6ebe6',text:'#263b4a',radius:'18px',lineWeight:'1px'},
}

export const identityStyle=(props:IdentityRootProps)=>({'--mix-primary':props.primary,'--mix-secondary':props.accent,'--mix-bg':props.background,'--mix-soft':props.surface,'--mix-text':props.text,'--mix-radius':props.radius,'--mix-line-weight':props.lineWeight,...(props.typography?{'--mix-font-display':props.typography==='urban'?'Manrope, sans-serif':'"Cormorant Garamond", Georgia, serif','--mix-font-body':'Manrope, sans-serif'}:{})} as CSSProperties)
