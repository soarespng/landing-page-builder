/** Public navigation works without API keys, iframe permission or client JavaScript. */
export function directionsHref(address: string, mapsHref = ''): string {
  if (address.trim()) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address.trim())}`
  }
  try {
    const url = new URL(mapsHref)
    return url.protocol === 'https:' && (
      (url.hostname === 'www.google.com' && url.pathname.startsWith('/maps')) ||
      url.hostname === 'maps.google.com' || url.hostname === 'maps.app.goo.gl'
    ) ? url.href : ''
  } catch {
    return ''
  }
}

/** Only Google Maps embed URLs are accepted; raw URLs are never iframe sources. */
export function mapEmbedHref(address: string, mapEmbed = ''): string {
  let query = address.trim()
  try {
    const url = new URL(mapEmbed)
    const googleHost = url.hostname === 'www.google.com' || url.hostname === 'maps.google.com'
    if (url.protocol === 'https:' && googleHost && !url.username && !url.password) {
      // Share > Embed a map is the official keyless format, supplied by the operator.
      if (url.pathname === '/maps/embed' && url.searchParams.get('pb')) {
        return `https://www.google.com/maps/embed?pb=${encodeURIComponent(url.searchParams.get('pb')!)}`
      }
      if (!query && url.pathname === '/maps' && url.searchParams.get('output') === 'embed') {
        query = url.searchParams.get('q')?.trim() || ''
      }
    }
  } catch { /* A missing or invalid legacy value falls back to the factual address. */ }
  if (!query) return ''
  const params = new URLSearchParams({ q: query, hl: 'pt-BR', z: '16', output: 'embed' })
  return `https://www.google.com/maps?${params}`
}

/** Keep authored CTA copy unless it names a channel the destination does not use. */
export function contactLabel(href: string, label = 'Iniciar contato'): string {
  if (!/whatsapp/i.test(label) || /^https:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)(\/|$)/i.test(href)) return label
  if (href.startsWith('tel:')) return 'Ligar para o escritório'
  if (href.startsWith('mailto:')) return 'Enviar e-mail'
  return 'Entrar em contato'
}
