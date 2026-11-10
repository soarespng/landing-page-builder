// Neutral CLI discovery and URL parsing, extracted without behavior change.
import {existsSync,readdirSync} from 'node:fs'
import {join,isAbsolute,delimiter} from 'node:path'
export function executable(name, env=process.env) {
  const override=env[`${name.toUpperCase()}_BIN`]
  if (override) {
    if (!isAbsolute(override)||!existsSync(override)) throw new Error(`${name.toUpperCase()}_BIN precisa ser um caminho absoluto existente.`)
    return /\.[cm]?js$/.test(override)?[process.execPath,override]:[override]
  }
  const folders=(env.PATH||env.Path||'').split(delimiter)
  if(env.PNPM_HOME)folders.push(env.PNPM_HOME)
  if (name==='gh' && env.ProgramFiles) folders.push(join(env.ProgramFiles,'GitHub CLI'))
  for (const folder of folders) {
    const direct=join(folder,process.platform==='win32'?`${name}.exe`:name)
    if (existsSync(direct)) return [direct]
    if (name==='vercel') {
      const entry=join(folder,'node_modules','vercel','dist','index.js')
      if (existsSync(entry)) return [process.execPath,entry]
      const global=join(folder,'global')
      if(existsSync(global))for(const version of readdirSync(global,{withFileTypes:true}).filter(item=>item.isDirectory())) {
        const pnpmEntry=join(global,version.name,'node_modules','vercel','dist','index.js')
        if(existsSync(pnpmEntry))return [process.execPath,pnpmEntry]
      }
    }
  }
  throw new Error(`${name} não encontrado. Consulte docs/FACTORY_OPERATIONS.md.`)
}
const output = result => (result.stdout ?? result.output).trim()
export function deploymentUrl(result) {
  const value=output(result)
  let parsed
  try { parsed=JSON.parse(value) } catch {}
  const valid=url=>typeof url==='string' && /^https:\/\/[a-z0-9.-]+\.vercel\.app\/?$/i.test(url)
  // New CLI releases return JSON; the deployment URL may require login while its production alias is public.
  if(parsed?.status==='ok' && parsed.deployment?.readyState==='READY') {
    const url=parsed.deployment.productionUrl || parsed.deployment.url
    if(valid(url))return url
  }
  const urls=[...new Set(value.split(/\s+/).filter(valid))]
  if(urls.length!==1)throw new Error('A CLI não retornou uma URL inequívoca. Consulte a Vercel antes de retomar.')
  return urls[0]
}
