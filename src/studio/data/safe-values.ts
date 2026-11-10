import type { UnknownRecord } from './business-schema.ts'

export const asRecord=(value:unknown):UnknownRecord|undefined=>value!==null&&typeof value==='object'&&!Array.isArray(value)?value as UnknownRecord:undefined
export const hasText=(value:unknown):value is string=>typeof value==='string'&&value.trim().length>0
export const cleanText=(value:unknown)=>hasText(value)?value.trim():undefined
export const finiteNumber=(value:unknown)=>typeof value==='number'&&Number.isFinite(value)?value:undefined
export const compact=<T,>(values:Array<T|undefined|null|false>):T[]=>values.filter((value):value is T=>value!==undefined&&value!==null&&value!==false)
export const unique=<T,>(values:T[],key:(value:T)=>string=String)=>{const seen=new Set<string>();return values.filter(value=>{const id=key(value).trim().toLocaleLowerCase('pt-BR');if(!id||seen.has(id))return false;seen.add(id);return true})}
export const cleanStrings=(value:unknown)=>unique(Array.isArray(value)?value.map(cleanText).filter((item):item is string=>Boolean(item)):[])
export const safeUrl=(value:unknown,protocols=['http:','https:'])=>{const text=cleanText(value);if(!text)return undefined;try{const normalized=/^[a-z]+:/i.test(text)?text:`https://${text}`;const url=new URL(normalized);return protocols.includes(url.protocol)?url.toString():undefined}catch{return undefined}}
export const safeImageUrl=(value:unknown)=>safeUrl(value)
export const safePhone=(value:unknown)=>{const display=cleanText(value);if(!display)return undefined;const digits=display.replace(/\D/g,'');const explicitCountry=display.startsWith('+');if(digits.length<10||digits.length>15)return undefined;const international=explicitCountry?digits:digits.length===10||digits.length===11?`55${digits}`:digits.startsWith('55')&&(digits.length===12||digits.length===13)?digits:undefined;return international?{display,digits,international}:undefined}
export const bounded=(value:unknown,min:number,max:number)=>{const number=finiteNumber(value);return number===undefined?undefined:Math.max(min,Math.min(max,number))}
export const nonNegativeInteger=(value:unknown)=>{const number=finiteNumber(value);return number===undefined?undefined:Math.max(0,Math.floor(number))}
