import type { Config, Slot } from '@puckeditor/core'
import { createElement, type CSSProperties } from 'react'
import { sectionWidthPercent } from './section-controls'

type Alignment = 'left' | 'center' | 'right'
type Placement = { width: number; align: Alignment; spaceAfter: number }
type Container = { widthPercent?: number; sectionId: string; columns: '1' | '2' | '3'; gap: number; padding: number; maxWidth: number; vertical: 'start' | 'center' | 'end'; surface: 'page' | 'soft' | 'primary'; content: Slot }
export type FlexibleComponents = {
  'layout.section': Container
  'layout.group': Placement & { gap: number; content: Slot }
  'element.heading': Placement & { text: string; level: 'h1' | 'h2' | 'h3'; size: number }
  'element.text': Placement & { text: string; size: number }
  'element.image': Placement & { image: string; imageAlt: string; caption: string; height: number; fit: 'cover' | 'contain'; position: 'center' | 'top' | 'bottom'; radius: number }
  'element.button': Placement & { text: string; href: string; appearance: 'filled' | 'outline'; size: number }
}

const placement = { width: 100, align: 'left' as const, spaceAfter: 0 }
const alignOptions = [{ label: 'Esquerda', value: 'left' }, { label: 'Centro', value: 'center' }, { label: 'Direita', value: 'right' }]
const placementFields = {
  width: { type: 'number' as const, label: 'Largura (%)', min: 20, max: 100 },
  align: { type: 'radio' as const, label: 'Posição e alinhamento', options: alignOptions },
  spaceAfter: { type: 'number' as const, label: 'Espaço abaixo (px)', min: 0, max: 160 },
}
const allowed = ['layout.group', 'element.heading', 'element.text', 'element.image', 'element.button']
const slot = { type: 'slot' as const, allow: allowed }
const bounded = (value: number, fallback: number, min: number, max: number) => Number.isFinite(value) ? Math.max(min, Math.min(value, max)) : fallback
const styleFor = (props: Placement): CSSProperties => ({ width: `${bounded(props.width, 100, 20, 100)}%`, textAlign: props.align, marginInlineStart: props.align === 'left' ? 0 : 'auto', marginInlineEnd: props.align === 'right' ? 0 : 'auto', marginBottom: bounded(props.spaceAfter, 0, 0, 160) })
const sizeStyle = (size: number, fallback: number) => ({ '--element-size': `${bounded(size, fallback, 12, 96)}px` } as CSSProperties)
export const safeElementHref = (href: string) => /^(https?:\/\/|mailto:|tel:|#|\/(?!\/))/i.test(href.trim()) ? href.trim() : undefined

export const flexibleComponents: Config<FlexibleComponents>['components'] = {
  'layout.section': {
    inline: true,
    label: 'Seção flexível',
    fields: {
      widthPercent: { type: 'number', label: 'Largura na linha (%; 50 = metade)', min: 10, max: 100, step: 5 },
      sectionId: { type: 'text', label: 'Âncora da seção' },
      columns: { type: 'radio', label: 'Colunas no desktop', options: ['1', '2', '3'].map(value => ({ label: value, value })) },
      maxWidth: { type: 'number', label: 'Largura máxima (px)', min: 320, max: 1600 },
      padding: { type: 'number', label: 'Respiro vertical (px)', min: 0, max: 160 },
      gap: { type: 'number', label: 'Espaço entre blocos (px)', min: 0, max: 120 },
      vertical: { type: 'select', label: 'Alinhamento vertical', options: [{ label: 'Topo', value: 'start' }, { label: 'Centro', value: 'center' }, { label: 'Base', value: 'end' }] },
      surface: { type: 'select', label: 'Fundo', options: [{ label: 'Fundo da página', value: 'page' }, { label: 'Suave', value: 'soft' }, { label: 'Cor principal', value: 'primary' }] },
      content: slot,
    },
    defaultProps: { widthPercent: 100, sectionId: '', columns: '2', gap: 32, padding: 64, maxWidth: 1200, vertical: 'center', surface: 'page', content: [] },
    render: ({ content: Content, ...props }) => <section id={props.sectionId || undefined} ref={props.puck.dragRef} className="flex-section puck-section-cell" data-surface={props.surface} style={{ '--section-span': `${sectionWidthPercent(props.widthPercent)}%`, '--section-padding': `${bounded(props.padding, 64, 0, 160)}px`, '--section-width': `${bounded(props.maxWidth, 1200, 320, 1600)}px`, '--section-columns': props.columns, '--section-gap': `${bounded(props.gap, 32, 0, 120)}px`, '--section-align': props.vertical } as CSSProperties}><Content className="flex-section-content" minEmptyHeight={160}/></section>,
  },
  'layout.group': {
    label: 'Grupo de blocos', fields: { ...placementFields, gap: { type: 'number', label: 'Espaço entre blocos (px)', min: 0, max: 120 }, content: { ...slot, allow: allowed.filter(type => type !== 'layout.group') } },
    defaultProps: { ...placement, gap: 24, content: [] },
    render: ({ content: Content, ...props }) => <div className="flex-element flex-group" style={styleFor(props)}><Content className="flex-group-content" style={{ gap: bounded(props.gap, 24, 0, 120) }} minEmptyHeight={80}/></div>,
  },
  'element.heading': {
    label: 'Título', fields: { text: { type: 'textarea', label: 'Texto do título' }, level: { type: 'select', label: 'Nível do título', options: ['h1', 'h2', 'h3'].map(value => ({ label: value.toUpperCase(), value })) }, size: { type: 'number', label: 'Tamanho no desktop (px)', min: 20, max: 96 }, ...placementFields },
    defaultProps: { ...placement, text: 'Título da seção', level: 'h2', size: 48 },
    render: props => createElement(props.level, { className: 'flex-element flex-heading', style: { ...styleFor(props), ...sizeStyle(props.size, 48) } }, props.text),
  },
  'element.text': {
    label: 'Texto', fields: { text: { type: 'textarea', label: 'Texto' }, size: { type: 'number', label: 'Tamanho (px)', min: 12, max: 32 }, ...placementFields },
    defaultProps: { ...placement, text: 'Escreva o conteúdo deste bloco.', size: 18 },
    render: props => <p className="flex-element flex-text" style={{ ...styleFor(props), ...sizeStyle(props.size, 18) }}>{props.text}</p>,
  },
  'element.image': {
    label: 'Imagem', fields: { image: { type: 'text', label: 'Arquivo de imagem própria' }, imageAlt: { type: 'text', label: 'Descrição acessível' }, caption: { type: 'text', label: 'Legenda' }, height: { type: 'number', label: 'Altura no desktop (px)', min: 100, max: 900 }, fit: { type: 'radio', label: 'Enquadramento', options: [{ label: 'Preencher', value: 'cover' }, { label: 'Imagem inteira', value: 'contain' }] }, position: { type: 'select', label: 'Foco da imagem', options: [{ label: 'Centro', value: 'center' }, { label: 'Topo', value: 'top' }, { label: 'Base', value: 'bottom' }] }, radius: { type: 'number', label: 'Cantos (px)', min: 0, max: 80 }, ...placementFields },
    defaultProps: { ...placement, image: '', imageAlt: '', caption: '', height: 400, fit: 'cover', position: 'center', radius: 0 },
    render: props => <figure className="flex-element flex-image" style={{ ...styleFor(props), '--image-height': `${bounded(props.height, 400, 100, 900)}px` } as CSSProperties}>{props.image ? <img src={props.image} alt={props.imageAlt} style={{ objectFit: props.fit, objectPosition: props.position, borderRadius: bounded(props.radius, 0, 0, 80) }}/> : <div className="flex-image-placeholder">Adicione uma imagem própria</div>}{props.caption && <figcaption>{props.caption}</figcaption>}</figure>,
  },
  'element.button': {
    label: 'Botão / link', fields: { text: { type: 'text', label: 'Texto do botão' }, href: { type: 'text', label: 'Destino (URL, telefone ou #âncora)' }, appearance: { type: 'radio', label: 'Estilo', options: [{ label: 'Preenchido', value: 'filled' }, { label: 'Contorno', value: 'outline' }] }, size: { type: 'number', label: 'Tamanho do texto (px)', min: 12, max: 24 }, ...placementFields },
    defaultProps: { ...placement, text: 'Entrar em contato', href: '', appearance: 'filled', size: 16 },
    render: props => <div className="flex-element" style={styleFor(props)}><a className="flex-button" data-appearance={props.appearance} href={safeElementHref(props.href)} aria-disabled={!safeElementHref(props.href)} style={sizeStyle(props.size, 16)}>{props.text}</a></div>,
  },
}
