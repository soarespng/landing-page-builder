export type DataStatus = 'imported' | 'confirmed' | 'inferred' | 'missing'

export type SourcedValue<T> = {
  value: T
  status: DataStatus
  source: 'google-places' | 'user' | 'editorial'
}

export type OpeningHour = { day: string; hours: string }

export type LegalLead = {
  id: string
  name: SourcedValue<string>
  category: SourcedValue<string>
  apparentAreas: SourcedValue<string[]>
  phone: SourcedValue<string>
  website: SourcedValue<string>
  address: SourcedValue<string>
  neighborhood: SourcedValue<string>
  city: SourcedValue<string>
  coordinates?: { lat: number; lng: number }
  openingHours: SourcedValue<OpeningHour[]>
  googleUrl: SourcedValue<string>
  imageUrl: SourcedValue<string>
  reputation: {
    rating?: SourcedValue<number>
    reviewsCount?: SourcedValue<number>
    publish: boolean
  }
  warnings: string[]
  raw: Record<string, unknown>
}

export type ArtDirection = 'editorial' | 'human' | 'precision'
export type HeroVariant = 'split' | 'documentary' | 'graphic'
export type NavigationVariant = 'standard' | 'minimal' | 'utility'
export type PracticeVariant = 'grid' | 'index' | 'featured'
export type ProcessVariant = 'steps' | 'timeline' | 'compact'
export type ContactVariant = 'card' | 'split' | 'direct'
export type FooterVariant = 'minimal' | 'institutional' | 'social'

export type SiteComposition = {
  navigation: NavigationVariant
  hero: HeroVariant
  practice: PracticeVariant
  process: ProcessVariant
  contact: ContactVariant
  footer: FooterVariant
}

export type SiteContent = {
  headline: string
  introduction: string
  primaryCta: string
  context: { title: string; paragraphs: string[] }
  practiceAreas: Array<{ title: string; description: string }>
  process: Array<{ title: string; description: string }>
  documents: string[]
  guidance: Array<{ title: string; description: string }>
  faq: Array<{ question: string; answer: string }>
  contact: { eyebrow: string; title: string; description: string }
  editorial: {
    level: 'area-specific' | 'legal-general' | 'neutral-pending'
    area: string
    sources: Record<string, 'maps' | 'editorial-area' | 'editorial-general' | 'user' | 'pending'>
    pending: string[]
    copyFamily?: 'direct'|'problem'|'positioning'|'editorial'|'informative'|'authority'|'conversational'
    evidence?: { reputation:'hidden'|'badge'|'section';showReviewCount:boolean;showYears:boolean;showSpecialties:boolean }
  }
}

export type SiteProject = {
  lead: LegalLead
  direction: ArtDirection
  composition: SiteComposition
  content: SiteContent
}
