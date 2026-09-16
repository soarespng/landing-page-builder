import {useEffect,useState} from 'react'
import type {VisualIdentityId} from '../data/visual-identities'
import {PuckPage,preparePuckData,type PuckPageData,type PuckPreviewPayload} from './runtime'

export function PuckPreview({payload,identity=payload.document.identityId}:{payload:PuckPreviewPayload;identity?:VisualIdentityId}){
 const [data,setData]=useState<PuckPageData>()
 useEffect(()=>{let active=true;void preparePuckData(payload,identity).then(value=>{if(active)setData(value)});return()=>{active=false}},[payload,identity])
 if(!data)return <p role="status">Preparando site…</p>
 return <main data-engine="puck" data-render-path="shared"><PuckPage identity={identity} data={data}/></main>
}
