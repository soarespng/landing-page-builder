import { importGooglePlacesJson, isLegalPlace } from './google-places.ts'
import { editorialContentFor } from '../data/editorial-content.ts'

function equal(actual: unknown, expected: unknown, label: string) {
  if (actual !== expected) throw new Error(`${label}: esperado ${String(expected)}, recebido ${String(actual)}`)
}

equal(isLegalPlace({ categoryName: 'Advogado previdenciário' }), true, 'identifica advocacia')
equal(isLegalPlace({ categoryName: 'Centro de saúde e beleza' }), false, 'ignora estética')

const result = importGooglePlacesJson(JSON.stringify([
  { title: 'Silva Advocacia', categoryName: 'Advogado civil', categories: ['Advogado trabalhista'], phone: '11999999999', totalScore: 4.9, reviewsCount: 30 },
  { title: 'Clínica Exemplo', categoryName: 'Clínica de estética' },
]))

equal(result.leads.length, 1, 'quantidade de leads')
equal(result.ignored, 1, 'quantidade ignorada')
equal(result.leads[0].name.value, 'Silva Advocacia', 'nome normalizado')
equal(result.leads[0].reputation.publish, false, 'reputação não publicada')
if (!/Direito civil/i.test(result.leads[0].apparentAreas.value.join(' '))) throw new Error('área jurídica não normalizada')

const familyResult = importGooglePlacesJson(JSON.stringify({ title: 'Teste Família', categoryName: 'Advogado de Direito de Família' }))
const familyContent = editorialContentFor(familyResult.leads[0])
equal(familyContent.editorial.level, 'area-specific', 'conteúdo específico por área')
equal(familyContent.editorial.area, 'familia', 'detecta direito de família')
if (familyContent.practiceAreas.length < 5 || familyContent.faq.length < 4 || familyContent.documents.length < 4) throw new Error('conteúdo editorial específico incompleto')

const generalResult = importGooglePlacesJson(JSON.stringify({ title: 'Advogado Teste', categoryName: 'Advogado' }))
const generalContent = editorialContentFor(generalResult.leads[0])
equal(generalContent.editorial.level, 'neutral-pending', 'fallback neutro')
if (!generalContent.editorial.pending.length) throw new Error('fallback neutro sem pendências')

console.log('google-places: testes concluídos')
