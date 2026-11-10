// @ts-expect-error Node assertions are available in the test runner.
import assert from 'node:assert/strict'
import { contentFor, demoLead } from '../data/defaults'
import { createBuilderDocument } from '../types/builder'
import { preparePuckData, type PuckPageData } from './runtime'
import { validatePilot } from './pilot-projects'
import { flexibleComponents } from './flexible-components'
import { sectionWidthPercent } from './section-controls'
import { renderPuckMarkup } from '../lib/static-export'

const payload = { lead: demoLead, content: contentFor(demoLead), document: createBuilderDocument('erica') }
const initial = await preparePuckData(payload)
const sections = [25, 50, 25].map((widthPercent, index) => ({ type: 'layout.section', props: { ...flexibleComponents['layout.section'].defaultProps, id: `section-${index}`, widthPercent, content: [] } }))
const legacy = initial.content[0]
const data = { ...initial, content: [...sections, { ...legacy, props: { ...legacy.props, layout: { width: 860, widthPercent: 50, padding: 12, headingSize: 32, align: 'left' } } }] } as PuckPageData
const reopened = await validatePilot(JSON.parse(JSON.stringify({ ...payload, puckData: data })))
assert.deepEqual(reopened.puckData?.content.map(({ type, props }) => ({ type, props })), data.content.map(({ type, props }) => ({ type, props })), 'Percent widths and legacy pixel widths survive backup and reload independently')
const markup = await renderPuckMarkup(payload, data)
assert.match(markup, /puck-section-flow/)
assert.equal((markup.match(/--section-span:50%/g) || []).length, 2)
assert.match(markup, /max-width:860px/)
assert.equal(sectionWidthPercent(undefined), 100)
assert.equal(sectionWidthPercent(NaN), 100)
assert.equal(sectionWidthPercent(0), 10)
assert.equal(sectionWidthPercent(120), 100)
assert.equal(sectionWidthPercent(33.333), 33.333)
console.log('layout-percentual: root flow, independent percent/pixel sizing, backup and reload PASS')
