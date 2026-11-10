import { chromium } from 'playwright'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'

const base = process.env.QA_URL || 'http://127.0.0.1:5199'
const output = path.resolve('clients/_qa-entrega1')
const dataset = path.resolve(process.env.QA_DATASET || 'dataset_crawler-google-places_2026-08-19_04-09-17-663.json')
const records = JSON.parse(await readFile(dataset, 'utf8'))
const ingrid = records.find(item => item.placeId === 'ChIJ-TjaGKm-oCURR8W_JGjSnxQ')
assert(ingrid, 'Fixture Ingrid ausente')
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ headless: true, ...(process.env.QA_BROWSER_CHANNEL ? { channel: process.env.QA_BROWSER_CHANNEL } : {}) })
const report = { selections: [], previews: [], errors: [] }
try {
 const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
 const page = await context.newPage()
 page.on('pageerror', error => report.errors.push(error.message))
 await page.goto(`${base}/?studio=legacy`, { waitUntil: 'networkidle' })
 await page.locator('input[type=file]').first().setInputFiles(dataset)
 await page.getByRole('heading', { name: 'Escolher cliente' }).waitFor()
 assert.equal(await page.getByLabel('Cliente para montar').inputValue(), '')
 assert.equal(await page.locator('.builder-client-selection option').count(), records.length + 1)
 assert.equal(await page.evaluate(() => localStorage.getItem('advocacia-builder-preview')), null, 'Importação da base não escolhe primeiro cliente nem salva demo')
 await page.screenshot({ path: path.join(output, 'selecao-desktop.png') })
 for (const term of ['Ingrid', 'Pamella', 'Caliman']) {
  const source = records.find(item => item.title.includes(term))
  assert(source)
  await page.getByLabel('Buscar por nome, ramo ou localização').fill(term)
  await page.getByLabel('Cliente para montar').selectOption(source.placeId)
  await page.waitForFunction(id => JSON.parse(localStorage.getItem('advocacia-builder-preview') || '{}').lead?.id === id, source.placeId)
  const payload = await page.evaluate(() => JSON.parse(localStorage.getItem('advocacia-builder-preview')))
  assert.equal(payload.lead.raw.placeId, source.placeId)
  assert.equal(payload.lead.imageUrl.value, '')
  assert.equal(payload.lead.raw.imageUrl, source.imageUrl, 'Raw preservado')
  assert((await page.locator('.builder-briefing').innerText()).includes(payload.lead.name.value))
  report.selections.push({ id: source.placeId, name: payload.lead.name.value })
 }
 await page.getByLabel('Buscar por nome, ramo ou localização').fill('Ingrid')
 await page.getByLabel('Cliente para montar').selectOption(ingrid.placeId)
 await page.locator('.builder-briefing').scrollIntoViewIfNeeded()
 await page.screenshot({ path: path.join(output, 'briefing-desktop.png') })
 await page.setViewportSize({ width: 390, height: 844 })
 await page.locator('.builder-client-selection').scrollIntoViewIfNeeded()
 await page.screenshot({ path: path.join(output, 'selecao-mobile.png') })
 assert.equal(await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth-innerWidth)), 0)
 await page.setViewportSize({ width: 1440, height: 1000 })
 for (const [family, name] of [['jonatas', 'Editorial Forest'], ['erica', 'Warm Burgundy'], ['leticia', 'Navy Mint']]) {
  if (family !== 'jonatas') {
   await page.goto(`${base}/?studio=legacy`, { waitUntil: 'networkidle' })
   await page.locator('textarea[placeholder*="Google Maps"]').fill(JSON.stringify(ingrid))
   await page.getByRole('button', { name: 'Usar JSON colado' }).click()
  }
  await page.locator('.builder-family').getByRole('button', { name: new RegExp(name) }).click()
  await page.getByRole('link', { name: 'Abrir editor Puck' }).click()
  await page.locator('[data-engine="puck"][data-editor="primary"]').waitFor()
  const sourceAfterSwitch=await page.evaluate(()=>JSON.parse(localStorage.getItem('advocacia-builder-preview')).lead.raw)
  assert.equal(sourceAfterSwitch.title,ingrid.title,'Trocar identidade não modifica a fonte bruta')
  assert.equal(sourceAfterSwitch.imageUrl,ingrid.imageUrl)
  const popup = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Abrir preview', exact: true }).click()
  const preview = await popup
  preview.on('pageerror', error => report.errors.push(error.message))
  await preview.waitForLoadState('networkidle')
  const url = new URL(preview.url()); url.searchParams.set('capture', '1')
  await preview.goto(url.href, { waitUntil: 'networkidle' })
  await preview.locator('[data-render-path="shared"]').waitFor()
  for (const [device, width, height] of [['desktop', 1440, 1000], ['mobile', 390, 844]]) {
   await preview.setViewportSize({ width, height })
   await preview.evaluate(() => document.fonts.ready)
   const metrics = await preview.evaluate(() => ({
    engine: document.querySelector('[data-engine]')?.getAttribute('data-engine'),
    overflow: Math.max(0, document.documentElement.scrollWidth-innerWidth),
    images: [...document.images].map(image => image.currentSrc || image.src),
    iframeCount: document.querySelectorAll('iframe').length,
    text: document.body.innerText,
    routes: [...document.querySelectorAll('a[href*="/maps/dir/"]')].map(a => a.href),
    phoneLinks: document.querySelectorAll('a[href="tel:+5511947260081"]').length,
    addressColor: document.querySelector('.eb-contact-location span') ? getComputedStyle(document.querySelector('.eb-contact-location span')).color : null,
   }))
   assert.equal(metrics.engine, 'puck')
   assert.equal(metrics.overflow, 0, `${family}/${device} overflow`)
   assert.equal(metrics.images.length, 0, 'Sem imagem aprovada, não inserir fotos extract ou demo')
   assert.equal(metrics.iframeCount, 1, 'Localização com endereço incorpora o mapa')
   assert(metrics.routes.some(href => new URL(href).searchParams.get('destination') === ingrid.address))
   assert(metrics.phoneLinks > 0)
   assert(metrics.text.includes('Dra. Ingrid Vieira'))
   assert(!metrics.text.includes('| Especialista'))
   assert(!metrics.text.includes('Conversar pelo WhatsApp'))
   if(family==='erica')assert.notEqual(metrics.addressColor,'rgb(255, 255, 255)','Endereço precisa ter contraste na superfície clara')
   await preview.screenshot({ path: path.join(output, `${family}-${device}.png`), fullPage: true, animations: 'disabled' })
   report.previews.push({ family, device, ...metrics })
   console.log(`${family}/${device}: PASS`)
  }
  await preview.close()
  const saved = await page.evaluate(() => localStorage.getItem('advocacia-builder-preview'))
  await page.getByRole('link', { name: 'Dados do projeto' }).click()
  assert.equal(await page.evaluate(() => localStorage.getItem('advocacia-builder-preview')), saved, 'Voltar a Dados não apaga documento Puck')
 }
 assert.equal(report.errors.length, 0)
 report.result = 'PASS'
} catch (error) { report.result = 'FAIL'; report.failure = String(error); process.exitCode = 1 }
finally { await browser.close(); await writeFile(path.join(output, 'relatorio.json'), JSON.stringify(report, null, 2)) }
console.log(JSON.stringify({ result: report.result, selections: report.selections.length, previews: report.previews.length, failure: report.failure, output }))
