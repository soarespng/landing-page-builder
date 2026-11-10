import {readFileSync, writeFileSync, mkdirSync, existsSync, realpathSync, statSync} from 'node:fs'
import {resolve, relative, isAbsolute, extname} from 'node:path'
import {preparePilot, finalizePilot, mediaReferences, comparePilots} from '../src/pilot/workflow'
import {puckConfig} from '../src/puck/config'
import {normalizeBusiness} from '../src/studio/data/normalize-business'
import {normalizedBusinessToLegalLead} from '../src/studio/data/legacy-adapter'
import {preparePuckData} from '../src/puck/runtime'
import {createBuilderDocument} from '../src/types/builder'
import {contentFor} from '../src/data/defaults'
import {runPipeline, pipelineDoctor, runDirectory} from './pilot-pipeline.mjs'

const [command, ...args] = process.argv.slice(2)
const options: Record<string, string> = {}
const accepted = new Set(['client','run','input','business-id','family','package','clients','model','profile','timeout-minutes','dry-run','url'])
for (let index = 0; index < args.length; index += 2) {
  if (!accepted.has(args[index].slice(2)) || Object.hasOwn(options,args[index].slice(2))) throw new Error(`Opção inválida ou repetida: ${args[index]}`)
  if (args[index] === '--dry-run') { options['dry-run']='true'; index--; continue }
  if (!args[index].startsWith('--') || !args[index + 1] || args[index + 1].startsWith('--')) throw new Error('Use --nome valor.')
  options[args[index].slice(2)] = args[index + 1]
}
const root = process.cwd()
if (['run','resume'].includes(command)) { await runPipeline({...options,command}); process.exit(0) }
if (command==='doctor') { console.log(await pipelineDoctor(root)); process.exit(0) }
if (command==='status') { console.log(readFileSync(resolve(runDirectory(root,options.client,options.run),'pipeline.json'),'utf8')); process.exit(0) }
const slug = options.client
const validSlug = (value: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
if (command !== 'compare' && (!slug || !validSlug(slug))) throw new Error('Informe --client slug-em-minusculas.')
const directory = options.run ? runDirectory(root,slug,options.run) : resolve(root, 'clients', slug || '_comparacao')
const json = (file: string) => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
const save = (name: string, value: unknown) => writeFileSync(resolve(directory, name), JSON.stringify(value, null, 2) + '\n')
function containedFile(base: string, file: string) {
  if (!existsSync(file) || !statSync(file).isFile()) return false
  const rel = relative(realpathSync(base), realpathSync(file))
  return !!rel && !rel.startsWith('..') && !isAbsolute(rel)
}
const assetPath = (url: string) => options.run && url.startsWith('assets/') ? resolve(directory,url.split(/[?#]/)[0]) : resolve(root, 'public', url.replace(/^\//, '').split(/[?#]/)[0])
if (command === 'compare') {
  const slugs = [...new Set((options.clients || '').split(',').map(value => value.trim()))]
  if (slugs.length < 2 || slugs.some(value => !validSlug(value))) throw new Error('Informe --clients cliente-a,cliente-b (ao menos dois).')
  const pilots = slugs.map(client => ({client, payload: json(resolve(root, 'clients', client, 'piloto.json'))}))
  const comparisons = pilots.flatMap((left, index) => pilots.slice(index + 1).map(right => ({clients: [left.client, right.client], ...comparePilots(left.payload, right.payload)})))
  const outputDirectory = resolve(root, 'clients', '_comparacao')
  mkdirSync(outputDirectory, {recursive: true})
  const output = resolve(outputDirectory, `${slugs.join('--')}.json`)
  writeFileSync(output, JSON.stringify({version: 1, generatedAt: new Date().toISOString(), comparisons}, null, 2) + '\n')
  console.log(`Comparação estrutural: ${output}. Aprovação visual depende das capturas.`)
} else if (command === 'catalog') {
  const lead=normalizedBusinessToLegalLead(normalizeBusiness(json(resolve(directory,'entrada.json'))))
  const baselines=Object.fromEntries(await Promise.all(['erica','jonatas','leticia'].map(async family=>[family,await preparePuckData({lead,content:contentFor(lead),document:createBuilderDocument(family as any)})])))
  save('catalogo.json',{components:Object.fromEntries(Object.entries(puckConfig.components).map(([name,value])=>[name,{label:value.label,fields:value.fields,defaultProps:value.defaultProps}])),baselines})
} else if (command === 'prepare') {
  if (!options.input) throw new Error('Informe --input caminho.json.')
  const prepared = preparePilot(json(resolve(options.input)), options['business-id'])
  mkdirSync(directory, {recursive: true})
  const entry = resolve(directory, 'entrada.json')
  if (existsSync(entry) && JSON.stringify(json(entry)) !== JSON.stringify(prepared.source)) throw new Error('A pasta já contém outra entrada. Use outro slug para preservar o trabalho.')
  save('entrada.json', prepared.source)
  save('briefing.json', prepared.briefing)
  if (!existsSync(resolve(directory, 'direcao.json'))) save('direcao.json', {concept: '', heroLayout: '', narrative: '', typography: '', media: '', rationale: '', difference: ''})
  writeFileSync(resolve(directory, 'pedido-criativo.md'), prepared.request)
  console.log(`Preparação concluída: ${directory}. Execute o pedido criativo; a preparação não chama IA.`)
} else if (command === 'finalize') {
  if (!options.family || !options.package) throw new Error('Informe --family e --package.')
  const directionPath = resolve(directory, 'direcao.json')
  const direction = json(directionPath)
  const fields = ['concept', 'heroLayout', 'narrative', 'typography', 'media', 'rationale', 'difference']
  for (const field of fields) if (typeof direction[field] !== 'string' || !direction[field].trim()) throw new Error(`direcao.json precisa de ${field} antes de finalizar.`)
  const pkg = json(resolve(options.package))
  if (direction.concept !== pkg.artDirection?.concept) throw new Error('O conceito do pacote diverge de direcao.json.')
  const payload = await finalizePilot(json(resolve(directory, 'entrada.json')), options.family as any, pkg, {
    asset: url => containedFile(options.run && url.startsWith('assets/') ? directory : resolve(root, 'public'), assetPath(url)),
    artifact: path => containedFile(directory, resolve(directory, path)),
  })
  const assets = [...new Set(mediaReferences(payload.puckData))].filter(path => !path.startsWith('data:'))
  // Only image-valued strings are replaced; factual raw extraction remains untouched.
  const portable = (value: any, media = false): any => {
    if (typeof value === 'string' && media && assets.includes(value)) {
      const extension = extname(assetPath(value)).slice(1).toLowerCase()
      const mime = extension === 'jpg' ? 'jpeg' : extension === 'svg' ? 'svg+xml' : extension
      return `data:image/${mime};base64,${readFileSync(assetPath(value)).toString('base64')}`
    }
    if (Array.isArray(value)) return value.map(item => portable(item, media))
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, portable(child, media || /^(image|images|imageUrl|imageUrls|photo|photoUrl|picture|avatar|avatarUrl|src|poster)$/i.test(key))]))
    return value
  }
  save('piloto.json', {...payload, puckData: portable(payload.puckData)})
  save('manifest.json', {version: 1, businessId: payload.lead.id, generatedAt: new Date().toISOString(), status: 'awaiting-browser-review', direction, assets, provenance: pkg.provenance, output: 'piloto.json', note: 'Proveniência declarada pelo autor; arquivos existentes não comprovam execução de skills. Imagens incorporadas para portabilidade.'})
  console.log(`Piloto montado: ${resolve(directory, 'piloto.json')}. Falta revisão no navegador.`)
} else throw new Error('Comandos: run | resume | doctor | status | prepare | finalize | compare | catalog. Consulte docs/PIPELINE_TERMINAL.md.')
