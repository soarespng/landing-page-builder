import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const output = 'test-results/editor-layout'
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const report = { errors: [], views: [], checks: [] }
let page
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true })
  page = await context.newPage()
  page.on('pageerror', error => report.errors.push(error.message))
  await page.goto('http://127.0.0.1:5199', { waitUntil: 'domcontentloaded' })
  await page.locator('.puck-editor-actions').waitFor()
  await page.screenshot({ path: `${output}/desktop.png` })
  assert.equal(await page.getByText('Estrutura e blocos livres', { exact: true }).count(), 1)
  assert.equal(await page.getByText('Componentes migrados', { exact: true }).count(), 0)
  const button = await page.getByRole('button', { name: 'Abrir preview', exact: true }).evaluate(el => ({ height: el.getBoundingClientRect().height, background: getComputedStyle(el).backgroundColor }))
  assert(button.height >= 40)
  assert.equal(button.background, 'rgb(36, 78, 65)')
  // Build a nested fixture in a separate browser context; never change client files.
  await page.getByRole('button', { name: 'Baixar backup', exact: true }).click()
  const defaults = await page.evaluate(() => JSON.parse(localStorage.getItem('advocacia-builder-preview')))
  assert(defaults, 'Editor must save its initial document')
  const placement = { width: 100, align: 'left', spaceAfter: 0 }
  const fixture = { ...defaults, puckData: { ...defaults.puckData, content: [{ type: 'layout.section', props: {
    id: 'qa-section', sectionId: 'conteudo', columns: '2', gap: 32, padding: 64, maxWidth: 1200, vertical: 'center', surface: 'page', content: [
      { type: 'layout.group', props: { ...placement, id: 'qa-group', gap: 24, content: [
        { type: 'element.heading', props: { ...placement, id: 'qa-heading', text: 'Uma seção com blocos editáveis', level: 'h1', size: 56 } },
        { type: 'element.text', props: { ...placement, id: 'qa-text', text: 'Selecione um título, texto ou imagem para ajustar o conteúdo, tamanho e posição.', size: 18 } },
        { type: 'element.button', props: { ...placement, id: 'qa-button', text: 'Ver conteúdo', href: '#conteudo', appearance: 'filled', size: 16 } },
      ] } },
      { type: 'element.image', props: { ...placement, id: 'qa-image', image: '/images/generated/labor-documents-editorial-v1.webp', imageAlt: 'Documentos em uma mesa', caption: 'Imagem ilustrativa.', height: 420, fit: 'cover', position: 'center', radius: 12 } },
    ],
  } }] } }
  await page.getByLabel('Arquivo de piloto', { exact: true }).setInputFiles({ name: 'qa-piloto.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fixture)) })
  await page.getByRole('status').filter({ hasText: 'Piloto aberto:' }).waitFor()
  const frame = page.frameLocator('iframe')
  await frame.getByRole('heading', { name: 'Uma seção com blocos editáveis' }).click()
  const titleField = page.locator('textarea[id$="_textarea_text"]:visible')
  await titleField.fill('Título ajustado dentro da seção')
  await page.locator('input[id$="_number_size"]:visible').fill('64')
  await page.locator('input[id$="_number_width"]:visible').fill('85')
  await titleField.click()
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('advocacia-builder-preview')).puckData.content[0].props.content[0].props.content[0].props.width === 85)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await frame.getByRole('heading', { name: 'Título ajustado dentro da seção' }).waitFor()
  await page.screenshot({ path: `${output}/nested-editor.png` })
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Baixar backup', exact: true }).click()
  const download = await downloadPromise
  const backup = await download.path()
  await page.getByLabel('Arquivo de piloto', { exact: true }).setInputFiles(backup)
  await page.getByRole('status').filter({ hasText: 'Piloto aberto:' }).waitFor()
  await frame.getByRole('heading', { name: 'Título ajustado dentro da seção' }).waitFor()
  report.checks.push('nested field selection, title/size/width edit, reload and backup import')
  const exportPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar HTML', exact: true }).click()
  await (await exportPromise).saveAs(`${output}/exported.html`)
  const preview = await context.newPage()
  preview.on('pageerror', error => report.errors.push(error.message))
  await preview.goto('http://127.0.0.1:5199/?generatedPreview=1&capture=1')
  for (const [name, width, height] of [['desktop', 1440, 1000], ['mobile', 390, 844]]) {
    await preview.setViewportSize({ width, height })
    await preview.locator('.flex-heading').waitFor()
    await preview.screenshot({ path: `${output}/nested-${name}.png`, fullPage: true })
    const state = await preview.evaluate(() => ({ overflow: document.documentElement.scrollWidth > innerWidth, columns: getComputedStyle(document.querySelector('.flex-section-content')).gridTemplateColumns.split(' ').length, titleSize: getComputedStyle(document.querySelector('.flex-heading')).fontSize, imageLoaded: document.querySelector('.flex-image img').naturalWidth > 0 }))
    assert.equal(state.overflow, false)
    assert.equal(state.columns, name === 'desktop' ? 2 : 1)
    assert(state.imageLoaded)
    report.views.push({ name, ...state })
  }
  const exported = await context.newPage()
  await exported.goto(`http://127.0.0.1:5199/${output}/exported.html`)
  await exported.getByRole('heading', { name: 'Título ajustado dentro da seção' }).waitFor()
  assert.equal(await exported.locator('.flex-heading').evaluate(el => getComputedStyle(el).fontSize), '64px')
  await exported.getByRole('link', { name: 'Ver conteúdo' }).click()
  assert.equal(new URL(exported.url()).hash, '#conteudo')
  report.checks.push('exported HTML: nested content, CSS and anchor work outside editor')
  // The structured family used to lose its CSS in forest and burgundy projects.
  for (const identity of ['editorial-forest', 'warm-burgundy', 'navy-mint']) {
    await preview.setViewportSize({ width: 1440, height: 1000 })
    await preview.goto(`http://127.0.0.1:5199/?engine=puck&proof=structured&identity=${identity}&motion=none`)
    await preview.locator('.los-r1-hero').waitFor()
    const layout = await preview.locator('.los-r1-hero').evaluate(el => ({ display: getComputedStyle(el).display, font: getComputedStyle(el.querySelector('h1')).fontSize }))
    assert.equal(layout.display, 'grid')
    assert(parseFloat(layout.font) > 40)
    assert.equal(await preview.locator('.los-r1-graphic').evaluate(el => getComputedStyle(el).display), 'flex')
    assert.notEqual(await preview.locator('.los-r1-faq summary span').first().evaluate(el => getComputedStyle(el).display), 'none')
    await preview.locator('.los-r1-faq summary').first().click()
    assert.equal(await preview.locator('.los-r1-faq details').first().getAttribute('open'), '')
    await preview.screenshot({ path: `${output}/structured-${identity}.png`, fullPage: true })
    await preview.setViewportSize({ width: 390, height: 844 })
    await preview.screenshot({ path: `${output}/structured-${identity}-mobile.png`, fullPage: true })
    assert.equal(await preview.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    report.checks.push(`structured CSS in ${identity}`)
  }
  // Check the other two libraries under a different project identity as well.
  for (const proof of ['warm', 'editorial']) {
    await preview.setViewportSize({ width: 1440, height: 1000 })
    await preview.goto(`http://127.0.0.1:5199/?engine=puck&proof=${proof}&identity=navy-mint&motion=none`)
    await preview.locator(proof === 'warm' ? '.eb-hero' : '.ja-hero').waitFor()
    assert.equal(await preview.locator(proof === 'warm' ? '.puck-warm' : '.puck-editorial').first().evaluate(el => getComputedStyle(el).getPropertyValue('--mix-primary').trim()), '#1d3551', 'Component must keep the selected project palette')
    await preview.screenshot({ path: `${output}/${proof}-desktop.png`, fullPage: true })
    await preview.setViewportSize({ width: 390, height: 844 })
    await preview.screenshot({ path: `${output}/${proof}-mobile.png`, fullPage: true })
    assert.equal(await preview.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: `${output}/mobile-editor.png`, fullPage: true })
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  assert.equal(mobileOverflow, false, 'Mobile editor must not overflow horizontally')
  assert.deepEqual(report.errors, [])
  report.result = 'PASS'
} catch (error) {
  if (page) {
    await page.screenshot({ path: `${output}/failure.png`, fullPage: true })
    console.log(await page.locator('body').innerText())
  }
  throw error
} finally {
  await writeFile(`${output}/report.json`, JSON.stringify(report, null, 2))
  await browser.close()
}
console.log(JSON.stringify(report, null, 2))
