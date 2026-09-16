import type { LegalLead, OpeningHour, SourcedValue } from '../types/project'

type UnknownRecord = Record<string, unknown>
export type ImportResult = { leads: LegalLead[]; ignored: number; errors: string[] }

const asRecord = (value: unknown): UnknownRecord | null => value !== null && typeof value === 'object' && !Array.isArray(value) ? value as UnknownRecord : null
const text = (value: unknown) => typeof value === 'string' ? value.trim() : ''
const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value : undefined
const strings = (value: unknown) => Array.isArray(value) ? value.map(text).filter(Boolean) : []
const sourced = <T,>(value: T, missing: boolean): SourcedValue<T> => ({ value, status: missing ? 'missing' : 'imported', source: 'google-places' })

const legalTerms = ['advog', 'advocacia', 'juríd', 'jurid', 'lawyer', 'attorney', 'law firm', 'consultoria legal']

export function isLegalPlace(record: UnknownRecord) {
  const searchable = [text(record.title), text(record.categoryName), ...strings(record.categories), text(record.searchString)].join(' ').toLocaleLowerCase('pt-BR')
  return legalTerms.some((term) => searchable.includes(term))
}

function normalizeHours(value: unknown): OpeningHour[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    const record = asRecord(item)
    if (!record) return []
    const day = text(record.day)
    const hours = text(record.hours).replace(' to ', ' às ')
    return day && hours ? [{ day, hours }] : []
  })
}

function normalizeAreas(record: UnknownRecord) {
  const categories = [text(record.categoryName), ...strings(record.categories)].filter(Boolean)
  return [...new Set(categories)].map((item) => item.replace(/Advogado\(a\)/gi, 'Direito').replace(/Advogado/gi, 'Direito').replace(/advocacia/gi, 'Advocacia'))
}

export function normalizeLegalLead(record: UnknownRecord, index = 0): LegalLead {
  const name = text(record.title)
  const location = asRecord(record.location)
  const rating = number(record.totalScore)
  const reviewsCount = number(record.reviewsCount)
  const permanentlyClosed = record.permanentlyClosed === true
  const temporarilyClosed = record.temporarilyClosed === true
  const warnings: string[] = []
  if (!text(record.phone) && !text(record.phoneUnformatted)) warnings.push('Telefone não encontrado.')
  if (!text(record.address)) warnings.push('Endereço não encontrado.')
  if (permanentlyClosed) warnings.push('O Google indica que o estabelecimento está permanentemente fechado.')
  if (temporarilyClosed) warnings.push('O Google indica fechamento temporário.')
  if (rating !== undefined || reviewsCount !== undefined) warnings.push('Reputação importada: confirme antes de publicar.')
  warnings.push('Categorias do Google são indícios e não comprovam especialização profissional.')
  return {
    id: text(record.placeId) || text(record.cid) || `lead-${index + 1}`,
    name: sourced(name || 'Nome não informado', !name),
    category: sourced(text(record.categoryName), !text(record.categoryName)),
    apparentAreas: sourced(normalizeAreas(record), normalizeAreas(record).length === 0),
    phone: sourced(text(record.phone) || text(record.phoneUnformatted), !text(record.phone) && !text(record.phoneUnformatted)),
    website: sourced(text(record.website), !text(record.website)),
    address: sourced(text(record.address), !text(record.address)),
    neighborhood: sourced(text(record.neighborhood), !text(record.neighborhood)),
    city: sourced(text(record.city), !text(record.city)),
    coordinates: location && number(location.lat) !== undefined && number(location.lng) !== undefined ? { lat: number(location.lat)!, lng: number(location.lng)! } : undefined,
    openingHours: sourced(normalizeHours(record.openingHours), !Array.isArray(record.openingHours)),
    googleUrl: sourced(text(record.url), !text(record.url)),
    imageUrl: sourced(text(record.imageUrl) || strings(record.imageUrls)[0] || '', !text(record.imageUrl) && strings(record.imageUrls).length === 0),
    reputation: {
      rating: rating === undefined ? undefined : sourced(rating, false),
      reviewsCount: reviewsCount === undefined ? undefined : sourced(reviewsCount, false),
      publish: false,
    },
    warnings,
    raw: record,
  }
}

export function importGooglePlacesJson(raw: string): ImportResult {
  try {
    const parsed: unknown = JSON.parse(raw)
    const entries = Array.isArray(parsed) ? parsed : [parsed]
    const records = entries.map(asRecord).filter((item): item is UnknownRecord => item !== null)
    if (!records.length) return { leads: [], ignored: 0, errors: ['O JSON não contém registros válidos.'] }
    const legal = records.filter(isLegalPlace)
    return {
      leads: legal.map(normalizeLegalLead),
      ignored: records.length - legal.length,
      errors: legal.length ? [] : ['Nenhum registro relacionado à advocacia foi identificado.'],
    }
  } catch {
    return { leads: [], ignored: 0, errors: ['Não foi possível interpretar o arquivo JSON.'] }
  }
}
