import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const baseUrl = process.env.M02_A_URL || 'http://127.0.0.1:4173'
const output = path.resolve(process.env.M02_A_QA_OUTPUT || 'exports/m02-a/functional-report.json')
const families = ['jonatas', 'erica', 'leticia']
const viewports = [{ id: 'mobile', width: 390, height: 844 }, { id: 'tablet', width: 820, height: 1180 }, { id: 'desktop', width: 1440, height: 1000 }]
const menuButton = { jonatas: '.ja-menu-button', erica: '.eb-menu', leticia: '.los-menu-btn' }
const menuPanel = { jonatas: '#ja-mobile-menu', erica: '#eb-generated-menu', leticia: '#los-generated-menu' }

const results = []
const record = (family, viewport, action, pass, detail = '') => results.push({ family, viewport, action, result: pass ? 'PASS' : 'FAIL', detail })
const browser = await chromium.launch({ headless: true })

try {
  for (const family of families) for (const viewport of viewports) {
    const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height } })
    const errors = []
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(`${baseUrl}/?generatedPreview=demo&family=${family}`, { waitUntil: 'domcontentloaded' })
    await page.evaluate(() => document.fonts.ready)

    const dimensions = await page.evaluate(() => ({ overflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth), h1: document.querySelectorAll('h1').length }))
    record(family, viewport.id, 'horizontal overflow', dimensions.overflow === 0, `${dimensions.overflow}px`)
    record(family, viewport.id, 'single h1', dimensions.h1 === 1, String(dimensions.h1))

    const hrefs = await page.locator('a').evaluateAll(links => links.map(link => link.getAttribute('href') || ''))
    record(family, viewport.id, 'link targets', hrefs.length > 0 && hrefs.every(href => href && href !== '#'), `${hrefs.length} links`)

    const primary = page.locator('a[href^="https://wa.me"],a[href^="https://api.whatsapp"],a[href^="whatsapp:"],a[href^="tel:"]').first()
    record(family, viewport.id, 'primary CTA', await primary.count() > 0)
    const location = page.locator('#localizacao')
    record(family, viewport.id, 'location section', await location.count() > 0)

    if (viewport.width <= 900) {
      const trigger = page.locator(menuButton[family])
      const visible = await trigger.isVisible()
      if (visible) {
        await trigger.click()
        await page.waitForTimeout(100)
        const opened = family === 'leticia' ? await page.locator(menuPanel[family]).evaluate(element => element.classList.contains('open')) : await page.locator(menuPanel[family]).isVisible()
        record(family, viewport.id, 'navbar opens', opened)
        await page.keyboard.press('Escape')
        await page.waitForTimeout(350)
        const closed = !(await page.locator(menuPanel[family]).isVisible().catch(() => false))
        const unlocked = await page.evaluate(() => document.body.style.overflow !== 'hidden')
        record(family, viewport.id, 'navbar Escape closes', closed)
        record(family, viewport.id, 'body unlocks', unlocked)
        await trigger.click()
        await page.waitForTimeout(100)
        const firstLink = page.locator(`${menuPanel[family]} a[href^="#"]`).first()
        if (await firstLink.count()) await firstLink.click()
        await page.waitForTimeout(350)
        record(family, viewport.id, 'navbar link closes', !(await page.locator(menuPanel[family]).isVisible().catch(() => false)))
      } else record(family, viewport.id, 'navbar trigger visible', false)
    }

    const details = page.locator('details').first()
    if (await details.count()) {
      const summary = details.locator('summary')
      await summary.click()
      const firstState = await details.evaluate(element => element.open)
      await summary.click()
      const secondState = await details.evaluate(element => element.open)
      record(family, viewport.id, 'accordion opens and closes', firstState !== secondState)
    } else record(family, viewport.id, 'accordion', true, 'NOT_RENDERED')

    record(family, viewport.id, 'console', errors.length === 0, errors.join(' | '))
    await page.close()
  }
} finally { await browser.close() }

await mkdir(path.dirname(output), { recursive: true })
await writeFile(output, `${JSON.stringify(results, null, 2)}\n`)
for (const item of results) console.log(`${item.result.padEnd(4)} ${item.family.padEnd(8)} ${item.viewport.padEnd(7)} ${item.action}${item.detail ? ` — ${item.detail}` : ''}`)
if (results.some(item => item.result === 'FAIL')) process.exitCode = 1
