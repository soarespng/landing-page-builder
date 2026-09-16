import type { ModelId } from './component-catalog.ts'
import type { SectionAlign, SectionDensity, SectionKind, SectionWidth } from '../types/builder.ts'
import type { ComponentManifest } from '../types/component-system.ts'

export type ComponentCapability='align'|'width'|'density'|'spacing'|'image-position'|'image-treatment'|'columns'|'contrast'
export type ComponentRegistration={
 id:string
 kind:SectionKind
 family:ModelId
 name:string
 capabilities:ComponentCapability[]
 defaults:{align:SectionAlign;width:SectionWidth;density:SectionDensity}
 requiredData:string[]
 renderer:string
 allowedProps:ComponentManifest['allowedProps']
 allowedStyles:ComponentManifest['allowedStyles']
 fallback:ComponentManifest['fallback']
}

const registration=(id:string,family:ModelId,kind:SectionKind,name:string,capabilities:ComponentCapability[],requiredData:string[]):ComponentRegistration=>({id,family,kind,name,capabilities,requiredData,renderer:id,allowedProps:{},allowedStyles:['surface','density','emphasis','shape','layout'],fallback:kind==='navigation'||kind==='hero'||kind==='contact'||kind==='footer'?'default':'omit',defaults:{align:'left',width:'full',density:'normal'}})

export const componentRegistry:ComponentRegistration[]=[
 registration('navigation.inline-editorial','jonatas','navigation','Navegação editorial',['spacing'],['name','phone']),
 registration('hero.full-bleed-editorial','jonatas','hero','Hero editorial com imagem',['align','width','density','spacing','image-position','image-treatment','contrast'],['name','category']),
 registration('content.editorial-profile','jonatas','context','Perfil editorial',['align','width','density','spacing','image-position'],['name']),
 registration('practice.editorial-accordion','jonatas','practice','Acordeão editorial de atuação',['align','width','density','spacing','columns'],['practiceAreas']),
 registration('process.split-sequence','jonatas','process','Processo editorial dividido',['align','width','density','spacing'],['process']),
 registration('social-proof.editorial-grid','jonatas','reputation','Avaliações editoriais',['align','width','density','spacing'],['reputation']),
 registration('location.editorial-map','jonatas','contact','Localização editorial com mapa',['align','width','density','spacing'],['address','phone']),
 registration('footer.editorial-columns','jonatas','footer','Rodapé editorial',['spacing'],['name']),
 registration('navigation.inline-warm','erica','navigation','Navegação warm',['spacing'],['name','phone']),
 registration('hero.split-portrait','erica','hero','Hero dividido com retrato',['align','width','density','spacing','image-position','image-treatment','contrast'],['name','category']),
 registration('practice.interactive-topic-selector','erica','practice','Seletor interativo de assuntos',['align','width','density','spacing'],['practiceAreas']),
 registration('process.horizontal-timeline','erica','process','Linha do tempo horizontal',['align','width','density','spacing','columns'],['process']),
 registration('social-proof.rating-summary','erica','reputation','Resumo de nota e avaliações',['align','width','density','spacing'],['reputation']),
 registration('location.warm-map','erica','contact','Contato warm com mapa',['align','width','density','spacing'],['address','phone']),
 registration('footer.compact-brand','erica','footer','Rodapé compacto de marca',['spacing'],['name']),
 registration('navigation.inline-structured','leticia','navigation','Navegação estruturada',['spacing'],['name','phone']),
 registration('hero.split-media','leticia','hero','Hero dividido com mídia',['align','width','density','spacing','image-position','image-treatment','contrast'],['name','category']),
 registration('content.structured-statement','leticia','context','Statement estruturado',['align','width','density','spacing'],['context']),
 registration('practice.editorial-list','leticia','practice','Lista editorial de atuação',['align','width','density','spacing'],['practiceAreas']),
 registration('process.numbered-grid','leticia','process','Processo numerado em grid',['align','width','density','spacing'],['process']),
 registration('social-proof.compact-grid','leticia','reputation','Galeria compacta de avaliações',['align','width','density','spacing'],['reputation']),
 registration('faq.wide-accordion','leticia','faq','FAQ em acordeão amplo',['align','width','density','spacing','columns'],['faq']),
 registration('location.structured-map','leticia','contact','Localização estruturada com mapa',['align','width','density','spacing'],['address','phone']),
 registration('footer.structured-columns','leticia','footer','Rodapé estruturado',['spacing'],['name']),
]

export const registeredComponent=(family:ModelId,kind:SectionKind)=>componentRegistry.find(component=>component.family===family&&component.kind===kind)
export const componentById=(id:string)=>componentRegistry.find(component=>component.id===id)
export const componentForRenderer=(renderer:string)=>componentRegistry.find(component=>component.renderer===renderer)
