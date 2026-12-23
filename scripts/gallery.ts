import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { spawnSync } from 'node:child_process'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { extname } from 'node:path'
import { chromium } from 'playwright'

type Entry = { slug: string; source: string; portfolio?: boolean }
type Registry = { version: number; commercial: string; project: string; team: string; domain: string; clients: Entry[] }
const root = process.cwd()
const output = resolve(root, 'central-staging')
const read = <T>(file: string) => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) as T
const registry = () => read<Registry>(join(root, 'config', 'gallery.json'))
const sha = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex')
const validSlug = (slug: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && !['assets', 'fonts', 'api', '_vercel'].includes(slug)
function inside(path: string) { return path === root || path.startsWith(root + sep) }
function files(dir: string, base = dir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(item => {
    const file = join(dir, item.name)
    if (item.isSymbolicLink()) throw Error(`Link simbólico recusado: ${relative(root, file)}`)
    return item.isDirectory() ? files(file, base) : [relative(base, file).replaceAll('\\', '/')]
  }).sort()
}
function check(registry: Registry) {
  if (registry.version !== 1 || !Array.isArray(registry.clients) || !registry.clients.length) throw Error('Registro de galeria inválido.')
  const names = new Set<string>()
  for (const item of registry.clients) {
    if (!validSlug(item.slug) || names.has(item.slug)) throw Error(`Slug inválido ou duplicado: ${item.slug}`)
    names.add(item.slug)
    const source = resolve(root, item.source)
    if (!inside(source) || !existsSync(join(source, 'index.html'))) throw Error(`Build ativo ausente: ${item.slug}`)
  }
  const commercial = resolve(root, registry.commercial)
  if (!inside(commercial) || !existsSync(join(commercial, 'index.html'))) throw Error('Landing comercial ausente.')
}
function copyPublic(source: string, destination: string, skipTopLevel = new Set<string>()) {
  for (const file of files(source)) {
    if (skipTopLevel.has(file.split('/')[0])) continue
    if (/(^|\/)(?:\.env(?:\.|$)|\.vercel|projetos|factory\.json|operation\.json|.*private-manifest.*)$/i.test(file)) continue
    const from = join(source, file), to = join(destination, file)
    mkdirSync(dirname(to), { recursive: true }); cpSync(from, to, { force: false, errorOnExist: true })
  }
}
function manifest(dir: string, registry: Registry) {
  const entries = registry.clients.map(({ slug }) => ({ slug, files: files(join(dir, slug)).map(file => ({ path: file, sha256: sha(join(dir, slug, file)) })) }))
  return { version: 1, project: registry.project, domain: registry.domain, clients: entries }
}
function compose() {
  const data = registry(); check(data)
  if (existsSync(output)) throw Error('central-staging já existe; valide, mova ou remova o staging anterior deliberadamente.')
  const temporary = output + '.tmp'
  if (existsSync(temporary)) throw Error('Staging temporário já existe; investigue-o antes de repetir.')
  mkdirSync(temporary)
  try {
    copyPublic(resolve(root, data.commercial), temporary, new Set(data.clients.map(item => item.slug)))
    for (const entry of data.clients) copyPublic(resolve(root, entry.source), join(temporary, entry.slug))
    writeFileSync(join(temporary, 'robots.txt'), 'User-agent: *\nDisallow: /\n', 'utf8')
    writeFileSync(join(temporary, 'vercel.json'), JSON.stringify({ headers: [{ source: '/(.*)', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }, { key: 'X-Content-Type-Options', value: 'nosniff' }] }] }, null, 2) + '\n', 'utf8')
    writeFileSync(join(temporary, 'PUBLIC-MANIFEST.json'), JSON.stringify(manifest(temporary, data), null, 2) + '\n', 'utf8')
    renameSync(temporary, output)
  } catch (error) { rmSync(temporary, { recursive: true, force: true }); throw error }
  console.log(JSON.stringify({ output: relative(root, output), clients: data.clients.map(x => x.slug) }, null, 2))
}
async function validate() {
  const data = registry(); check(data)
  const base = existsSync(output) ? output : resolve(root, data.commercial)
  const clientRoots = existsSync(output) ? data.clients.map(x => x.slug) : []
  const failures: string[] = []
  for (const relativePath of ['', ...clientRoots]) {
    const dir = join(base, relativePath)
    if (!existsSync(join(dir, 'index.html'))) failures.push(`${relativePath || '/'}: index ausente`)
  }
  if (failures.length) throw Error(failures.join('\n'))
  const types: Record<string, string> = { '.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ttf': 'font/ttf' }
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://127.0.0.1').pathname
    const requested = resolve(base, '.' + decodeURIComponent(url))
    const file = existsSync(requested) && statSync(requested).isDirectory() ? join(requested, 'index.html') : requested
    if (!file.startsWith(base + sep) || !existsSync(file)) { response.writeHead(404); response.end(); return }
    response.setHeader('content-type', types[extname(file)] ?? 'application/octet-stream'); response.end(readFileSync(file))
  })
  await new Promise<void>(done => server.listen(0, '127.0.0.1', done))
  const port = (server.address() as any).port, rows: any[] = []
  const browser = await chromium.launch({ headless: true, ...(process.platform === 'win32' ? { channel: 'msedge' } : {}) })
  try {
    for (const slug of clientRoots) for (const width of [1440, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } }), errors: string[] = []
      page.on('pageerror', error => errors.push(error.message)); page.on('response', response => { if (response.url().startsWith(`http://127.0.0.1:${port}/`) && response.status() >= 400) errors.push(`${response.status()} ${response.url()}`) })
      await page.goto(`http://127.0.0.1:${port}/${slug}/`, { waitUntil: 'domcontentloaded' })
      const state = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth > innerWidth, broken: [...document.images].filter(image => image.complete && !image.naturalWidth).map(image => image.currentSrc) }))
      rows.push({ slug, width, ...state, errors }); await page.close()
    }
  } finally { await browser.close(); await new Promise<void>(done => server.close(() => done())) }
  const failed = rows.filter(row => row.overflow || row.broken.length || row.errors.length)
  console.log(JSON.stringify({ result: failed.length ? 'FAIL' : 'PASS', artifact: relative(root, base), rows }, null, 2))
  if (failed.length) process.exitCode = 1
}
async function deploy(arguments_: string[]) {
  arguments_ = arguments_.filter(argument => argument !== '--')
  const dryRun = arguments_.includes('--dry-run'), confirm = arguments_.includes('--confirm')
  if (arguments_.some(argument => !['--dry-run', '--confirm'].includes(argument))) throw Error('Uso: pnpm gallery:deploy -- --dry-run | --confirm')
  if (!existsSync(output)) throw Error('Execute gallery:compose antes do deploy.')
  await validate()
  const data = registry()
  const vercel = read<{ projectId?: string; orgId?: string; projectName?: string }>(join(root, '.vercel', 'project.json'))
  if (vercel.projectName !== data.project) throw Error(`Projeto Vercel divergente: esperado ${data.project}, encontrado ${vercel.projectName ?? 'ausente'}.`)
  const published = read<{ project?: string }>(join(output, 'PUBLIC-MANIFEST.json'))
  if (published.project !== data.project) throw Error('Artefato composto para projeto diferente.')
  const command = ['deploy', '--prod', '--yes', '--scope', data.team, relative(root, output)]
  if (dryRun) { console.log(JSON.stringify({ result: 'DRY_RUN', project: data.project, team: data.team, command: ['vercel', ...command], artifact: relative(root, output) }, null, 2)); return }
  if (!confirm) throw Error('Deploy requer --confirm explícito. Use --dry-run para inspecionar.')
  const result = spawnSync('vercel', command, { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' })
  if (result.error) throw result.error
  if (result.status !== 0) throw Error(result.stderr || result.stdout || 'Vercel encerrou sem sucesso.')
  const url = (result.stdout + '\n' + result.stderr).match(/https:\/\/[^\s]+\.vercel\.app\/?/i)?.[0]
  if (!url) throw Error('Deploy concluído sem URL Vercel reconhecível.')
  console.log(JSON.stringify({ result: 'DEPLOYED', project: data.project, url }, null, 2))
}
const [command, ...arguments_] = process.argv.slice(2)
if (command === 'compose') compose()
else if (command === 'validate') await validate()
else if (command === 'deploy') await deploy(arguments_)
else throw Error('Uso: pnpm gallery:compose | gallery:validate | gallery:deploy -- --dry-run|--confirm')
