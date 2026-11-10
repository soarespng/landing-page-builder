import type { NormalizedBusiness } from '../studio/data/business-schema'
import { resolvePrimaryCta } from '../studio/data/business-selectors'

// Keep source material in business.raw, never in presentation image slots.
function importedMediaUrls(raw: unknown, result = new Set<string>(), media = false): Set<string> {
 if (typeof raw === 'string') { if (media) result.add(raw); return result }
 if (Array.isArray(raw)) { raw.forEach(item => importedMediaUrls(item, result, media)); return result }
 if (raw && typeof raw === 'object') for (const [key, value] of Object.entries(raw)) {
  importedMediaUrls(value, result, media || /image|photo|picture|avatar/i.test(key))
 }
 return result
}

export function applyPresentationPolicy<T>(data: T, business: NormalizedBusiness): T {
 const imported = importedMediaUrls(business.raw)
 const action = resolvePrimaryCta(business)
 const blocked = (value: string) => {
  if (imported.has(value)) return true
  try { return /(^|\.)(googleusercontent\.com|ggpht\.com|streetviewpixels-pa\.googleapis\.com)$/.test(new URL(value).hostname) }
  catch { return false }
 }
 const visit = (value: unknown, key = ''): unknown => {
  if (typeof value === 'string') {
   if (/image|photo|picture|avatar/i.test(key) && blocked(value)) return undefined
   if (key === 'whatsappHref' && /https?:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)/i.test(value)) return action?.href || ''
   if (key === 'cta' && /whatsapp/i.test(value) && action?.kind !== 'whatsapp') return action?.label || 'Entrar em contato'
   return value
  }
  if (Array.isArray(value)) return value.map(item => visit(item, key)).filter(item => item !== undefined)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([childKey, child]) => [childKey, visit(child, childKey)]))
  return value
 }
 return visit(data) as T
}
