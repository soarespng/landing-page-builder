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
  reviews: NonNullable<NormalizedBusiness['reputation']>['reviews']
  reviewCount?: number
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
  if (!business.contact.whatsapp) pending.push('WhatsApp não identificado em link explícito; usar outro canal disponível.')
  if (!business.location?.address) pending.push('Confirmar endereço ou abrangência do atendimento.')
  if (!serviceSignals.length) pending.push('Informar área de atuação e serviços para orientar a copy.')
  return {businessId: business.id, name: {suggested: business.identity.name, original, source: 'title', needsConfirmation: original !== business.identity.name}, serviceSignals,
    contact: business.contact, location: business.location, reviews: business.reputation?.reviews || [], reviewCount: business.reputation?.reviewsCount,
    collectedAt: cleanText(raw.scrapedAt), pending, mediaPolicy: 'own-assets-only'}
}
