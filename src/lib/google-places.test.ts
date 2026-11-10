import { importGooglePlacesJson, isLegalPlace } from './google-places.ts'
import { editorialContentFor } from '../data/editorial-content.ts'
import { normalizeBusiness } from '../studio/data/normalize-business.ts'
import { buildBusinessBriefing, classifyBusinessLink } from '../studio/data/business-briefing.ts'
import { getSupportedPracticeAreas, resolvePrimaryCta } from '../studio/data/business-selectors.ts'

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

const rawPilot = {
  title: 'Dra. Exemplo | Advogada Trabalhista em São Paulo | Direitos do Trabalhador',
  categoryName: 'Advogado trabalhista', phone: '(55) 99999-1234', website: 'https://instagram.com/exemplo',
  imageUrl: 'https://streetviewpixels-pa.googleapis.com/thumbnail', imageUrls: ['https://example.com/gallery.jpg'],
  ownerUpdates: [{text: 'Publicação sobre equiparação salarial.', imageUrl: 'https://example.com/post.jpg'}],
  instagramProfiles: [{description: 'Atuação em direito do trabalho.'}],
  reviewsCount: 16,
  reviews: [{name: '  Nome Original ', text: '  Atendimento cuidadoso.\nMuito obrigada!  ', textTranslated: 'A translated rewrite.', stars: 5, reviewerPhotoUrl: 'https://example.com/avatar.jpg'}],
}
const pilot = normalizeBusiness(rawPilot)
equal(pilot.identity.name, 'Dra. Exemplo', 'separa nome e frases SEO')
equal(pilot.raw, rawPilot, 'preserva objeto bruto completo')
equal(pilot.contact.website, undefined, 'Instagram não é site institucional')
equal(pilot.social.instagram, rawPilot.website, 'classifica Instagram como rede social')
equal(pilot.contact.phoneDigits, '5555999991234', 'DDD 55 local não é confundido com código do país')
equal(pilot.contact.whatsapp, undefined, 'telefone não comprova WhatsApp')
equal(resolvePrimaryCta(pilot)?.href, 'tel:+5555999991234', 'CTA usa telefone real')
equal(pilot.media.primaryImage, undefined, 'bloqueia Street View na apresentação')
equal(pilot.media.images.length + pilot.media.ownerUpdateImages.length + pilot.media.reviewerImages.length, 0, 'bloqueia galeria, posts e avatares extraídos')
equal(pilot.updates[0].imageUrl, undefined, 'post normalizado não vaza imagem')
equal(pilot.reputation?.reviews[0].text, rawPilot.reviews[0].text, 'preserva review original byte a byte')
equal(pilot.reputation?.reviews[0].name, rawPilot.reviews[0].name, 'preserva autoria original')
equal(pilot.reputation?.reviews[0].stars, 5, 'preserva nota real')
const importedPilot = importGooglePlacesJson(JSON.stringify(rawPilot)).leads[0]
equal(importedPilot.name.value, 'Dra. Exemplo', 'importação legada usa mesmo nome')
equal(importedPilot.imageUrl.value, '', 'importação legada não promove foto')
equal(importedPilot.website.value, '', 'importação legada não confunde Instagram com site')
const brief = buildBusinessBriefing(pilot)
equal(brief.serviceSignals.length, 3, 'briefing reúne categoria, post e bio')
equal(brief.serviceSignals[1].source, 'ownerUpdates[0].text', 'fonte do post rastreável')
equal(brief.serviceSignals[2].source, 'instagramProfiles[0].description', 'fonte da bio rastreável')
equal(brief.name.needsConfirmation, true, 'nome sugerido pede confirmação')
equal(brief.reviewCount, 16, 'contagem total não confundida com amostra')
equal(brief.reviews.length, 1, 'amostra mantida separada da contagem')
equal(getSupportedPracticeAreas(pilot)[0].confidence < 1, true, 'categoria é indício, não certeza')
equal(getSupportedPracticeAreas(pilot, ['Direito Trabalhista'])[0].source, 'user', 'confirmação manual prevalece')
for (const [url, kind] of [['https://linktr.ee/escritorio','aggregator'],['https://wa.me/5511999999999','whatsapp'],['https://exemplo.com.br','website'],['','missing'],['javascript:alert(1)','invalid']]) {
  equal(classifyBusinessLink(url).kind, kind, `classificação ${url}`)
}
equal(normalizeBusiness({website:'https://wa.me/5511999999999'}).contact.whatsapp, 'https://wa.me/5511999999999', 'WhatsApp explícito é utilizável')
equal(normalizeBusiness({website:'https://api.whatsapp.com/send?phone=5511999999999'}).contact.whatsapp, 'https://api.whatsapp.com/send?phone=5511999999999', 'link API WhatsApp explícito')
equal(normalizeBusiness({website:'https://whatsapp.com/'}).contact.whatsapp, undefined, 'homepage WhatsApp não identifica contato')
equal(normalizeBusiness({website:'https://wa.me.evil.test/5511999999999'}).contact.whatsapp, undefined, 'hostname semelhante não é WhatsApp')
equal(normalizeBusiness({location:{lat:200,lng:400}}).location?.lat, undefined, 'coordenadas inválidas não são deslocadas para limites')
equal(normalizeBusiness({reviews:[{textTranslated:'Somente tradução'}]}).reputation, undefined, 'tradução não substitui citação original ausente')

console.log('google-places: testes concluídos')
