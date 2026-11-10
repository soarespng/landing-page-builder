// Node is the test runner; the application's tsconfig intentionally has no Node types.
// @ts-expect-error Node's built-in assertions are available at test runtime.
import assert from 'node:assert/strict'
import { contentFor, demoLead } from '../data/defaults'
import { createBuilderDocument } from '../types/builder'
import { puckConfigs } from './config'
import { flexibleComponents, safeElementHref } from './flexible-components'
import { preparePuckData, type PuckPageData } from './runtime'
import { validatePilot } from './pilot-projects'
import { renderPuckMarkup, generateStaticHtml } from '../lib/static-export'

const payload = { lead: demoLead, content: contentFor(demoLead), document: createBuilderDocument('erica') }
const initial = await preparePuckData(payload)
const node = (type: keyof typeof flexibleComponents, id: string, props = {}) => ({ type, props: { ...flexibleComponents[type].defaultProps, id, ...props } })
const title = node('element.heading', 'title', { text: 'Título editado', size: 72, width: 80, align: 'right' })
const content = [node('layout.section', 'section', { columns: '2', content: [node('layout.group', 'group', { gap: 16, content: [title, node('element.text', 'text', { text: 'Conteúdo preservado.' })] }), node('element.image', 'image', { image: '/images/generated/labor-documents-editorial-v1.webp', imageAlt: 'Documentos' })] })]
const data = { root: initial.root, content } as PuckPageData
const recovered = await validatePilot(JSON.parse(JSON.stringify({ ...payload, puckData: data })))
assert.deepEqual(recovered.puckData, data, 'Backup must preserve nested slots, placement, text and media')
const reloaded = await preparePuckData(recovered)
assert.deepEqual(reloaded, data, 'Opening the document must not flatten nested blocks')
const html = await renderPuckMarkup(payload, reloaded)
assert.match(html, /Título editado/)
assert.match(html, /--element-size:72px/)
assert.match(html, /text-align:right/)
assert.match(html, /puck-structured|flex-section/)
const now = new Date().toISOString()
const exported = await generateStaticHtml({ ...payload, id: 'test', name: 'Test', createdAt: now, updatedAt: now }, data)
assert(exported.includes(html), 'Export must render the same nested document')
const invalid = JSON.parse(JSON.stringify({ ...payload, puckData: data }))
invalid.puckData.content[0].props.content[0].props.content[0].props.id = 'section'
await assert.rejects(validatePilot(invalid), /duplicado/)
invalid.puckData.content[0].props.content[0].type = 'missing.component'
await assert.rejects(validatePilot(invalid), /desconhecido/)
for (const config of Object.values(puckConfigs)) {
  const listed = Object.values(config.categories!).flatMap(category => category.components || [])
  assert.equal(new Set(listed).size, listed.length)
  assert.deepEqual([...listed].sort(), Object.keys(config.components).sort(), 'Every component appears in exactly one category')
}
assert.equal(safeElementHref('javascript:alert(1)'), undefined)
assert.equal(safeElementHref('https://example.com'), 'https://example.com')
const empty = await validatePilot({ ...payload, puckData: { ...data, content: [] } })
assert.deepEqual(empty.puckData?.content, [], 'Removing every section must still produce a recoverable backup')
const reordered = JSON.parse(JSON.stringify({ ...payload, puckData: data }))
reordered.puckData.content[0].props.content.reverse()
assert.deepEqual((await validatePilot(reordered)).puckData?.content, reordered.puckData.content, 'Reordering inner blocks must survive recovery')
const noImage = { ...data, content: [node('element.image', 'empty-image')] } as PuckPageData
assert.match(await renderPuckMarkup(payload, noImage), /Adicione uma imagem própria/)
console.log('flexible-components: nested backup, reload, export, validation and catalog PASS')
