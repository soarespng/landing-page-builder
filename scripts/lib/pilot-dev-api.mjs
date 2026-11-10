import { readFile, realpath } from 'node:fs/promises'
import { join, relative, isAbsolute } from 'node:path'
import { runDirectory } from '../pilot-pipeline.mjs'

/** Read a completed run only. No listing, arbitrary paths, writes or production endpoint. */
export function pilotDevApi() {
  return { name: 'pilot-run-reader', configureServer(server) {
    server.middlewares.use(async (request, response, next) => {
      const url = new URL(request.url || '/', 'http://localhost')
      if (url.pathname !== '/__pilot-run') return next()
      response.setHeader('Content-Type', 'application/json; charset=utf-8')
      response.setHeader('Cache-Control', 'no-store')
      if (request.method !== 'GET') { response.statusCode = 405; response.end(JSON.stringify({ error: 'Método não permitido.' })); return }
      try {
        const directory = runDirectory(server.config.root, url.searchParams.get('client'), url.searchParams.get('run'))
        for(const name of ['pipeline.json']){
          const rel=relative(await realpath(directory),await realpath(join(directory,name)))
          if(!rel||rel.startsWith('..')||isAbsolute(rel))throw new Error('Arquivo fora da execução.')
        }
        const state = JSON.parse(await readFile(join(directory, 'pipeline.json'), 'utf8'))
        if (state.status !== 'ready') { response.statusCode = 409; response.end(JSON.stringify({ error: 'Execução ainda não está pronta. Consulte o status no terminal.' })); return }
        const pilotRel=relative(await realpath(directory),await realpath(join(directory,'piloto.json')))
        if(!pilotRel||pilotRel.startsWith('..')||isAbsolute(pilotRel))throw new Error('Arquivo fora da execução.')
        const pilot = await readFile(join(directory, 'piloto.json'), 'utf8')
        response.end(pilot)
      } catch { response.statusCode = 404; response.end(JSON.stringify({ error: 'Piloto não encontrado nesta execução.' })) }
    })
  } }
}
