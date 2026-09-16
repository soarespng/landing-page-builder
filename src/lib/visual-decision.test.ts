import { importGooglePlacesJson } from './google-places.ts'
import { migrateBuilderDocument } from '../types/builder.ts'
import { analyzeVisualProfile, recommendDirections } from './visual-decision.ts'

function assert(condition:unknown,label:string){if(!condition)throw new Error(label)}

const demoLead=importGooglePlacesJson(JSON.stringify({title:'Almeida & Prado Advocacia',categoryName:'Escritório de advocacia',categories:['Direito civil','Direito imobiliário'],phone:'1140002040'})).leads[0]
const first=recommendDirections(demoLead)
const second=recommendDirections(demoLead)
assert(first.length===3,'deve recomendar três direções')
assert(first.map(item=>item.recipe.id).join(',')===second.map(item=>item.recipe.id).join(','),'recomendação deve ser determinística')
assert(first.every(item=>item.evidence.length>0),'recomendação deve explicar evidências')

const personalLead={...demoLead,id:'maria',name:{...demoLead.name,value:'Maria Silva'},category:{...demoLead.category,value:'Advogada de Direito de Família'},apparentAreas:{...demoLead.apparentAreas,value:['Direito de Família']}}
const personal=analyzeVisualProfile(personalLead)
assert(personal.profile.personal>personal.profile.institutional,'marca pessoal de família deve favorecer proximidade')

const migrated=migrateBuilderDocument({family:'erica',sections:[{id:'hero-old',kind:'hero',variant:'jonatas',visible:true,spacingAfter:24}]})
assert(migrated.version===4&&migrated.identityId==='warm-burgundy','documento migrado deve receber versão e identidade atuais')
assert(migrated.artDirection.id.length>0&&migrated.sections[0].mobile.headingScale==='compact','migração deve preencher direção artística e composição mobile')
assert(migrated.sections[0].align==='left'&&migrated.sections[0].density==='spacious','migração deve preencher layout e densidade semântica')
assert(migrated.theme.primary.length>0,'migração deve preencher tema')
const migratedCustom=migrateBuilderDocument({family:'jonatas',identityId:'editorial-forest',sections:[{id:'practice-custom',kind:'practice',variant:'leticia',componentId:'practice.catalog-cross-identity',componentVersion:3,visible:true}]})
assert(migratedCustom.sections[0].componentId==='practice.catalog-cross-identity'&&migratedCustom.sections[0].componentVersion===3,'migração deve preservar componente importado e sua versão')

console.log('visual-decision: testes concluídos')
