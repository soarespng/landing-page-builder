import {useEffect,useState} from 'react'
export function mapConfiguration(address:string,reliable=true,embedUrl?:string){
 if(!reliable||address.trim().length<8)return 'insufficient-address'
 if(!embedUrl)return 'not-configured'
 try{const u=new URL(embedUrl);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.hostname==='www.google.com'&&(u.pathname==='/maps/embed'&&(u.searchParams.get('pb')||'').length>20||u.pathname==='/maps/embed/v1/place'&&u.searchParams.has('key')&&u.searchParams.has('q')))return 'configured'}catch{}
 try{const u=new URL(embedUrl);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.hostname==='www.openstreetmap.org'&&u.pathname==='/export/embed.html'&&u.searchParams.has('bbox')&&u.searchParams.has('marker'))return 'configured'}catch{}
 return 'invalid-configuration'
}
export default function LocationMap({address,addressReliable=true,embedUrl,title='Localização',routeLabel='Traçar rota',timeoutMs=10000}:{address:string;addressReliable?:boolean;embedUrl?:string;title?:string;routeLabel?:string;timeoutMs?:number}){
 const config=mapConfiguration(address,addressReliable,embedUrl),[failed,setFailed]=useState(false),[loaded,setLoaded]=useState(false)
 useEffect(()=>{setFailed(false);setLoaded(false)},[address,embedUrl])
 useEffect(()=>{if(config!=='configured'||loaded)return;const timer=setTimeout(()=>setFailed(true),timeoutMs);return()=>clearTimeout(timer)},[config,timeoutMs,loaded])
 // Load means a frame responded, never proof of painted tiles. QA checks its real contents.
 useEffect(()=>{if(loaded)setFailed(false)},[loaded])
 if(config==='insufficient-address')return null
 return <div data-location-map data-map-state={failed?'fallback':loaded?'frame-loaded':config==='configured'?'loading':config} style={{color:'var(--map-foreground, #172a29)',background:'var(--map-background, #eeeae2)'}}>
 {config==='configured'&&!failed&&<iframe data-map-provider={embedUrl?.includes('openstreetmap.org')?'openstreetmap':'google'} title={title} src={embedUrl} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" onLoad={()=>setLoaded(true)} onError={()=>setFailed(true)} style={{display:'block',border:0,width:'100%',height:'clamp(280px,35vw,440px)'}} allowFullScreen/>}
 <div data-map-fallback style={{padding:'var(--map-padding, 24px)',display:'grid',gap:16}}><address style={{fontStyle:'normal',fontSize:16,lineHeight:1.6}}>{address}</address><a href={'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(address.trim())} target="_blank" rel="noreferrer" style={{color:'inherit',minHeight:44,display:'inline-flex',alignItems:'center',fontSize:16}}> {routeLabel}</a></div>
 </div>
}
