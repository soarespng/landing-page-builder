import {preparePilot, selectClient, finalizePilot, comparePilots} from './workflow'
import type {CreativePackage} from '../puck/creative-package'
function assert(value: unknown, message: string): asserts value {if (!value) throw new Error(message)}
const source = {title: 'Escritório de teste', placeId: 'pilot-test', categoryName: 'Advogado', address: 'Rua de teste, 10', phone: '+5511999999999', imageUrl: 'https://googleusercontent.com/raw.jpg'}
const prepared = preparePilot(source)
assert(prepared.briefing.businessId === 'pilot-test', 'briefing deve identificar o cliente')
assert(prepared.request.includes('não executa skills'), 'pedido deve distinguir preparação de execução')
assert(selectClient([source, {...source, placeId: 'other'}], 'pilot-test') === source, 'seleção explícita deve funcionar')
let ambiguous = false
try {selectClient([source, source])} catch {ambiguous = true}
assert(ambiguous, 'base ambígua deve ser rejeitada')
const pkg: CreativePackage = {version: 1, businessId: 'pilot-test', artDirection: {concept: 'Direção de teste'}, provenance: [{skill: 'test', status: 'executed', artifact: 'copy.md'}], sections: [
  {type: 'hero.split-media', id: 'hero-test', props: {headline: 'Texto específico', image: '/images/own.png'}},
  {type: 'location.structured-map', id: 'map-test', props: {}},
]}
async function rejects(change: Partial<Parameters<typeof finalizePilot>[3]>, expected: RegExp) {
  try {await finalizePilot(source, 'leticia', pkg, {asset: () => true, artifact: () => true, ...change})} catch (error) {assert(expected.test(String(error)), String(error)); return}
  throw new Error('Esperava rejeição')
}
await rejects({asset: () => false}, /Imagem local ausente/)
await rejects({artifact: () => false}, /Artefato de origem ausente/)
const final = await finalizePilot(source, 'leticia', pkg, {asset: () => true, artifact: () => true})
assert((final.puckData?.content[0].props as Record<string, unknown>).headline === 'Texto específico', 'copy deve chegar ao payload')
assert(final.lead.raw.imageUrl === source.imageUrl, 'fatos brutos devem permanecer íntegros')
assert(!JSON.stringify(final.puckData).includes(source.imageUrl), 'foto extraída não deve chegar à apresentação')
const colorVariant = structuredClone(final)
colorVariant.puckData!.root.props = {...colorVariant.puckData!.root.props!, primary: '#ff0000'}
assert(comparePilots(final, colorVariant).structuralSignal === 'high-similarity', 'troca de cor deve manter sinal de alta semelhança')
const layoutVariant = structuredClone(final)
layoutVariant.puckData!.content[0].type = 'hero.split-portrait'
layoutVariant.puckData!.content.reverse()
const comparison = comparePilots(final, layoutVariant)
assert(comparison.structuralSignal === 'different-components' && !comparison.sameOrder && !comparison.sameHero, 'hero e ordem diferentes devem ser identificados')
assert(comparison.visualApproval === 'pending-human-review', 'diferenças de código não aprovam diversidade visual')
console.log('pilot workflow: passed')
