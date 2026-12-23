import { spawn } from 'node:child_process'
import { appendFileSync, existsSync } from 'node:fs'
import { delimiter, isAbsolute, join } from 'node:path'

/** Resolve an executable without a shell; npm's Windows shim may point at codex.js. */
export function codexCommand(env = process.env) {
  if (env.CODEX_BIN) {
    if (!isAbsolute(env.CODEX_BIN) || !existsSync(env.CODEX_BIN)) throw new Error('CODEX_BIN deve apontar para um executável ou codex.js existente, com caminho absoluto.')
    return env.CODEX_BIN.endsWith('.js') ? [process.execPath, env.CODEX_BIN] : [env.CODEX_BIN]
  }
  for (const folder of (env.PATH || env.Path || '').split(delimiter)) {
    for (const name of process.platform === 'win32' ? ['codex.exe'] : ['codex']) {
      const candidate = join(folder, name)
      if (existsSync(candidate)) return [candidate]
    }
    const npmEntry = join(folder, 'node_modules', '@openai', 'codex', 'bin', 'codex.js')
    if (existsSync(npmEntry)) return [process.execPath, npmEntry]
  }
  throw new Error('Codex CLI não encontrado. Instale a CLI, deixe codex no PATH ou configure CODEX_BIN com o caminho absoluto.')
}

export function runProcess(command, args, { cwd, stdin, log, timeoutMs = 30 * 60_000, onLine, onProcess, env = process.env } = {}) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { cwd, env, shell: false, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] })
    const observe = value => { try { onProcess?.(value) } catch {} }
    observe({event:'spawn'})
    let output = '', stdout = '', stderr = '', buffer = '', timedOut = false
    const receive = (chunk, stream) => {
      const text = chunk.toString('utf8')
      if (log) appendFileSync(log + (stream === 'stderr' ? '.stderr.log' : '.jsonl'), text)
      output = (output + text).slice(-16000)
      if (stream === 'stdout') stdout = (stdout + text).slice(-16000)
      else stderr = (stderr + text).slice(-16000)
      if (stream === 'stdout') {
        buffer += text
        const lines = buffer.split('\n'); buffer = lines.pop() || ''
        for (const line of lines) if (onLine?.(line) === false) { stopReason = 'Limite de ferramentas atingido ou delegação não permitida. Nenhuma nova chamada automática; arquivos preservados.'; stop(); break }
      }
    }
    child.stdout.setEncoding('utf8');child.stderr.setEncoding('utf8')
    child.stdout.on('data', chunk => receive(chunk, 'stdout'))
    child.stderr.on('data', chunk => receive(chunk, 'stderr'))
    child.stdin.on('error', () => {})
    child.stdin.end(stdin || '')
    let stopReason = ''
    const stop = () => {
      if (process.platform === 'win32' && child.pid) spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { shell: false, windowsHide: true, stdio: 'ignore' })
      else child.kill('SIGTERM')
    }
    const onInterrupt = () => { timedOut = true; stop() }
    process.once('SIGINT', onInterrupt)
    const timer = setTimeout(() => { timedOut = true; stop() }, timeoutMs)
    const clean = () => { clearTimeout(timer); process.removeListener('SIGINT', onInterrupt) }
    child.once('error', error => { observe({event:'close',code:null,timedOut:false});clean(); reject(new Error(`Não foi possível iniciar ${command}: ${error.message}`)) })
    child.once('close', code => {
      observe({event:'close',code,timedOut})
      clean()
      if (stopReason) reject(new Error(stopReason))
      else if (timedOut) reject(new Error('Execução interrompida ou limite de tempo atingido. Logs preservados; use resume.'))
      else if (code !== 0) reject(new Error(`Processo terminou com código ${code}. ${output.trim().slice(-1500)}`))
      else resolvePromise({ code, output, stdout, stderr })
    })
  })
}

export async function checkCodex(root, run = runProcess, command = codexCommand()) {
  const version = await run(command[0], [...command.slice(1), '--version'], { cwd: root, timeoutMs: 15_000 })
  let billingMode='unknown'
  try {const result=await run(command[0], [...command.slice(1), 'login', 'status'], { cwd: root, timeoutMs: 15_000 });if(/using ChatGPT/i.test(result.output))billingMode='chatgpt-plan-or-credits';else if(/API key/i.test(result.output))billingMode='api'}
  catch { throw new Error('Codex CLI sem autenticação disponível. Execute codex login no terminal e tente novamente. Nenhuma geração foi declarada concluída.') }
  return { command, version: version.output.trim(), billingMode }
}
