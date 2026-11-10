import { readFile, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'

/** Mechanical preview checks. Screenshots still require a human/Codex visual review. */
export async function reviewPilot({ root, directory, url, channel }) {
  if(url){const target=new URL(url);if(!['http:','https:'].includes(target.protocol)||!['localhost','127.0.0.1','[::1]'].includes(target.hostname))throw new Error('O QA aceita apenas servidor local, para manter os dados do cliente nesta máquina.')}
  const output = path.resolve(directory, 'qa')
  await mkdir(output, { recursive: true })
  const report = { result: 'FAIL', errors: [], views: [], visualReview: 'PENDING', target: 'preview', createdAt: new Date().toISOString() }
  let server, browser
  try {
    const pilot = JSON.parse(await readFile(path.resolve(directory, 'piloto.json'), 'utf8'))
    if (!pilot.lead || !pilot.puckData) throw new Error('piloto.json precisa conter lead e puckData.')
    const address = pilot.lead.address?.value || pilot.lead.raw?.address || ''
    if (!url) {
      const { createServer } = await import('vite')
      server = await createServer({ root, server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
      await server.listen()
      url = `http://127.0.0.1:${server.httpServer.address().port}`
    }
    const selectedChannel = channel || process.env.QA_BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined)
    browser = await chromium.launch({ headless: true, ...(selectedChannel ? { channel: selectedChannel } : {}) })
    const context = await browser.newContext()
    await context.addInitScript(payload => localStorage.setItem('advocacia-builder-preview', JSON.stringify(payload)), pilot)
    for (const [device, width, height] of [['desktop', 1440, 1000], ['mobile', 390, 844]]) {
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      const view = { device, width, height, errors, interactions: {}, map: { status: 'ABSENT' } }
      report.views.push(view)
      try {
        await page.setViewportSize({ width, height })
        const target = new URL(url)
        target.searchParams.set('generatedPreview', '1')
        target.searchParams.set('capture', '1')
        await page.goto(target.href, { waitUntil: 'domcontentloaded', timeout: 45000 })
        await page.locator('[data-engine="puck"]').waitFor({ timeout: 30000 })
        await page.evaluate(() => document.fonts.ready)
        // Trigger lazy images before inspecting them.
        for (const img of await page.locator('img').all()) await img.scrollIntoViewIfNeeded()
        await page.waitForFunction(() => [...document.images].every(img => img.complete), null, { timeout: 15000 }).catch(() => errors.push('Tempo esgotado carregando imagens.'))
        Object.assign(view, await page.evaluate(() => {
          const ids = [...document.querySelectorAll('[id]')].map(el => el.id)
          return {
            h1Count: document.querySelectorAll('h1').length,
            overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
            duplicateIds: ids.filter((id, index) => ids.indexOf(id) !== index),
            brokenAnchors: [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href')).filter(href => {
              if (href.length < 2) return false
              try { return !document.getElementById(decodeURIComponent(href.slice(1))) } catch { return true }
            }),
            images: [...document.images].map(img => ({ source: img.src.startsWith('data:') ? 'embedded' : img.src, loaded: img.complete && img.naturalWidth > 0, prohibited: /googleusercontent\.com|streetviewpixels|maps\.google.*(?:photo|streetview)/i.test(img.src) })),
          }
        }))
        if (view.h1Count !== 1) errors.push(`Esperado um h1; encontrados ${view.h1Count}.`)
        if (view.overflow > 1) errors.push(`Transbordamento horizontal: ${view.overflow}px.`)
        if (view.duplicateIds.length) errors.push('IDs duplicados.')
        if (view.brokenAnchors.length) errors.push('Âncoras quebradas.')
        if (view.images.some(img => !img.loaded || img.prohibited)) errors.push('Imagem não carregada ou proveniente de fotos Google.')
        const details = page.locator('details')
        view.interactions.faqCount = await details.count()
        for (const detail of await details.all()) {
          const initial = await detail.evaluate(el => el.open)
          await detail.locator('summary').click()
          if (await detail.evaluate(el => el.open) === initial) errors.push('FAQ não alterna estado.')
          await detail.locator('summary').click()
        }
        if (device === 'mobile') {
          const opener = page.getByRole('button', { name: 'Abrir menu', exact: true }).first()
          view.interactions.menu = 'ABSENT'
          if (await opener.isVisible()) {
            await opener.click()
            const closer = page.getByRole('button', { name: 'Fechar menu', exact: true }).first()
            await closer.waitFor({ state: 'visible' })
            await closer.click()
            if (await opener.getAttribute('aria-expanded') === 'true') errors.push('Menu não fechou.')
            view.interactions.menu = 'TESTED'
          }
        }
        const frames = await page.locator('iframe').all()
        const googleMap = []
        for (const frame of frames) {
          const src = await frame.getAttribute('src') || ''
          if (/^https:\/\/(?:www\.)?google\.(?:com|com\.br)\/maps(?:[/?]|$)/.test(src) || /^https:\/\/maps\.google\.com\//.test(src)) googleMap.push(frame)
        }
        if (!googleMap.length && address) errors.push('Endereço informado sem Google Maps incorporado.')
        for (const mapElement of googleMap) {
          view.map = { status: 'FAIL', src: await mapElement.getAttribute('src') }
          await mapElement.scrollIntoViewIfNeeded()
          try {
            const frame = await (await mapElement.elementHandle()).contentFrame()
            await frame.waitForFunction(() => document.body?.innerText.length > 20 && !/ERR_|refused to connect|consent.google|unusual traffic/i.test(document.body.innerText), null, { timeout: 20000 })
            view.map.status = 'LOADED'
          } catch { errors.push('Google Maps não carregou; verificar rede e incorporação.') }
          await page.screenshot({ path: path.join(output, `${device}-map.png`) })
        }
        await page.evaluate(() => scrollTo(0, 0))
        await page.screenshot({ path: path.join(output, `${device}.png`), fullPage: true })
      } catch (error) { errors.push(error.message) }
      report.errors.push(...errors.map(error => `${device}: ${error}`))
      await page.close()
    }
    report.result = report.errors.length ? 'FAIL' : 'PASS'
  } catch (error) { report.errors.push(error.message) }
  finally {
    const cleanup = await Promise.allSettled([browser?.close(), server?.close()])
    for (const item of cleanup) if (item.status === 'rejected') {
      report.errors.push(`Falha encerrando QA: ${item.reason}`)
      report.result = 'FAIL'
    }
    await writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n')
  }
  if (report.result === 'FAIL') {
    const error = new Error(`QA do piloto falhou: ${report.errors.join('; ')}`)
    error.report = report
    throw error
  }
  return report
}
