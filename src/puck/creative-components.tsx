import type { ComponentConfig, Config } from '@puckeditor/core'
import { EditorialOffsetHero, PanoramaBandHero, TypographicRailHero, EditorialRows, NarrativeColumns, type CreativeHeroProps, type CreativeContentProps } from '../components/library/creative-layouts'

export type CreativeComponents = {
  'hero.editorial-offset': CreativeHeroProps
  'hero.panorama-band': CreativeHeroProps
  'hero.typographic-rail': CreativeHeroProps
  'content.editorial-rows': CreativeContentProps
  'content.narrative-columns': CreativeContentProps
}

const heroFields: ComponentConfig<CreativeHeroProps>['fields'] = {
  sectionId: { type: 'text', label: 'Âncora da seção' },
  headline: { type: 'textarea', label: 'Título' },
  introduction: { type: 'textarea', label: 'Introdução' },
  context: { type: 'textarea', label: 'Contexto complementar' },
  image: { type: 'text', label: 'Arquivo de imagem própria' },
  imageAlt: { type: 'text', label: 'Descrição acessível da imagem' },
  imageCaption: { type: 'text', label: 'Legenda da imagem' },
  cta: { type: 'text', label: 'Texto do contato' },
  ctaHref: { type: 'text', label: 'Destino do contato' },
}
const heroDefaults: CreativeHeroProps = { sectionId: 'topo', headline: 'Título da abertura', introduction: '', context: '', image: '', imageAlt: '', imageCaption: 'Imagem ilustrativa.', cta: '', ctaHref: '' }
const contentFields: ComponentConfig<CreativeContentProps>['fields'] = {
  sectionId: { type: 'text', label: 'Âncora da seção' },
  heading: { type: 'textarea', label: 'Título' },
  introduction: { type: 'textarea', label: 'Introdução' },
  image: { type: 'text', label: 'Arquivo de imagem própria' },
  imageAlt: { type: 'text', label: 'Descrição acessível da imagem' },
  imageCaption: { type: 'text', label: 'Legenda da imagem' },
  items: { type: 'array', label: 'Conteúdo', getItemSummary: item => item.title || 'Novo tópico', arrayFields: { title: { type: 'text', label: 'Título' }, text: { type: 'textarea', label: 'Texto' } }, defaultItemProps: { title: '', text: '' } },
}
const contentDefaults: CreativeContentProps = { sectionId: '', heading: 'Título da seção', introduction: '', image: '', imageAlt: '', imageCaption: 'Imagem ilustrativa.', items: [] }

export const creativeComponents: Config<CreativeComponents>['components'] = {
  'hero.editorial-offset': { label: 'Abertura editorial assimétrica', fields: heroFields, defaultProps: { ...heroDefaults }, render: EditorialOffsetHero },
  'hero.panorama-band': { label: 'Abertura com faixa panorâmica', fields: heroFields, defaultProps: { ...heroDefaults }, render: PanoramaBandHero },
  'hero.typographic-rail': { label: 'Abertura tipográfica lateral', fields: heroFields, defaultProps: { ...heroDefaults }, render: TypographicRailHero },
  'content.editorial-rows': { label: 'Lista editorial aberta', fields: contentFields, defaultProps: { ...contentDefaults }, render: EditorialRows },
  'content.narrative-columns': { label: 'Colunas narrativas', fields: contentFields, defaultProps: { ...contentDefaults }, render: NarrativeColumns },
}
