export type ArtMood='editorial'|'institutional'|'warm-human'|'direct'|'expressive'
export type ArtDensity='airy'|'medium'|'dense'
export type Geometry='sharp'|'soft'|'organic'|'mixed'
export type ArtContrast='soft'|'balanced'|'high'
export type TypographyDirection='restrained-serif'|'expressive-serif'|'sans-led'|'mixed-editorial'
export type ImageryDirection='architectural'|'portrait-led'|'documentary'|'environmental'|'typographic'
export type ArtAlignment='asymmetric'|'balanced'|'formal'|'dynamic'
export type Decoration='none'|'minimal'|'editorial-lines'|'moderate'
export type MotionDirection='none'|'subtle'|'soft'|'editorial'
export type UsageLevel='low'|'medium'|'high'
export type SurfaceTreatment='none'|'line'|'card'|'floating'|'inset'|'full-bleed'
export type IconStyle='none'|'outline'|'boxed'|'indexed'|'editorial'|'symbolic'
export type PageIntensity='quiet'|'medium'|'loud'
export type PageMode='visual'|'textual'|'dense'|'breathing'|'final'
export type MobileHeadingScale='auto'|'compact'|'expressive'
export type MobileImageMode='bleed'|'contained'|'background'|'hidden'
export type MobileSurfaceMode='preserve'|'flat'|'line'
export type MobileOrder='content-first'|'image-first'|'proof-after-image'

export type ArtDirection={
 id:string
 name:string
 mood:ArtMood
 density:ArtDensity
 geometry:Geometry
 contrast:ArtContrast
 typography:TypographyDirection
 imagery:ImageryDirection
 alignment:ArtAlignment
 decoration:Decoration
 motion:MotionDirection
 surfaceUsage:UsageLevel
 radiusUsage:UsageLevel
 iconStyle:IconStyle
}

export type MobileComposition={
 order:MobileOrder
 hideDecorations:boolean
 imageMode:MobileImageMode
 headingScale:MobileHeadingScale
 surfaceMode:MobileSurfaceMode
 collapseSecondaryContent:boolean
}

export type PageRhythm={strategy:'alternating'|'editorial'|'conversion'|'narrative';beats:Array<{sectionId:string;intensity:PageIntensity;mode:PageMode}>}
