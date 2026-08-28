export type JonatasLink = { href: string; label: string }
export type JonatasService = { title: string; description: string; icon: 'search' | 'document' | 'message' }
export type JonatasSituation = { id: string; label: string; eyebrow: string; title: string; copy: string; items: string[] }
export type JonatasStep = { title: string; description: string }

export type JonatasIdentity = {
  name: string
  role: string
  initials: string
  city: string
  whatsappHref: string
  mapsHref: string
  mapEmbed: string
  reviewHref: string
  addressLines: string[]
  hours: string
}
