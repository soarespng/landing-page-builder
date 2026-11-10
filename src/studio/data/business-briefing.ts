import type { BusinessLinkKind, NormalizedBusiness } from './business-schema.ts'
import { asRecord, cleanText, safeUrl } from './safe-values.ts'

const matchesHost = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`)
const socialHosts = {
  instagram: ['instagram.com'], facebook: ['facebook.com', 'fb.com'], linkedin: ['linkedin.com'],
  youtube: ['youtube.com', 'youtu.be'], tiktok: ['tiktok.com'], twitter: ['twitter.com', 'x.com'],
} as const

export function classifyBusinessLink(value: unknown): {kind: BusinessLinkKind; url?: string; social?: keyof typeof socialHosts} {
  if (!cleanText(value)) return {kind: 'missing'}
  const url = safeUrl(value)
  if (!url) return {kind: 'invalid'}
  const host = new URL(url).hostname.toLowerCase()
  if (['wa.me', 'whatsapp.com'].some(domain => matchesHost(host, domain))) return {kind: 'whatsapp', url}
  for (const [social, hosts] of Object.entries(socialHosts)) {
    if (hosts.some(domain => matchesHost(host, domain))) return {kind: 'social', url, social: social as keyof typeof socialHosts}
  }
  if (['linktr.ee', 'bio.site', 'beacons.ai', 'lnk.bio', 'taplink.cc'].some(domain => matchesHost(host, domain))) return {kind: 'aggregator', url}
  return {kind: 'website', url}
}

/** A map listing often appends SEO phrases after a pipe. Keep the original in raw. */
export function suggestBusinessName(title: unknown): string {
  const name = cleanText(title) || ''
  return name.split('|')[0].trim() || name
}

/** A phone number alone is not evidence that a WhatsApp account exists. */
export function explicitWhatsappUrl(value: unknown): string | undefined {
  const link = classifyBusinessLink(value)
  if (link.kind !== 'whatsapp' || !link.url) return undefined
  const url = new URL(link.url)
  if (url.username || url.password || (url.port && url.port !== '443')) return undefined
  const host = url.hostname.toLowerCase()
  if (host === 'wa.me' || host === 'www.wa.me') {
    if (/^\/\d{10,15}\/?$/.test(url.pathname) || /^\/message\/[A-Za-z0-9]+\/?$/.test(url.pathname)) return link.url
  }
  if (['api.whatsapp.com', 'web.whatsapp.com', 'whatsapp.com', 'www.whatsapp.com'].includes(host)
    && url.pathname.replace(/\/$/, '') === '/send' && /^\d{10,15}$/.test(url.searchParams.get('phone') || '')) return link.url
  return undefined
}

export type BriefingSignal = {text: string; source: string; confidence: number; status: 'signal'}
export type BusinessBriefing = {
  businessId: string
  name: {suggested: string; original: string; source: 'title'; needsConfirmation: boolean}
  serviceSignals: BriefingSignal[]
  contact: NormalizedBusiness['contact']
  location: NormalizedBusiness['location']
  hours: NormalizedBusiness['hours']
  reviews: NonNullable<NormalizedBusiness['reputation']>['reviews']
  reviewCount?: number
  identity?: NormalizedBusiness['identity']
  social?: NormalizedBusiness['social']
  additionalInfo?: NormalizedBusiness['additionalInfo']
  updates?: NormalizedBusiness['updates']
  contactSources?: NonNullable<NormalizedBusiness['metadata']['contactSources']>
  contextPolicy?: {availability: 'supplied-record';verification: 'unverified';publication: 'requires-confirmation';sourcePaths: Record<string,string>}
  collectedAt?: string
  pending: string[]
  mediaPolicy: 'own-assets-only'
}

/** Evidence for the creative stage, not generated copy or confirmed service promises. */
export function buildBusinessBriefing(business: NormalizedBusiness): BusinessBriefing {
  const raw = business.raw
  const rawCategories: unknown[] = Array.isArray(raw.categories) ? raw.categories : []
  const serviceSignals: BriefingSignal[] = business.identity.categories.map(text => ({
    text, source: text === cleanText(raw.categoryName) ? 'categoryName' : `categories[${rawCategories.findIndex(value => cleanText(value) === text)}]`, confidence: text === cleanText(raw.categoryName) ? 0.75 : 0.65, status: 'signal',
  }))
  if (cleanText(raw.description)) serviceSignals.push({text: raw.description!, source: 'description', confidence: 0.85, status: 'signal'})
  if (Array.isArray(raw.ownerUpdates)) raw.ownerUpdates.forEach((item, index) => {
    const text = cleanText(asRecord(item)?.text)
    if (text) serviceSignals.push({text, source: `ownerUpdates[${index}].text`, confidence: 0.65, status: 'signal'})
  })
  if (Array.isArray(raw.instagramProfiles)) raw.instagramProfiles.forEach((item, index) => {
    const text = cleanText(asRecord(item)?.description)
    if (text) serviceSignals.push({text, source: `instagramProfiles[${index}].description`, confidence: 0.75, status: 'signal'})
  })
  const original = cleanText(raw.title) || ''
  const pending = ['Confirmar os serviços efetivamente prestados; categorias e publicações são indícios.', 'Confirmar identificação profissional e dados de contato antes da publicação.']
  if (original !== business.identity.name) pending.push('Confirmar o nome de apresentação sugerido a partir do título do Maps.')
  if (!business.contact.whatsapp) pending.push('WhatsApp não confirmado na fonte; usar outro canal factual ou solicitar contato, sem derivar URL do telefone.')
  if (!business.location?.address) pending.push('Confirmar endereço ou abrangência do atendimento.')
  if (!serviceSignals.length) pending.push('Informar área de atuação e serviços para orientar a copy.')
  const contactSources = business.metadata.contactSources
  for (const field of ['whatsapp', 'email'] as const) if ((contactSources?.[field].length || 0) > 1) pending.push(`Confirmar ${field}: existem valores divergentes nas fontes; a precedência seleciona um contato, não comprova qual está vigente.`)
  return {businessId: business.id, name: {suggested: business.identity.name, original, source: 'title', needsConfirmation: original !== business.identity.name}, serviceSignals,
    contact: business.contact, location: business.location, hours: business.hours, reviews: business.reputation?.reviews || [], reviewCount: business.reputation?.reviewsCount,
    identity: business.identity, social: business.social, additionalInfo: business.additionalInfo, updates: business.updates, contactSources,
    contextPolicy: {availability: 'supplied-record', verification: 'unverified', publication: 'requires-confirmation', sourcePaths: {identity: 'title/subTitle/description/categoryName/categories', social: 'instagrams/instagramProfiles/facebooks/facebookProfiles/linkedIns/youtubes/tiktoks/twitters/website', additionalInfo: 'additionalInfo', updates: 'ownerUpdates', location: 'address/street/neighborhood/city/state/postalCode/countryCode/locatedIn/floor/location/url', hours: 'openingHours/additionalOpeningHours', reviews: 'reviews'}},
    collectedAt: cleanText(raw.scrapedAt), pending, mediaPolicy: 'own-assets-only'}
}
