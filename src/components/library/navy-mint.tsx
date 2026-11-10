import { LocationMap } from './LocationMap'
import { contactLabel, directionsHref } from './location-contact'
import { ArrowRight, ChevronDown, Clock3, Instagram, MapPin, Menu, MessageCircle, Quote, Star, X } from 'lucide-react'
import { useEffect, useState } from 'react'

export type StructuredIdentity={name:string;role:string;initials:string;city:string;whatsappHref:string;hours:string}
export type StructuredArea={title:string;description:string}
export type StructuredStep={title:string;description:string}
export type StructuredReview={name?:string;text:string;stars?:number}
export type StructuredFaqItem={question:string;answer:string}
export type StructuredLocation={address:string;neighborhood:string;city:string;hours:string;mapEmbed:string;mapsHref:string;website:string}

function StructuredBrand({identity}:{identity:StructuredIdentity}){
 return <a className="los-logo los-r1-logo" href="#inicio"><span>{identity.initials[0]||'A'}</span><div><strong>{identity.name}</strong><small>{identity.role}</small></div></a>
}

export function StructuredNavigation({identity,showReviews}:{identity:StructuredIdentity;showReviews:boolean}){
 const [open,setOpen]=useState(false)
 useEffect(()=>{if(!open)return;const previous=document.activeElement as HTMLElement|null;const overflow=document.body.style.overflow;const keydown=(event:KeyboardEvent)=>{if(event.key==='Escape')setOpen(false)};document.body.style.overflow='hidden';document.addEventListener('keydown',keydown);document.querySelector<HTMLElement>('#structured-navigation-menu button, #structured-navigation-menu a')?.focus();return()=>{document.body.style.overflow=overflow;document.removeEventListener('keydown',keydown);previous?.focus()}},[open])
 return <><header className="los-r1-nav"><StructuredBrand identity={identity}/><nav><a href="#servicos">Atuação</a><a href="#caminho">Atendimento</a>{showReviews&&<a href="#avaliacoes">Avaliações</a>}<a href="#duvidas">Dúvidas</a></nav>{identity.whatsappHref&&<a className="los-r1-nav-cta" href={identity.whatsappHref}>Conversar <ArrowRight/></a>}<button onClick={()=>setOpen(true)} className="los-menu-btn" aria-expanded={open} aria-controls="structured-navigation-menu" aria-label="Abrir menu"><Menu/></button></header><div className={`los-menu ${open?'open':''}`} id="structured-navigation-menu" aria-hidden={!open} role="dialog" aria-modal="true" aria-label="Navegação principal"><header><StructuredBrand identity={identity}/><button onClick={()=>setOpen(false)} aria-label="Fechar menu"><X/></button></header><nav><a href="#servicos" onClick={()=>setOpen(false)}>Atuação</a><a href="#caminho" onClick={()=>setOpen(false)}>Atendimento</a>{showReviews&&<a href="#avaliacoes" onClick={()=>setOpen(false)}>Avaliações</a>}<a href="#duvidas" onClick={()=>setOpen(false)}>Dúvidas</a><a href="#localizacao" onClick={()=>setOpen(false)}>Localização</a></nav>{identity.whatsappHref&&<a href={identity.whatsappHref} onClick={()=>setOpen(false)}>Iniciar conversa <ArrowRight/></a>}</div></>
}

export function StructuredSplitMediaHero({identity,image,headline,introduction,cta,rating,reviewCount}:{identity:StructuredIdentity;image?:string;headline:string;introduction:string;cta?:string;rating?:number;reviewCount?:number}){
 const metadata=[identity.role,identity.city].filter(Boolean).join(' · ')
 return <section className={`los-r1-hero${image?' has-image':' is-typographic'}`} id="inicio"><div className="los-r1-hero-copy"><p className="los-r1-meta">{metadata}</p><h1>{headline}</h1><p className="los-r1-lead">{introduction}</p><div className="los-r1-actions">{identity.whatsappHref&&cta&&<a className="los-r1-primary" href={identity.whatsappHref}>{contactLabel(identity.whatsappHref,cta)}<ArrowRight/></a>}<a href="#servicos">Ver áreas de atuação</a></div></div>{image?<figure className="los-r1-portrait"><div><img src={image} alt={identity.name}/></div><figcaption><span>Atendimento jurídico</span><strong>{identity.name}</strong></figcaption></figure>:<aside className="los-r1-graphic" aria-label="Identidade do escritório"><span>{identity.initials||'A'}</span><div><small>{identity.role}</small><strong>{identity.city||identity.name}</strong></div></aside>}<div className="los-r1-trust" aria-label="Informações principais">{rating!==undefined&&<article><strong>{rating.toFixed(1).replace('.',',')}</strong><span><Star fill="currentColor"/> Google</span></article>}{reviewCount!==undefined&&<article><strong>{reviewCount}</strong><span>avaliações públicas</span></article>}{identity.city&&<article><strong>{identity.city}</strong><span>localização</span></article>}{identity.hours&&<article><strong>{identity.hours}</strong><span>horário informado</span></article>}</div></section>
}

export function StructuredStatement(){return <section className="los-r1-context"><p>Orientação jurídica</p><h2>Antes de escolher um caminho, é preciso compreender o cenário inteiro.</h2><div><span>01</span><p>Fatos, documentos e consequências são organizados para que a conversa comece com clareza — sem exigir que você saiba o nome jurídico do problema.</p></div></section>}

export function StructuredPracticeList({identity,areas}:{identity:StructuredIdentity;areas:StructuredArea[]}){
 if(!areas.length)return null
 return <section className="los-r1-practice" id="servicos"><header><p>Áreas de atuação</p><h2>O que precisa de atenção agora?</h2><span>Selecione o assunto mais próximo da sua situação para entender o ponto de partida.</span></header><div>{areas.map((area,index)=><details key={area.title}><summary><span>{String(index+1).padStart(2,'0')}</span><strong>{area.title}</strong><ArrowRight/></summary><p>{area.description}</p>{identity.whatsappHref&&<a href={identity.whatsappHref}>Conversar sobre este assunto <ArrowRight/></a>}</details>)}</div></section>
}

export function StructuredFinalAction({identity,cta}:{identity:StructuredIdentity;cta?:string}){return identity.whatsappHref?<section className="los-r1-final"><p>Próximo passo</p><h2>Conte o que aconteceu. A conversa começa por aí.</h2><a href={identity.whatsappHref}><MessageCircle/> {contactLabel(identity.whatsappHref,cta||'Iniciar conversa')}</a><small>O contato inicial não substitui análise jurídica individual.</small></section>:null}

export function StructuredNumberedProcess({steps}:{steps:StructuredStep[]}){
 if(!steps.length)return null
 return <section className="los-r1-process" id="caminho"><header><p>Como funciona</p><h2>Um começo simples, com próximos passos claros.</h2></header><ol>{steps.slice(0,3).map((step,index)=><li key={step.title}><span>{String(index+1).padStart(2,'0')}</span><div><h3>{step.title}</h3><p>{step.description}</p></div></li>)}</ol></section>
}

export function StructuredCompactReviews({rating,count,reviews,mapsHref}:{rating:number;count:number;reviews:StructuredReview[];mapsHref:string}){
 if(!reviews.length)return null
 return <section className="los-r1-reputation" id="avaliacoes"><div className="los-r1-rating"><p>Reputação pública no Google</p><strong>{rating.toFixed(1).replace('.',',')}</strong><span>{[1,2,3,4,5].map(number=><Star key={number} fill="currentColor"/>)}</span><small>{count} avaliações publicadas</small>{mapsHref&&<a href={mapsHref} target="_blank" rel="noreferrer">Ver todas no Google <ArrowRight/></a>}</div><div className="los-r1-testimonials">{reviews.slice(0,3).map(item=><blockquote key={`${item.name}-${item.text}`}><Quote/><p>“{item.text}”</p><footer><strong>{item.name||'Avaliação publicada'}</strong><span>Google · {item.stars||5} estrelas</span></footer></blockquote>)}</div></section>
}

export function StructuredWideFaq({items,heading}:{items:StructuredFaqItem[];heading?:string}){
 if(!items.length)return null
 return <section className="los-r1-faq" id="duvidas"><header>{!heading&&<p>Perguntas frequentes</p>}<h2>{heading||'Informação para chegar à conversa com mais clareza.'}</h2></header><div>{items.map((item,index)=><details key={item.question}><summary><span>{String(index+1).padStart(2,'0')}</span>{item.question}<ChevronDown/></summary><p>{item.answer}</p></details>)}</div></section>
}

export function StructuredLocationMap({identity,location,cta}:{identity:StructuredIdentity;location:StructuredLocation;cta?:string}){
 const mapsHref=directionsHref(location.address,location.mapsHref)
 const hasLocation=Boolean(location.address||location.city)
 if(!hasLocation&&!identity.whatsappHref)return null
 return <>{hasLocation&&<section className={`los-r1-contact${location.address?'':' los-r1-contact--city'}`} id="localizacao"><div><p>{location.address?'Contato e localização':'Atendimento em'}</p><h2>{location.neighborhood||location.city}.</h2>{location.address&&<address>{location.address}</address>}{location.hours&&<span><Clock3/> {location.hours}</span>}</div><div className="los-r1-contact-actions"><LocationMap address={location.address} mapEmbed={location.mapEmbed} name={identity.name}/>{mapsHref&&<a href={mapsHref} target="_blank" rel="noreferrer"><MapPin/> Ver rotas no Google Maps</a>}{location.website&&<a href={location.website} target="_blank" rel="noreferrer">Visitar site <ArrowRight/></a>}</div></section>}<StructuredFinalAction identity={identity} cta={cta}/></>
}

export function StructuredFooter({identity,website,mapsHref}:{identity:StructuredIdentity;website:string;mapsHref:string}){
 return <footer className="los-r1-footer"><div><StructuredBrand identity={identity}/><p>Advocacia e orientação jurídica em linguagem clara.</p></div><nav><a href="#servicos">Atuação</a><a href="#caminho">Atendimento</a><a href="#duvidas">Dúvidas</a><a href="#localizacao">Localização</a></nav><div>{website&&<a href={website} target="_blank" rel="noreferrer"><Instagram/>Site</a>}{mapsHref&&<a href={mapsHref} target="_blank" rel="noreferrer"><MapPin/>Google</a>}</div><small>Conteúdo informativo. Não substitui análise jurídica individual.</small></footer>
}
