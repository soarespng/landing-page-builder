import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { EditorialOffsetHero, PanoramaBandHero, TypographicRailHero, EditorialRows, NarrativeColumns, type CreativeHeroProps } from './creative-layouts'

const assert = {
  ok(value: unknown) { if (!value) throw new Error('Expected truthy value') },
  equal(actual: unknown, expected: unknown) { if (actual !== expected) throw new Error(`Expected ${String(expected)}, received ${String(actual)}`) },
}

const props: CreativeHeroProps = {
  sectionId: 'topo', headline: 'Um título longo continua sendo conteúdo editável, sem cortes nem trechos ocultos',
  introduction: 'Texto fornecido pelo pacote criativo.', context: 'Contexto informado',
  image: '/images/generated/editorial.png', imageAlt: 'Cena editorial', imageCaption: 'Imagem ilustrativa.',
  cta: 'Telefonar', ctaHref: 'tel:+5511999999999',
}
const offset = renderToStaticMarkup(createElement(EditorialOffsetHero, props))
const panorama = renderToStaticMarkup(createElement(PanoramaBandHero, props))
const rail = renderToStaticMarkup(createElement(TypographicRailHero, props))
assert.ok(offset.includes('creative-opening'))
assert.ok(panorama.includes('<header>'))
assert.ok(rail.includes('<aside>'))
for (const html of [offset, panorama, rail]) {
  assert.ok(html.includes(props.headline))
  assert.ok(html.includes('alt="Cena editorial"'))
  assert.ok(html.includes('href="tel:+5511999999999"'))
  assert.equal((html.match(/<h1>/g) || []).length, 1)
}
const withoutImage = renderToStaticMarkup(createElement(EditorialOffsetHero, { ...props, image: '', ctaHref: '' }))
assert.ok(!withoutImage.includes('<img'))
assert.ok(!withoutImage.includes('<a '))
const content = { sectionId: 'temas', heading: '', introduction: '', image: '', imageAlt: '', imageCaption: '', items: [] }
for (const component of [EditorialRows, NarrativeColumns]) {
  assert.equal(renderToStaticMarkup(createElement(component, content)), '')
  const html = renderToStaticMarkup(createElement(component, { ...content, items: [{ title: 'Tema informado', text: 'Conteúdo factual.' }] }))
  assert.ok(html.includes('Tema informado'))
  assert.ok(html.includes('Conteúdo factual.'))
}
console.log('creative-layouts: estruturas distintas, conteúdo longo e ausência de mídia/contato OK')
