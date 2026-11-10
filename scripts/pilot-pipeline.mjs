import { mkdirSync, readFileSync, writeFileSync, existsSync, openSync, closeSync, unlinkSync, realpathSync, statSync } from 'node:fs'
import { resolve, relative, isAbsolute, join } from 'node:path'
import { randomUUID, createHash } from 'node:crypto'
import { checkCodex, codexCommand, runProcess } from './lib/pilot-process.mjs'
import { creativePrompt, reviewPrompt, creativeSkills } from './lib/pilot-prompts.mjs'

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const jsonFile = file => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
const save = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n')
const stamp = () => new Date().toISOString()
export function runDirectory(root, client, runId) {
  if (!slugPattern.test(client || '') || !slugPattern.test(runId || '')) throw new Error('Cliente e execução devem usar apenas letras minúsculas, números e hífens.')
  const folder = resolve(root, 'clients', client, 'runs', runId)
  // Check existing ancestors, including symlinks/junctions, before writing.
  let current = folder
  while (!existsSync(current)) current = resolve(current, '..')
  const rel = relative(realpathSync(root), realpathSync(current))
  if (rel.startsWith('..') || isAbsolute(rel)) throw new Error('A pasta da execução está fora do projeto.')
  return folder
}
function requiredArtifact(directory, name) {
  const file = resolve(directory, name)
  if (!existsSync(file) || !statSync(file).isFile()) throw new Error(`Artefato obrigatório ausente: ${name}`)
  const rel = relative(realpathSync(directory), realpathSync(file))
  if (!rel || rel.startsWith('..') || isAbsolute(rel)) throw new Error(`Artefato fora da execução: ${name}`)
  return file
}
export function validateCreativeArtifacts(directory) {
  for (const name of ['briefing.md', 'copy.md', 'direcao.md', 'direcao.json', 'imagens.md', 'pacote-criativo.json', 'skills.json']) requiredArtifact(directory, name)
  const skills = jsonFile(join(directory, 'skills.json'))
  const pkg = jsonFile(join(directory, 'pacote-criativo.json'))
  for (const skill of creativeSkills) {
    const entry = Array.isArray(skills) && skills.find(item => item.skill === skill && item.status === 'executed')
    if (!entry || typeof entry.artifact !== 'string') throw new Error(`Skill sem execução declarada: ${skill}. Consulte os logs; não será emitido piloto pronto.`)
    requiredArtifact(directory, entry.artifact)
    if (!pkg.provenance?.some(item => item.skill === skill && item.status === 'executed' && item.artifact === entry.artifact)) throw new Error(`Proveniência do pacote não corresponde a skills.json: ${skill}`)
  }
  const direction = jsonFile(join(directory, 'direcao.json'))
  if (!['erica', 'jonatas', 'leticia'].includes(direction.family)) throw new Error('direcao.json deve escolher family: erica, jonatas ou leticia.')
  return direction
}

export async function pipelineDoctor(root, dependencies = {}) {
  const run = dependencies.run || runProcess
  for (const skill of creativeSkills.filter(name => name !== 'imagegen')) requiredArtifact(root, `.agents/skills/${skill}/SKILL.md`)
  const cli = await checkCodex(root, run, dependencies.command || codexCommand())
  return { ...cli, skills: creativeSkills, imagegen: 'Disponibilidade da ferramenta é verificada pela sessão criativa; ausência bloqueia a finalização.' }
}

export async function runPipeline(options, dependencies = {}) {
  const root = dependencies.root || process.cwd()
  const run = dependencies.run || runProcess
  const announce = dependencies.announce || console.log
  if (!slugPattern.test(options.client || '')) throw new Error('Informe --client slug-em-minusculas.')
  const resume = options.command === 'resume'
  if (resume && !options.run) throw new Error('Retomar exige --run ID, informado na saída da execução anterior.')
  if (!resume && !options.input) throw new Error('Informe --input caminho.json.')
  const minutes = Number(options['timeout-minutes'] || 30)
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 180) throw new Error('--timeout-minutes deve estar entre 1 e 180.')
  const runId = options.run || `${stamp().toLowerCase().replace(/[^a-z0-9]/g, '')}-${randomUUID().slice(0, 8)}`
  const directory = runDirectory(root, options.client, runId)
  const statePath = join(directory, 'pipeline.json')
  if (!resume && existsSync(directory)) throw new Error('Execução já existe. Use resume ou um novo identificador; resultados anteriores não serão sobrescritos.')
  if (resume && !existsSync(statePath)) throw new Error('Execução não encontrada.')
  let state = resume ? jsonFile(statePath) : { version: 1, client: options.client, runId, createdAt: stamp(), status: 'planned', stages: {}, attempts: [], settings: { input: resolve(root, options.input), businessId: options['business-id'], model: options.model, profile: options.profile, family: options.family, timeoutMinutes: minutes } }
  if (resume && (state.client !== options.client || state.runId !== runId)) throw new Error('Identidade da execução divergente.')
  if (state.status === 'ready') { announce(`Já concluído: ${join(directory, 'piloto.json')}`); return state }
  // Authentication errors occur before creating a new run; dry-run deliberately performs no model call.
  const cli = options['dry-run'] ? undefined : await pipelineDoctor(root, dependencies)
  mkdirSync(directory, { recursive: true })
  const lock = join(directory, '.pipeline.lock')
  let fd
  try { fd = openSync(lock, 'wx'); writeFileSync(fd, JSON.stringify({ pid: process.pid, at: stamp() })) }
  catch { throw new Error(`Esta execução está em uso. Verifique o processo indicado em ${lock} antes de remover um lock de execução encerrada.`) }
  const update = () => { state.updatedAt = stamp(); save(statePath, state) }
  const timeoutMs = minutes * 60_000
  const stage = async (name, action, force = false) => {
    if (state.stages[name]?.status === 'done' && !force) return
    state.status = 'running'; state.stages[name] = { status: 'running', startedAt: stamp() }; update()
    announce(`[${name}] ${options.client} / ${runId}`)
    try { await action(); state.stages[name] = { ...state.stages[name], status: 'done', finishedAt: stamp() }; update() }
    catch(error) { state.stages[name] = { ...state.stages[name], status:'failed', error:error.message }; update(); throw error }
  }
  const local = args => run(process.execPath, ['--import', 'tsx', 'scripts/pilot.tsx', ...args, '--client', options.client, '--run', runId], { cwd: root, timeoutMs: 120_000 })
  const executeCodex = async (name, prompt) => {
    const attempt = `${name}-${state.attempts.length + 1}`
    const promptFile = join(directory, `${attempt}.md`)
    writeFileSync(promptFile, prompt)
    state.attempts.push({ name, attempt, startedAt: stamp(), prompt: `${attempt}.md` }); update()
    const args = [...cli.command.slice(1), 'exec', '--cd', root, '--sandbox', 'workspace-write', '--json', '--color', 'never', '--output-last-message', join(directory, `${attempt}-resultado.md`)]
    const model = options.model || state.settings.model, profile = options.profile || state.settings.profile
    if (model) args.push('--model', model)
    if (profile) args.push('--profile', profile)
    args.push('-')
    await run(cli.command[0], args, { cwd: root, stdin: prompt, log: join(directory, attempt), timeoutMs, onLine: line => {
      try { const event = JSON.parse(line); if (event.type === 'thread.started') { state.attempts.at(-1).threadId = event.thread_id; update() }; if (event.type === 'item.completed' && event.item?.type === 'agent_message') announce(event.item.text.slice(0, 600)) } catch {}
    } })
    state.attempts.at(-1).finishedAt = stamp(); update()
  }
  const relativeDirectory = relative(root, directory).replaceAll('\\', '/')
  const finalize = async () => {
    const direction = validateCreativeArtifacts(directory)
    await local(['finalize', '--family', direction.family, '--package', join(directory, 'pacote-criativo.json')])
  }
  const qa = async () => {
    const review = dependencies.review || (await import('./lib/pilot-browser-qa.mjs')).reviewPilot
    const result = await review({ root, directory, url: options.url })
    if (result.result !== 'PASS') throw new Error('QA do piloto reprovado. Consulte qa/report.json.')
  }
  try {
    await stage('prepare', async () => {
      const businessId=options['business-id']||state.settings.businessId
      await local(['prepare', '--input', options.input ? resolve(root, options.input) : state.settings.input, ...(businessId ? ['--business-id', businessId] : [])])
      await local(['catalog'])
      writeFileSync(join(directory, 'prompt-criativo.md'), creativePrompt({ relativeDirectory, family: options.family||state.settings.family }))
    })
    if (options['dry-run']) { state.status = 'planned'; update(); announce(`Preparado sem chamar IA: ${directory}`); return state }
    state.cliVersion = cli.version
    await stage('creative', async () => { await executeCodex('criacao', readFileSync(join(directory, 'prompt-criativo.md'), 'utf8')); validateCreativeArtifacts(directory) })
    // A resumed execution may contain manual repairs; always rebuild and recapture before review.
    if(resume){delete state.stages.finalize;delete state.stages.qa;delete state.stages.review;update()}
    await stage('finalize', finalize)
    await stage('qa', qa)
    await stage('review', async () => {
      for (let pass = 0; pass < 2; pass++) {
        const fingerprint = () => {
          const pkg=readFileSync(join(directory,'pacote-criativo.json'),'utf8')
          const hash=createHash('sha256').update(pkg).update(readFileSync(join(directory,'direcao.json')))
          const assets=new Set()
          const visit=value=>{if(typeof value==='string'&&value.startsWith('assets/'))assets.add(value);else if(value&&typeof value==='object')Object.values(value).forEach(visit)}
          visit(JSON.parse(pkg));for(const asset of [...assets].sort())hash.update(readFileSync(requiredArtifact(directory,asset)))
          return hash.digest('hex')
        }
        const before = fingerprint()
        await executeCodex('revisao', reviewPrompt(relativeDirectory))
        requiredArtifact(directory, 'revisao.md')
        const result = jsonFile(requiredArtifact(directory, 'revisao.json'))
        if (!['approved', 'revised'].includes(result.status)) throw new Error('Revisão criativa bloqueada; consulte revisao.md.')
        if (!['qa/desktop.png', 'qa/mobile.png'].every(file => result.reviewedFiles?.includes(file))) throw new Error('Revisão não declarou inspeção das duas capturas.')
        if (fingerprint() !== before || result.status === 'revised') {
          await stage('finalize', finalize, true); await stage('qa', qa, true)
          if (pass === 1) throw new Error('A última revisão ainda alterou o piloto. Use resume para revisar as novas capturas.')
          continue
        }
        if (!Array.isArray(result.issues) || result.issues.length) throw new Error('Revisão ainda contém pendências impeditivas.')
        return
      }
    })
    const pilotPath = join(directory, 'piloto.json')
    const pilot = jsonFile(pilotPath)
    pilot.pipeline = { client: options.client, runId, reviewedAt: stamp() }
    save(pilotPath, pilot)
    const manifestPath=join(directory,'manifest.json')
    save(manifestPath,{...jsonFile(manifestPath),status:'ready-for-puck',qa:'qa/report.json',review:'revisao.md',pipeline:'pipeline.json'})
    state.status = 'ready'; state.output = 'piloto.json'; state.editorUrl = `http://127.0.0.1:5199/?pilot=${options.client}&run=${runId}`; update()
    announce(`Piloto pronto para ajustes finos: ${pilotPath}\nInicie npm run dev -- --port 5199 e abra ${state.editorUrl}`)
    return state
  } catch (error) {
    state.status = 'failed'; state.error = error.message; update()
    announce(`Execução preservada: ${directory}\nRetomar: npm run pilot -- resume --client ${options.client} --run ${runId}`)
    throw error
  } finally { if (fd !== undefined) closeSync(fd); unlinkSync(lock) }
}
