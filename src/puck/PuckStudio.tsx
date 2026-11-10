import {Puck} from '@puckeditor/core'
import {useEffect,useRef,useState} from 'react'
import {contentFor,demoLead} from '../data/defaults'
import {createBuilderDocument,migrateBuilderDocument} from '../types/builder'
import type {PuckPageData,PuckPreviewPayload} from './runtime'
import {normalizedFromLead,preparePuckData} from './runtime'
import {puckConfigs} from './config'
import {generateStaticHtml} from '../lib/static-export'
import {applyCreativePackage,type CreativePackage} from './creative-package'
import {applyPresentationPolicy} from './presentation-policy'
import {savePilot,listPilots,readPilot,validatePilot,changeCreativeHero,creativeHeroTypes,pilotProjectId} from './pilot-projects'

const storageKey='advocacia-builder-preview'

function initialPayload():PuckPreviewPayload{
 const raw=localStorage.getItem(storageKey)
 if(raw)try{const value=JSON.parse(raw) as PuckPreviewPayload;return{...value,document:migrateBuilderDocument(value.document)}}catch{localStorage.removeItem(storageKey)}
 return{lead:demoLead,content:contentFor(demoLead),document:createBuilderDocument('leticia')}
}

export function PuckStudio(){
 const [payload,setPayload]=useState(initialPayload)
 const payloadRef=useRef(payload)
 const fileRef=useRef<HTMLInputElement>(null)
 const pilotRef=useRef<HTMLInputElement>(null)
 const [pilots,setPilots]=useState(()=>listPilots(localStorage))
 const [previousLayout,setPreviousLayout]=useState<typeof creativeHeroTypes[number]>()
 const [data,setData]=useState<PuckPageData>()
 const [authoredIds,setAuthoredIds]=useState<string[]>([])
 const [revision,setRevision]=useState(0)
 const [message,setMessage]=useState(payload.creative?`Conteúdo criativo: ${payload.creative.concept}`:'Montagem base. Importe o pacote criativo para aplicar copy, imagens e composição.')
 const [error,setError]=useState('')
 const identity=payload.document.identityId
 const config=puckConfigs[identity]
 useEffect(()=>{let active=true;void preparePuckData(payload).then(value=>{if(active){setData(value);setAuthoredIds(value.content.map(item=>item.props.id))}}).catch(()=>setError('Não foi possível preparar o editor. Volte aos dados do projeto.'));return()=>{active=false}},[payload])
 const persist=(next:PuckPageData)=>{setData(next);const hero=next.content.find(item=>item.type.startsWith('hero.'))?.props as {headline?:string;introduction?:string}|undefined;const updated={...payloadRef.current,content:{...payloadRef.current.content,...(hero?.headline!==undefined?{headline:hero.headline}:{}),...(hero?.introduction!==undefined?{introduction:hero.introduction}:{})},puckData:next};payloadRef.current=updated;try{savePilot(localStorage,updated);setError('');return true}catch{setError('O armazenamento está cheio. Baixe o backup do projeto para preservar suas edições.');return false}}
 const openPilot=async(input:unknown)=>{
  try{
   const next=await validatePilot(input)
   if(data&&pilotProjectId(payloadRef.current)!==pilotProjectId(next)&&!persist(data))return
   savePilot(localStorage,next);payloadRef.current=next;setPayload(next);setData(next.puckData)
   setAuthoredIds(next.puckData!.content.map(item=>item.props.id));setRevision(value=>value+1)
   setPreviousLayout(undefined);setPilots(listPilots(localStorage));setError('')
   setMessage(`Piloto aberto: ${next.creative?.concept||next.lead.name.value}.`)
  }catch(cause){setError(cause instanceof Error?cause.message:'Não foi possível abrir o piloto.')}
 }
 useEffect(()=>{
  const params=new URLSearchParams(window.location.search)
  const client=params.get('pilot'),run=params.get('run')
  if(!client&&!run)return
  let active=true
  const controller=new AbortController()
  setMessage('Carregando piloto da execução…')
  void fetch(`/__pilot-run?client=${encodeURIComponent(client||'')}&run=${encodeURIComponent(run||'')}`,{signal:controller.signal})
   .then(async response=>{const result=await response.json();if(!response.ok)throw new Error(result.error||'Não foi possível carregar a execução.');return validatePilot(result)})
   .then(next=>{if(active){const saved=readPilot(localStorage,pilotProjectId(next));void openPilot(saved||next)}})
   .catch(cause=>{if(active)setError(cause instanceof Error?cause.message:'Falha carregando execução. Use Abrir piloto com o arquivo finalizado.')})
  return()=>{active=false;controller.abort()}
 },[])
 const downloadProject=(next:PuckPageData)=>{
  persist(next)
  const url=URL.createObjectURL(new Blob([JSON.stringify({...payloadRef.current,puckData:next},null,2)],{type:'application/json'}))
  const link=document.createElement('a');link.href=url;link.download='piloto-backup.json';link.click();URL.revokeObjectURL(url)
 }
 const changeLayout=(next:PuckPageData,target:typeof creativeHeroTypes[number])=>{
  const previous=next.content.find(item=>creativeHeroTypes.includes(item.type as typeof creativeHeroTypes[number]))?.type as typeof creativeHeroTypes[number]|undefined
  setPreviousLayout(previous);persist(changeCreativeHero(next,target));setRevision(value=>value+1)
 }
 const importCreative=async(file?:File)=>{
  if(!file)return
  try{
   const pkg=JSON.parse(await file.text()) as CreativePackage
   const baseline=await preparePuckData({...payloadRef.current,puckData:undefined,document:{...payload.document,sections:payload.document.sections.map(section=>({...section,visible:true}))}})
   const next=applyPresentationPolicy(applyCreativePackage(payloadRef.current,pkg,baseline),normalizedFromLead(payload.lead))
   const hero=next.content.find(item=>item.type.startsWith('hero.'))?.props as {headline?:string;introduction?:string}|undefined
   const updated={...payloadRef.current,content:{...payloadRef.current.content,...(hero?.headline?{headline:hero.headline}:{}),...(hero?.introduction?{introduction:hero.introduction}:{})},creative:{concept:pkg.artDirection.concept,importedAt:new Date().toISOString(),provenance:pkg.provenance},puckData:next}
   savePilot(localStorage,updated)
   payloadRef.current=updated
   setPreviousLayout(undefined)
   setAuthoredIds(next.content.map(item=>item.props.id));setData(next);setRevision(value=>value+1)
   setPilots(listPilots(localStorage));setMessage(`Pacote aplicado: ${pkg.artDirection.concept}. Conteúdo e composição salvos.`);setError('')
  }catch(cause){setError(cause instanceof Error?cause.message:'Não foi possível importar o pacote criativo.')}
  finally{if(fileRef.current)fileRef.current.value=''}
 }
 const exportHtml=async(next:PuckPageData)=>{persist(next);const now=new Date().toISOString();const css=Array.from(document.styleSheets).map(sheet=>{try{return Array.from(sheet.cssRules).map(rule=>rule.cssText).join('\n')}catch{return''}}).join('\n');const html=await generateStaticHtml({id:'puck-export',name:payload.lead.name.value,createdAt:now,updatedAt:now,...payloadRef.current},next,css);const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));const anchor=document.createElement('a');anchor.href=url;anchor.download=`${payload.lead.name.value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'site'}.html`;anchor.click();URL.revokeObjectURL(url)}
 if(!data)return <p role={error?'alert':'status'}>{error||'Preparando editor visual…'}</p>
 return <main data-engine="puck" data-editor="primary">
  <div className="puck-creative-status"><p role="status">{message}</p>{error&&<p role="alert">{error}</p>}</div>
  <div className="pilot-project-toolbar"><label>Projeto salvo <select aria-label="Projeto salvo" value={pilots.some(item=>item.id===pilotProjectId(payload))?pilotProjectId(payload):''} onChange={event=>{const saved=readPilot(localStorage,event.target.value);if(saved)void openPilot(saved)}}><option value="" disabled>Selecione um piloto</option>{pilots.map(item=><option value={item.id} key={item.id}>{item.name}</option>)}</select></label><p>Abra o piloto finalizado pela rotina assistida ou retome um projeto salvo.</p></div>
  <input ref={pilotRef} type="file" accept="application/json,.json" aria-label="Arquivo de piloto" hidden onChange={event=>{const file=event.target.files?.[0];if(file)void file.text().then(text=>openPilot(JSON.parse(text))).catch(()=>setError('Arquivo JSON inválido.'));event.target.value=''}}/>
  <input ref={fileRef} type="file" accept="application/json,.json" aria-label="Arquivo de pacote criativo" hidden onChange={event=>void importCreative(event.target.files?.[0])}/>
  <Puck key={revision} config={config} data={data} metadata={{business:normalizedFromLead(payload.lead),authoredIds,editing:true}} onChange={persist} onPublish={persist} headerTitle={`${payload.lead.name.value} · ${identity}`} renderHeaderActions={({state})=><div className="puck-editor-actions" aria-label="Ações do projeto"><a href="?studio=legacy">Dados do projeto</a><button type="button" onClick={()=>pilotRef.current?.click()}>Abrir piloto</button><button type="button" onClick={()=>downloadProject(state.data)}>Baixar backup</button><button type="button" onClick={()=>fileRef.current?.click()}>Importar pacote criativo</button>{state.data.content.some(item=>creativeHeroTypes.includes(item.type as typeof creativeHeroTypes[number]))&&<label>Composição <select aria-label="Composição da abertura" value={state.data.content.find(item=>creativeHeroTypes.includes(item.type as typeof creativeHeroTypes[number]))?.type} onChange={event=>changeLayout(state.data,event.target.value as typeof creativeHeroTypes[number])}><option value="hero.editorial-offset">Editorial assimétrica</option><option value="hero.panorama-band">Faixa panorâmica</option><option value="hero.typographic-rail">Texto com faixa lateral</option></select></label>}{previousLayout&&<button type="button" onClick={()=>{persist(changeCreativeHero(state.data,previousLayout));setPreviousLayout(undefined);setRevision(value=>value+1)}}>Desfazer composição</button>}<button className="editor-primary" type="button" onClick={()=>{if(persist(state.data))window.open('?generatedPreview=1','_blank','noopener,noreferrer')}}>Abrir preview</button><button type="button" onClick={()=>void exportHtml(state.data)}>Exportar HTML</button></div>}/>
 </main>
}
