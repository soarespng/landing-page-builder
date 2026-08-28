import type { ModelId } from './component-catalog.ts'
import type { SectionAlign, SectionDensity, SectionKind, SectionWidth } from '../types/builder.ts'

export type ComponentCapability='align'|'width'|'density'|'spacing'|'image-position'|'image-treatment'|'columns'|'contrast'
export type ComponentRegistration={
 id:string
 kind:SectionKind
 family:ModelId
 name:string
 capabilities:ComponentCapability[]
 defaults:{align:SectionAlign;width:SectionWidth;density:SectionDensity}
 requiredData:string[]
}

const registration=(family:ModelId,kind:SectionKind,name:string,capabilities:ComponentCapability[],requiredData:string[]):ComponentRegistration=>({id:`${family}-${kind}`,family,kind,name,capabilities,requiredData,defaults:{align:'left',width:'full',density:'normal'}})

export const componentRegistry:ComponentRegistration[]=[
 registration('jonatas','navigation','Navegação editorial',['spacing'],['name','phone']),
 registration('jonatas','hero','Hero documental',['align','width','density','spacing','image-position','image-treatment','contrast'],['name','category']),
 registration('jonatas','context','Sobre documental',['align','width','density','spacing','image-position'],['name']),
 registration('jonatas','practice','Índice de atuação',['align','width','density','spacing','columns'],['practiceAreas']),
 registration('jonatas','process','Processo sequencial',['align','width','density','spacing'],['process']),
 registration('jonatas','reputation','Reputação discreta',['align','width','density','spacing'],['reputation']),
 registration('jonatas','contact','Contato documental',['align','width','density','spacing'],['address','phone']),
 registration('jonatas','footer','Rodapé institucional',['spacing'],['name']),
 registration('erica','navigation','Navegação flutuante',['spacing'],['name','phone']),
 registration('erica','hero','Hero especialista',['align','width','density','spacing','image-position','image-treatment','contrast'],['name','category']),
 registration('erica','practice','Navegador por situações',['align','width','density','spacing'],['practiceAreas']),
 registration('erica','process','Jornada visual',['align','width','density','spacing','columns'],['process']),
 registration('erica','reputation','Reputação quantitativa',['align','width','density','spacing'],['reputation']),
 registration('erica','contact','Contato direto',['align','width','density','spacing'],['address','phone']),
 registration('erica','footer','Rodapé especialista',['spacing'],['name']),
 registration('leticia','navigation','Navegação acolhedora',['spacing'],['name','phone']),
 registration('leticia','hero','Hero orgânico',['align','width','density','spacing','image-position','image-treatment','contrast'],['name','category']),
 registration('leticia','context','Contexto humano',['align','width','density','spacing'],['context']),
 registration('leticia','practice','Lista editorial',['align','width','density','spacing'],['practiceAreas']),
 registration('leticia','process','Caminho orientado',['align','width','density','spacing'],['process']),
 registration('leticia','reputation','Reputação unificada',['align','width','density','spacing'],['reputation']),
 registration('leticia','faq','FAQ acolhedor',['align','width','density','spacing','columns'],['faq']),
 registration('leticia','contact','Contato com mapa',['align','width','density','spacing'],['address','phone']),
 registration('leticia','footer','Rodapé acolhedor',['spacing'],['name']),
]

export const registeredComponent=(family:ModelId,kind:SectionKind)=>componentRegistry.find(component=>component.family===family&&component.kind===kind)
