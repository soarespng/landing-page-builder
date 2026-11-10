import { LocationMap } from './LocationMap'
import { contactLabel, directionsHref } from './location-contact'
import { ArrowRight, MapPin, Menu, MessageCircle, Sparkles, Star, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { EricaJourneyPath as WarmJourneyPath, EricaRatingDistribution as WarmRatingDistribution, EricaSituationNavigator as WarmSituationNavigator } from './erica/EricaComponents'
import type { EricaCase as WarmCase, EricaJourneyStep as WarmJourneyStep } from './erica/types'

export type { WarmCase, WarmJourneyStep }

export type WarmIdentity={name:string;role:string;initials:string;city:string;phoneDisplay:string;whatsappHref:string}
export type WarmLink={href:string;label:string}

function Brand({identity}:{identity:WarmIdentity}){
 return <a className="eb-logo" href="#topo"><span>{identity.initials}</span><div><strong>{identity.name}</strong><small>{identity.role}</small></div></a>
}

export function WarmNavigation({identity,links,showReviews=false}:{identity:WarmIdentity;links:WarmLink[];showReviews?:boolean}){
 const [open,setOpen]=useState(false)
 useEffect(()=>{if(!open)return;const previous=document.activeElement as HTMLElement|null;const overflow=document.body.style.overflow;const keydown=(event:KeyboardEvent)=>{if(event.key==='Escape')setOpen(false)};document.body.style.overflow='hidden';document.addEventListener('keydown',keydown);document.querySelector<HTMLElement>('#warm-navigation-menu button, #warm-navigation-menu a')?.focus();return()=>{document.body.style.overflow=overflow;document.removeEventListener('keydown',keydown);previous?.focus()}},[open])
 const visible=links.filter(link=>showReviews||link.href!=='#avaliacoes')
 return <><header className="eb-nav"><Brand identity={identity}/><nav>{visible.filter(link=>link.href!=='#localizacao').map(link=><a href={link.href} key={link.href}>{link.label}</a>)}</nav>{identity.whatsappHref&&<a className="eb-nav-cta" href={identity.whatsappHref}><MessageCircle/> Contato</a>}<button className="eb-menu" type="button" onClick={()=>setOpen(true)} aria-expanded={open} aria-controls="warm-navigation-menu" aria-label="Abrir menu"><Menu/></button></header>{open&&<div className="eb-menu-overlay" id="warm-navigation-menu" role="dialog" aria-modal="true"><header><Brand identity={identity}/><button type="button" onClick={()=>setOpen(false)} aria-label="Fechar menu"><X/></button></header><nav>{visible.map((link,index)=><a href={link.href} onClick={()=>setOpen(false)} key={link.href}><span>{String(index+1).padStart(2,'0')}</span><strong>{link.label}</strong><ArrowRight/></a>)}</nav><footer>{identity.city&&<p>{identity.city}</p>}{identity.phoneDisplay&&<a href={identity.whatsappHref||`tel:${identity.phoneDisplay}`}>{identity.phoneDisplay}</a>}{identity.whatsappHref&&<a className="eb-menu-contact" href={identity.whatsappHref}><MessageCircle/> Iniciar conversa</a>}</footer></div>}</>
}

export function WarmSplitPortraitHero({identity,image,imageAlt,imageMode='portrait',headline,introduction,cta,rating,reviewCount,showReviewCount=true}:{identity:WarmIdentity;image?:string;imageAlt?:string;imageMode?:'portrait'|'editorial';headline:string;introduction:string;cta?:string;rating?:number;reviewCount?:number;showReviewCount?:boolean}){
 return <section className={`eb-hero${image?'':' is-typographic'}${imageMode==='editorial'?' is-editorial-image':''}`} id="topo">{imageMode!=='editorial'&&<div className="eb-orbit eb-orbit-a"/>}<div className="eb-hero-copy">{identity.role&&<p><Sparkles/> {identity.role}</p>}<h1>{headline}</h1><p>{introduction}</p>{identity.whatsappHref&&cta&&<a href={identity.whatsappHref}>{contactLabel(identity.whatsappHref,cta)} <ArrowRight/></a>}</div>{image&&<figure><div className="eb-photo-halo"><img src={image} alt={imageAlt||'Imagem editorial ilustrativa'}/></div>{imageMode==='editorial'&&<figcaption>Imagem ilustrativa.</figcaption>}</figure>}{rating!==undefined&&<div className="eb-hero-proof"><div><Star fill="currentColor"/><strong>{rating.toFixed(1).replace('.',',')}</strong>{showReviewCount&&reviewCount!==undefined&&<span>{reviewCount} avaliações no Google</span>}</div></div>}</section>
}

export function WarmInteractiveTopics({identity,cases,heading,introduction}:{identity:WarmIdentity;cases:WarmCase[];heading?:string;introduction?:string}){
 const [active,setActive]=useState(0)
 if(!cases.length)return null
 return <section className="eb-situation" id="situacoes"><header>{!heading&&<span>Comece pela sua situação</span>}<h2>{heading||'O que está acontecendo com você?'}</h2><p>{introduction||'Selecione o tema mais próximo para compreender os pontos que normalmente precisam ser analisados.'}</p></header><WarmSituationNavigator cases={cases} activeIndex={Math.min(active,cases.length-1)} onChange={setActive} whatsapp={identity.whatsappHref}/></section>
}

export function WarmHorizontalProcess({steps,heading,introduction}:{steps:WarmJourneyStep[];heading?:string;introduction?:string}){
 if(!steps.length)return null
 return <section className="eb-journey" id="jornada"><div className="eb-journey-intro">{!heading&&<span>Do primeiro contato à orientação</span>}<h2>{heading||'Um atendimento organizado para você não ficar sem referência.'}</h2>{introduction&&<p>{introduction}</p>}</div><WarmJourneyPath steps={steps}/></section>
}

export function WarmSocialProof(props:Parameters<typeof WarmRatingDistribution>[0]){return <WarmRatingDistribution {...props}/>}

export type WarmLocationData={headline:string;address:string;city:string;hours:string;mapEmbed:string;mapsHref:string;cta?:string}
export function WarmLocation({identity,location}:{identity:WarmIdentity;location:WarmLocationData}){
 const mapsHref=directionsHref(location.address,location.mapsHref)
 if(!identity.whatsappHref&&!location.address&&!location.city)return null
 return <section className="eb-contact" id="localizacao"><div><h2>{location.headline}</h2>{identity.whatsappHref&&location.cta&&<a href={identity.whatsappHref}><MessageCircle/> {contactLabel(identity.whatsappHref,location.cta)}</a>}</div>{location.address?<div className="eb-contact-map"><LocationMap address={location.address} mapEmbed={location.mapEmbed} name={identity.name}/>{mapsHref?<a className="eb-contact-location" href={mapsHref} target="_blank" rel="noreferrer"><MapPin/><span>{location.address}<strong>Ver rotas no Google Maps <ArrowRight/></strong></span></a>:<aside><MapPin/><p>{location.address}</p></aside>}</div>:location.city?<aside className="eb-contact-city"><span>Atendimento em</span><strong>{location.city}.</strong></aside>:null}</section>
}

export function WarmCompactFooter({identity}:{identity:WarmIdentity}){
 return <footer className="eb-footer"><div><Brand identity={identity}/><p>Orientação jurídica e atendimento individual.</p></div><small>Conteúdo informativo. Cada caso exige análise própria.</small></footer>
}
