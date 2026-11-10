import { createElement, type CSSProperties } from 'react'
import type { ComponentConfig } from '@puckeditor/core'

export type SectionLayout = { widthPercent?: number; width: number; padding: number; headingSize: number; align: 'original' | 'left' | 'center' | 'right' }

export const sectionWidthPercent = (value?: number) => Number.isFinite(value) ? Math.max(10, Math.min(100, value!)) : 100

/** An absent layout preserves existing pilots exactly; zero means original size. */
export function withSectionControls(component: ComponentConfig) {
  const render = component.render
  component.inline = true
  component.fields = { ...component.fields, layout: { type: 'object', label: 'Tamanho e posição da seção', objectFields: {
    widthPercent: { type: 'number', label: 'Largura na linha (%; 50 = metade)', min: 10, max: 100, step: 5 },
    width: { type: 'number', label: 'Largura máxima (px; 0 = original)', min: 0, max: 1800 },
    padding: { type: 'number', label: 'Respiro extra acima e abaixo (px)', min: 0, max: 160 },
    headingSize: { type: 'number', label: 'Tamanho dos títulos (px; 0 = original)', min: 0, max: 96 },
    align: { type: 'select', label: 'Alinhamento', options: [{ label: 'Original', value: 'original' }, { label: 'Esquerda', value: 'left' }, { label: 'Centro', value: 'center' }, { label: 'Direita', value: 'right' }] },
  } } }
  component.defaultProps = { ...component.defaultProps, layout: { widthPercent: 100, width: 0, padding: 0, headingSize: 0, align: 'original' } }
  component.render = props => {
    const layout = props.layout as SectionLayout | undefined
    const outerStyle = { '--section-span': `${sectionWidthPercent(layout?.widthPercent)}%` } as CSSProperties
    if (!layout || !layout.width && !layout.padding && !layout.headingSize && (!layout.align || layout.align === 'original')) return <div ref={props.puck.dragRef} className="puck-section-cell" style={outerStyle}>{createElement(render, props)}</div>
    const style: CSSProperties = {
      maxWidth: layout.width > 0 ? Math.max(320, Math.min(1800, layout.width)) : undefined,
      paddingBlock: Math.max(0, Math.min(160, layout.padding || 0)),
      marginInline: 'auto',
      ...(layout.headingSize > 0 ? { '--section-heading-size': `${Math.max(20, Math.min(96, layout.headingSize))}px` } : {}),
    }
    return <div ref={props.puck.dragRef} className="puck-section-cell" style={outerStyle}><div className="puck-section-adjust" data-heading={layout.headingSize > 0 || undefined} data-align={layout.align} style={style}>{createElement(render, props)}</div></div>
  }
}
