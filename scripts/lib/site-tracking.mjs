import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, renameSync, openSync, closeSync, unlinkSync} from 'node:fs'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'

export const contactStatuses = ['nao-enviado','enviado','respondeu','interessado','fechado','sem-interesse']
export const readJson = file => JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
export function writeJson(file, data) {
  const temporary = `${file}.${randomUUID()}.tmp`
  writeFileSync(temporary,JSON.stringify(data,null,2)+'\n')
  renameSync(temporary,file)
}
export const operationDirectory = root => join(root,'clients','_operacao')
const cell = value => String(value ?? '—').replaceAll('|','\\|').replace(/[\r\n]+/g,' ').replace(/[<>]/g,'')
export function listSites(root) {
  const folder = join(operationDirectory(root),'registros')
  if (!existsSync(folder)) return []
  return readdirSync(folder).filter(name=>name.endsWith('.json')).map(name=>readJson(join(folder,name))).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))
}
export function writeTable(root) {
  mkdirSync(operationDirectory(root),{recursive:true})
  const rows = listSites(root)
  const table = ['# Acompanhamento dos sites','', 'Gerado pelos comandos `npm run sites`. Atualize pelos comandos para preservar histórico. Criar/publicar nunca marca a mensagem como enviada.','',
    '| Cliente / execução | Entrega | Repositório | Site | Contato | Envio | Retorno | Próxima ação | Observação |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...rows.map(row => `| ${[`${row.client} / ${row.runId}`,row.deliveryStatus,row.repoUrl,row.siteUrl,row.contactStatus,row.sentAt,row.repliedAt,row.nextActionAt,row.note].map(cell).join(' | ')} |`),'']
  const file=join(operationDirectory(root),'acompanhamento.md')
  writeFileSync(file,table.join('\n'))
  return file
}
export function updateSite(root, client, runId, patch = {}, event = 'atualizado') {
  if (![client,runId].every(value=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value || ''))) throw new Error('Cliente e execução inválidos.')
  const folder=join(operationDirectory(root),'registros'); mkdirSync(folder,{recursive:true})
  const lock=join(operationDirectory(root),'.tracking.lock')
  let fd
  try { fd=openSync(lock,'wx') } catch { throw new Error('A tabela está sendo atualizada por outro processo. Tente novamente.') }
  try {
    const file=join(folder,`${client}--${runId}.json`), now=new Date().toISOString()
    const previous=existsSync(file)?readJson(file):{version:1,client,runId,createdAt:now,contactStatus:'nao-enviado',deliveryStatus:'criado',history:[]}
    const row={...previous,...patch,client,runId,updatedAt:now,history:[...previous.history,{at:now,event,changes:patch}]}
    writeJson(file,row); writeTable(root)
    return row
  } finally { closeSync(fd); unlinkSync(lock) }
}
export function trackContact(root, {client,run:runId,status,note,next}) {
  if (status && !contactStatuses.includes(status)) throw new Error(`Status: ${contactStatuses.join(', ')}`)
  const previous=listSites(root).find(row=>row.client===client&&row.runId===runId)
  if (!previous) throw new Error('Registre a entrega antes de atualizar o contato.')
  if (next && !/^\d{4}-\d{2}-\d{2}$/.test(next)) throw new Error('--next deve usar AAAA-MM-DD.')
  if (next && (Number.isNaN(Date.parse(next)) || new Date(next).toISOString().slice(0,10)!==next)) throw new Error('Data da próxima ação inválida.')
  const patch={}
  if (status) patch.contactStatus=status
  if (note !== undefined) patch.note=note
  if (next !== undefined) patch.nextActionAt=next
  const now=new Date().toISOString()
  if (status==='enviado' && !previous.sentAt) patch.sentAt=now
  if (['respondeu','interessado','fechado','sem-interesse'].includes(status) && !previous.repliedAt) patch.repliedAt=now
  return updateSite(root,client,runId,patch,'contato registrado manualmente')
}
