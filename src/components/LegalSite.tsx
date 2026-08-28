import { ArrowRight, Check, Clock3, FileText, Instagram, Linkedin, MapPin, Menu, Phone, Scale, ShieldCheck, X } from 'lucide-react'
import { useState } from 'react'
import type { SiteProject } from '../types/project'

export function LegalSite({ project }: { project: SiteProject }) {
  const { lead, content, composition } = project
  const [menuOpen, setMenuOpen] = useState(false)
  const phoneHref = `tel:${lead.phone.value.replace(/\D/g, '')}`
  const navLinks = <><a href="#atuacao">Atuação</a><a href="#como-funciona">Como funciona</a><a href="#duvidas">Dúvidas</a><a href="#contato">Contato</a></>

  return <article className="legal-site" data-direction={project.direction} data-hero={composition.hero} data-practice={composition.practice} data-process={composition.process} data-contact={composition.contact} data-footer={composition.footer}>
    <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
    {composition.navigation === 'utility' && <div className="utility-bar"><span>{lead.city.value || 'Atendimento a confirmar'}</span><a href={phoneHref}><Phone size={13} /> {lead.phone.value}</a></div>}
    <header className={`site-nav site-nav--${composition.navigation}`}>
      <a className="site-brand" href="#inicio" aria-label={`${lead.name.value}, início`}><Scale size={22} /><span>{lead.name.value}</span></a>
      <nav aria-label="Navegação principal">{navLinks}</nav>
      {composition.navigation !== 'minimal' && <a className="nav-cta" href={phoneHref}>Falar agora</a>}
      <button className="menu-button" type="button" aria-expanded={menuOpen} aria-controls="mobile-nav" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}<span className="sr-only">Abrir menu</span></button>
      {menuOpen && <nav id="mobile-nav" className="mobile-nav" aria-label="Navegação mobile" onClick={() => setMenuOpen(false)}>{navLinks}</nav>}
    </header>
    <main id="conteudo">
      <section className="site-hero" id="inicio">
        <div className="hero-copy"><p className="site-eyebrow">Orientação jurídica · {lead.city.value || 'atendimento a confirmar'}</p><h1>{content.headline}</h1><p>{content.introduction}</p><div className="hero-actions"><a className="button-primary" href="#contato">{content.primaryCta}<ArrowRight size={17} /></a><a className="button-text" href="#atuacao">Conhecer a atuação</a></div></div>
        <div className="hero-media" aria-label="Composição visual do escritório">
          {lead.imageUrl.value && composition.hero !== 'graphic' ? <img src={lead.imageUrl.value} alt={`Ambiente de ${lead.name.value}`} /> : <div className="graphic-mark" aria-hidden="true"><span>§</span><i /><i /><i /></div>}
          {composition.hero !== 'graphic' && <div className="hero-proof"><ShieldCheck size={20} /><div><strong>Informação antes da decisão</strong><span>Conteúdo geral, atendimento individual.</span></div></div>}
        </div>
        <div className="hero-topics">{content.practiceAreas.slice(0, 3).map((area, index) => <span key={area.title}><b>0{index + 1}</b>{area.title}</span>)}</div>
      </section>

      <section className="topic-intro section-shell"><div><p className="section-index">01 — Contexto</p><h2>Compreender o problema é parte do caminho.</h2></div><div><p>Uma questão jurídica raramente começa no processo. Ela pode surgir em uma conversa, contrato, notificação, mudança familiar ou decisão patrimonial.</p><p>Organizar os fatos ajuda a identificar riscos, documentos relevantes e alternativas possíveis.</p></div></section>

      <section className="practice-section section-shell" id="atuacao"><header><p className="section-index">02 — Temas jurídicos</p><h2>Informação clara para situações concretas.</h2><p>As categorias importadas são um ponto de partida e precisam ser confirmadas pelo profissional.</p></header><div className="practice-grid">{content.practiceAreas.map((area, index) => <article key={area.title}><span>0{index + 1}</span><Scale size={22} /><div><h3>{area.title}</h3><p>{area.description}</p></div><a href="#contato">Conversar sobre o tema <ArrowRight size={15} /></a></article>)}</div></section>

      <section className="process-section" id="como-funciona"><div className="section-shell"><header><p className="section-index">03 — Como funciona</p><h2>Da primeira dúvida ao próximo passo.</h2></header><ol>{content.process.map((step, index) => <li key={step.title}><span>{String(index + 1).padStart(2, '0')}</span><div><h3>{step.title}</h3><p>{step.description}</p></div></li>)}</ol></div></section>

      <section className="documents-section section-shell"><div><p className="section-index">04 — Preparação</p><h2>O que pode ajudar na conversa inicial.</h2><p>Não é necessário ter tudo em mãos. Esta lista ajuda apenas na organização prévia.</p></div><ul>{content.documents.map((document) => <li key={document}><FileText size={20} /><span>{document}</span><Check size={17} /></li>)}</ul></section>

      <section className="faq-section section-shell" id="duvidas"><header><p className="section-index">05 — Dúvidas frequentes</p><h2>Comece com mais clareza.</h2></header><div>{content.faq.map((item) => <details key={item.question}><summary>{item.question}<span>+</span></summary><p>{item.answer}</p></details>)}</div></section>

      <section className="contact-section" id="contato"><div className="section-shell"><div className="contact-copy"><p className="section-index">06 — Contato</p><h2>Conte o contexto. O próximo passo começa pela escuta.</h2><p>Não envie documentos sensíveis no primeiro contato. Eles devem ser compartilhados apenas por canal adequado.</p></div>{composition.contact === 'split' ? <form className="contact-form" onSubmit={(event) => event.preventDefault()}><label>Nome<input name="name" autoComplete="name" /></label><label>Assunto<select name="subject" defaultValue=""><option value="" disabled>Selecione uma área</option>{content.practiceAreas.map((area) => <option key={area.title}>{area.title}</option>)}</select></label><label>Como prefere retorno?<select name="channel"><option>WhatsApp</option><option>Telefone</option><option>E-mail</option></select></label><button className="button-primary" type="submit">Solicitar contato <ArrowRight size={17} /></button><small>O envio não constitui contratação ou consulta jurídica.</small></form> : <div className="contact-card"><strong>{lead.name.value}</strong>{lead.phone.value && <a href={phoneHref}><Phone size={18} />{lead.phone.value}</a>}{lead.address.value && <p><MapPin size={18} />{lead.address.value}</p>}{lead.openingHours.value[0] && <p><Clock3 size={18} />{lead.openingHours.value[0].day}: {lead.openingHours.value[0].hours}</p>}<a className="button-primary" href={phoneHref}>Iniciar contato <ArrowRight size={17} /></a></div>}</div></section>
    </main>

    {composition.footer === 'minimal' ? <footer className="site-footer footer-minimal"><a className="site-brand" href="#inicio"><Scale size={20} /><span>{lead.name.value}</span></a><p>Conteúdo informativo. © {new Date().getFullYear()}</p><a href="#inicio">Voltar ao topo ↑</a></footer> : <footer className="site-footer"><div><a className="site-brand" href="#inicio"><Scale size={22} /><span>{lead.name.value}</span></a><p>Conteúdo informativo. A análise jurídica depende das circunstâncias de cada caso.</p>{composition.footer === 'social' && <div className="social-links"><a href="#contato" aria-label="LinkedIn"><Linkedin size={17} /></a><a href="#contato" aria-label="Instagram"><Instagram size={17} /></a></div>}</div><nav><strong>Navegação</strong>{navLinks}</nav><div><strong>Contato</strong><a href={phoneHref}>{lead.phone.value || 'A confirmar'}</a><span>{lead.city.value || 'Localização a confirmar'}</span></div></footer>}
  </article>
}
