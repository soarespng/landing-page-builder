import { ExternalLink, Monitor, Smartphone, Tablet } from 'lucide-react'
import { useMemo, useState } from 'react'
import { approvedModels, type ModelId } from '../data/component-catalog'

type Viewport='mobile'|'tablet'|'desktop'
const widths:{[key in Viewport]:string}={mobile:'390px',tablet:'820px',desktop:'100%'}
const roleNames={navigation:'Navegação',hero:'Hero',practice:'Atuação',process:'Processo',reputation:'Prova social',faq:'FAQ',contact:'Contato',footer:'Footer'}

export function ApprovedModelsStudio(){
 const [modelId,setModelId]=useState<ModelId>('leticia');const [viewport,setViewport]=useState<Viewport>('desktop');const [anchor,setAnchor]=useState('inicio')
 const model=useMemo(()=>approvedModels.find(item=>item.id===modelId)!,[modelId])
 const choose=(id:ModelId)=>{setModelId(id);setAnchor(approvedModels.find(item=>item.id===id)!.components[0].anchor)}
 const src=`?preview=${modelId}#${anchor}`
 return <div className="catalog-studio"><aside><header><p>Atelier jurídico</p><h1>Editor de modelos</h1><span>3 identidades aprovadas</span></header><section><h2>Base visual</h2>{approvedModels.map(item=><button className={item.id===modelId?'active':''} onClick={()=>choose(item.id)} key={item.id}><i style={{background:item.color}}/><span><strong>{item.name}</strong><small>{item.direction}</small></span></button>)}</section><section><h2>Componentes da família</h2><div className="catalog-components">{model.components.map(item=><button className={anchor===item.anchor?'active':''} onClick={()=>setAnchor(item.anchor)} key={item.id}><span>{roleNames[item.role]}</span><strong>{item.name}</strong><small>{item.description}</small><em>{item.compatibleWith.length>1?'Compatível entre famílias':'Identidade exclusiva'}</em></button>)}</div></section></aside><main><header><div><p>{model.direction}</p><h2>{model.name}</h2><span>{model.promise}</span></div><div className="catalog-viewports">{([['mobile',Smartphone],['tablet',Tablet],['desktop',Monitor]] as const).map(([id,Icon])=><button aria-label={id} aria-pressed={viewport===id} className={viewport===id?'active':''} onClick={()=>setViewport(id)} key={id}><Icon/></button>)}<a href={src} target="_blank" rel="noreferrer" aria-label="Abrir preview"><ExternalLink/></a></div></header><div className="catalog-stage"><iframe key={`${modelId}-${anchor}`} title={`Preview ${model.name}`} src={src} style={{width:widths[viewport]}}/></div></main></div>
}
