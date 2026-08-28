import type { LegalLead, SiteContent } from '../types/project'
import { editorialContentFor } from './editorial-content'

const imported = <T,>(value: T) => ({ value, status: 'imported' as const, source: 'google-places' as const })

export const demoLead: LegalLead = {
  id: 'demo-juridico',
  name: imported('Almeida & Prado Advocacia'),
  category: imported('Escritório de advocacia'),
  apparentAreas: imported(['Direito civil', 'Direito de família', 'Direito imobiliário']),
  phone: imported('(11) 4000-2040'),
  website: imported(''),
  address: imported('São Paulo, SP'),
  neighborhood: imported(''),
  city: imported('São Paulo'),
  openingHours: imported([]),
  googleUrl: imported(''),
  imageUrl: imported(''),
  reputation: { publish: false },
  warnings: ['Projeto demonstrativo: confirme todos os dados antes da publicação.'],
  raw: {},
}

export function contentFor(lead: LegalLead): SiteContent {
  return editorialContentFor(lead)
}
