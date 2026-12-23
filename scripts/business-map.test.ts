import assert from 'node:assert/strict'
import {renderToStaticMarkup} from 'react-dom/server'
import {createElement} from 'react'
import BusinessMap, {resolveBusinessMap} from './fixtures/BusinessMap.tsx'
import {businessMapData} from './lib/contact-location.ts'
import {normalizeBusiness} from '../src/studio/data/normalize-business.ts'
import {buildBusinessBriefing} from '../src/studio/data/business-briefing.ts'

const saoPaulo = 'Rua André Natale, 86, Jardim Popular, São Paulo, SP'
const rio = 'Praça da República, 173, Centro, Rio de Janeiro, RJ'
for (const address of [saoPaulo, rio]) {
  const raw = {title: 'Estabelecimento de teste', address, placeId: 'source-place-id', location: {lat: -23, lng: -43}}
  const data = businessMapData(buildBusinessBriefing(normalizeBusiness(raw)), raw)
  assert.equal(data.placeId, raw.placeId)
  assert.deepEqual(data.location, raw.location)
  const map = resolveBusinessMap(JSON.parse(JSON.stringify(data)))!
  assert.equal(map.src, 'https://www.google.com/maps?q=' + encodeURIComponent(address) + '&output=embed')
  assert.equal(new URL(map.external).searchParams.get('query_place_id'), raw.placeId)
  const initial=renderToStaticMarkup(createElement(BusinessMap, {business: data}))
  assert.match(initial,/<iframe/)
  assert.match(initial,/data-map-mode="automatic"/)
  assert.doesNotMatch(initial,/<button|<a\s|Recarregar|validação/i)
}

const official = 'https://www.google.com/maps/embed?pb=opaque-fixture%21&hl=pt-BR'
const rawWithEmbed = {title: 'Estabelecimento de teste', address: saoPaulo, googleMapsEmbedUrl: official}
const normalizedWithEmbed = businessMapData(buildBusinessBriefing(normalizeBusiness(rawWithEmbed)), rawWithEmbed)
assert.equal(resolveBusinessMap(normalizedWithEmbed)?.src, official)
for (const invalid of [official.replace('www.google.com', 'www.google.com.example'), official.replace('https:', 'http:')]) {
  assert.equal(new URL(resolveBusinessMap({address: saoPaulo, googleMapsEmbedUrl: invalid})!.src).searchParams.get('q'), saoPaulo)
}
assert.equal(resolveBusinessMap({address: '   ', placeId: 'source-place-id'}), null)
assert.equal(renderToStaticMarkup(createElement(BusinessMap, {business: {placeId: 'source-place-id'}})), '')
console.log('business-map: PASS address switch, source fields, official URL, hostname, and absent-address rendering')
