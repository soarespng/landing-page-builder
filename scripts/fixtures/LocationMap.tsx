import {useEffect,useState} from 'react'

type Props={address:string;addressReliable?:boolean;embedUrl?:string;routeLabel?:string;title?:string;timeoutMs?:number}
export function mapConfiguration(address:string,reliable=true,embedUrl?:string) {
  const value=address.trim()
  if(!reliable||value.length<8||/^(?:https?:|pendente|a confirmar|undefined|null)/i.test(value))return 'insufficient-address'
  if(!embedUrl)return 'not-configured'
  try{
    const url=new URL(embedUrl)
    if(url.protocol!=='https:'||url.username||url.password||url.port||!['www.google.com','maps.google.com'].includes(url.hostname))return 'invalid-configuration'
    if(url.pathname==='/maps'&&url.searchParams.get('output')==='embed'&&(url.searchParams.get('q')||'').trim().length>=8)return 'configured'
  }catch{}
  return 'invalid-configuration'
}

// Default: useful address/route, no unverified iframe or technical placeholder.
export default function LocationMap({address,addressReliable=true,embedUrl,routeLabel='Traçar rota',title='Localização',timeoutMs=8000}:Props) {
  const config=mapConfiguration(address,addressReliable,embedUrl)
  const [status,setStatus]=useState<'loading'|'frame-loaded'|'fallback'>('loading')
  const [reason,setReason]=useState(''),[attempt,setAttempt]=useState(0)
  useEffect(()=>{setStatus('loading');setReason('')},[address,embedUrl,addressReliable])
  useEffect(()=>{if(config!=='configured'||status!=='loading')return;const timer=setTimeout(()=>{setReason('timeout');setStatus('fallback')},timeoutMs);return()=>clearTimeout(timer)},[config,status,attempt,timeoutMs])
  if(config==='insufficient-address')return null
  const loaded=config==='configured'&&status==='frame-loaded'
  const route=`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address.trim())}`
  return <div data-location-map data-map-state={config==='configured'?status:config} data-map-reason={reason||config} style={{position:'relative',isolation:'isolate',overflow:'hidden',background:'var(--map-background, #f4f0ec)',color:'var(--map-foreground, #30262f)'}}>
    {config==='configured'&&status!=='fallback'&&<iframe key={attempt} title={title} src={embedUrl} loading="eager" referrerPolicy="no-referrer-when-downgrade" onLoad={()=>setStatus('frame-loaded')} onError={()=>{setReason('load-error');setStatus('fallback')}} style={{position:'absolute',inset:0,width:'100%',height:'100%',border:0,visibility:loaded?'visible':'hidden'}} allowFullScreen/>}
    <div data-map-fallback style={{position:'relative',zIndex:1,margin:loaded?'180px 16px 16px':0,padding:loaded?20:'var(--map-padding, clamp(24px,4vw,40px))',boxSizing:'border-box',background:loaded?'#faf7f1':'transparent',color:loaded?'#30262f':'inherit',display:'flex',flexDirection:'column',alignItems:'flex-start',gap:'var(--map-gap, 16px)'}}>
      <address style={{fontStyle:'normal',fontSize:16,lineHeight:1.6,maxWidth:'48ch'}}>{address}</address>
      <a href={route} target="_blank" rel="noreferrer" style={{display:'inline-flex',alignItems:'center',minHeight:44,fontSize:14,textDecoration:'underline',textUnderlineOffset:5,color:'inherit'}}>{routeLabel}</a>
      {config==='configured'&&status==='fallback'&&<button type="button" onClick={()=>{setAttempt(n=>n+1);setReason('');setStatus('loading')}} style={{font:'inherit',fontSize:14,color:'inherit',background:'transparent',border:'1px solid currentColor',padding:'10px 14px',minHeight:44,cursor:'pointer'}}>Ver mapa aqui</button>}
    </div>
  </div>
}
