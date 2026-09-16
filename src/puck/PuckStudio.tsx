import {Puck} from '@puckeditor/core'
import {useEffect,useMemo,useState} from 'react'
import {contentFor,demoLead} from '../data/defaults'
import {createBuilderDocument,migrateBuilderDocument} from '../types/builder'
import type {PuckPageData,PuckPreviewPayload} from './runtime'
import {normalizedFromLead,preparePuckData} from './runtime'
import {puckConfigs} from './config'
import {generateStaticHtml} from '../lib/static-export'

const storageKey='advocacia-builder-preview'

function initialPayload():PuckPreviewPayload{
 const raw=localStorage.getItem(storageKey)
 if(raw)try{const value=JSON.parse(raw) as PuckPreviewPayload;return{...value,document:migrateBuilderDocument(value.document)}}catch{localStorage.removeItem(storageKey)}
 return{lead:demoLead,content:contentFor(demoLead),document:createBuilderDocument('leticia')}
}

export function PuckStudio(){
 const payload=useMemo(initialPayload,[])
 const [data,setData]=useState<PuckPageData>()
 const identity=payload.document.identityId
 const config=puckConfigs[identity]
 useEffect(()=>{let active=true;void preparePuckData(payload).then(value=>{if(active)setData(value)});return()=>{active=false}},[payload])
 const persist=(next:PuckPageData)=>{setData(next);localStorage.setItem(storageKey,JSON.stringify({...payload,puckData:next}))}
 const exportHtml=async(next:PuckPageData)=>{persist(next);const now=new Date().toISOString();const css=Array.from(document.styleSheets).map(sheet=>{try{return Array.from(sheet.cssRules).map(rule=>rule.cssText).join('\n')}catch{return''}}).join('\n');const html=await generateStaticHtml({id:'puck-export',name:payload.lead.name.value,createdAt:now,updatedAt:now,...payload},next,css);const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));const anchor=document.createElement('a');anchor.href=url;anchor.download=`${payload.lead.name.value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'site'}.html`;anchor.click();URL.revokeObjectURL(url)}
 if(!data)return <p role="status">Preparando editor visual…</p>
 return <main data-engine="puck" data-editor="primary"><Puck config={config} data={data} metadata={{business:normalizedFromLead(payload.lead)}} onChange={persist} onPublish={persist} headerTitle={`${payload.lead.name.value} · ${identity}`} renderHeaderActions={({state})=><><a href="?studio=legacy">Dados do projeto</a><button type="button" onClick={()=>{persist(state.data);window.open('?generatedPreview=1','_blank','noopener,noreferrer')}}>Abrir preview</button><button type="button" onClick={()=>void exportHtml(state.data)}>Exportar HTML</button></>}/></main>
}
