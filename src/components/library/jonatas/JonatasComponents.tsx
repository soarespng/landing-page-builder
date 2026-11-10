import { LocationMap } from '../LocationMap'
import { contactLabel, directionsHref } from '../location-contact'
import { AlertCircle, ArrowDown, ArrowRight, CalendarDays, Clock3, FileCheck2, MapPin, Menu, MessageCircle, Quote, SearchCheck, Star, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { JonatasIdentity, JonatasLink, JonatasService, JonatasSituation, JonatasStep } from './types'

export function JonatasBrand({ identity, footer = false }: { identity: JonatasIdentity; footer?: boolean }) {
  return <a className={`ja-brand${footer ? ' ja-brand--footer' : ''}`} href="#inicio" aria-label={`${identity.name} ${identity.role}, início`}><span>{identity.initials}</span><strong>{identity.name}<small>{identity.role}</small></strong></a>
}

export function JonatasNavigation({ identity, links }: { identity: JonatasIdentity; links: JonatasLink[] }) {
  const [open,setOpen]=useState(false)
  useEffect(()=>{
    if(!open)return
    const previous=document.activeElement as HTMLElement|null
    const overflow=document.body.style.overflow
    const onKeyDown=(event:KeyboardEvent)=>{if(event.key==='Escape')setOpen(false)}
    document.body.style.overflow='hidden'
    document.addEventListener('keydown',onKeyDown)
    document.querySelector<HTMLElement>('#ja-mobile-menu a')?.focus()
    return()=>{document.body.style.overflow=overflow;document.removeEventListener('keydown',onKeyDown);previous?.focus()}
  },[open])
  return <header className="ja-header"><JonatasBrand identity={identity}/><nav aria-label="Navegação principal">{links.map(link=><a href={link.href} key={link.href}>{link.label}</a>)}</nav>{identity.whatsappHref&&<a className="ja-header-cta" href={identity.whatsappHref} target="_blank" rel="noreferrer">Iniciar contato <ArrowRight size={16}/></a>}<button className="ja-menu-button" type="button" onClick={()=>setOpen(!open)} aria-expanded={open} aria-controls="ja-mobile-menu" aria-label={open?'Fechar menu':'Abrir menu'}>{open?<X/>:<Menu/>}</button>{open&&<nav className="ja-mobile-menu" id="ja-mobile-menu" aria-label="Navegação mobile"><header><JonatasBrand identity={identity}/><button type="button" onClick={()=>setOpen(false)} aria-label="Fechar menu"><X/></button></header><div>{links.map((link,index)=><a href={link.href} key={link.href} onClick={()=>setOpen(false)}><span>{String(index+1).padStart(2,'0')}</span><strong>{link.label}</strong><ArrowRight/></a>)}</div><footer>{identity.city&&<span>{identity.city}</span>}{identity.whatsappHref&&<a href={identity.whatsappHref}><MessageCircle/> Iniciar contato</a>}</footer></nav>}</header>
}

export function JonatasHero({ identity, image, headline, introduction, cta }: { identity: JonatasIdentity; image?: string; headline?:string; introduction?:string; cta?:string }) {
  return <section className={`ja-hero${image?'':' is-typographic'}`} id="inicio">{image&&<figure className="ja-hero-photo"><img src={image} alt="Imagem editorial do site"/><span aria-hidden="true"/></figure>}<div className="ja-hero-copy"><p className="ja-kicker"><span>Atendimento jurídico</span> {identity.city}</p>{headline?<h1>{headline}</h1>:<h1>Clareza para entender.<em>Critério para decidir.</em></h1>}<p className="ja-lead">{introduction||'Uma conversa jurídica deve começar com escuta, organização dos fatos e orientação responsável sobre os próximos passos.'}</p><div className="ja-actions">{identity.whatsappHref&&<a className="ja-button ja-button--primary" href={identity.whatsappHref} target="_blank" rel="noreferrer"><MessageCircle size={18}/> {contactLabel(identity.whatsappHref,cta||'Iniciar contato')}</a>}<a className="ja-text-link" href="#primeira-conversa">Entenda o atendimento <ArrowDown size={16}/></a></div></div>{identity.hours&&<aside className="ja-availability"><CalendarDays size={19}/><div><span>Atendimento</span><small>{identity.hours}</small></div></aside>}<div className="ja-hero-notes"><article><SearchCheck/><span>01</span><p>Escuta e leitura<br/>do contexto</p></article><article><FileCheck2/><span>02</span><p>Orientação clara<br/>dos próximos passos</p></article></div></section>
}

const serviceIcons = { search: SearchCheck, document: FileCheck2, message: MessageCircle }
export function JonatasServiceBand({ services }: { services: JonatasService[] }) {
  return <section className="ja-service-band" aria-label="Serviços do atendimento"><div className="ja-shell">{services.map(service=>{const Icon=serviceIcons[service.icon];return <article key={service.title}><Icon/><div><strong>{service.title}</strong><span>{service.description}</span></div></article>})}</div></section>
}

export function JonatasAbout({ identity, image }: { identity: JonatasIdentity; image?: string }) {
  return <section className={`ja-about${image?'':' ja-about--text'}`} id="sobre"><div className="ja-about-shell ja-shell">{image&&<figure><img src={image} alt={`Retrato de ${identity.name}`} loading="lazy"/></figure>}<div className="ja-about-copy"><p className="ja-section-label">01 / Sobre o atendimento</p><h2>{identity.name}.<br/><em>Contato próximo, orientação responsável.</em></h2><p>O atendimento começa pela compreensão do contexto e das informações disponíveis. A primeira conversa organiza a dúvida em pontos claros para análise.</p><blockquote>“Cada situação precisa ser compreendida antes de qualquer conclusão.”</blockquote></div></div></section>
}

export function JonatasSituationAccordion({ identity, situations }: { identity: JonatasIdentity; situations: JonatasSituation[] }) {
  return <section className="ja-cases" id="atuacao"><div className="ja-shell"><header><p className="ja-section-label">02 / Situações atendidas</p><h2>Em que momento uma orientação pode ajudar?</h2><p>Abra o assunto mais próximo da sua dúvida. A possibilidade de atuação depende da análise individual e da confirmação das áreas profissionais.</p></header><div className="ja-case-accordions">{situations.map((item,index)=><details key={item.id} open={index===0}><summary><span>0{index+1}</span><strong>{item.label}</strong><i>+</i></summary><div className="ja-accordion-content"><div><p>{item.eyebrow}</p><h3>{item.title}</h3><p>{item.copy}</p>{identity.whatsappHref&&<a href={identity.whatsappHref} target="_blank" rel="noreferrer">Conversar sobre a situação <ArrowRight size={16}/></a>}</div><ul>{item.items.map(point=><li key={point}><FileCheck2/><span>{point}</span></li>)}</ul></div></details>)}</div><p className="ja-case-note"><AlertCircle size={16}/> Exemplos para triagem; não constituem declaração de especialidade.</p></div></section>
}

export function JonatasProcess({ identity, steps }: { identity: JonatasIdentity; steps: JonatasStep[] }) {
  return <section className="ja-process" id="primeira-conversa"><div className="ja-shell"><div className="ja-process-title"><p className="ja-section-label">03 / Primeira conversa</p><h2>Você não precisa chegar com todas as respostas.</h2><p>Uma breve descrição já permite iniciar o contato. Documentos sensíveis devem ser enviados somente depois da orientação sobre o canal adequado.</p>{identity.whatsappHref&&<a className="ja-button ja-button--light" href={identity.whatsappHref} target="_blank" rel="noreferrer">Iniciar contato <CalendarDays size={18}/></a>}</div><ol>{steps.map((step,index)=><li key={step.title}><span>{index+1}</span><div><h3>{step.title}</h3><p>{step.description}</p></div></li>)}</ol></div></section>
}

export function JonatasLocation({ identity }: { identity: JonatasIdentity }) {
  if(!identity.addressLines.length&&!identity.city)return null
  const mapsHref=directionsHref(identity.addressLines.join(', '),identity.mapsHref)
  const cityOnly=!identity.addressLines.length
  return <section className={`ja-location ja-shell${cityOnly?' ja-location--city':''}`} id="localizacao"><div className="ja-location-card"><p className="ja-section-label">04 / {cityOnly?'Atendimento em':'Localização'}</p><h2>{cityOnly?`${identity.city}.`:'Informações para chegar ao atendimento.'}</h2>{identity.addressLines.length>0&&<address><MapPin/><span>{identity.addressLines.map(line=><span key={line}>{line}<br/></span>)}</span></address>}{identity.hours&&<p><Clock3/> {identity.hours}</p>}{mapsHref&&<a href={mapsHref} target="_blank" rel="noreferrer">Ver rotas no Google Maps <ArrowRight size={16}/></a>}</div>{!cityOnly&&<LocationMap address={identity.addressLines.join(', ')} mapEmbed={identity.mapEmbed} name={identity.name}/>}</section>
}

export function JonatasReviewCta({ identity }: { identity: JonatasIdentity }) { return identity.reviewHref?<section className="ja-review-cta"><div className="ja-shell"><Star/><div><p className="ja-section-label">Já foi atendido?</p><h2>Sua experiência pode ajudar outras pessoas.</h2></div><a href={identity.reviewHref} target="_blank" rel="noreferrer">Avaliar no Google <ArrowRight size={16}/></a></div></section>:null }
type PublicReview={name?:string;text:string;stars?:number}
export function JonatasReviews({rating,count,reviews,google}:{rating:number;count:number;reviews:PublicReview[];google?:string}){return reviews.length?<section className="ja-reviews" id="avaliacoes"><div className="ja-shell"><header><p className="ja-section-label">04 / Avaliações</p><p><strong>{rating.toFixed(1).replace('.',',')}</strong><span>{count} avaliações no Google</span></p></header><div>{reviews.slice(0,3).map(item=><blockquote key={`${item.name}-${item.text}`}><Quote/><p>“{item.text}”</p><footer><strong>{item.name||'Avaliação publicada'}</strong><span>{item.stars||5} estrelas · Google</span></footer></blockquote>)}{google&&<a href={google} target="_blank" rel="noreferrer">Ler avaliações no Google <ArrowRight/></a>}</div></div></section>:null}
export function JonatasFinalCta({ identity }: { identity: JonatasIdentity }) { return identity.whatsappHref?<section className="ja-final-cta"><div className="ja-shell"><p className="ja-section-label">Contato direto</p><h2>Uma dúvida importante merece <em>uma conversa cuidadosa.</em></h2><div className="ja-final-actions"><a className="ja-button ja-button--gold" href={identity.whatsappHref} target="_blank" rel="noreferrer"><MessageCircle size={18}/> Iniciar contato</a></div><small>O contato inicial não constitui contratação nem substitui análise jurídica individual.</small></div></section>:null }
export function JonatasFooter({ identity, links }: { identity: JonatasIdentity; links: JonatasLink[] }) { return <footer className="ja-footer"><div className="ja-shell"><JonatasBrand identity={identity} footer/>{(identity.whatsappHref||identity.city)&&<div><strong>Contato</strong>{identity.whatsappHref&&<a href={identity.whatsappHref} target="_blank" rel="noreferrer">Iniciar contato</a>}{identity.city&&<span>{identity.city}</span>}</div>}<div><strong>Navegação</strong>{links.slice(1).map(link=><a href={link.href} key={link.href}>{link.label}</a>)}</div><p>Conteúdo informativo.<br/>Dados profissionais adicionais aguardam confirmação.</p></div></footer> }
export function JonatasMobileContact({ identity }: { identity: JonatasIdentity }) { return identity.whatsappHref?<a className="ja-mobile-contact" href={identity.whatsappHref} target="_blank" rel="noreferrer"><MessageCircle size={19}/><span>Iniciar contato</span></a>:null }
