import type { ModelId } from '../data/component-catalog.ts'
import type { VisualProfile } from './visual-system.ts'
import type { ArtDirection, IconStyle, MobileComposition, PageRhythm, SurfaceTreatment } from './art-direction.ts'
import { artDirectionFor, mobileCompositionFor } from '../data/art-directions.ts'
import { buildPageRhythm, normalizeComposition } from '../lib/composition-engine.ts'

export type SectionKind='navigation'|'hero'|'context'|'practice'|'process'|'documents'|'reputation'|'faq'|'contact'|'footer'
export type SectionAlign='left'|'center'|'right'
export type SectionWidth='narrow'|'standard'|'wide'|'full'
export type SectionDensity='compact'|'normal'|'spacious'
export type ImagePosition='left'|'right'|'background'
export type ImageTreatment='natural'|'monochrome'|'duotone'
export type SectionContrast='base'|'soft'|'strong'
export type BuilderTheme={primary:string;accent:string;background:string;surface:string;text:string}
export type BuilderSection={id:string;kind:SectionKind;variant:ModelId;visible:boolean;spacingAfter:number;align:SectionAlign;width:SectionWidth;density:SectionDensity;imagePosition:ImagePosition;imageTreatment:ImageTreatment;columns:1|2|3|4;contrast:SectionContrast;surface:SurfaceTreatment;iconStyle:IconStyle;mobile:MobileComposition}
export type BuilderDocument={version:3;family:ModelId;theme:BuilderTheme;recipeId?:string;visualProfile?:VisualProfile;artDirection:ArtDirection;rhythm:PageRhythm;sections:BuilderSection[]}

export const familyThemes:Record<ModelId,BuilderTheme>={
 jonatas:{primary:'#172e31',accent:'#aa8152',background:'#f1ede4',surface:'#dcd3c5',text:'#223536'},
 erica:{primary:'#472033',accent:'#a93462',background:'#fff9f7',surface:'#f1dfe5',text:'#392732'},
 leticia:{primary:'#1d3551',accent:'#c97864',background:'#fbf8f3',surface:'#d6ebe6',text:'#263b4a'},
}

export const createSection=(family:ModelId,kind:SectionKind,id:string):BuilderSection=>({id,kind,variant:family,visible:true,spacingAfter:0,align:'left',width:'full',density:'normal',imagePosition:'right',imageTreatment:'natural',columns:3,contrast:'base',surface:'none',iconStyle:artDirectionFor(family).iconStyle,mobile:mobileCompositionFor(family)})

export const sectionDefinitions:Record<SectionKind,{label:string;optional:boolean;variants:Array<{id:string;label:string}>}>={
 navigation:{label:'Navegação',optional:false,variants:[{id:'classic',label:'Clássica'},{id:'floating',label:'Flutuante'},{id:'minimal',label:'Minimalista'}]},
 hero:{label:'Hero',optional:false,variants:[{id:'portrait',label:'Retrato'},{id:'editorial',label:'Editorial'},{id:'centered',label:'Centralizado'}]},
 context:{label:'Contexto',optional:true,variants:[{id:'split',label:'Texto dividido'},{id:'statement',label:'Manifesto'}]},
 practice:{label:'Áreas de atuação',optional:true,variants:[{id:'rows',label:'Lista editorial'},{id:'cards',label:'Cards'},{id:'accordion',label:'Acordeões'}]},
 process:{label:'Como funciona',optional:true,variants:[{id:'timeline',label:'Linha do tempo'},{id:'steps',label:'Etapas horizontais'}]},
 documents:{label:'Documentos',optional:true,variants:[{id:'checklist',label:'Checklist'},{id:'compact',label:'Lista compacta'}]},
 reputation:{label:'Avaliações',optional:true,variants:[{id:'editorial',label:'Editorial'},{id:'compact',label:'Faixa compacta'}]},
 faq:{label:'Perguntas frequentes',optional:true,variants:[{id:'accordion',label:'Acordeões'},{id:'open',label:'Lista aberta'}]},
 contact:{label:'Contato',optional:false,variants:[{id:'map',label:'Com mapa'},{id:'direct',label:'WhatsApp direto'}]},
 footer:{label:'Rodapé',optional:false,variants:[{id:'columns',label:'Colunas'},{id:'minimal',label:'Minimalista'}]},
}

export const initialSections:BuilderSection[]=(Object.keys(sectionDefinitions) as SectionKind[]).map((kind,index)=>createSection('leticia',kind,`${kind}-${index}`))

export const approvedFamilySections:Record<ModelId,SectionKind[]>={
 jonatas:['navigation','hero','context','practice','process','reputation','contact','footer'],
 erica:['navigation','hero','practice','process','reputation','contact','footer'],
 leticia:['navigation','hero','context','practice','process','reputation','faq','contact','footer'],
}
export const sectionsForFamily=(family:ModelId):BuilderSection[]=>approvedFamilySections[family].map((kind,index)=>createSection(family,kind,`${family}-${kind}-${index}`))

export const familiesForSection=(kind:SectionKind)=>(Object.keys(approvedFamilySections) as ModelId[]).filter(family=>approvedFamilySections[family].includes(kind))

export function createBuilderDocument(family:ModelId='leticia'):BuilderDocument{const artDirection=artDirectionFor(family);const sections=normalizeComposition(sectionsForFamily(family),artDirection);return{version:3,family,theme:{...familyThemes[family]},artDirection,rhythm:buildPageRhythm(sections),sections}}

export function migrateBuilderDocument(input:unknown):BuilderDocument{
 const raw=(input&&typeof input==='object'?input:{}) as Partial<BuilderDocument>&{version?:number}
 const family:ModelId=raw.family&&raw.family in familyThemes?raw.family:'leticia'
 const fallback=createBuilderDocument(family)
 const theme=raw.theme&&typeof raw.theme==='object'?{...fallback.theme,...raw.theme}:fallback.theme
 const sections=Array.isArray(raw.sections)?raw.sections.map((section,index)=>{
  const candidate=section as Partial<BuilderSection>
  const kind=candidate.kind&&candidate.kind in sectionDefinitions?candidate.kind:'context'
  const variant=candidate.variant&&candidate.variant in familyThemes?candidate.variant:family
  return{...createSection(variant,kind,candidate.id||`${family}-${kind}-${index}`),...candidate,kind,variant}
 }):fallback.sections
 const artDirection=raw.artDirection?{...fallback.artDirection,...raw.artDirection}:fallback.artDirection
 const normalized=normalizeComposition(sections,artDirection)
 return{version:3,family,theme,recipeId:raw.recipeId,visualProfile:raw.visualProfile,artDirection,rhythm:raw.rhythm&&Array.isArray(raw.rhythm.beats)?raw.rhythm:buildPageRhythm(normalized),sections:normalized}
}
