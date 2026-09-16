import type { ArtDirection, PageIntensity, SurfaceTreatment } from '../../types/art-direction.ts'
import type { SectionDensity, SectionKind } from '../../types/builder.ts'
import type { ModelId } from '../../data/component-catalog.ts'

export type CopyIntent='direct'|'problem-led'|'editorial'|'institutional'|'authority'|'conversational'
export type VisualAnchor='heroTypography'|'heroImage'|'portrait'|'oversizedQuote'|'reputation'|'editorialNumber'|'fullBleedImage'|'statement'
export type SectionSemanticRole='identity'|'problem'|'practice-areas'|'authority'|'process'|'reputation'|'testimonial'|'education'|'faq'|'location'|'conversion'|'contact'
export type StudioWarningSeverity='info'|'warning'|'error'
export type StudioWarning={code:string;message:string;severity:StudioWarningSeverity;sectionId?:string}
export type ContentFitnessResult={score:number;warnings:StudioWarning[]}
export type CopyConstraints={eyebrow?:{maxChars?:number};headline?:{preferredMinChars?:number;preferredMaxChars?:number;maxChars?:number;preferredLinesDesktop?:number;maxLinesDesktop?:number;preferredLinesMobile?:number;maxLinesMobile?:number};description?:{preferredMaxChars?:number;maxChars?:number};itemTitle?:{maxChars?:number};itemDescription?:{maxChars?:number}}
export type CatalogComponentDefinition={id:string;kind:SectionKind;family:ModelId;semanticRole:SectionSemanticRole;capabilities:{supportsImage?:boolean;requiresImage?:boolean;supportsMap?:boolean;requiresMap?:boolean;supportsReviews?:boolean;requiresReviews?:boolean;supportsList?:boolean;supportsRating?:boolean;requiresRating?:boolean};constraints:CopyConstraints;contentRequirements?:{minItems?:number;maxItems?:number};responsive:{compositions:string[]};fallbacks?:{noImage?:string;noMap?:string;noReviews?:string;insufficientItems?:string}}
export type PlannedSection={id:string;kind:SectionKind;catalogComponentId:string;semanticRole:SectionSemanticRole;composition:string;density:SectionDensity;surface:SurfaceTreatment;visualIntensity:PageIntensity;visible:boolean;fitness:ContentFitnessResult;reasons:string[]}
export type StudioPagePlan={family:ModelId;artDirection:ArtDirection;copyIntent:CopyIntent;primaryVisualAnchor:VisualAnchor;secondaryVisualAnchor?:VisualAnchor;sections:PlannedSection[];skippedSections:Array<{kind:SectionKind;reason:string}>;warnings:StudioWarning[]}
