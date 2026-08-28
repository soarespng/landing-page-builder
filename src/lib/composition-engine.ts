import type { ArtDirection, PageIntensity, PageMode, PageRhythm, SurfaceTreatment } from '../types/art-direction.ts'
import type { BuilderSection, SectionDensity, SectionKind } from '../types/builder.ts'

const denseKinds=new Set<SectionKind>(['practice','documents','faq'])
const quietKinds=new Set<SectionKind>(['context','documents','faq'])
const structuralKinds=new Set<SectionKind>(['navigation','footer'])

export function headlineScaleFor(text:string){const length=text.trim().length;return length>72?'compact':length>46?'balanced':'expressive'}

export function semanticDensityFor(section:BuilderSection,itemCount=0,textLength=0):SectionDensity{
 if(structuralKinds.has(section.kind))return'compact'
 const load=itemCount*2+Math.ceil(textLength/180)+(denseKinds.has(section.kind)?2:0)
 return load>=10?'compact':load<=3?'spacious':'normal'
}

function preferredBeat(kind:SectionKind,index:number):{intensity:PageIntensity;mode:PageMode}{
 if(kind==='hero')return{intensity:'loud',mode:'visual'}
 if(kind==='contact'||kind==='footer')return{intensity:'loud',mode:'final'}
 if(denseKinds.has(kind))return{intensity:kind==='practice'?'medium':'quiet',mode:'dense'}
 if(quietKinds.has(kind))return{intensity:'quiet',mode:'breathing'}
 return{intensity:index%2?'medium':'quiet',mode:'textual'}
}

export function buildPageRhythm(sections:BuilderSection[]):PageRhythm{
 let previous:PageIntensity|undefined
 const beats=sections.map((section,index)=>{
  const beat=preferredBeat(section.kind,index)
  if(previous==='loud'&&beat.intensity==='loud'&&section.kind!=='footer'){beat.intensity='medium';beat.mode='textual'}
  if(previous==='quiet'&&beat.intensity==='quiet')beat.intensity='medium'
  previous=beat.intensity
  return{sectionId:section.id,...beat}
 })
 return{strategy:'alternating',beats}
}

function surfacePool(direction:ArtDirection):SurfaceTreatment[]{
 if(direction.surfaceUsage==='low')return['none','line','none','full-bleed']
 if(direction.surfaceUsage==='high')return['card','inset','line','floating']
 return['none','line','inset','card']
}

export function normalizeComposition(sections:BuilderSection[],direction:ArtDirection):BuilderSection[]{
 const pool=surfacePool(direction);let consecutiveCards=0;let previousAlign:BuilderSection['align']|undefined
 return sections.map((section,index)=>{
  if(structuralKinds.has(section.kind))return{...section,density:'compact',surface:'none'}
  let surface=section.surface==='none'?pool[index%pool.length]:section.surface
  if(surface==='card'||surface==='floating')consecutiveCards+=1;else consecutiveCards=0
  if(consecutiveCards>2){surface='line';consecutiveCards=0}
  let align=section.align
  if(previousAlign==='center'&&align==='center')align=index%2?'left':'right'
  previousAlign=align
  const inferredItems=section.kind==='practice'?5:section.kind==='faq'?4:section.kind==='process'?3:1
  const density=section.density==='normal'?semanticDensityFor(section,inferredItems,section.kind==='context'?320:120):section.density
  return{...section,align,surface,density,iconStyle:direction.iconStyle}
 })
}
