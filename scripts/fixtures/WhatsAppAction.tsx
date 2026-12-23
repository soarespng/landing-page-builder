import React from 'react'
import WhatsAppIcon from './WhatsAppIcon'
import contact from './whatsapp-contact.json'

export type WhatsAppPosition='navbar'|'hero'|'contextual'|'final'|'footer'|'flutuante'
type Props={position:WhatsAppPosition;className?:string;children?:React.ReactNode}
export function confirmedContactUrl(value:{status:string;url:string|null}){
 return ['confirmed','candidate'].includes(value.status)&&/^https:\/\/wa\.me\/55\d{2}(?:9\d{8}|[2-5]\d{7})$/.test(value.url??'')?value.url:null
}
export function WhatsAppActionForContact({position,className,children,value}:Props&{value:{status:string;url:string|null}}){
 if(!['navbar','hero','contextual','final','footer','flutuante'].includes(position))throw Error('Posição de WhatsApp inválida.')
 const label=children??'Conversar pelo WhatsApp'
 const url=confirmedContactUrl(value)
 if(url)
  return <a data-product-wa={position} className={className} href={url} target="_blank" rel="noopener noreferrer" aria-label={position==='flutuante'?'Conversar pelo WhatsApp':undefined} style={position==='flutuante'?{position:'fixed',right:16,bottom:16,zIndex:20,width:56,height:56,minHeight:56,padding:0,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center'}:undefined}><WhatsAppIcon />{position==='flutuante'?null:label}</a>
 return null
}
export default function WhatsAppAction(props:Props){return <WhatsAppActionForContact {...props} value={contact} />}
