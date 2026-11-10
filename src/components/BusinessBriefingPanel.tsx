import type { BusinessBriefing } from '../studio/data/business-briefing'

const websiteLabels = {
  website: 'Site institucional informado', social: 'Rede social informada no campo de site',
  whatsapp: 'WhatsApp informado no campo de site', aggregator: 'Agregador de links',
  missing: 'Site não informado', invalid: 'Endereço de site inválido',
}

export function BusinessBriefingPanel({ briefing }: { briefing: BusinessBriefing }) {
  return <section className="builder-briefing" aria-labelledby="business-briefing-heading">
    <h2 id="business-briefing-heading">Briefing do cliente</h2>
    <p>Fonte: base importada do Google Maps{briefing.collectedAt ? ` · coleta ${new Date(briefing.collectedAt).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}` : ''}. Confira os dados antes de publicar.</p>
    <dl>
      <div><dt>Nome de apresentação</dt><dd>{briefing.name.suggested}</dd></div>
      <div><dt>Telefone</dt><dd>{briefing.contact.phoneDisplay || 'Não informado'}</dd></div>
      <div><dt>WhatsApp</dt><dd>{briefing.contact.whatsapp ? 'Link explícito identificado na base' : 'Não confirmado na base'}</dd></div>
      <div><dt>E-mail</dt><dd>{briefing.contact.email || 'Não informado'}</dd></div>
      <div><dt>Presença digital</dt><dd>{websiteLabels[briefing.contact.websiteKind || 'missing']}{briefing.contact.sourceWebsiteUrl && <a href={briefing.contact.sourceWebsiteUrl} target="_blank" rel="noreferrer">Conferir endereço informado</a>}</dd></div>
      <div><dt>Localização</dt><dd>{briefing.location?.address || briefing.location?.city || 'Não informada'}</dd></div>
      <div><dt>Avaliações na base</dt><dd>{briefing.reviews.length} textos disponíveis{briefing.reviewCount !== undefined ? ` · ${briefing.reviewCount} avaliações no perfil na coleta` : ''}</dd></div>
    </dl>
    {briefing.name.needsConfirmation && <details><summary>Título original do Maps</summary><p>{briefing.name.original}</p><p>O nome de apresentação é uma sugestão e precisa de confirmação.</p></details>}
    <details>
      <summary>Indícios sobre serviços ({briefing.serviceSignals.length})</summary>
      <p>Categorias, publicações e bios orientam o briefing. Não comprovam especialização nem confirmam todos os serviços.</p>
      {briefing.serviceSignals.map((signal, index) => <article key={`${signal.source}-${index}`}>
        <small>Fonte: {signal.source} · indício a confirmar</small><p>{signal.text}</p>
      </article>)}
      {!briefing.serviceSignals.length && <p>A base não contém indícios suficientes. Defina a área de atuação antes de escrever a copy.</p>}
    </details>
    <details><summary>Pendências ({briefing.pending.length})</summary><ul>{briefing.pending.map(item => <li key={item}>{item}</li>)}</ul></details>
    <p className="builder-media-policy">Imagens próprias: fotos do Maps, Street View, posts e avatares ficam fora do piloto. A etapa criativa ainda precisa definir e produzir os materiais.</p>
  </section>
}
