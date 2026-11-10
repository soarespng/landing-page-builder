import { contentFor, demoLead } from '../data/defaults.ts'
import { createBuilderDocument } from '../types/builder.ts'
import { applyCreativePackage, type CreativePackage } from './creative-package.ts'
import { preparePuckData } from './runtime.tsx'
import { renderPuckMarkup } from '../lib/static-export.ts'

function assert(value: unknown, message: string): asserts value { if (!value) throw new Error(message) }
const payload = {lead: demoLead, content: contentFor(demoLead), document: createBuilderDocument('leticia')}
const baseline = await preparePuckData(payload)
const before = JSON.stringify(baseline)
const hero = baseline.content.find(item => item.type === 'hero.split-media')!
const packageData: CreativePackage = {
  version: 1, businessId: demoLead.id,
  artDirection: {concept: 'Teste de composição editorial específica', notes: 'Artefato de teste, sem declaração de execução de skills.'},
  provenance: [], root: {primary: '#123456', imagery: 'typographic'},
  sections: [
    {type: 'faq.wide-accordion', id: 'faq-criativa', props: {items: [{question: 'Como organizar a conversa?', answer: 'Reúna suas dúvidas e documentos.'}]}},
    {type: 'hero.split-media', id: hero.props.id, props: {headline: 'Uma headline própria do pacote', introduction: 'Introdução aprovada no artefato.', image: '/assets/ilustracao-propria.webp'}},
  ],
}
const applied = applyCreativePackage(payload, packageData, baseline)
assert(applied.content.length === 2 && applied.content[0].props.id === 'faq-criativa', 'ordem e seleção precisam vir do pacote')
assert(applied.root.props?.primary === '#123456', 'tokens do pacote devem prevalecer')
const appliedHero = applied.content.find(item => item.type === 'hero.split-media')!
assert(appliedHero.props.headline === packageData.sections[1].props.headline, 'copy criativa deve prevalecer sobre defaults')
assert(appliedHero.props.identity?.name === hero.props.identity?.name, 'defaults factuais resolvidos precisam ser preservados')
assert(JSON.stringify(baseline) === before, 'importação não pode alterar baseline')
const html = await renderPuckMarkup(payload, applied)
assert(html.includes('Uma headline própria do pacote') && html.includes('Como organizar a conversa?'), 'resultado precisa renderizar no Puck real')
assert(html.includes('/assets/ilustracao-propria.webp'), 'asset local deve chegar ao renderer')

function rejected(change: (copy: any) => void, expected: RegExp) {
  const copy = JSON.parse(JSON.stringify(packageData))
  change(copy)
  try { applyCreativePackage(payload, copy, baseline) } catch (error) {
    assert(error instanceof Error && expected.test(error.message), `erro inesperado: ${String(error)}`)
    return
  }
  throw new Error(`pacote inválido não rejeitado: ${expected}`)
}
rejected(value => value.businessId = 'outro-cliente', /businessId/)
rejected(value => value.version = 2, /versão/)
rejected(value => value.sections[0].type = 'componente.inexistente', /componente desconhecido/)
rejected(value => value.sections[0].id = value.sections[1].id, /duplicado/)
rejected(value => value.sections[0].props.id = 'outro-id', /diverge/)
rejected(value => value.sections[0].props.items = {}, /lista/)
rejected(value => value.sections[0].props.items = [{question: 'Incompleta'}], /answer.*obrigatório/)
rejected(value => value.sections[1].props.image = 'https://streetviewpixels-pa.googleapis.com/x.jpg', /imagem própria/)
rejected(value => value.sections[1].props.image = 'https://example.com/remote.jpg', /imagem própria/)
rejected(value => value.sections[1].props.image = '//googleusercontent.com/x.jpg', /imagem própria/)
rejected(value => value.sections[1].props.image = 'blob:http://localhost/example', /endereço não permitido/)
rejected(value => value.sections[1].props.image = 'file:///C:/x.png', /endereço não permitido/)
rejected(value => value.sections[1].props.image = '../outside.png', /imagem própria/)
rejected(value => value.sections[1].props.image = 'data:image/svg+xml,<svg/>', /imagem própria/)
rejected(value => value.sections[1].props.unknown = 'não permitido', /desconhecida/)
rejected(value => value.root.identity = 'warm-burgundy', /variante selecionada/)
rejected(value => value.root.geometry = 'inexistente', /opção desconhecida/)
rejected(value => value.provenance = [{skill: 'copywriting', status: 'executed'}], /origem/)
rejected(value => value.sections[1].props.identity = {whatsappHref: 'javascript:alert(1)'}, /endereço não permitido/)
rejected(value => value.sections[1].props.identity = {mapEmbed: 'https://example.com/map'}, /Google Maps válida/)
const embedded = JSON.parse(JSON.stringify(packageData))
embedded.sections[1].props.image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg=='
assert(applyCreativePackage(payload, embedded, baseline).content.length === 2, 'raster embutido deve ser aceito')
const withMap = JSON.parse(JSON.stringify(packageData))
withMap.sections[1].props.identity = {mapEmbed: 'https://www.google.com/maps?output=embed&q=Rua+Exemplo'}
assert(applyCreativePackage(payload, withMap, baseline).content.length === 2, 'Google Maps embed válido é permitido')
appliedHero.props.identity!.name = 'Mutação local'
assert(hero.props.identity?.name !== 'Mutação local', 'objetos aninhados precisam ser independentes')
console.log('creative-package: PASS')
