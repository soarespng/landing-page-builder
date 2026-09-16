import type { ComponentManifest } from '../types/component-system.ts'
import { componentRegistry } from '../data/component-registry.ts'
import { identityForFamily } from '../data/visual-identities.ts'
import { studioMessages } from './labels.ts'

export const componentCatalogStorageKey='advocacia-component-catalog-v1'
const idPattern=/^[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*)+$/

export function parseComponentManifests(raw:string|null):ComponentManifest[]{
 if(!raw)return[]
 try{
  const values=JSON.parse(raw) as unknown
  if(!Array.isArray(values))return[]
  return values.filter(isComponentManifest)
 }catch{return[]}
}

export type ComponentCatalogLoadResult={components:ComponentManifest[];error?:string}

export function isComponentManifest(value:unknown):value is ComponentManifest{
 if(!value||typeof value!=='object')return false
 const item=value as Partial<ComponentManifest>
 return item.schemaVersion===1&&typeof item.id==='string'&&idPattern.test(item.id)&&Number.isInteger(item.version)&&Number(item.version)>0&&typeof item.name==='string'&&item.name.trim().length>0&&typeof item.role==='string'&&typeof item.renderer==='string'&&item.renderer.trim().length>0&&Array.isArray(item.requiredData)&&Boolean(item.allowedProps&&typeof item.allowedProps==='object')&&Array.isArray(item.allowedStyles)&&['omit','textual','default'].includes(String(item.fallback))
}

export function builtInComponentManifests():ComponentManifest[]{return componentRegistry.map(component=>({schemaVersion:1,id:component.id,version:1,name:component.name,role:component.kind,renderer:component.renderer,compatibleIdentities:[identityForFamily[component.family]],requiredData:component.requiredData,allowedProps:component.allowedProps,allowedStyles:component.allowedStyles,fallback:component.fallback}))}
export function loadComponentCatalogResult():ComponentCatalogLoadResult{const builtIns=builtInComponentManifests();const stored=typeof localStorage==='undefined'?null:localStorage.getItem(componentCatalogStorageKey);if(!stored)return{components:builtIns};try{const parsed=JSON.parse(stored) as unknown;if(!Array.isArray(parsed))return{components:builtIns,error:studioMessages.catalogCorrupted};return{components:[...builtIns,...parsed.filter(isComponentManifest)]}}catch{return{components:builtIns,error:studioMessages.catalogCorrupted}}}
export function loadComponentCatalog(){return loadComponentCatalogResult().components}
export function persistComponentManifest(manifest:ComponentManifest){if(!isComponentManifest(manifest))throw new Error('Manifesto de componente inválido.');if(typeof localStorage==='undefined')throw new Error('Persistência de componentes indisponível neste ambiente.');const loaded=loadComponentCatalogResult();if(loaded.error)throw new Error(loaded.error);const current=parseComponentManifests(localStorage.getItem(componentCatalogStorageKey));const index=current.findIndex(item=>item.id===manifest.id&&item.version===manifest.version);if(index>=0)current[index]=manifest;else current.push(manifest);localStorage.setItem(componentCatalogStorageKey,JSON.stringify(current));return manifest}
export function importComponentManifestJson(raw:string){const value=JSON.parse(raw) as unknown;if(!isComponentManifest(value))throw new Error('JSON de componente incompatível com o schema v1.');return persistComponentManifest(value)}
