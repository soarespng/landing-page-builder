import type { ModelId } from '../../data/component-catalog.ts'
import { artDirectionFor } from '../../data/art-directions.ts'
import { createBuilderDocument } from '../../types/builder.ts'
import type { RawBusiness } from '../data/business-schema.ts'
import { normalizeBusiness } from '../data/normalize-business.ts'
import { getContentAvailability } from '../data/content-availability.ts'
import { normalizedBusinessToLegalLead } from '../data/legacy-adapter.ts'
import { resolveVerticalAdapter } from '../intelligence/vertical-adapters.ts'
import { adaptContentForFamily } from '../intelligence/copy-strategy.ts'
import { shouldRenderSection } from '../intelligence/section-selector.ts'
import { evaluateContentFitness, heroConstraints } from '../intelligence/content-fitness.ts'
import type { PlannedSection, SectionSemanticRole, StudioPagePlan } from './studio-types.ts'
import { buildPageRhythm } from '../../lib/composition-engine.ts'

const roles:Record<string,SectionSemanticRole>={navigation:'identity',hero:'identity',context:'education',practice:'practice-areas',process:'process',documents:'education',reputation:'reputation',faq:'faq',contact:'contact',footer:'identity'}
export function resolveStudioPage(raw:RawBusiness,family:ModelId='leticia'){
 const business=normalizeBusiness(raw);const availability=getContentAvailability(business);const lead=normalizedBusinessToLegalLead(business);const adapter=resolveVerticalAdapter(business);const baseContent=adapter.deriveContent(business);const adapted=adaptContentForFamily(business,baseContent,family);const content=adapted.content;const document=createBuilderDocument(family);const skipped:StudioPagePlan['skippedSections']=[]
 const sections=document.sections.map(section=>{const visible=shouldRenderSection(section.kind,business,availability,content);if(!visible)skipped.push({kind:section.kind,reason:`${section.kind} omitida por conteúdo insuficiente.`});return{...section,visible}})
 document.sections=sections;document.rhythm=buildPageRhythm(sections.filter(section=>section.visible))
 const planned:PlannedSection[]=sections.map(section=>{const fitness=evaluateContentFitness({headline:section.kind==='hero'?content.headline:undefined,description:section.kind==='hero'?content.introduction:undefined,items:section.kind==='practice'?content.practiceAreas:undefined,hasImage:availability.hasPrimaryImage,requiresImage:false,hasMap:availability.hasCoordinates,requiresMap:false,hasRating:availability.hasStrongSocialProof,requiresRating:section.kind==='reputation'},section.kind==='hero'?heroConstraints:{},section.id);return{id:section.id,kind:section.kind,catalogComponentId:`${section.variant}-${section.kind}`,semanticRole:roles[section.kind],composition:section.kind==='hero'?(availability.hasPrimaryImage?'split-image':'editorial-text'):section.kind==='contact'?(availability.hasCoordinates?'map-side':'textual-contact'):section.kind,density:section.density,surface:section.surface,visualIntensity:document.rhythm.beats.find(beat=>beat.sectionId===section.id)?.intensity||'medium',visible:section.visible,fitness,reasons:[section.visible?`Selecionada porque há conteúdo compatível para ${section.kind}.`:`Omitida por conteúdo insuficiente para ${section.kind}.`,section.kind==='hero'&&!availability.hasPrimaryImage?'Fallback text-led: nenhuma imagem confiável disponível.':''] .filter(Boolean)}})
 const plan:StudioPagePlan={family,artDirection:artDirectionFor(family),copyIntent:adapted.intent,primaryVisualAnchor:availability.hasPrimaryImage?'heroImage':'heroTypography',secondaryVisualAnchor:availability.hasStrongSocialProof?'reputation':undefined,sections:planned,skippedSections:skipped,warnings:planned.flatMap(section=>section.fitness.warnings)}
 if(availability.isPermanentlyClosed)plan.warnings.push({code:'BUSINESS_PERMANENTLY_CLOSED',message:'O negócio consta como permanentemente fechado. Publicação bloqueada.',severity:'error'})
 if(!availability.hasAnyImage)plan.warnings.push({code:'NO_USABLE_IMAGE',message:'Nenhuma imagem confiável: hero tipográfico selecionado.',severity:'info'})
 if(!availability.hasWhatsapp&&!availability.hasBooking&&!availability.hasPhone&&!availability.hasEmail&&!availability.hasWebsite)plan.warnings.push({code:'CTA_UNAVAILABLE',message:'Nenhum canal de contato válido foi encontrado.',severity:'warning'})
 return{business,availability,lead,content,document,plan,adapterId:adapter.id}
}
