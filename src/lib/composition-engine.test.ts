import { importGooglePlacesJson } from './google-places.ts'
import { buildPageRhythm, headlineScaleFor, normalizeComposition, semanticDensityFor } from './composition-engine.ts'
import { copyFamilyFor, evidencePolicyFor } from './content-strategy.ts'
import { artDirectionFor } from '../data/art-directions.ts'
import { createBuilderDocument, createSection } from '../types/builder.ts'

function assert(condition:unknown,label:string){if(!condition)throw new Error(label)}

assert(headlineScaleFor('Título curto')==='expressive','headline curta deve ser expressiva')
assert(headlineScaleFor('Uma frase longa o bastante para exigir uma escala visual muito mais compacta no telefone e no desktop')==='compact','headline longa deve ser compacta')

const dense=createSection('leticia','practice','dense')
assert(semanticDensityFor(dense,5,500)==='compact','listas extensas devem reduzir o respiro')
assert(semanticDensityFor(createSection('leticia','context','quiet'),1,80)==='spacious','conteúdo curto deve respirar')

const sections=['hero','context','faq','contact'].map((kind,index)=>createSection('jonatas',kind as 'hero'|'context'|'faq'|'contact',String(index)))
const rhythm=buildPageRhythm(sections)
assert(rhythm.beats[0].intensity==='loud'&&rhythm.beats[1].intensity!=='loud','ritmo deve alternar depois do hero')

const cards=sections.map(section=>({...section,surface:'card' as const,align:'center' as const}))
const normalized=normalizeComposition(cards,artDirectionFor('jonatas'))
assert(!normalized.every(section=>section.surface==='card'),'normalização deve quebrar sequência de cards')
assert(normalized[1].align!=='center','normalização deve quebrar alinhamentos centrais consecutivos')

const cardSection={...createSection('leticia','practice','surface-recalculation'),surface:'card' as const}
const lowSurfaceDirection={...artDirectionFor('leticia'),surfaceUsage:'low' as const}
const [lowSurfaceSection]=normalizeComposition([cardSection],lowSurfaceDirection)
assert(lowSurfaceSection.surface!=='card','surfaceUsage deve substituir uma superfície anterior não explícita')
assert(['none','line','full-bleed'].includes(lowSurfaceSection.surface),'surfaceUsage low deve produzir somente superfícies compatíveis')

const oneReview=importGooglePlacesJson(JSON.stringify({title:'João Silva',categoryName:'Advogado civil',totalScore:5,reviewsCount:1})).leads[0]
const fiftyReviews=importGooglePlacesJson(JSON.stringify({title:'João Silva',categoryName:'Advogado civil',totalScore:5,reviewsCount:50})).leads[0]
assert(evidencePolicyFor(oneReview).reputation==='hidden','uma avaliação não deve gerar prova social')
assert(evidencePolicyFor(fiftyReviews).reputation==='section','cinquenta avaliações permitem seção de reputação')
assert(copyFamilyFor(oneReview)===copyFamilyFor(oneReview),'família de copy deve ser determinística')
assert(createBuilderDocument('erica').rhythm.beats.length===createBuilderDocument('erica').sections.length,'documento deve nascer com ritmo completo')

console.log('composition-engine: testes concluídos')
