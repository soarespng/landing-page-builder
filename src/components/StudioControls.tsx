import { Check, Monitor, Smartphone, Tablet } from 'lucide-react'
import type { ArtDirection, LegalLead, SiteComposition } from '../types/project'

export type Viewport = 'mobile' | 'tablet' | 'desktop'

const directions: Array<{ id: ArtDirection; name: string; description: string }> = [
  { id: 'editorial', name: 'Editorial jurídico', description: 'Contraste tipográfico, assimetria e leitura estratégica.' },
  { id: 'human', name: 'Humano contemporâneo', description: 'Proximidade, superfícies quentes e linguagem acolhedora.' },
  { id: 'precision', name: 'Precisão institucional', description: 'Grid modular, método e clareza objetiva.' },
]

const variants = {
  navigation: [['standard', 'Padrão com CTA'], ['minimal', 'Editorial mínima'], ['utility', 'Barra de contato']] as const,
  hero: [['split', 'Split com mídia'], ['documentary', 'Documental sobreposto'], ['graphic', 'Gráfico sem fotografia']] as const,
  practice: [['grid', 'Grade modular'], ['index', 'Índice editorial'], ['featured', 'Cards em destaque']] as const,
  process: [['steps', 'Etapas numeradas'], ['timeline', 'Linha do tempo'], ['compact', 'Lista compacta']] as const,
  contact: [['card', 'Cartão direto'], ['split', 'Formulário dividido'], ['direct', 'Chamada editorial']] as const,
  footer: [['minimal', 'Minimalista'], ['institutional', 'Institucional'], ['social', 'Com redes sociais']] as const,
}

export function StudioControls(props: {
  lead: LegalLead
  direction: ArtDirection
  composition: SiteComposition
  viewport: Viewport
  onDirection: (value: ArtDirection) => void
  onComposition: (value: SiteComposition) => void
  onViewport: (value: Viewport) => void
  onLeadChange: (lead: LegalLead) => void
}) {
  const update = (field: 'name' | 'phone' | 'city', value: string) => props.onLeadChange({ ...props.lead, [field]: { ...props.lead[field], value, status: 'confirmed', source: 'user' } })
  const updateVariant = <K extends keyof SiteComposition>(field: K, value: SiteComposition[K]) => props.onComposition({ ...props.composition, [field]: value })
  return <div className="controls-stack">
    <section className="control-panel" aria-labelledby="review-title">
      <div className="panel-heading"><span className="step">02</span><div><p className="eyebrow">Confirmação</p><h2 id="review-title">Revisar dados</h2></div></div>
      <label>Nome<input value={props.lead.name.value} onChange={(event) => update('name', event.target.value)} /></label>
      <label>Telefone<input value={props.lead.phone.value} onChange={(event) => update('phone', event.target.value)} /></label>
      <label>Cidade<input value={props.lead.city.value} onChange={(event) => update('city', event.target.value)} /></label>
      <div className="review-note"><Check size={15} /> Alterações manuais ficam marcadas como confirmadas.</div>
    </section>
    <section className="control-panel" aria-labelledby="direction-title">
      <div className="panel-heading"><span className="step">03</span><div><p className="eyebrow">Personalidade</p><h2 id="direction-title">Direção artística</h2></div></div>
      <div className="choice-list">{directions.map((item) => <button type="button" className={props.direction === item.id ? 'is-active' : ''} onClick={() => props.onDirection(item.id)} key={item.id}><span>{item.name}</span><small>{item.description}</small></button>)}</div>
    </section>
    <section className="control-panel" aria-labelledby="components-title">
      <div className="panel-heading"><span className="step">04</span><div><p className="eyebrow">Composição</p><h2 id="components-title">Tipos de componente</h2></div></div>
      <p className="panel-copy">Troque cada estrutura sem perder o conteúdo importado.</p>
      {(Object.keys(variants) as Array<keyof SiteComposition>).map((field) => <label key={field}>{({ navigation: 'Navegação', hero: 'Hero', practice: 'Áreas de atuação', process: 'Processo', contact: 'Contato', footer: 'Footer' })[field]}<select value={props.composition[field]} onChange={(event) => updateVariant(field, event.target.value as never)}>{variants[field].map(([id, label]) => <option value={id} key={id}>{label}</option>)}</select></label>)}
    </section>
    <section className="viewport-control" aria-label="Viewport do preview">
      {([['mobile', Smartphone], ['tablet', Tablet], ['desktop', Monitor]] as const).map(([id, Icon]) => <button type="button" aria-label={id} aria-pressed={props.viewport === id} className={props.viewport === id ? 'is-active' : ''} onClick={() => props.onViewport(id)} key={id}><Icon size={17} /></button>)}
    </section>
  </div>
}
