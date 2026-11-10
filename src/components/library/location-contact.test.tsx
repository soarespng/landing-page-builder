import { renderToStaticMarkup } from 'react-dom/server'
import { WarmLocation, WarmSplitPortraitHero } from './warm-burgundy'
import { StructuredLocationMap, StructuredSplitMediaHero } from './navy-mint'
import { JonatasHero, JonatasLocation } from './jonatas/JonatasComponents'
import { contactLabel, directionsHref, mapEmbedHref } from './location-contact'

const assert = {
  ok(condition: unknown, message = 'assertion failed') { if (!condition) throw new Error(message) },
  equal(actual: unknown, expected: unknown) { if (actual !== expected) throw new Error(`Expected ${String(expected)}, received ${String(actual)}`) },
}

const identity = {
  name: 'Profissional de teste', role: 'Advocacia', initials: 'PT', city: 'São Paulo',
  hours: '', phoneDisplay: '', whatsappHref: 'tel:+5511999999999',
  addressLines: ['Rua de teste, 100, São Paulo'],
  mapEmbed: 'https://www.google.com/maps?q=old&output=embed', mapsHref: '', reviewHref: '',
}
const location = {
  headline: 'Localização', address: identity.addressLines[0], city: identity.city,
  hours: '', mapEmbed: identity.mapEmbed, mapsHref: '', neighborhood: '', website: '',
}
const expected = directionsHref(location.address)
assert.equal(new URL(expected).searchParams.get('destination'), location.address)
assert.equal(directionsHref('', 'javascript:alert(1)'), '')
assert.equal(new URL(mapEmbedHref(location.address, identity.mapEmbed)).searchParams.get('q'), location.address)
assert.equal(mapEmbedHref('', 'https://example.com/maps?output=embed&q=test'), '')
assert.equal(mapEmbedHref('', 'javascript:alert(1)'), '')
assert.equal(mapEmbedHref('', 'https://www.google.com/maps/embed?pb=approved-map'), 'https://www.google.com/maps/embed?pb=approved-map')
assert.equal(new URL(mapEmbedHref(location.address, 'https://example.com/')).hostname, 'www.google.com')
assert.equal(contactLabel(identity.whatsappHref, 'Conversar pelo WhatsApp'), 'Ligar para o escritório')
assert.equal(contactLabel('mailto:contato@example.com', 'WhatsApp'), 'Enviar e-mail')
assert.equal(contactLabel('https://wa.me/5511999999999', 'Conversar pelo WhatsApp'), 'Conversar pelo WhatsApp')
assert.equal(contactLabel(identity.whatsappHref, 'Contato personalizado'), 'Contato personalizado')

for (const node of [
  <WarmLocation identity={identity} location={location}/>,
  <StructuredLocationMap identity={identity} location={location}/>,
  <JonatasLocation identity={identity}/>,
]) {
  const html = renderToStaticMarkup(node)
  assert.ok(html.includes('<iframe'), 'Google Maps must remain embedded by default')
  assert.ok(html.includes(mapEmbedHref(location.address).replaceAll('&', '&amp;')), 'embed uses the factual address rather than an obsolete query')
  assert.ok(html.includes(expected.replaceAll('&', '&amp;')), 'address must provide a working navigation URL')
  assert.ok(html.includes(location.address), 'address remains readable without the external map')
}
for (const Hero of [WarmSplitPortraitHero, StructuredSplitMediaHero, JonatasHero]) {
  const html = renderToStaticMarkup(<Hero identity={identity} headline="Título de teste" introduction="Apresentação" cta="Conversar pelo WhatsApp"/>)
  assert.ok(!html.includes('<img'), 'missing approved media must not insert demo photography')
  assert.ok(html.includes('is-typographic'))
  assert.ok(!html.includes('WhatsApp'), 'phone links must not claim a WhatsApp destination')
}
const chosenImage = '/images/approved-editorial.png'
assert.ok(renderToStaticMarkup(<JonatasHero identity={identity} image={chosenImage}/>).includes(chosenImage), 'editorial hero must respect the supplied image')
console.log('location and contact presentation: PASS')
