import type { BuilderSection } from '../types/builder.ts'
import type { ComponentManifest } from '../types/component-system.ts'
import type { VisualIdentityId } from '../data/visual-identities.ts'
import { builtInComponentManifests, loadComponentCatalog } from './component-catalog-store.ts'

export type ResolvedComponent={manifest:ComponentManifest;fallbackUsed:boolean;reason?:string}

export function resolveComponent(section:BuilderSection,identity:VisualIdentityId,catalog:ComponentManifest[]=loadComponentCatalog()):ResolvedComponent{
 const exact=catalog.find(item=>item.id===section.componentId&&item.version===section.componentVersion)
 const builtIns=builtInComponentManifests()
 const rendererSupported=exact&&builtIns.some(item=>item.renderer===exact.renderer&&item.role===section.kind)
 const compatible=exact&&rendererSupported&&exact.role===section.kind
 if(compatible)return{manifest:exact,fallbackUsed:false}
 const fallback=builtIns.find(item=>item.role===section.kind&&item.compatibleIdentities?.includes(identity))
 if(!fallback)throw new Error(`Nenhum renderer disponível para ${section.kind} em ${identity}.`)
 return{manifest:fallback,fallbackUsed:true,reason:exact?'Componente incompatível com a identidade ou função.':'Componente não encontrado no catálogo.'}
}
