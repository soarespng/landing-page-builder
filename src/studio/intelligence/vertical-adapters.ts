import type { NormalizedBusiness } from '../data/business-schema.ts'
import type { SiteContent } from '../../types/project.ts'
import { editorialContentFor } from '../../data/editorial-content.ts'
import { normalizedBusinessToLegalLead } from '../data/legacy-adapter.ts'
import { getSupportedPracticeAreas } from '../data/business-selectors.ts'

export interface VerticalAdapter{id:'legal'|'generic';detect(business:NormalizedBusiness):boolean;deriveContent(business:NormalizedBusiness):SiteContent;suggestSemanticRoles(business:NormalizedBusiness):string[];generateCopyContext(business:NormalizedBusiness):{name:string;category?:string;city?:string}}
const legalPattern=/advog|advocacia|jur[ií]d|lawyer|attorney|law firm/i
export const legalAdapter:VerticalAdapter={id:'legal',detect:business=>legalPattern.test([business.identity.primaryCategory,...business.identity.categories].filter(Boolean).join(' ')),deriveContent:business=>{const lead=normalizedBusinessToLegalLead(business);const content=editorialContentFor(lead);const areas=getSupportedPracticeAreas(business);return areas.length?{...content,practiceAreas:content.practiceAreas.filter(area=>areas.some(supported=>area.title.toLocaleLowerCase('pt-BR').includes(supported.label.replace('Direito ','').toLocaleLowerCase('pt-BR').split(' ')[0]))||content.practiceAreas.length<=3)}:content},suggestSemanticRoles:()=>['identity','practice-areas','process','faq','location','contact'],generateCopyContext:business=>({name:business.identity.name,category:business.identity.primaryCategory,city:business.location?.city})}
export const genericAdapter:VerticalAdapter={id:'generic',detect:()=>true,deriveContent:business=>editorialContentFor(normalizedBusinessToLegalLead(business)),suggestSemanticRoles:()=>['identity','education','process','location','contact'],generateCopyContext:business=>({name:business.identity.name,category:business.identity.primaryCategory,city:business.location?.city})}
export function resolveVerticalAdapter(business:NormalizedBusiness){return legalAdapter.detect(business)?legalAdapter:genericAdapter}
