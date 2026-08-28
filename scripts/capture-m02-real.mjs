import { chromium } from 'playwright'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const baseUrl = process.env.SCREENSHOT_URL || 'http://127.0.0.1:4173'
const phase = process.env.M02_PHASE || 'after'
const outputRoot = path.resolve(process.env.SCREENSHOT_OUTPUT || `exports/m02/${phase}/real`)
const dataset = JSON.parse(await readFile(path.resolve('dataset_crawler-google-places_2026-08-19_04-09-17-663.json'), 'utf8'))
const requestedMatch = (process.env.M02_MATCH || '').trim()
const wanted = requestedMatch ? [{ id: (process.env.M02_CASE_ID || 'primary').trim(), match: requestedMatch }] : [
  { id: 'rich', match: 'Advogado Josué Louzeiro' },
  { id: 'medium', match: 'Brenda Ortiz Advogada' },
  { id: 'no-phone', match: 'Fernandes & Augusto Advocacia' },
  { id: 'streetview', match: 'RINA Advogados' },
]
const requestedCases = new Set((process.env.M02_CASES || '').split(',').map(value => value.trim()).filter(Boolean))
const stripReviews = process.env.M02_STRIP_REVIEWS === '1'
const stripImage = process.env.M02_STRIP_IMAGE === '1'
const cases = wanted.map(item => {
  const source = dataset.find(entry => entry.title.startsWith(item.match))
  if (!source) return { ...item, business: undefined }
  const business = structuredClone(source)
  if (stripReviews) business.reviews = []
  if (stripImage) { business.imageUrl = ''; business.imageUrls = []; business.ownerUpdates = [] }
  return { ...item, business }
}).filter(item => item.business && (!requestedCases.size || requestedCases.has(item.id)))
const requestedFamilies = (process.env.M02_FAMILIES || '').split(',').map(value => value.trim()).filter(value => ['jonatas', 'erica', 'leticia'].includes(value))
const families = requestedFamilies.length ? requestedFamilies : ['jonatas', 'erica', 'leticia']
const allViewports = [
  { id: 'mobile', width: 390, height: 844 },
  { id: 'tablet', width: 820, height: 1180 },
  { id: 'desktop', width: 1440, height: 1000 },
]
const requestedViewports = new Set((process.env.M02_VIEWPORTS || '').split(',').map(value => value.trim()).filter(Boolean))
const viewports = requestedViewports.size ? allViewports.filter(viewport => requestedViewports.has(viewport.id)) : allViewports
const menuButton = { jonatas: '.ja-menu-button', erica: '.eb-menu', leticia: '.los-menu-btn' }
const menuPanel = { jonatas: '#ja-mobile-menu', erica: '#eb-generated-menu', leticia: '#los-generated-menu' }

const inspect = () => {
  const root = document.documentElement
  return {
    pageHeight: root.scrollHeight,
    horizontalOverflow: Math.max(0, root.scrollWidth - root.clientWidth),
    emptyLinks: document.querySelectorAll('a:not([href]),a[href=""],a[href="#"]').length,
    brokenImages: [...document.images].filter(image => !image.complete || image.naturalWidth === 0).length,
    h1Count: document.querySelectorAll('h1').length,
  }
}

await mkdir(outputRoot, { recursive: true })
const browser = await chromium.launch({ headless: true })
const report = []
try {
  for (const testCase of cases) {
    const context = await browser.newContext()
    const studio = await context.newPage()
    await studio.goto(`${baseUrl}/?studio=1`, { waitUntil: 'networkidle' })
    await studio.locator('.builder-import textarea').fill(JSON.stringify(testCase.business))
    await studio.getByRole('button', { name: 'Usar JSON colado' }).click()
    await studio.waitForTimeout(150)
    await studio.close()
    for (const family of families) {
      for (const viewport of viewports) {
        const page = await context.newPage()
        const errors = []
        page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
        page.on('pageerror', error => errors.push(error.message))
        await page.setViewportSize({ width: viewport.width, height: viewport.height })
        await page.goto(`${baseUrl}/?generatedPreview=1&family=${family}&capture=1`, { waitUntil: 'networkidle' })
        await page.evaluate(() => document.fonts.ready)
        const qa = await page.evaluate(inspect)
        const directory = path.join(outputRoot, testCase.id, family)
        await mkdir(directory, { recursive: true })
        const file = path.join(directory, `${viewport.id}-${viewport.width}x${viewport.height}.png`)
        await page.screenshot({ path: file, fullPage: true, animations: 'disabled' })
        const trigger = page.locator(menuButton[family])
        const nav = { mode: viewport.width <= 900 ? 'mobile' : 'desktop', triggerVisible: await trigger.isVisible(), closed: true, opened: false, escaped: false, bodyUnlocked: true, panelInViewport: true }
        if (viewport.width <= 900) {
          const panel = page.locator(menuPanel[family])
          nav.closed = !(await panel.isVisible().catch(() => false))
          if (nav.triggerVisible) {
            await trigger.click()
            await page.waitForTimeout(350)
            nav.opened = await panel.isVisible().catch(() => false)
            nav.panelInViewport = await panel.evaluate(element => { const box=element.getBoundingClientRect();return box.left>=-1&&box.right<=innerWidth+1&&box.width<=innerWidth+1 })
            await page.screenshot({ path: path.join(directory, `${viewport.id}-${viewport.width}x${viewport.height}-navbar-open.png`), animations: 'disabled' })
            await page.keyboard.press('Escape')
            await page.waitForTimeout(350)
            nav.escaped = !(await panel.isVisible().catch(() => false))
            nav.bodyUnlocked = await page.evaluate(() => document.body.style.overflow !== 'hidden')
          }
        } else nav.closed = !nav.triggerVisible
        report.push({ case: testCase.id, business: testCase.business.title, family, viewport: viewport.id, file: path.relative(process.cwd(), file), consoleErrors: errors, navbar: nav, ...qa })
        console.log(`${phase}: ${testCase.id}/${family}/${viewport.id}`)
        await page.close()
      }
    }
    await context.close()
  }
} finally {
  await browser.close()
}

await writeFile(path.join(outputRoot, 'report.json'), `${JSON.stringify(report, null, 2)}\n`)
const failures = report.filter(item => item.horizontalOverflow || item.emptyLinks || item.brokenImages || item.h1Count !== 1 || item.consoleErrors.length || !item.navbar.closed || (item.navbar.mode==='mobile'&&(!item.navbar.triggerVisible||!item.navbar.opened||!item.navbar.escaped||!item.navbar.bodyUnlocked||!item.navbar.panelInViewport)))
if (failures.length) process.exitCode = 1
