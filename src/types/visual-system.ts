import type { ModelId } from '../data/component-catalog.ts'
import type { BuilderTheme, SectionDensity } from './builder.ts'
import type { ArtDirection } from './art-direction.ts'

export type VisualProfile = {
  institutional: number
  personal: number
  expressive: number
  editorial: number
  photographic: number
  density: number
}

export type VisualEvidence = {
  signal: string
  explanation: string
  impact: keyof VisualProfile
}

export type FontRole = {
  family: string
  fallback: string
  source: 'google' | 'system' | 'licensed'
  licenseConfirmed: boolean
}

export type ThemeRecipe = {
  id: string
  name: string
  archetype: 'institutional' | 'boutique' | 'contentious' | 'digital-first'
  description: string
  family: ModelId
  theme: BuilderTheme
  typography: { display: FontRole; body: FontRole }
  shape: { radius: number; lineWeight: number }
  density: SectionDensity
  imageTreatment: 'natural' | 'monochrome' | 'duotone' | 'typographic'
  artDirection: ArtDirection
}

export type DirectionRecommendation = {
  id: string
  recipe: ThemeRecipe
  profile: VisualProfile
  confidence: number
  score: number
  evidence: VisualEvidence[]
  caveats: string[]
}
