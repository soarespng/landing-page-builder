import type { SectionKind } from './builder.ts'
import type { VisualIdentityId } from '../data/visual-identities.ts'

export type ComponentStyleIntent={
 surface?:'base'|'soft'|'accent'|'strong'
 density?:'compact'|'normal'|'spacious'
 emphasis?:'primary'|'secondary'|'quiet'
 shape?:'identity'|'flat'|'subtle'
 layout?:string
}

export type ComponentManifest={
 schemaVersion:1
 id:string
 version:number
 name:string
 role:SectionKind
 renderer:string
 compatibleIdentities?:VisualIdentityId[]
 requiredCapabilities?:string[]
 requiredData:string[]
 allowedProps:Record<string,'string'|'number'|'boolean'>
 allowedStyles:Array<keyof ComponentStyleIntent>
 fallback:'omit'|'textual'|'default'
}

export type ComponentInstance={
 componentId:string
 componentVersion:number
 props:Record<string,string|number|boolean>
 styleIntent:ComponentStyleIntent
}
