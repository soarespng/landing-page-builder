import { themeRecipes } from '../data/theme-recipes.ts'
import type { LegalLead } from '../types/project.ts'
import type { DirectionRecommendation, ThemeRecipe, VisualEvidence, VisualProfile } from '../types/visual-system.ts'

const clamp=(value:number)=>Math.max(0,Math.min(1,value))
const add=(profile:VisualProfile,key:keyof VisualProfile,value:number)=>{profile[key]=clamp(profile[key]+value)}
const textFor=(lead:LegalLead)=>[lead.name.value,lead.category.value,...lead.apparentAreas.value].join(' ').toLocaleLowerCase('pt-BR')
const contains=(text:string,terms:string[])=>terms.some(term=>text.includes(term))

export function analyzeVisualProfile(lead:LegalLead):{profile:VisualProfile;evidence:VisualEvidence[];caveats:string[]}{
 const profile:VisualProfile={institutional:.42,personal:.42,expressive:.3,editorial:.46,photographic:.2,density:.38}
 const evidence:VisualEvidence[]=[];const caveats=[...lead.warnings]
 const text=textFor(lead);const organization=/&|sociedade|associad|advocacia|advogados/.test(lead.name.value.toLocaleLowerCase('pt-BR'));const namedPerson=!organization&&lead.name.value.trim().split(/\s+/).length>=2
 const record=(condition:boolean,key:keyof VisualProfile,value:number,signal:string,explanation:string)=>{if(!condition)return;add(profile,key,value);evidence.push({signal,explanation,impact:key})}
 record(organization,'institutional',.28,'Nome institucional','O nome sugere uma organização jurídica, favorecendo maior formalidade.')
 record(namedPerson,'personal',.3,'Marca pessoal','O nome aparenta identificar uma pessoa, favorecendo comunicação mais próxima.')
 record(contains(text,['família','familia','previdenci','trabalh','sucess','divórc']),'personal',.22,'Área sensível ou pessoal','A área costuma exigir acolhimento e explicação cuidadosa.')
 record(contains(text,['criminal','penal','contencioso','tribut','empresarial']),'density',.28,'Tema de maior tensão','A área favorece ritmo mais direto e hierarquia de informação firme.')
 record(contains(text,['criminal','penal','contencioso']),'expressive',.25,'Atuação contenciosa','Contraste e presença tipográfica podem comunicar prontidão sem apelo comercial.')
 record(lead.apparentAreas.value.length>=3,'editorial',.2,'Múltiplas áreas aparentes','Uma estrutura editorial ajuda a organizar a amplitude de atuação.')
 record(Boolean(lead.imageUrl.value),'photographic',.5,'Imagem disponível','Há uma imagem importada que pode sustentar composição fotográfica após confirmação de uso.')
 const reviews=lead.reputation.reviewsCount?.value||0
 record(reviews>=50,'institutional',.12,'Presença pública relevante','O volume de avaliações indica uma presença pública que merece tratamento informativo próprio.')
 record(Boolean(lead.phone.value)&&!lead.website.value,'personal',.14,'Contato direto dominante','Sem site informado, o telefone tende a ocupar papel central no primeiro contato.')
 if(!lead.imageUrl.value)caveats.push('Nenhuma imagem aprovada: priorizar composição tipográfica até a escolha de fotografia.')
 if(lead.category.status!=='confirmed')caveats.push('Área de atuação ainda não confirmada; a direção é apenas uma recomendação inicial.')
 return{profile,evidence,caveats:[...new Set(caveats)]}
}

function affinity(profile:VisualProfile,recipe:ThemeRecipe){
 const target=recipe.archetype==='institutional'?{institutional:1,editorial:.9,personal:.25,expressive:.25,density:.35}:recipe.archetype==='boutique'?{institutional:.35,editorial:.6,personal:1,expressive:.4,density:.3}:recipe.archetype==='contentious'?{institutional:.55,editorial:.5,personal:.25,expressive:1,density:1}:{institutional:.25,editorial:.35,personal:.75,expressive:.65,density:.55}
 return Object.entries(target).reduce((total,[key,value])=>total+1-Math.abs(profile[key as keyof VisualProfile]-value),0)/Object.keys(target).length
}

function stableHash(value:string){let hash=2166136261;for(const char of value){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619)}return hash>>>0}

export function recommendDirections(lead:LegalLead,limit=3):DirectionRecommendation[]{
 const analysis=analyzeVisualProfile(lead)
 return themeRecipes.map(recipe=>{
  const score=affinity(analysis.profile,recipe)
  const tie=(stableHash(`${lead.id}:${recipe.id}`)%1000)/1_000_000
  return{id:`${lead.id}:${recipe.id}`,recipe,profile:analysis.profile,confidence:Math.round((.55+analysis.evidence.length*.055)*100)/100,score:score+tie,evidence:analysis.evidence,caveats:analysis.caveats}
 }).sort((a,b)=>b.score-a.score).slice(0,limit).map(item=>({...item,confidence:clamp(item.confidence)}))
}
