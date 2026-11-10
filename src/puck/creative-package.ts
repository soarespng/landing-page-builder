import { puckConfigs, type ProofComponents } from './config'
import { identityRootProps, type IdentityRootProps } from './identities'
import type { PuckPageData, PuckPreviewPayload } from './runtime'
import { mapEmbedHref } from '../components/library/location-contact'

/** Provenance is the author's declaration, not proof that a skill was executed. */
export type CreativePackage = {
  version: 1
  businessId: string
  artDirection: {concept: string; notes?: string}
  provenance: Array<{skill: string; status: 'executed'; artifact: string}>
  root?: Partial<IdentityRootProps>
  sections: Array<{type: keyof ProofComponents; id: string; props: Record<string, unknown>}>
}

type RecordValue = Record<string, unknown>
const record = (value: unknown): value is RecordValue => value !== null && typeof value === 'object' && !Array.isArray(value)
const nonempty = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0
function fail(message: string): never { throw new Error(`Pacote criativo: ${message}`) }

function inspect(value: unknown, path: string, media = false): void {
  if (typeof value === 'string') {
    if (/^(blob:|file:|javascript:|vbscript:)/i.test(value.trim())) fail(`${path} contém um endereço não permitido.`)
    if (media && value) {
      const raster = /^data:image\/(png|jpeg|webp|avif|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
      // Relative paths must be packaged with the site; remote/extracted photos are not own assets.
      const local = !/^[a-z][a-z\d+.-]*:|^\/\//i.test(value) && !/[\\\u0000-\u001f]/.test(value)
        && !value.split(/[/?#]/).includes('..') && /\.(png|jpe?g|webp|avif|gif|svg)(?:[?#].*)?$/i.test(value)
      if (!raster && !local) fail(`${path} deve usar imagem própria local ou data:image raster; fotos remotas não são aceitas.`)
    }
    return
  }
  if (value === null || typeof value === 'boolean' || typeof value === 'number' && Number.isFinite(value)) return
  if (Array.isArray(value)) { value.forEach((item, index) => inspect(item, `${path}[${index}]`, media)); return }
  if (record(value)) {
    for (const [key, child] of Object.entries(value)) {
      if (['__proto__', 'prototype', 'constructor'].includes(key)) fail(`${path}.${key} não é permitido.`)
      if (key === 'mapEmbed' && child && (typeof child !== 'string' || !mapEmbedHref('', child))) fail('mapEmbed deve usar uma URL de incorporação do Google Maps válida.')
      inspect(child, `${path}.${key}`, media || /^(image|images|imageUrl|imageUrls|photo|photoUrl|picture|avatar|avatarUrl|src|poster)$/i.test(key))
    }
    return
  }
  fail(`${path} não contém um valor JSON válido.`)
}

function merge(base: RecordValue, override: RecordValue): RecordValue {
  const result: RecordValue = {...base}
  for (const [key, value] of Object.entries(override)) result[key] = record(value) && record(base[key]) ? merge(base[key], value) : value
  return result
}

function checkShape(value: unknown, reference: unknown, path: string): void {
  if (Array.isArray(reference)) {
    if (!Array.isArray(value)) fail(`${path} deve ser uma lista.`)
    if (reference.length) value.forEach((item, index) => checkShape(item, reference[0], `${path}[${index}]`))
    return
  }
  if (record(reference)) {
    if (!record(value)) fail(`${path} deve ser um objeto.`)
    for (const [key, child] of Object.entries(reference)) if (value[key] !== undefined) checkShape(value[key], child, `${path}.${key}`)
    return
  }
  if (reference !== undefined && reference !== null && typeof value !== typeof reference) fail(`${path} deve ter tipo ${typeof reference}.`)
}

const rootEnums: Record<string, string[]> = {
  typography:['literary','urban'],
  geometry: ['sharp','soft','organic','mixed'], motion: ['none','subtle','soft','editorial'], surfaceUsage: ['low','medium','high'],
  imagery: ['architectural','portrait-led','documentary','environmental','typographic'], mood: ['direct','editorial','warm-human','formal'],
}

const listShapes: Record<string, RecordValue> = {
  links: {href: '', label: ''}, situations: {id: '', label: '', eyebrow: '', title: '', copy: '', items: ['']},
  cases: {icon: '', question: '', title: '', text: '', points: ['']}, steps: {title: '', description: ''},
  areas: {title: '', description: ''}, reviews: {text: ''}, items: {question: '', answer: ''},
}

function checkList(key: string, value: unknown, path: string, type: string): void {
  if(key==='items'&&['content.editorial-rows','content.narrative-columns'].includes(type)){
    if(!Array.isArray(value)||value.some(item=>!record(item)||typeof item.title!=='string'||typeof item.text!=='string'))fail(`${path} deve conter title e text.`)
    return
  }
  if (!listShapes[key] && key !== 'tags') return
  if (!Array.isArray(value)) fail(`${path} deve ser uma lista.`)
  value.forEach((item, index) => {
    if (key === 'tags') { if (typeof item !== 'string') fail(`${path}[${index}] deve ser texto.`); return }
    if (!record(item)) fail(`${path}[${index}] deve ser um objeto.`)
    for (const [field, sample] of Object.entries(listShapes[key])) {
      if (item[field] === undefined) fail(`${path}[${index}].${field} é obrigatório.`)
      checkShape(item[field], sample, `${path}[${index}].${field}`)
    }
  })
}

/** Apply only after resolving the baseline once. Never run resolvers over this result on load. */
export function applyCreativePackage(payload: PuckPreviewPayload, input: unknown, baseline: PuckPageData, options: {allowEmpty?: boolean} = {}): PuckPageData {
  if (!record(input) || input.version !== 1) fail('versão não suportada; esperado version: 1.')
  if (input.businessId !== payload.lead.id) fail('o businessId não corresponde ao cliente selecionado.')
  if (!record(input.artDirection) || !nonempty(input.artDirection.concept)) fail('informe artDirection.concept.')
  if (input.artDirection.notes !== undefined && typeof input.artDirection.notes !== 'string') fail('artDirection.notes deve ser texto.')
  if (!Array.isArray(input.provenance)) fail('provenance deve ser uma lista de declarações de origem.')
  for (const item of input.provenance) if (!record(item) || !nonempty(item.skill) || item.status !== 'executed' || !nonempty(item.artifact)) fail('cada origem deve informar skill, status executed e artifact; omita skills não executadas.')
  if (!Array.isArray(input.sections) || !input.sections.length && !options.allowEmpty) fail('informe ao menos uma seção.')
  inspect(input, 'package')
  const config = puckConfigs[payload.document.identityId]
  const baselineRoot = {...identityRootProps[payload.document.identityId], ...baseline.root.props}
  const root = input.root === undefined ? {} : input.root
  if (!record(root)) fail('root deve ser um objeto de propriedades.')
  for (const [key, value] of Object.entries(root)) {
    if (!(key in baselineRoot)&&key!=='typography') fail(`propriedade root.${key} desconhecida.`)
    checkShape(value, (baselineRoot as unknown as RecordValue)[key], `root.${key}`)
    if (rootEnums[key] && !rootEnums[key].includes(value as string)) fail(`root.${key} possui opção desconhecida.`)
  }
  if (root.identity !== undefined && root.identity !== payload.document.identityId) fail('a identidade deve corresponder à variante selecionada.')
  const ids = new Set<string>()
  const validateSlots = (type: keyof ProofComponents, props: RecordValue, depth = 0): RecordValue => {
    if (depth > 8) fail('há níveis demais de blocos dentro de seções.')
    const definition = config.components[type]
    const result = { ...props }
    for (const [key, field] of Object.entries(definition.fields || {})) {
      if (field.type !== 'slot' || result[key] === undefined) continue
      const children = result[key]
      if (!Array.isArray(children)) fail(`${type}.${key} deve ser uma lista de blocos.`)
      result[key] = children.map(child => {
        if (!record(child) || !nonempty(child.type) || !Object.hasOwn(config.components, child.type) || !record(child.props)) fail('bloco interno desconhecido ou inválido.')
        if (field.allow && !field.allow.includes(child.type) || field.disallow?.includes(child.type)) fail(`o bloco ${child.type} não é permitido neste grupo.`)
        const id = child.props.id
        if (!nonempty(id) || !/^[A-Za-z0-9_.:-]+$/.test(id) || ids.has(id)) fail('bloco interno com id ausente, inválido ou duplicado.')
        ids.add(id)
        const childType = child.type as keyof ProofComponents
        const childDefinition = config.components[childType]
        const defaults = childDefinition.defaultProps as RecordValue || {}
        const allowed = new Set([...Object.keys(defaults), ...Object.keys(childDefinition.fields || {}), 'id'])
        for (const [prop, value] of Object.entries(child.props)) {
          if (!allowed.has(prop)) fail(`bloco ${id}: propriedade ${prop} desconhecida.`)
          if (defaults[prop] !== undefined) checkShape(value, defaults[prop], `${id}.${prop}`)
        }
        return { type: childType, props: validateSlots(childType, merge(defaults, child.props), depth + 1) }
      })
    }
    return result
  }
  const content = input.sections.map((item, index) => {
    if (!record(item) || !nonempty(item.type) || !Object.hasOwn(config.components, item.type)) fail(`seção ${index + 1}: componente desconhecido.`)
    if (!nonempty(item.id) || !/^[A-Za-z0-9_.:-]+$/.test(item.id) || ids.has(item.id)) fail(`seção ${index + 1}: id ausente, inválido ou duplicado.`)
    ids.add(item.id)
    if (!record(item.props)) fail(`seção ${item.id}: props deve ser um objeto.`)
    if (item.props.id !== undefined && item.props.id !== item.id) fail(`seção ${item.id}: props.id diverge do id da seção.`)
    const type = item.type as keyof ProofComponents
    const definition = config.components[type]
    const previous = baseline.content.find(section => section.props.id === item.id && section.type === type)
      || baseline.content.find(section => section.type === type)
    const defaults = definition.defaultProps as RecordValue || {}
    const base = merge(defaults, previous?.props as RecordValue || {})
    const allowed = new Set([...Object.keys(base), ...Object.keys(definition.fields || {}), 'id'])
    for (const [key, value] of Object.entries(item.props)) {
      if (!allowed.has(key)) fail(`seção ${item.id}: propriedade ${key} desconhecida.`)
      if (base[key] !== undefined) checkShape(value, base[key], `${item.id}.${key}`)
      checkList(key, value, `${item.id}.${key}`,type)
    }
    return {type, props: validateSlots(type, {...merge(base, item.props), id: item.id})}
  })
  // JSON cloning prevents subsequent edits from mutating either the imported artifact or baseline.
  return JSON.parse(JSON.stringify({root: {...baseline.root, props: {...baselineRoot, ...root}}, content})) as PuckPageData
}
