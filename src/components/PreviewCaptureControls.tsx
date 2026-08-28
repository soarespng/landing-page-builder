import { Camera, LoaderCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { BuilderDocument } from '../types/builder'
import type { LegalLead, SiteContent } from '../types/project'

type PreviewData={lead:LegalLead;document:BuilderDocument;content:SiteContent}

const slug=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,64)

export function PreviewCaptureControls({data}:{data:PreviewData}){
 const suggested=useMemo(()=>slug(data.lead.name.value)||'site-juridico',[data.lead.name.value])
 const [identifier,setIdentifier]=useState(suggested)
 const [status,setStatus]=useState('')
 const [busy,setBusy]=useState(false)
 const capture=async()=>{
  const safe=slug(identifier)
  if(!safe){setStatus('Informe um identificador válido.');return}
  setBusy(true);setStatus('Gerando 15 imagens e validando as navbars…')
  try{
   const response=await fetch('/__capture-preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifier:safe,data})})
   const result=await response.json() as {ok?:boolean;folder?:string;message?:string;failures?:number}
   if(!response.ok||!result.ok)throw new Error(result.message||'Não foi possível gerar os prints.')
   setStatus(`Concluído: ${result.folder}${result.failures?` · ${result.failures} falha(s) no QA`:''}`)
  }catch(error){setStatus(error instanceof Error?error.message:'Falha ao gerar os prints.')}
  finally{setBusy(false)}
 }
 return <aside className="preview-capture-tools" aria-label="Ferramentas de captura">
  <label htmlFor="capture-identifier">Identificador da pasta</label>
  <div><input id="capture-identifier" value={identifier} onChange={event=>setIdentifier(event.target.value)} disabled={busy}/><button type="button" onClick={capture} disabled={busy||!identifier.trim()}>{busy?<LoaderCircle className="preview-capture-spin"/>:<Camera/>}<span>{busy?'Gerando…':'Gerar prints dos 3 modelos'}</span></button></div>
  {status&&<p aria-live="polite">{status}</p>}
 </aside>
}
