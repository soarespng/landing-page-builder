import { ArrowUpRight } from 'lucide-react'

export type CreativeHeroProps = {
  sectionId: string
  headline: string
  introduction: string
  context: string
  image: string
  imageAlt: string
  imageCaption: string
  cta: string
  ctaHref: string
}

export type CreativeContentProps = {
  sectionId: string
  heading: string
  introduction: string
  items: Array<{ title: string; text: string }>
  image: string
  imageAlt: string
  imageCaption: string
}

function EditorialImage({ image, imageAlt, imageCaption }: Pick<CreativeHeroProps, 'image' | 'imageAlt' | 'imageCaption'>) {
  if (!image) return null
  return <figure className="creative-image"><img src={image} alt={imageAlt} decoding="async" /><figcaption>{imageCaption}</figcaption></figure>
}

function Contact({ cta, ctaHref }: Pick<CreativeHeroProps, 'cta' | 'ctaHref'>) {
  return cta && ctaHref ? <a className="creative-contact" href={ctaHref}>{cta}<ArrowUpRight aria-hidden="true" size={20} /></a> : null
}

export function EditorialOffsetHero(props: CreativeHeroProps) {
  return <section id={props.sectionId || undefined} className={`creative-layout creative-offset${props.image ? '' : ' creative-no-image'}`}>
    <div className="creative-opening"><h1>{props.headline}</h1><p>{props.introduction}</p><Contact {...props} /></div>
    <EditorialImage {...props} />
    {props.context && <p className="creative-context">{props.context}</p>}
  </section>
}

export function PanoramaBandHero(props: CreativeHeroProps) {
  return <section id={props.sectionId || undefined} className="creative-layout creative-panorama">
    <header><h1>{props.headline}</h1><div><p>{props.introduction}</p><Contact {...props} /></div></header>
    <EditorialImage {...props} />
    {props.context && <p className="creative-context">{props.context}</p>}
  </section>
}

export function TypographicRailHero(props: CreativeHeroProps) {
  return <section id={props.sectionId || undefined} className={`creative-layout creative-rail${props.image ? '' : ' creative-no-image'}`}>
    <div className="creative-rail-main"><h1>{props.headline}</h1><Contact {...props} /></div>
    <aside><p>{props.introduction}</p><EditorialImage {...props} />{props.context && <p className="creative-context">{props.context}</p>}</aside>
  </section>
}

export function EditorialRows(props: CreativeContentProps) {
  if (!props.heading && !props.items.length && !props.image) return <></>
  return <section id={props.sectionId || undefined} className="creative-layout creative-rows">
    <header><h2>{props.heading}</h2>{props.introduction && <p>{props.introduction}</p>}<EditorialImage {...props} /></header>
    <div className="creative-rows-list">{props.items.map((item, index) => <article key={index}><h3>{item.title}</h3><p>{item.text}</p></article>)}</div>
  </section>
}

export function NarrativeColumns(props: CreativeContentProps) {
  if (!props.heading && !props.items.length && !props.image) return <></>
  return <section id={props.sectionId || undefined} className="creative-layout creative-narrative">
    <header><h2>{props.heading}</h2>{props.introduction && <p>{props.introduction}</p>}</header>
    <EditorialImage {...props} />
    <div className="creative-narrative-columns">{props.items.map((item, index) => <article key={index}><h3>{item.title}</h3><p>{item.text}</p></article>)}</div>
  </section>
}
