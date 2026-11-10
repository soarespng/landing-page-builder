import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {PuckPage,preparePuckData,type PuckPageData,type PuckPreviewPayload} from '../puck/runtime.tsx'
import type {BuilderSection} from '../types/builder.ts'
import type {SavedProject} from '../types/saved-project.ts'
import {normalizedFromLead} from '../puck/runtime.tsx'
import {applyPresentationPolicy} from '../puck/presentation-policy.ts'

const escapeHtml=(value:unknown)=>String(value??'').replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]!))

export async function renderPuckMarkup(payload:PuckPreviewPayload,data?:PuckPageData){
 const resolved=data?applyPresentationPolicy(data,normalizedFromLead(payload.lead)):await preparePuckData(payload)
 return renderToStaticMarkup(createElement(PuckPage,{identity:payload.document.identityId,data:resolved}))
}

export async function generateStaticHtml(project:SavedProject,puckData?:PuckPageData,css='*{box-sizing:border-box}body{margin:0}'){
 const payload:PuckPreviewPayload={lead:project.lead,content:project.content,document:project.document,puckData}
 const markup=await renderPuckMarkup(payload,puckData)
 return `<!doctype html><html lang="pt-BR" data-identity="${escapeHtml(project.document.identityId)}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${escapeHtml(project.content.introduction)}"><title>${escapeHtml(project.lead.name.value)}</title><style>${css.replace(/<\/style/gi,'<\\/style')}</style></head><body><div id="root">${markup}</div></body></html>`
}

export function staticQa(project:SavedProject){const visible=new Set(project.document.sections.filter(section=>section.visible).map(section=>section.kind));const issues:string[]=[];for(const required of ['navigation','hero','contact','footer'])if(!visible.has(required as BuilderSection['kind']))issues.push(`Seção obrigatória ausente: ${required}`);if(!project.content.headline.trim())issues.push('Headline vazia');if(!project.lead.phone.value)issues.push('Telefone vazio');return issues}
