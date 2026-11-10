import { normalizeBusiness } from '../studio/data/normalize-business'
import { buildBusinessBriefing } from '../studio/data/business-briefing'
import { normalizedBusinessToLegalLead } from '../studio/data/legacy-adapter'
import { contentFor } from '../data/defaults'
import { createBuilderDocument } from '../types/builder'
import type { ModelId } from '../data/component-catalog'
import { applyCreativePackage, type CreativePackage } from '../puck/creative-package'
import { preparePuckData, type PuckPreviewPayload } from '../puck/runtime'

export function selectClient(input: unknown, businessId?: string): Record<string, unknown> {
  const records = (Array.isArray(input) ? input : [input]).filter((item): item is Record<string, unknown> => !!item && typeof item === 'object' && !Array.isArray(item))
  const selected = businessId ? records.filter(item => normalizeBusiness(item).id === businessId) : records
  if (selected.length !== 1) throw new Error('Selecione exatamente um cliente com --business-id; a rotina nunca escolhe o primeiro de uma base.')
  if (typeof selected[0].title !== 'string' || !selected[0].title.trim()) throw new Error('Cliente sem title válido.')
  return selected[0]
}

export function preparePilot(input: unknown, businessId?: string) {
  const source = selectClient(input, businessId)
  const business = normalizeBusiness(source)
  const briefing = buildBusinessBriefing(business)
  const request = `# Pedido criativo — ${briefing.name.suggested}\n\nCliente: ${business.id}\n\nLeia briefing.json, PRODUCT.md e DESIGN.md. Execute piloto-advocacia e as skills pertinentes; registre somente execuções reais.\n\n1. Defina público, mensagem, narrativa, composição, tipografia e imagens antes de escolher família/componentes. Registre em direcao.md as diferenças estruturais em relação ao piloto anterior.\n2. Produza copy.md com copywriting, copy-editing e humanizer. Preserve fatos e separe sinais de serviços de serviços confirmados. Não invente OAB, equipe, instalações, promessas ou depoimentos.\n3. Gere imagens próprias com imagegen, salve assets locais e documente prompts/autoria. Não use fotos extraídas.\n4. Monte pacote-criativo.json no contrato docs/PACOTE_CRIATIVO.md, com imagens preenchidas, contato factual, mapa incorporado e navegação coerente. Declare provenance com caminhos relativos a esta pasta.\n5. Finalize pela CLI e revise o resultado no navegador desktop/mobile, imagens, mapa, links, edição e recarga. Validação estrutural não equivale a aprovação visual.\n\nEsta preparação não executa skills ou geração de imagens. Pendências: ${briefing.pending.join('; ')}\n`
  return {source, briefing, request}
}

export function mediaReferences(value: unknown, media = false): string[] {
  if (typeof value === 'string') return media && value ? [value] : []
  if (Array.isArray(value)) return value.flatMap(item => mediaReferences(item, media))
  if (!value || typeof value !== 'object') return []
  return Object.entries(value).flatMap(([key, child]) => mediaReferences(child, media || /^(image|images|imageUrl|imageUrls|photo|photoUrl|picture|avatar|avatarUrl|src|poster)$/i.test(key)))
}

/** Diagnostic evidence only: component identity cannot prove visual diversity. */
export function comparePilots(left: PuckPreviewPayload, right: PuckPreviewPayload) {
  const signature = (pilot: PuckPreviewPayload) => {
    if (!pilot.puckData?.content.length) throw new Error('Comparação exige piloto finalizado com conteúdo Puck.')
    const types = pilot.puckData.content.map(item => item.type)
    const hero = pilot.puckData.content.find(item => item.type.startsWith('hero.'))
    return {businessId: pilot.lead.id, types, hero: hero?.type ?? null, headline: String((hero?.props as Record<string, unknown> | undefined)?.headline ?? '')}
  }
  const a = signature(left), b = signature(right)
  const sameOrder = JSON.stringify(a.types) === JSON.stringify(b.types)
  const sameHero = a.hero === b.hero
  const commonTypes = [...new Set(a.types)].filter(type => b.types.includes(type))
  const sameInventory = [...new Set([...a.types, ...b.types])].every(type => a.types.filter(item => item === type).length === b.types.filter(item => item === type).length)
  return {left: a, right: b, sameOrder, sameInventory, sameHero, sameHeadline: a.headline === b.headline, commonTypes,
    structuralSignal: sameOrder ? 'high-similarity' : sameInventory && sameHero ? 'reordered-components' : 'different-components',
    assessment: sameOrder ? 'Mesmos componentes na mesma ordem; cores e textos diferentes não demonstram variedade estrutural.' : 'Há diferenças estruturais declaradas. Confira as capturas: componentes diferentes podem ainda produzir aparência semelhante.',
    visualApproval: 'pending-human-review', ignored: ['colors', 'client-name', 'component-ids', 'image-file-paths']}
}

export async function finalizePilot(source: unknown, family: ModelId, input: unknown, verify: {asset: (path: string) => boolean; artifact: (path: string) => boolean}): Promise<PuckPreviewPayload> {
  if (!['erica', 'leticia', 'jonatas'].includes(family)) throw new Error('Família inválida.')
  const business = normalizeBusiness(selectClient(source))
  const lead = normalizedBusinessToLegalLead(business)
  const payload: PuckPreviewPayload = {lead, content: contentFor(lead), document: createBuilderDocument(family)}
  payload.document.sections = payload.document.sections.map(section => ({...section, visible: true}))
  const baseline = await preparePuckData(payload)
  const data = applyCreativePackage(payload, input, baseline)
  const pkg = input as CreativePackage
  for (const origin of pkg.provenance) if (!verify.artifact(origin.artifact)) throw new Error(`Artefato de origem ausente ou fora da pasta do cliente: ${origin.artifact}`)
  const images = [...new Set(mediaReferences(data))]
  if (!images.length) throw new Error('O piloto precisa de ao menos uma imagem própria preenchida.')
  for (const image of images) if (!image.startsWith('data:image/') && !verify.asset(image)) throw new Error(`Imagem local ausente ou fora de public: ${image}`)
  if (business.location?.address && !data.content.some(section => section.type.startsWith('location.'))) throw new Error('Cliente com endereço precisa de seção de localização com mapa.')
  const hero = data.content.find(section => section.type.startsWith('hero.'))?.props as Record<string, unknown> | undefined
  if (typeof hero?.headline === 'string') payload.content.headline = hero.headline
  if (typeof hero?.introduction === 'string') payload.content.introduction = hero.introduction
  return {...payload, puckData: data, resolvePuckData: false, creative: {concept: pkg.artDirection.concept, importedAt: new Date().toISOString(), provenance: pkg.provenance}}
}
