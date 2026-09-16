import { ArrowRight, CalendarCheck, Check, ChevronRight, HeartHandshake, MessageCircle, ShieldCheck, Star } from 'lucide-react'
import type { EricaCase, EricaJourneyStep } from './types'

const journeyIcons={message:MessageCircle,calendar:CalendarCheck,shield:ShieldCheck,care:HeartHandshake}

export function EricaSituationNavigator({cases,activeIndex,onChange,whatsapp}:{cases:readonly EricaCase[];activeIndex:number;onChange:(index:number)=>void;whatsapp:string}){
  const active=cases[activeIndex]
  return <div className="eb-situation-layout"><div className="eb-choice-wheel">{cases.map((item,index)=><button type="button" className={activeIndex===index?'active':''} aria-pressed={activeIndex===index} onClick={()=>onChange(index)} key={item.icon}><span>{item.icon}</span>{item.question}<ChevronRight/></button>)}</div><article className="eb-answer" key={active.icon}><span>{active.icon} / {String(cases.length).padStart(2,'0')}</span><h3>{active.title}</h3><p>{active.text}</p><ul>{active.points.map(point=><li key={point}><Check/>{point}</li>)}</ul>{whatsapp&&<a href={whatsapp} target="_blank" rel="noreferrer">Quero falar sobre isso <ArrowRight size={17}/></a>}</article></div>
}

export function EricaJourneyPath({steps}:{steps:EricaJourneyStep[]}){
  return <div className="eb-path">{steps.map((step,index)=>{const Icon=journeyIcons[step.icon];return <article key={step.title}><b>{index+1}</b><Icon/><h3>{step.title}</h3><p>{step.description}</p></article>})}</div>
}

type PublicReview={name?:string;text:string;stars?:number}

export function EricaRatingDistribution({google,review,rating,count,distribution,tags=[],reviews=[]}:{google:string;review:string;rating?:number;count?:number;distribution?:Record<1|2|3|4|5,number>;tags?:string[];reviews?:PublicReview[]}){
  if(rating===undefined||count===undefined)return null
  const total=distribution?Object.values(distribution).reduce((sum,value)=>sum+value,0):0
  return <section className="eb-reviews-v2" id="avaliacoes"><header><p>Experiências publicadas no Google</p><h2>{count} avaliações publicadas.</h2><p>Nota média {rating.toFixed(1).replace('.',',')} no perfil público do Google.</p><div><a href={google} target="_blank" rel="noreferrer">Ler avaliações <ArrowRight size={15}/></a>{review&&<a href={review} target="_blank" rel="noreferrer">Registrar minha experiência</a>}</div></header><div className="eb-rating-visual"><div className="eb-rating-number"><strong>{rating.toFixed(1).replace('.',',')}</strong><span>{[1,2,3,4,5].map(n=><Star key={n} fill="currentColor"/>)}</span><small>média no Google</small></div>{reviews.length>0&&<div className="eb-review-cards">{reviews.slice(0,3).map(item=><blockquote key={`${item.name}-${item.text}`}><p>“{item.text}”</p><footer><strong>{item.name||'Avaliação publicada'}</strong><span>{item.stars||5} estrelas · Google</span></footer></blockquote>)}</div>}{distribution&&total>0&&<details className="eb-rating-details"><summary>Ver distribuição das notas</summary><div className="eb-bars">{([5,4,3,2,1] as const).map(stars=><div key={stars}><span>{stars} estrelas</span><i><b style={{width:`${distribution[stars]/total*100}%`}}/></i><strong>{distribution[stars]}</strong></div>)}</div></details>}{tags.length>0&&<p>Termos recorrentes nas avaliações: <strong>{tags.join(', ')}</strong>.</p>}</div></section>
}
