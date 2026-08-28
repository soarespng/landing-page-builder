import type { LegalLead, SiteContent } from '../types/project.ts'

export type CopyFamily='direct'|'problem'|'positioning'|'editorial'|'informative'|'authority'|'conversational'
export type ReputationLevel='hidden'|'badge'|'section'
export type EvidencePolicy={reputation:ReputationLevel;showReviewCount:boolean;showYears:boolean;showSpecialties:boolean}

const hash=(value:string)=>{let result=2166136261;for(const char of value){result^=char.charCodeAt(0);result=Math.imul(result,16777619)}return result>>>0}
const cleanCategory=(value:string)=>value.replace(/escritório de|advogad[oa]?|advocacia|jurídic[oa]/gi,'').trim()

export function evidencePolicyFor(lead:LegalLead):EvidencePolicy{
 const reviews=lead.reputation.reviewsCount?.value||0
 const textualReviews=Array.isArray(lead.raw.reviews)?lead.raw.reviews.filter(item=>{if(!item||typeof item!=='object')return false;const review=item as Record<string,unknown>;const text=typeof review.textTranslated==='string'?review.textTranslated:typeof review.text==='string'?review.text:'';return text.trim().length>=40}).length:0
 const confirmedAreas=lead.apparentAreas.status==='confirmed'&&lead.apparentAreas.value.length>0
 return{reputation:reviews>=50||(reviews>=20&&textualReviews>=2)?'section':reviews>=5?'badge':'hidden',showReviewCount:reviews>=5,showYears:false,showSpecialties:confirmedAreas}
}

export function copyFamilyFor(lead:LegalLead):CopyFamily{
 const families:CopyFamily[]=['direct','problem','positioning','editorial','informative','authority','conversational']
 const reviews=lead.reputation.reviewsCount?.value||0
 if(reviews>=50)return'authority'
 if(!cleanCategory(lead.category.value))return'informative'
 return families[hash(`${lead.id}:${lead.category.value}`)%families.length]
}

export function headlineFor(lead:LegalLead,family:CopyFamily,fallback:string){
 const area=cleanCategory(lead.category.value)||'orientação jurídica';const city=lead.city.value||'sua região'
 const variants:Record<CopyFamily,string>={direct:`${area} em ${city}, com atendimento individual.`,problem:'Recebeu um documento ou precisa decidir como agir?',positioning:'Advocacia explicada sem juridiquês desnecessário.',editorial:'Algumas decisões pedem contexto antes de qualquer resposta.',informative:`Atendimento em ${area} para ${city} e região.`,authority:'Análise individual antes da definição de qualquer estratégia.',conversational:'Conte o que aconteceu. O primeiro passo é compreender o contexto.'}
 return variants[family]||fallback
}

export function applyContentStrategy(lead:LegalLead,content:SiteContent):SiteContent{
 const family=copyFamilyFor(lead);const policy=evidencePolicyFor(lead)
 return{...content,headline:headlineFor(lead,family,content.headline),editorial:{...content.editorial,copyFamily:family,evidence:policy}}
}
