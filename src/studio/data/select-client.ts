import {normalizeBusiness} from './normalize-business.ts'

export function selectClient(input: unknown, businessId?: string): Record<string, unknown> {
  const records = (Array.isArray(input) ? input : [input]).filter((item): item is Record<string, unknown> => !!item && typeof item === 'object' && !Array.isArray(item))
  const selected = businessId ? records.filter(item => normalizeBusiness(item).id === businessId) : records
  if (selected.length !== 1) throw new Error('Selecione exatamente um cliente com --business-id; a rotina nunca escolhe o primeiro de uma base.')
  if (typeof selected[0].title !== 'string' || !selected[0].title.trim()) throw new Error('Cliente sem title válido.')
  return selected[0]
}

