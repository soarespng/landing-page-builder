import {useEffect,useId,useState} from 'react'

export type MapBusiness = {
  address?: string | null
  placeId?: string | null
  location?: {lat?: number | null; lng?: number | null}
  googleMapsEmbedUrl?: string | null
  automatic?: boolean
}

export function validGoogleEmbed(value: string) {
  try {
    const url = new URL(value)
    if (url.origin !== 'https://www.google.com' || url.username || url.password) return false
    if (url.pathname === '/maps/embed') return Boolean(url.searchParams.get('pb'))&&!url.searchParams.has('key')
    return false
  } catch {
    return false
  }
}

export function resolveBusinessMap(business: MapBusiness) {
  const address = business.address?.trim()
  if (!address || address.length < 8 || !/\p{L}/u.test(address) || !/\d/.test(address)) return null
  const query = encodeURIComponent(address)
  const placeId = business.placeId?.trim()
  const supplied = business.googleMapsEmbedUrl
  const configured=supplied&&validGoogleEmbed(supplied)?supplied:null
  return {
    address,
    src:configured??`https://www.google.com/maps?q=${query}&output=embed`,
    resolution:configured?'configured-official-embed':'normalized-address-query',
    external: `https://www.google.com/maps/search/?api=1&query=${query}${placeId ? '&query_place_id=' + encodeURIComponent(placeId) : ''}`,
  }
}

export function businessMapRoute(business: MapBusiness): string | null {
  return resolveBusinessMap(business)?.external ?? null
}

export default function BusinessMap({business,timeoutMs=6000}: {business: MapBusiness;timeoutMs?:number}) {
  const map=resolveBusinessMap(business)
  void timeoutMs
  return map?<div data-location-map data-map-mode="automatic"><iframe data-map-provider="google" src={map.src} title={`Mapa de localização — ${map.address}`} loading="eager" referrerPolicy="strict-origin-when-cross-origin" style={{display:'block',border:0,width:'100%',height:'clamp(240px, 34vw, 430px)'}} allowFullScreen /></div>:null
}

function LocationPreview({map,timeoutMs,automatic}:{map:NonNullable<ReturnType<typeof resolveBusinessMap>>;timeoutMs:number;automatic:boolean}){
  const id=useId()
  const [attempt,setAttempt]=useState(0)
  const [state,setState]=useState<'closed'|'loading'|'frame-responded'|'timeout'|'error'>(automatic?'loading':'closed')
  const open=state==='loading'||state==='frame-responded'
  useEffect(()=>{
    if(state!=='loading')return
    const timer=setTimeout(()=>setState(value=>value==='loading'?'timeout':value),timeoutMs)
    return ()=>clearTimeout(timer)
  },[state,timeoutMs])
  return (
    <div data-location-map data-map-mode={automatic?'automatic':'on-demand'} data-map-state={state} onKeyDown={event=>{
      if(!automatic&&event.key==='Escape'&&open){
        event.currentTarget.querySelector<HTMLButtonElement>('[data-map-toggle]')?.focus()
        setState('closed')
      }
    }}>
      <div data-map-fallback style={{padding: 'var(--map-padding, 24px)'}}>
        <address style={{fontStyle: 'normal'}}>{map.address}</address>
        <a href={map.external} target="_blank" rel="noreferrer"
          style={{color: 'inherit', minHeight: 44, display: 'inline-flex', alignItems: 'center'}}>
          Abrir no Google Maps ↗
        </a>{' '}
        {!automatic&&<button type="button" data-map-toggle aria-expanded={open} aria-controls={id}
          style={{minHeight:44,font:'inherit',color:'inherit'}}
          onClick={()=>setState(open?'closed':'loading')}>{open?'Fechar prévia do mapa':'Ver prévia do mapa'}</button>}
        {automatic&&state!=='loading'&&<button type="button" data-map-retry onClick={()=>{
          setAttempt(value=>value+1)
          setState('loading')
        }}>{open?'Recarregar mapa':'Tentar novamente'}</button>}
        {state==='timeout'||state==='error'?<p role="status">Prévia indisponível. Use o link para abrir o mapa.</p>:null}
      </div>
      <div id={id} hidden={!open}>
      {open&&<iframe
        key={attempt}
        data-map-provider="google"
        src={map.src}
        title={`Mapa de localização — ${map.address}`}
        loading={automatic?'eager':'lazy'}
        referrerPolicy="strict-origin-when-cross-origin"
        style={{display: 'block', border: 0, width: '100%', height: automatic?'clamp(240px, 34vw, 430px)':200}}
        onLoad={()=>setState(value=>value==='loading'?'frame-responded':value)}
        onError={()=>setState('error')}
        allowFullScreen
      />}
      </div>
    </div>
  )
}
