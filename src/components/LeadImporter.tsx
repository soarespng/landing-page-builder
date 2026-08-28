import { FileJson, MapPin, Phone, ShieldCheck, Star } from 'lucide-react'
import { useRef, useState } from 'react'
import { importGooglePlacesJson } from '../lib/google-places'
import type { LegalLead } from '../types/project'

export function LeadImporter({ onSelect }: { onSelect: (lead: LegalLead) => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [leads, setLeads] = useState<LegalLead[]>([])
  const [message, setMessage] = useState('')
  const read = async (file?: File) => {
    if (!file) return
    const result = importGooglePlacesJson(await file.text())
    setLeads(result.leads)
    setMessage(result.errors[0] ?? `${result.leads.length} lead(s) jurídico(s) encontrado(s). ${result.ignored} registro(s) de outros nichos ignorado(s).`)
  }
  return <section className="importer" aria-labelledby="import-title">
    <div className="panel-heading"><span className="step">01</span><div><p className="eyebrow">Dados verificáveis</p><h2 id="import-title">Importar lead</h2></div></div>
    <p className="panel-copy">Selecione um JSON do Google Places. A leitura acontece somente no navegador.</p>
    <input ref={inputRef} className="sr-only" type="file" accept="application/json,.json" onChange={(event) => void read(event.target.files?.[0])} />
    <button className="upload-button" type="button" onClick={() => inputRef.current?.click()}><FileJson size={18} /> Escolher arquivo JSON</button>
    {message && <p className="import-status" aria-live="polite">{message}</p>}
    <div className="lead-list">
      {leads.map((lead) => <article className="lead-card" key={lead.id}>
        <div><span className="lead-category">{lead.category.value || 'Categoria não informada'}</span><h3>{lead.name.value}</h3></div>
        <dl>
          <div><MapPin size={14} /><dd>{lead.city.value || lead.address.value || 'Local não informado'}</dd></div>
          <div><Phone size={14} /><dd>{lead.phone.value || 'Telefone ausente'}</dd></div>
          {lead.reputation.rating && <div><Star size={14} /><dd>{lead.reputation.rating.value.toLocaleString('pt-BR')} · não publicado</dd></div>}
        </dl>
        <button type="button" onClick={() => onSelect(lead)}><ShieldCheck size={16} /> Revisar e usar</button>
      </article>)}
    </div>
  </section>
}
