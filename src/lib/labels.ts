import { componentRegistry } from '../data/component-registry.ts'
import type { CopyIntent, SectionSemanticRole, VisualAnchor } from '../studio/runtime/studio-types.ts'
import type { SiteContent } from '../types/project.ts'
import type { ThemeRecipe } from '../types/visual-system.ts'

export const unspecifiedLabel='Não especificado'

const editorialArea={familia:'Direito de Família',previdenciario:'Direito Previdenciário',trabalhista:'Direito Trabalhista',civil:'Direito Civil',criminal:'Direito Criminal',imobiliario:'Direito Imobiliário','Advocacia geral':'Atuação jurídica geral'} as const
const copyIntent={direct:'Direta','problem-led':'Orientada pelo problema',editorial:'Editorial',institutional:'Institucional',authority:'Autoridade',conversational:'Conversacional'} as const satisfies Record<CopyIntent,string>
const primaryVisualAnchor={heroTypography:'Tipografia do hero',heroImage:'Imagem do hero',portrait:'Retrato',oversizedQuote:'Citação em destaque',reputation:'Prova social',editorialNumber:'Número editorial',fullBleedImage:'Imagem em largura total',statement:'Manifesto'} as const satisfies Record<VisualAnchor,string>
const catalogComponentId=Object.fromEntries(componentRegistry.map(component=>[component.id,component.name])) as Record<string,string>
const semanticRole={identity:'Identidade',problem:'Problema','practice-areas':'Áreas de atuação',authority:'Autoridade',process:'Processo',reputation:'Reputação',testimonial:'Depoimento',education:'Conteúdo educativo',faq:'Perguntas frequentes',location:'Localização',conversion:'Conversão',contact:'Contato'} as const satisfies Record<SectionSemanticRole,string>
const composition={'split-image':'Texto e imagem','image-led':'Conduzida por imagem','editorial-text':'Texto editorial','map-side':'Mapa lateral','textual-contact':'Contato textual',navigation:'Navegação',context:'Contexto',practice:'Áreas de atuação',process:'Processo',documents:'Documentos',reputation:'Avaliações',faq:'Perguntas frequentes',footer:'Rodapé',split:'Dividida',compact:'Compacta',direct:'Direta',default:'Padrão'} as const
const warningCode={BUSINESS_PERMANENTLY_CLOSED:'Negócio permanentemente fechado',NO_USABLE_IMAGE:'Nenhuma imagem utilizável',CTA_UNAVAILABLE:'Ação principal indisponível',HEADLINE_TOO_LONG:'Título acima do tamanho recomendado',DESCRIPTION_LONG:'Descrição acima do tamanho recomendado',MISSING_EXPECTED_MEDIA:'Mídia esperada ausente',MAP_UNAVAILABLE:'Mapa indisponível',RATING_UNAVAILABLE:'Avaliação indisponível',MISSING_BUSINESS_NAME:'Nome do negócio ausente',CLOSED_BUSINESS:'Negócio fechado',NO_PRIMARY_CTA:'Ação principal ausente',WEAK_SOCIAL_PROOF:'Prova social insuficiente'} as const
type EditorialSource=SiteContent['editorial']['sources'][string]
const editorialSource={maps:'Google Maps','editorial-area':'Conteúdo editorial por área','editorial-general':'Conteúdo editorial geral',user:'Informado pelo usuário',pending:'Confirmação pendente'} as const satisfies Record<EditorialSource,string>
const editorialField={headline:'Título principal',introduction:'Introdução',primaryCta:'Ação principal',context:'Contexto',practiceAreas:'Áreas de atuação',process:'Processo',documents:'Documentos',guidance:'Orientações',faq:'Perguntas frequentes',contact:'Contato'} as const
type RecipeArchetype=ThemeRecipe['archetype']
const recipeArchetype={institutional:'Institucional',boutique:'Boutique',contentious:'Contencioso','digital-first':'Digital'} as const satisfies Record<RecipeArchetype,string>

export const labelMaps={editorialArea,copyIntent,primaryVisualAnchor,catalogComponentId,semanticRole,composition,warningCode,editorialSource,editorialField,recipeArchetype} as const
export type LabelDomain=keyof typeof labelMaps
export function displayLabel(domain:LabelDomain,value:unknown):string{if(typeof value!=='string'||!value)return unspecifiedLabel;return(labelMaps[domain] as Record<string,string>)[value]||unspecifiedLabel}

export const studioMessages={catalogCorrupted:'O catálogo salvo está corrompido. Os componentes nativos continuam disponíveis, mas o catálogo personalizado precisa ser corrigido ou importado novamente.',componentManifestMissing:'O componente selecionado não existe mais no catálogo. Atualize a lista e tente novamente.',componentRendererUnknown:'Este componente usa uma estrutura de renderização que não está instalada no projeto.',componentRoleDuplicate:'Já existe uma seção com esta função na página. Remova a atual antes de adicionar outra.',componentAdded:(name:string)=>`${name} foi adicionado à página.`} as const
