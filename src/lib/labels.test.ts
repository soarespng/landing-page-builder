import { componentRegistry } from '../data/component-registry.ts'
import { studioCatalog } from '../studio/intelligence/catalog-contract.ts'
import { displayLabel, labelMaps, unspecifiedLabel, type LabelDomain } from './labels.ts'

const assert=(condition:unknown,message:string)=>{if(!condition)throw new Error(message)}

const expected:Partial<Record<LabelDomain,readonly string[]>>={
 editorialArea:['familia','previdenciario','trabalhista','civil','criminal','imobiliario','Advocacia geral'],
 copyIntent:['direct','problem-led','editorial','institutional','authority','conversational'],
 primaryVisualAnchor:['heroTypography','heroImage','portrait','oversizedQuote','reputation','editorialNumber','fullBleedImage','statement'],
 catalogComponentId:componentRegistry.map(component=>component.id),
 semanticRole:['identity','problem','practice-areas','authority','process','reputation','testimonial','education','faq','location','conversion','contact'],
 composition:[...new Set(studioCatalog.flatMap(component=>component.responsive.compositions).concat(['split-image','map-side','navigation','context','practice','process','documents','reputation','faq','footer']))],
 warningCode:['BUSINESS_PERMANENTLY_CLOSED','NO_USABLE_IMAGE','CTA_UNAVAILABLE','HEADLINE_TOO_LONG','DESCRIPTION_LONG','MISSING_EXPECTED_MEDIA','MAP_UNAVAILABLE','RATING_UNAVAILABLE','MISSING_BUSINESS_NAME','CLOSED_BUSINESS','NO_PRIMARY_CTA','WEAK_SOCIAL_PROOF'],
 editorialSource:['maps','editorial-area','editorial-general','user','pending'],
 recipeArchetype:['institutional','boutique','contentious','digital-first'],
}

for(const [domain,keys] of Object.entries(expected) as Array<[LabelDomain,readonly string[]]>)for(const key of keys){
 assert((labelMaps[domain] as Record<string,string>)[key],`${domain}.${key} precisa de label`)
 assert(displayLabel(domain,key)!==key,`${domain}.${key} não pode vazar a chave crua`)
}
for(const domain of Object.keys(labelMaps) as LabelDomain[]){
 assert(displayLabel(domain,'__unknown__')===unspecifiedLabel,`${domain} precisa usar o fallback explícito`)
 assert(displayLabel(domain,'__unknown__')!=='__unknown__',`${domain} não pode devolver uma chave desconhecida`)
}
assert(displayLabel('editorialArea','familia')==='Direito de Família','familia precisa do label jurídico correto')
console.log('labels tests: PASS')
