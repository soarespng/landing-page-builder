import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const base = process.env.QA_URL || 'http://127.0.0.1:5199'
const output = 'test-results/layout-percentual'
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const report = { errors: [], views: [] }
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true })
  const page = await context.newPage()
  page.on('pageerror', error => report.errors.push(error.message))
  await page.goto(base)
  await page.getByRole('button', { name: 'Baixar backup', exact: true }).click()
  const initial = await page.evaluate(() => JSON.parse(localStorage.getItem('advocacia-builder-preview')))
  const content = [100, 50].map((widthPercent, index) => ({ type: 'layout.section', props: { id: `section-${index}`, sectionId: `area-${index}`, widthPercent, columns: '1', gap: 24, padding: 48, maxWidth: 1200, vertical: 'start', surface: index ? 'soft' : 'page', content: [{ type: 'element.heading', props: { id: `heading-${index}`, text: `Área ${index + 1}`, level: 'h2', size: 40, width: 100, align: 'left', spaceAfter: 0 } }] } }))
  const fixture = { ...initial, puckData: { ...initial.puckData, content } }
  await page.getByLabel('Arquivo de piloto', { exact: true }).setInputFiles({ name: 'layout.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fixture)) })
  await page.getByRole('status').filter({ hasText: 'Piloto aberto:' }).waitFor()
  const frame = page.frameLocator('iframe')
  await frame.locator('#area-0').click({ position: { x: 12, y: 12 } })
  const widthField = page.locator('input[id$="_number_widthPercent"]:visible')
  await widthField.fill('50')
  await widthField.press('Tab')
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('advocacia-builder-preview')).puckData.content[0].props.widthPercent === 50)
  await page.reload()
  await frame.locator('#area-0').waitFor()
  const editorMetrics = await frame.locator('#area-0').evaluate(el => ({ width: el.getBoundingClientRect().width, parent: el.parentElement.getBoundingClientRect().width, top: el.getBoundingClientRect().top, nextTop: el.nextElementSibling.getBoundingClientRect().top }))
  assert(Math.abs(editorMetrics.width / editorMetrics.parent - .5) < .01)
  assert.equal(editorMetrics.top, editorMetrics.nextTop)
  await page.screenshot({ path: `${output}/editor.png` })
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar HTML', exact: true }).click()
  await (await downloadPromise).saveAs(`${output}/exported.html`)
  for (const target of ['?generatedPreview=1&capture=1', `${output}/exported.html`]) {
    const preview = await context.newPage()
    preview.on('pageerror', error => report.errors.push(error.message))
    await preview.goto(`${base}/${target}`)
    for (const width of [1440, 390]) {
      await preview.setViewportSize({ width, height: 900 })
      await preview.locator('#area-1').waitFor()
      const metrics = await preview.locator('#area-0').evaluate(el => ({ width: el.getBoundingClientRect().width, parent: el.parentElement.getBoundingClientRect().width, top: el.getBoundingClientRect().top, nextTop: el.nextElementSibling.getBoundingClientRect().top, overflow: document.documentElement.scrollWidth > innerWidth }))
      assert(Math.abs(metrics.width / metrics.parent - (width > 700 ? .5 : 1)) < .01)
      assert.equal(metrics.overflow, false)
      if (width > 700) assert.equal(metrics.top, metrics.nextTop)
      else assert(metrics.nextTop > metrics.top)
      report.views.push({ target, width, ...metrics })
      await preview.screenshot({ path: `${output}/${target.startsWith('?') ? 'preview' : 'export'}-${width}.png` })
    }
  }
  assert.deepEqual(report.errors, [])
  report.result = 'PASS'
} finally {
  await writeFile(`${output}/report.json`, JSON.stringify(report, null, 2))
  await browser.close()
}
console.log(JSON.stringify(report, null, 2))
