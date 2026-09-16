import { ExternalLink, Monitor, Smartphone, Tablet } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { approvedModels, type ModelId } from '../data/component-catalog'
import { componentForRenderer } from '../data/component-registry'
import { componentCatalogStorageKey, loadComponentCatalogResult } from '../lib/component-catalog-store'

type Viewport='mobile'|'tablet'|'desktop'
const widths:Record<Viewport,string>={mobile:'390px',tablet:'820px',desktop:'100%'}
const roleNames={navigation:'Navegação',hero:'Hero',context:'Contexto',practice:'Atuação',process:'Processo',documents:'Documentos',reputation:'Prova social',faq:'FAQ',contact:'Contato',footer:'Footer'}
const roleAnchors:Record<ModelId,Record<string,string>>={
 jonatas:{navigation:'inicio',hero:'inicio',context:'sobre',practice:'atuacao',process:'primeira-conversa',reputation:'avaliacoes',faq:'atuacao',contact:'localizacao',footer:'localizacao'},
 erica:{navigation:'topo',hero:'topo',context:'situacoes',practice:'situacoes',process:'jornada',reputation:'avaliacoes',faq:'situacoes',contact:'localizacao',footer:'localizacao'},
 leticia:{navigation:'inicio',hero:'inicio',context:'inicio',practice:'servicos',process:'caminho',reputation:'avaliacoes',faq:'duvidas',contact:'localizacao',footer:'localizacao'},
}

export function ApprovedModelsStudio(){
 const [modelId,setModelId]=useState<ModelId>('leticia');const [viewport,setViewport]=useState<Viewport>('desktop');const [anchor,setAnchor]=useState('inicio')
 const [catalogState,setCatalogState]=useState(()=>loadComponentCatalogResult())
 const componentCatalog=catalogState.components
 const model=useMemo(()=>approvedModels.find(item=>item.id===modelId)!,[modelId])
 useEffect(()=>{const synchronize=(event:StorageEvent)=>{if(event.storageArea===localStorage&&event.key===componentCatalogStorageKey)setCatalogState(loadComponentCatalogResult())};window.addEventListener('storage',synchronize);return()=>window.removeEventListener('storage',synchronize)},[])
 const choose=(id:ModelId)=>{setModelId(id);setAnchor(roleAnchors[id].hero)}
 const src=`?preview=${modelId}#${anchor}`
 return <div className="catalog-studio"><aside><header><p>Atelier jurídico</p><h1>Editor de modelos</h1><span>3 identidades aprovadas · {componentCatalog.length} componentes</span>{catalogState.error&&<p role="alert">{catalogState.error}</p>}</header><section><h2>Base visual</h2>{approvedModels.map(item=><button className={item.id===modelId?'active':''} onClick={()=>choose(item.id)} key={item.id}><i style={{background:item.color}}/><span><strong>{item.name}</strong><small>{item.direction}</small></span></button>)}</section><section><h2>Catálogo de componentes</h2><div className="catalog-components">{componentCatalog.map(item=>{const structure=componentForRenderer(item.renderer);const source=structure&&approvedModels.find(candidate=>candidate.id===structure.family);const preferred=item.compatibleIdentities?.includes(model.identityId);const target=roleAnchors[modelId][item.role]||roleAnchors[modelId].hero;return <button className={anchor===target&&preferred?'active':''} onClick={()=>setAnchor(target)} key={`${item.id}-${item.version}`}><span>{roleNames[item.role]}</span><strong>{item.name}</strong><small>{item.id} · v{item.version}</small><em>{preferred?'Nativo da identidade':`Estrutura ${source?.name||'compatível'} · herda ${model.name}`}</em></button>})}</div></section></aside><main><header><div><p>{model.direction}</p><h2>{model.name}</h2><span>{model.promise}</span></div><div className="catalog-viewports">{([['mobile',Smartphone],['tablet',Tablet],['desktop',Monitor]] as const).map(([id,Icon])=><button aria-label={id} aria-pressed={viewport===id} className={viewport===id?'active':''} onClick={()=>setViewport(id)} key={id}><Icon/></button>)}<a href={src} target="_blank" rel="noreferrer" aria-label="Abrir preview"><ExternalLink/></a></div></header><div className="catalog-stage"><iframe key={`${modelId}-${anchor}`} title={`Preview ${model.name}`} src={src} style={{width:widths[viewport]}}/></div></main></div>
}
