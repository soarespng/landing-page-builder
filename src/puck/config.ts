import type { Config, ComponentConfig } from '@puckeditor/core'
import { cloneElement, createElement, isValidElement } from 'react'
import { EditorialFinalCta, EditorialFooter, EditorialFullBleedHero, EditorialLocation, EditorialMobileContact, EditorialNavigation, EditorialPracticeAccordion, EditorialProcess, EditorialProfile, EditorialReviews, type EditorialIdentity, type EditorialLink, type EditorialSituation, type EditorialStep } from '../components/library/editorial-forest'
import { WarmCompactFooter, WarmHorizontalProcess, WarmInteractiveTopics, WarmLocation, WarmNavigation, WarmSocialProof, WarmSplitPortraitHero, type WarmCase, type WarmIdentity, type WarmJourneyStep, type WarmLink, type WarmLocationData } from '../components/library/warm-burgundy'
import { StructuredCompactReviews, StructuredFooter, StructuredLocationMap, StructuredNavigation, StructuredNumberedProcess, StructuredPracticeList, StructuredSplitMediaHero, StructuredStatement, StructuredWideFaq, type StructuredArea, type StructuredFaqItem, type StructuredIdentity, type StructuredLocation, type StructuredReview, type StructuredStep } from '../components/library/navy-mint'
import { getBestReviews, getSupportedPracticeAreas, resolvePrimaryCta } from '../studio/data/business-selectors'
import type { NormalizedBusiness } from '../studio/data/business-schema'
import { getContentAvailability } from '../studio/data/content-availability'
import { familyForIdentity, type VisualIdentityId } from '../data/visual-identities'
import { identityRootProps, identityStyle, type IdentityRootProps } from './identities'
import {mapEmbedHref} from '../components/library/location-contact'
import {creativeComponents,type CreativeComponents} from './creative-components'
import {flexibleComponents,type FlexibleComponents} from './flexible-components'
import {withSectionControls,type SectionLayout} from './section-controls'

type PracticeAccordionProps={identity?:EditorialIdentity;situations:EditorialSituation[]}
type FullBleedHeroProps={identity?:EditorialIdentity;image?:string;headline?:string;introduction?:string;cta?:string}
type NavigationProps={identity?:EditorialIdentity;links:EditorialLink[]}
type ProfileProps={identity?:EditorialIdentity;image?:string}
type ProcessProps={identity?:EditorialIdentity;steps:EditorialStep[]}
type ReviewItem={name?:string;text:string;stars?:number}
type ReviewsProps={rating:number;count:number;reviews:ReviewItem[];google?:string}
type EditorialLocationProps={identity?:EditorialIdentity}
type EditorialFooterProps={identity?:EditorialIdentity;links:EditorialLink[]}
type WarmNavigationProps={identity?:WarmIdentity;links:WarmLink[];showReviews:boolean}
type WarmHeroProps={identity?:WarmIdentity;image?:string;imageAlt?:string;imageMode?:'portrait'|'editorial';headline:string;introduction:string;cta?:string;rating?:number;reviewCount?:number;showReviewCount:boolean}
type WarmPracticeProps={identity?:WarmIdentity;cases:WarmCase[];heading?:string;introduction?:string}
type WarmProcessProps={steps:WarmJourneyStep[];heading?:string;introduction?:string}
type WarmReviewsProps={google:string;review:string;rating?:number;count?:number;distribution?:Record<1|2|3|4|5,number>;tags:string[];reviews:ReviewItem[]}
type WarmLocationProps={identity?:WarmIdentity;location:WarmLocationData}
type WarmFooterProps={identity?:WarmIdentity}
type StructuredNavigationProps={identity?:StructuredIdentity;showReviews:boolean}
type StructuredHeroProps={identity?:StructuredIdentity;image?:string;headline:string;introduction:string;cta?:string;rating?:number;reviewCount?:number}
type StructuredStatementProps={}
type StructuredPracticeProps={identity?:StructuredIdentity;areas:StructuredArea[]}
type StructuredProcessProps={steps:StructuredStep[]}
type StructuredReviewsProps={rating:number;count:number;reviews:StructuredReview[];mapsHref:string}
type StructuredFaqProps={items:StructuredFaqItem[];heading?:string}
type StructuredLocationProps={identity?:StructuredIdentity;location:StructuredLocation;cta?:string}
type StructuredFooterProps={identity?:StructuredIdentity;website:string;mapsHref:string}
type BaseComponents=CreativeComponents & FlexibleComponents & {
 'navigation.inline-editorial':NavigationProps
 'practice.editorial-accordion':PracticeAccordionProps
 'hero.full-bleed-editorial':FullBleedHeroProps
 'content.editorial-profile':ProfileProps
 'process.split-sequence':ProcessProps
 'social-proof.editorial-grid':ReviewsProps
 'location.editorial-map':EditorialLocationProps
 'footer.editorial-columns':EditorialFooterProps
 'navigation.inline-warm':WarmNavigationProps
 'hero.split-portrait':WarmHeroProps
 'practice.interactive-topic-selector':WarmPracticeProps
 'process.horizontal-timeline':WarmProcessProps
 'social-proof.rating-summary':WarmReviewsProps
 'location.warm-map':WarmLocationProps
 'footer.compact-brand':WarmFooterProps
 'navigation.inline-structured':StructuredNavigationProps
 'hero.split-media':StructuredHeroProps
 'content.structured-statement':StructuredStatementProps
 'practice.editorial-list':StructuredPracticeProps
 'process.numbered-grid':StructuredProcessProps
 'social-proof.compact-grid':StructuredReviewsProps
 'faq.wide-accordion':StructuredFaqProps
 'location.structured-map':StructuredLocationProps
 'footer.structured-columns':StructuredFooterProps
}
type ProofComponents = { [K in keyof BaseComponents]: BaseComponents[K] & { layout?: SectionLayout } }
export type { ProofComponents }

const businessFrom=(metadata:Record<string,unknown>)=>metadata.business as NormalizedBusiness
const identityFrom=(business:NormalizedBusiness):EditorialIdentity=>({
 name:business.identity.name,
 role:business.identity.primaryCategory||'Advocacia',
 initials:business.identity.name.split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase(),
 city:business.location?.city||'',
 whatsappHref:resolvePrimaryCta(business)?.href||'',
 mapsHref:business.location?.mapsUrl||'',
 mapEmbed:'',reviewHref:'',addressLines:business.location?.address?[business.location.address]:[],
 hours:business.hours.regular[0]?.hours||'',
})
const emptyBusiness:NormalizedBusiness={identity:{name:'',categories:[]},contact:{},media:{images:[],ownerUpdateImages:[],reviewerImages:[]},hours:{regular:[],additional:{}},social:{},updates:[],additionalInfo:[],metadata:{temporarilyClosed:false,permanentlyClosed:false},id:'',raw:{}}
const emptyIdentity=identityFrom(emptyBusiness)
const warmIdentityFrom=(business:NormalizedBusiness):WarmIdentity=>({name:business.identity.name,role:business.identity.primaryCategory||'Advocacia',initials:business.identity.name.split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase(),city:business.location?.city||'',phoneDisplay:business.contact.phoneDisplay||'',whatsappHref:resolvePrimaryCta(business)?.href||''})
const emptyWarmIdentity=warmIdentityFrom(emptyBusiness)
const structuredIdentityFrom=(business:NormalizedBusiness):StructuredIdentity=>({name:business.identity.name,role:business.identity.primaryCategory||'Advocacia',initials:business.identity.name.split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase(),city:business.location?.city||'',whatsappHref:resolvePrimaryCta(business)?.href||'',hours:business.hours.regular[0]?.hours||''})
const emptyStructuredIdentity=structuredIdentityFrom(emptyBusiness)
const mapEmbedFrom=(business:NormalizedBusiness)=>mapEmbedHref(business.location?.address||'',typeof business.raw.mapEmbed==='string'?business.raw.mapEmbed:'')
const reviewHrefFrom=(business:NormalizedBusiness)=>{const placeId=typeof business.raw.placeId==='string'?business.raw.placeId.trim():'';return placeId?`https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`:''}

const components:Config<ProofComponents>['components']={
 ...flexibleComponents,
 ...creativeComponents,
 'navigation.inline-editorial':{
  label:'Navegação editorial',
  fields:{links:{type:'array',label:'Links',arrayFields:{href:{type:'text',label:'Destino'},label:{type:'text',label:'Texto'}},defaultItemProps:{href:'#',label:'Novo link'},getItemSummary:item=>item.label}},
  defaultProps:{identity:emptyIdentity,links:[]},
  resolveData(data,{metadata}){const business=businessFrom(metadata);return{props:{...data.props,identity:identityFrom(business),links:[{href:'#inicio',label:'Início'},{href:'#atuacao',label:'Atuação'},{href:'#primeira-conversa',label:'Como funciona'}]},readOnly:{identity:true,links:true}}},
  render:props=>createElement(EditorialNavigation,{identity:props.identity||emptyIdentity,links:props.links}),
 },
 'practice.editorial-accordion':{
  label:'Acordeão editorial de atuação',
  defaultProps:{identity:emptyIdentity,situations:[]},
  resolveData(data,{metadata}){const business=businessFrom(metadata);const areas=getSupportedPracticeAreas(business);return{props:{...data.props,identity:identityFrom(business),situations:areas.map((area,index)=>({id:`area-${index}`,label:area.label,eyebrow:'Análise do contexto',title:`Quando ${area.label.toLowerCase()} precisa de orientação?`,copy:'A situação deve ser compreendida a partir dos fatos, documentos e informações disponíveis.',items:['Fatos e datas relevantes','Documentos disponíveis','Dúvidas e próximos passos']}))}}},
  render:props=>createElement(EditorialPracticeAccordion,{identity:props.identity||emptyIdentity,situations:props.situations}),
 },
 'hero.full-bleed-editorial':{
  label:'Hero editorial com imagem',
   fields:{image:{type:'text',label:'Imagem'},headline:{type:'text',label:'Título'},introduction:{type:'textarea',label:'Introdução'},cta:{type:'text',label:'Ação principal'}},
   defaultProps:{identity:emptyIdentity},
   resolveFields(data,{fields,metadata}){return getContentAvailability(businessFrom(metadata)).hasPrimaryImage?fields:{...fields,image:{...fields.image!,visible:false}}},
   resolveData(data,{metadata,changed}){const business=businessFrom(metadata);const action=resolvePrimaryCta(business);return{props:{...data.props,identity:identityFrom(business),image:business.media.primaryImage,headline:changed.headline?data.props.headline:business.identity.description||undefined,introduction:changed.introduction?data.props.introduction:business.identity.subtitle||undefined,cta:action?.label},readOnly:{identity:true,image:true,cta:true}}},
   render:props=>createElement(EditorialFullBleedHero,{identity:props.identity||emptyIdentity,image:props.image,headline:props.headline,introduction:props.introduction,cta:props.cta}),
  },
 'content.editorial-profile':{
  label:'Perfil editorial',
  fields:{image:{type:'text',label:'Imagem institucional'}},
  defaultProps:{identity:emptyIdentity},
  resolveFields(data,{fields,metadata}){return getContentAvailability(businessFrom(metadata)).hasPrimaryImage?fields:{...fields,image:{...fields.image!,visible:false}}},
  resolveData(data,{metadata}){const business=businessFrom(metadata);return{props:{...data.props,identity:identityFrom(business),image:business.media.primaryImage},readOnly:{identity:true,image:true}}},
  render:props=>createElement(EditorialProfile,{identity:props.identity||emptyIdentity,image:props.image}),
 },
 'process.split-sequence':{
  label:'Processo editorial dividido',
  fields:{steps:{type:'array',label:'Etapas',min:2,max:4,arrayFields:{title:{type:'text',label:'Título'},description:{type:'textarea',label:'Descrição'}},defaultItemProps:{title:'Nova etapa',description:''},getItemSummary:item=>item.title}},
  defaultProps:{identity:emptyIdentity,steps:[]},
  resolveData(data,{metadata}){const business=businessFrom(metadata);const area=business.identity.primaryCategory||'a situação';return{props:{...data.props,identity:identityFrom(business),steps:[{title:'Conversa inicial',description:`Apresente ${area.toLowerCase()} e os acontecimentos principais.`},{title:'Organização das informações',description:'Datas e documentos relevantes são reunidos para contextualizar a análise.'},{title:'Definição do próximo passo',description:'As possibilidades e as informações ainda necessárias são explicadas com clareza.'}]},readOnly:{identity:true}}},
  render:props=>createElement(EditorialProcess,{identity:props.identity||emptyIdentity,steps:props.steps}),
 },
 'social-proof.editorial-grid':{
  label:'Avaliações editoriais',
  fields:{rating:{type:'number',label:'Nota',min:0,max:5},count:{type:'number',label:'Quantidade'},reviews:{type:'array',label:'Avaliações',max:3,arrayFields:{name:{type:'text',label:'Nome'},text:{type:'textarea',label:'Avaliação'},stars:{type:'number',label:'Estrelas',min:0,max:5}},defaultItemProps:{name:'',text:'',stars:5},getItemSummary:item=>item.name||'Avaliação'},google:{type:'text',label:'Google Maps'}},
  defaultProps:{rating:0,count:0,reviews:[]},
  resolveFields(data,{fields,metadata}){const availability=getContentAvailability(businessFrom(metadata));return availability.hasReviews?fields:{...fields,reviews:{...fields.reviews,visible:false},google:{...fields.google!,visible:false}}},
  resolveData(data,{metadata}){const business=businessFrom(metadata);return{props:{...data.props,rating:business.reputation?.rating||0,count:business.reputation?.reviewsCount||0,reviews:getBestReviews(business,3),google:business.location?.mapsUrl},readOnly:{rating:true,count:true,reviews:true,google:true}}},
  resolvePermissions(data){return{edit:data.props.reviews.length>0}},
  render:props=>createElement(EditorialReviews,{rating:props.rating,count:props.count,reviews:props.reviews,google:props.google}),
 },
 'location.editorial-map':{
  label:'Localização editorial com mapa',
  defaultProps:{identity:emptyIdentity},
  resolveData(data,{metadata}){const business=businessFrom(metadata);const identity=identityFrom(business);return{props:{...data.props,identity:{...identity,mapEmbed:mapEmbedFrom(business)}},readOnly:{identity:true}}},
  resolvePermissions(data){const identity=data.props.identity||emptyIdentity;return{edit:Boolean(identity.addressLines.length||identity.city||identity.whatsappHref)}},
  render:props=>createElement('div',null,createElement(EditorialLocation,{identity:props.identity||emptyIdentity}),createElement(EditorialFinalCta,{identity:props.identity||emptyIdentity})),
 },
 'footer.editorial-columns':{
  label:'Rodapé editorial',
  fields:{links:{type:'array',label:'Links',arrayFields:{href:{type:'text',label:'Destino'},label:{type:'text',label:'Texto'}},defaultItemProps:{href:'#',label:'Novo link'},getItemSummary:item=>item.label}},
  defaultProps:{identity:emptyIdentity,links:[]},
  resolveData(data,{metadata}){const business=businessFrom(metadata);return{props:{...data.props,identity:identityFrom(business),links:[{href:'#inicio',label:'Início'},{href:'#sobre',label:'Sobre'},{href:'#atuacao',label:'Atuação'},{href:'#primeira-conversa',label:'Como funciona'},{href:'#localizacao',label:'Localização'}]},readOnly:{identity:true,links:true}}},
  render:props=>createElement('div',null,createElement(EditorialFooter,{identity:props.identity||emptyIdentity,links:props.links}),createElement(EditorialMobileContact,{identity:props.identity||emptyIdentity})),
 },
 'navigation.inline-warm':{
  label:'Navegação warm',
  fields:{links:{type:'array',label:'Links',arrayFields:{href:{type:'text',label:'Destino'},label:{type:'text',label:'Texto'}},defaultItemProps:{href:'#',label:'Novo link'},getItemSummary:item=>item.label},showReviews:{type:'radio',label:'Link de avaliações',options:[{label:'Exibir',value:true},{label:'Ocultar',value:false}]}},
  defaultProps:{identity:emptyWarmIdentity,links:[],showReviews:false},
  resolveFields(data,{fields,metadata}){return getContentAvailability(businessFrom(metadata)).hasStrongSocialProof?fields:{...fields,showReviews:{...fields.showReviews,visible:false}}},
  resolveData(data,{metadata}){const business=businessFrom(metadata);const availability=getContentAvailability(business);return{props:{...data.props,identity:warmIdentityFrom(business),links:[{href:'#situacoes',label:'Situações'},{href:'#jornada',label:'Atendimento'},{href:'#avaliacoes',label:'Avaliações'},{href:'#localizacao',label:'Localização'}],showReviews:availability.hasStrongSocialProof},readOnly:{identity:true,links:true,showReviews:true}}},
  render:props=>createElement(WarmNavigation,{identity:props.identity||emptyWarmIdentity,links:props.links,showReviews:props.showReviews}),
 },
 'hero.split-portrait':{
  label:'Hero dividido com retrato',
  fields:{image:{type:'text',label:'Imagem'},headline:{type:'text',label:'Título'},introduction:{type:'textarea',label:'Introdução'},cta:{type:'text',label:'Ação principal'},rating:{type:'number',label:'Nota',min:0,max:5},reviewCount:{type:'number',label:'Avaliações',min:0},showReviewCount:{type:'radio',label:'Contagem pública',options:[{label:'Exibir',value:true},{label:'Ocultar',value:false}]}},
  defaultProps:{identity:emptyWarmIdentity,headline:'Orientação jurídica para decisões mais claras.',introduction:'Uma conversa inicial organiza o contexto e ajuda a compreender os próximos passos.',showReviewCount:false},
  resolveFields(data,{fields,metadata}){const availability=getContentAvailability(businessFrom(metadata));return{...fields,image:{...fields.image!,visible:availability.hasPrimaryImage},rating:{...fields.rating!,visible:availability.hasMeaningfulRating},reviewCount:{...fields.reviewCount!,visible:availability.hasStrongSocialProof},showReviewCount:{...fields.showReviewCount,visible:availability.hasStrongSocialProof}}},
  resolveData(data,{metadata,changed}){const business=businessFrom(metadata);const availability=getContentAvailability(business);const action=resolvePrimaryCta(business);return{props:{...data.props,identity:warmIdentityFrom(business),image:business.media.primaryImage,headline:changed.headline?data.props.headline:business.identity.description||data.props.headline||'Orientação jurídica para decisões mais claras.',introduction:changed.introduction?data.props.introduction:business.identity.subtitle||data.props.introduction||'Uma conversa inicial organiza o contexto e ajuda a compreender os próximos passos.',cta:action?.label,rating:availability.hasMeaningfulRating?business.reputation?.rating:undefined,reviewCount:availability.hasStrongSocialProof?business.reputation?.reviewsCount:undefined,showReviewCount:availability.hasStrongSocialProof},readOnly:{identity:true,image:true,cta:true,rating:true,reviewCount:true,showReviewCount:true}}},
  render:props=>createElement(WarmSplitPortraitHero,{...props,identity:props.identity||emptyWarmIdentity}),
 },
 'practice.interactive-topic-selector':{
  label:'Seletor interativo de assuntos',
  fields:{cases:{type:'array',label:'Assuntos',min:1,max:5,arrayFields:{icon:{type:'text',label:'Índice'},question:{type:'text',label:'Pergunta'},title:{type:'text',label:'Título'},text:{type:'textarea',label:'Descrição'},points:{type:'array',label:'Pontos',arrayFields:{value:{type:'text',label:'Ponto'}}}},defaultItemProps:{icon:'01',question:'Preciso de orientação',title:'Situação jurídica',text:'',points:[]},getItemSummary:item=>item.title}},
  defaultProps:{identity:emptyWarmIdentity,cases:[]},
  resolveData(data,{metadata}){const business=businessFrom(metadata);const areas=getSupportedPracticeAreas(business);return{props:{...data.props,identity:warmIdentityFrom(business),cases:areas.map((area,index)=>({icon:String(index+1).padStart(2,'0'),question:`Preciso de ${area.label.toLowerCase()}`,title:area.label,text:'A situação deve ser compreendida a partir dos fatos, documentos e informações disponíveis.',points:['Compreensão do histórico','Conferência dos documentos','Avaliação das medidas possíveis']}))},readOnly:{identity:true}}},
  resolvePermissions(data){return{edit:data.props.cases.length>0}},
  render:props=>createElement(WarmInteractiveTopics,{...props,identity:props.identity||emptyWarmIdentity}),
 },
 'process.horizontal-timeline':{
  label:'Linha do tempo horizontal',
  fields:{steps:{type:'array',label:'Etapas',min:2,max:4,arrayFields:{title:{type:'text',label:'Título'},description:{type:'textarea',label:'Descrição'},icon:{type:'select',label:'Ícone',options:[{label:'Conversa',value:'message'},{label:'Agenda',value:'calendar'},{label:'Proteção',value:'shield'},{label:'Cuidado',value:'care'}]}},defaultItemProps:{title:'Nova etapa',description:'',icon:'message'},getItemSummary:item=>item.title}},
  defaultProps:{steps:[]},
  resolveData(data,{metadata}){const business=businessFrom(metadata);const area=business.identity.primaryCategory||'a situação';return{props:{...data.props,steps:[{icon:'message',title:'Conversa inicial',description:`Apresente ${area.toLowerCase()} e os acontecimentos principais.`},{icon:'calendar',title:'Organização das informações',description:'Datas e documentos relevantes são reunidos para contextualizar a análise.'},{icon:'shield',title:'Análise responsável',description:'As possibilidades são consideradas a partir das informações disponíveis.'},{icon:'care',title:'Próximo passo',description:'As orientações e informações ainda necessárias são explicadas com clareza.'}]}}},
  render:props=>createElement(WarmHorizontalProcess,props),
 },
 'social-proof.rating-summary':{
  label:'Resumo de nota e avaliações',
  fields:{rating:{type:'number',label:'Nota',min:0,max:5},count:{type:'number',label:'Quantidade',min:0},reviews:{type:'array',label:'Avaliações',max:3,arrayFields:{name:{type:'text',label:'Nome'},text:{type:'textarea',label:'Avaliação'},stars:{type:'number',label:'Estrelas',min:0,max:5}},defaultItemProps:{name:'',text:'',stars:5},getItemSummary:item=>item.name||'Avaliação'},tags:{type:'array',label:'Termos recorrentes',arrayFields:{value:{type:'text',label:'Termo'}}},google:{type:'text',label:'Google Maps'},review:{type:'text',label:'Publicar avaliação'}},
  defaultProps:{google:'',review:'',tags:[],reviews:[]},
  resolveFields(data,{fields,metadata}){const availability=getContentAvailability(businessFrom(metadata));return{...fields,rating:{...fields.rating!,visible:availability.hasMeaningfulRating},count:{...fields.count!,visible:availability.hasStrongSocialProof},reviews:{...fields.reviews,visible:availability.hasReviews},tags:{...fields.tags,visible:availability.hasReviewTags},review:{...fields.review!,visible:Boolean(reviewHrefFrom(businessFrom(metadata)))}}},
  resolveData(data,{metadata}){const business=businessFrom(metadata);const availability=getContentAvailability(business);return{props:{...data.props,google:business.location?.mapsUrl||'',review:reviewHrefFrom(business),rating:availability.hasMeaningfulRating?business.reputation?.rating:undefined,count:availability.hasStrongSocialProof?business.reputation?.reviewsCount:undefined,distribution:business.reputation?.distribution,tags:business.reputation?.tags.filter(tag=>tag.count>=3).slice(0,6).map(tag=>tag.label)||[],reviews:getBestReviews(business,3)},readOnly:{rating:true,count:true,distribution:true,tags:true,reviews:true,google:true,review:true}}},
  resolvePermissions(data){return{edit:data.props.rating!==undefined&&data.props.count!==undefined}},
  render:props=>createElement(WarmSocialProof,{google:props.google,review:props.review,rating:props.rating,count:props.count,distribution:props.distribution,tags:props.tags,reviews:props.reviews}),
 },
 'location.warm-map':{
  label:'Contato warm com mapa',
  fields:{location:{type:'object',label:'Localização',objectFields:{headline:{type:'text',label:'Título'},address:{type:'text',label:'Endereço'},city:{type:'text',label:'Cidade'},hours:{type:'text',label:'Horário'},mapEmbed:{type:'text',label:'Mapa'},mapsHref:{type:'text',label:'Google Maps'},cta:{type:'text',label:'Ação'}}}},
  defaultProps:{identity:emptyWarmIdentity,location:{headline:'Vamos compreender o contexto e organizar o próximo passo.',address:'',city:'',hours:'',mapEmbed:'',mapsHref:''}},
  resolveData(data,{metadata}){const business=businessFrom(metadata);return{props:{...data.props,identity:warmIdentityFrom(business),location:{headline:'Vamos compreender o contexto e organizar o próximo passo.',address:business.location?.address||'',city:business.location?.city||'',hours:business.hours.regular[0]?.hours||'',mapEmbed:mapEmbedFrom(business),mapsHref:business.location?.mapsUrl||'',cta:resolvePrimaryCta(business)?.label}},readOnly:{identity:true,location:true}}},
  resolvePermissions(data){return{edit:Boolean(data.props.location.address||data.props.location.city||data.props.identity?.whatsappHref)}},
  render:props=>createElement(WarmLocation,{identity:props.identity||emptyWarmIdentity,location:props.location}),
 },
 'footer.compact-brand':{
  label:'Rodapé compacto de marca',
  defaultProps:{identity:emptyWarmIdentity},
  resolveData(data,{metadata}){return{props:{...data.props,identity:warmIdentityFrom(businessFrom(metadata))},readOnly:{identity:true}}},
  render:props=>createElement(WarmCompactFooter,{identity:props.identity||emptyWarmIdentity}),
 },
 'navigation.inline-structured':{
  label:'Navegação estruturada',
  fields:{showReviews:{type:'radio',label:'Link de avaliações',options:[{label:'Exibir',value:true},{label:'Ocultar',value:false}]}},
  defaultProps:{identity:emptyStructuredIdentity,showReviews:false},
  resolveFields(data,{fields,metadata}){return getContentAvailability(businessFrom(metadata)).hasStrongSocialProof?fields:{...fields,showReviews:{...fields.showReviews,visible:false}}},
  resolveData(data,{metadata}){const business=businessFrom(metadata);return{props:{...data.props,identity:structuredIdentityFrom(business),showReviews:getContentAvailability(business).hasStrongSocialProof},readOnly:{identity:true,showReviews:true}}},
  render:props=>createElement('div',{className:'los-page puck-structured'},createElement(StructuredNavigation,{identity:props.identity||emptyStructuredIdentity,showReviews:props.showReviews})),
 },
 'hero.split-media':{
  label:'Hero dividido com mídia',
  fields:{image:{type:'text',label:'Imagem'},headline:{type:'text',label:'Título'},introduction:{type:'textarea',label:'Introdução'},cta:{type:'text',label:'Ação principal'},rating:{type:'number',label:'Nota',min:0,max:5},reviewCount:{type:'number',label:'Avaliações',min:0}},
  defaultProps:{identity:emptyStructuredIdentity,headline:'Clareza jurídica para compreender o cenário.',introduction:'Uma conversa inicial organiza os fatos e ajuda a identificar os próximos passos.'},
  resolveFields(data,{fields,metadata}){const availability=getContentAvailability(businessFrom(metadata));return{...fields,image:{...fields.image!,visible:availability.hasPrimaryImage},rating:{...fields.rating!,visible:availability.hasMeaningfulRating},reviewCount:{...fields.reviewCount!,visible:availability.hasStrongSocialProof}}},
  resolveData(data,{metadata,changed}){const business=businessFrom(metadata);const availability=getContentAvailability(business);return{props:{...data.props,identity:structuredIdentityFrom(business),image:business.media.primaryImage,headline:changed.headline?data.props.headline:business.identity.description||data.props.headline||'Clareza jurídica para compreender o cenário.',introduction:changed.introduction?data.props.introduction:business.identity.subtitle||data.props.introduction||'Uma conversa inicial organiza os fatos e ajuda a identificar os próximos passos.',cta:resolvePrimaryCta(business)?.label,rating:availability.hasMeaningfulRating?business.reputation?.rating:undefined,reviewCount:availability.hasStrongSocialProof?business.reputation?.reviewsCount:undefined},readOnly:{identity:true,image:true,cta:true,rating:true,reviewCount:true}}},
  render:props=>createElement('div',{className:'los-page puck-structured'},createElement(StructuredSplitMediaHero,{identity:props.identity||emptyStructuredIdentity,image:props.image,headline:props.headline,introduction:props.introduction,cta:props.cta,rating:props.rating,reviewCount:props.reviewCount})),
 },
 'content.structured-statement':{
  label:'Statement estruturado',
  defaultProps:{},
  render:()=>createElement('div',{className:'los-page puck-structured'},createElement(StructuredStatement)),
 },
 'practice.editorial-list':{
  label:'Lista editorial de atuação',
  fields:{areas:{type:'array',label:'Áreas',min:1,max:6,arrayFields:{title:{type:'text',label:'Título'},description:{type:'textarea',label:'Descrição'}},defaultItemProps:{title:'Nova área',description:''},getItemSummary:item=>item.title}},
  defaultProps:{identity:emptyStructuredIdentity,areas:[]},
  resolveData(data,{metadata}){const business=businessFrom(metadata);return{props:{...data.props,identity:structuredIdentityFrom(business),areas:getSupportedPracticeAreas(business).map(area=>({title:area.label,description:'O contexto, os documentos e as informações disponíveis orientam a análise inicial.'}))},readOnly:{identity:true}}},
  resolvePermissions(data){return{edit:data.props.areas.length>0}},
  render:props=>createElement('div',{className:'los-page puck-structured'},createElement(StructuredPracticeList,{identity:props.identity||emptyStructuredIdentity,areas:props.areas})),
 },
 'process.numbered-grid':{
  label:'Processo numerado em grid',
  fields:{steps:{type:'array',label:'Etapas',min:2,max:3,arrayFields:{title:{type:'text',label:'Título'},description:{type:'textarea',label:'Descrição'}},defaultItemProps:{title:'Nova etapa',description:''},getItemSummary:item=>item.title}},
  defaultProps:{steps:[]},
  resolveData(data,{metadata}){const business=businessFrom(metadata);const area=business.identity.primaryCategory||'a situação';return{props:{...data.props,steps:[{title:'Conversa inicial',description:`Apresente ${area.toLowerCase()} e os acontecimentos principais.`},{title:'Organização das informações',description:'Datas e documentos relevantes são reunidos para contextualizar a análise.'},{title:'Definição do próximo passo',description:'As possibilidades e as informações ainda necessárias são explicadas com clareza.'}]}}},
  render:props=>createElement('div',{className:'los-page puck-structured'},createElement(StructuredNumberedProcess,{steps:props.steps})),
 },
 'social-proof.compact-grid':{
  label:'Galeria compacta de avaliações',
  fields:{rating:{type:'number',label:'Nota',min:0,max:5},count:{type:'number',label:'Quantidade',min:0},reviews:{type:'array',label:'Avaliações',min:1,max:3,arrayFields:{name:{type:'text',label:'Nome'},text:{type:'textarea',label:'Avaliação'},stars:{type:'number',label:'Estrelas',min:0,max:5}},defaultItemProps:{name:'',text:'',stars:5},getItemSummary:item=>item.name||'Avaliação'},mapsHref:{type:'text',label:'Google Maps'}},
  defaultProps:{rating:0,count:0,reviews:[],mapsHref:''},
  resolveFields(data,{fields,metadata}){const availability=getContentAvailability(businessFrom(metadata));return availability.hasReviews?fields:{...fields,reviews:{...fields.reviews,visible:false},mapsHref:{...fields.mapsHref,visible:false}}},
  resolveData(data,{metadata}){const business=businessFrom(metadata);return{props:{...data.props,rating:business.reputation?.rating||0,count:business.reputation?.reviewsCount||0,reviews:getBestReviews(business,3),mapsHref:business.location?.mapsUrl||''},readOnly:{rating:true,count:true,reviews:true,mapsHref:true}}},
  resolvePermissions(data){return{edit:data.props.reviews.length>0}},
  render:props=>createElement('div',{className:'los-page puck-structured'},createElement(StructuredCompactReviews,{rating:props.rating,count:props.count,reviews:props.reviews,mapsHref:props.mapsHref})),
 },
 'faq.wide-accordion':{
  label:'FAQ em acordeão amplo',
  fields:{items:{type:'array',label:'Perguntas',min:1,max:5,arrayFields:{question:{type:'text',label:'Pergunta'},answer:{type:'textarea',label:'Resposta'}},defaultItemProps:{question:'Nova pergunta',answer:''},getItemSummary:item=>item.question}},
  defaultProps:{items:[]},
  resolveData(data,{metadata}){const business=businessFrom(metadata);const area=business.identity.primaryCategory||'a situação apresentada';return{props:{...data.props,items:[{question:'Como funciona a primeira conversa?',answer:'A conversa inicial organiza os fatos, as datas e as informações disponíveis para contextualizar a análise.'},{question:'Quais informações devo separar?',answer:'Documentos, comunicações e registros relacionados à situação podem ajudar a compreender o contexto.'},{question:'O contato inicial já define uma solução?',answer:`Não. As possibilidades relacionadas a ${area.toLowerCase()} dependem da análise das informações de cada situação.`}]}}},
  render:props=>createElement('div',{className:'los-page puck-structured'},createElement(StructuredWideFaq,{items:props.items,heading:props.heading})),
 },
 'location.structured-map':{
  label:'Localização estruturada com mapa',
  fields:{location:{type:'object',label:'Localização',objectFields:{address:{type:'text',label:'Endereço'},neighborhood:{type:'text',label:'Bairro'},city:{type:'text',label:'Cidade'},hours:{type:'text',label:'Horário'},mapEmbed:{type:'text',label:'Mapa'},mapsHref:{type:'text',label:'Google Maps'},website:{type:'text',label:'Site'}}},cta:{type:'text',label:'Ação principal'}},
  defaultProps:{identity:emptyStructuredIdentity,location:{address:'',neighborhood:'',city:'',hours:'',mapEmbed:'',mapsHref:'',website:''}},
  resolveData(data,{metadata}){const business=businessFrom(metadata);return{props:{...data.props,identity:structuredIdentityFrom(business),location:{address:business.location?.address||'',neighborhood:business.location?.neighborhood||'',city:business.location?.city||'',hours:business.hours.regular[0]?.hours||'',mapEmbed:mapEmbedFrom(business),mapsHref:business.location?.mapsUrl||'',website:business.contact.website||''},cta:resolvePrimaryCta(business)?.label},readOnly:{identity:true,location:true,cta:true}}},
  resolvePermissions(data){return{edit:Boolean(data.props.location.address||data.props.location.city||data.props.identity?.whatsappHref)}},
  render:props=>createElement('div',{className:'los-page puck-structured'},createElement(StructuredLocationMap,{identity:props.identity||emptyStructuredIdentity,location:props.location,cta:props.cta})),
 },
 'footer.structured-columns':{
  label:'Rodapé estruturado',
  fields:{website:{type:'text',label:'Site'},mapsHref:{type:'text',label:'Google Maps'}},
  defaultProps:{identity:emptyStructuredIdentity,website:'',mapsHref:''},
  resolveFields(data,{fields,metadata}){const availability=getContentAvailability(businessFrom(metadata));return{...fields,website:{...fields.website,visible:availability.hasWebsite},mapsHref:{...fields.mapsHref,visible:availability.hasMapsLink}}},
  resolveData(data,{metadata}){const business=businessFrom(metadata);return{props:{...data.props,identity:structuredIdentityFrom(business),website:business.contact.website||'',mapsHref:business.location?.mapsUrl||''},readOnly:{identity:true,website:true,mapsHref:true}}},
  render:props=>createElement('div',{className:'los-page puck-structured'},createElement(StructuredFooter,{identity:props.identity||emptyStructuredIdentity,website:props.website,mapsHref:props.mapsHref})),
 },
}

components['hero.split-portrait'].fields={...components['hero.split-portrait'].fields!,imageAlt:{type:'text',label:'Descrição da imagem'},imageMode:{type:'select',label:'Composição da imagem',options:[{label:'Retrato',value:'portrait'},{label:'Editorial',value:'editorial'}]}}
components['practice.interactive-topic-selector'].fields={...components['practice.interactive-topic-selector'].fields!,heading:{type:'text',label:'Título da seção'},introduction:{type:'textarea',label:'Introdução da seção'}}
components['process.horizontal-timeline'].fields={...components['process.horizontal-timeline'].fields!,heading:{type:'text',label:'Título da seção'},introduction:{type:'textarea',label:'Introdução da seção'}}
components['faq.wide-accordion'].fields={...components['faq.wide-accordion'].fields!,heading:{type:'text',label:'Título da seção'}}

// Loaded/approved blocks are authored data. Resolvers only initialize newly inserted blocks.
for(const component of Object.values(components) as ComponentConfig[]){
 const initialize=component.resolveData
 if(initialize)component.resolveData=(data,params)=>{
  const authored=params.metadata.authoredIds
  if(params.metadata.editing||Array.isArray(authored)&&authored.includes(data.props.id))return{props:data.props,readOnly:{}}
  return initialize(data,params)
 }
 const originalFields=component.resolveFields
 if(component.fields&&'image' in component.fields){
  component.resolveFields=async(data,params)=>{const fields=originalFields?await originalFields(data,params):params.fields;return{...fields,image:{...fields.image,visible:true}}}
 }
}

for(const [type,component] of Object.entries(components)){
 const editorial=['navigation.inline-editorial','hero.full-bleed-editorial','content.editorial-profile','practice.editorial-accordion','process.split-sequence','social-proof.editorial-grid','location.editorial-map','footer.editorial-columns']
 const warm=['navigation.inline-warm','hero.split-portrait','practice.interactive-topic-selector','process.horizontal-timeline','social-proof.rating-summary','location.warm-map','footer.compact-brand']
 const scope=editorial.includes(type)?'ja-site puck-editorial':warm.includes(type)?'eb-page puck-warm':undefined
 if(scope){
  const definition=component as ComponentConfig
  const render=definition.render
  definition.render=props=>createElement('div',{className:`${scope} puck-library-section`},createElement(render,props))
 }
 if(!type.startsWith('layout.')&&!type.startsWith('element.'))withSectionControls(component as ComponentConfig)
}

const configFor=(identity:VisualIdentityId):Config<ProofComponents,IdentityRootProps>=>({
 components,
 root:{
  defaultProps:identityRootProps[identity],
  resolveData(data){return{props:data.props,readOnly:{identity:true}}},
  fields:{identity:{type:'select',label:'Base visual',options:[{label:'Vinho',value:'warm-burgundy'},{label:'Floresta',value:'editorial-forest'},{label:'Marinho',value:'navy-mint'}]},primary:{type:'text',label:'Cor principal'},accent:{type:'text',label:'Cor de apoio'},background:{type:'text',label:'Fundo'},surface:{type:'text',label:'Superfície'},text:{type:'text',label:'Texto'},radius:{type:'text',label:'Curvatura'},lineWeight:{type:'text',label:'Espessura das linhas'},typography:{type:'select',label:'Tipografia',options:[{label:'Literária · Cormorant / Manrope',value:'literary'},{label:'Urbana · Manrope',value:'urban'}]},geometry:{type:'select',label:'Formas',options:['sharp','soft','organic','mixed'].map(value=>({label:value,value}))},motion:{type:'select',label:'Movimento',options:['none','subtle','soft','editorial'].map(value=>({label:value,value}))},surfaceUsage:{type:'select',label:'Uso de superfícies',options:['low','medium','high'].map(value=>({label:value,value}))},imagery:{type:'select',label:'Direção de imagem',options:['architectural','portrait-led','documentary','environmental','typographic'].map(value=>({label:value,value}))},mood:{type:'select',label:'Tom',options:['direct','editorial','warm-human','formal'].map(value=>({label:value,value}))}},
  render:({children,...props})=>createElement('div',{className:'mixed-approved has-approved-image','data-identity':props.identity,'data-family':familyForIdentity(props.identity),'data-geometry':props.geometry,'data-motion':props.motion,'data-surface-usage':props.surfaceUsage,'data-imagery':props.imagery,'data-mood':props.mood,style:identityStyle(props)},createElement('div',{className:'puck-page-content generated-approved'},isValidElement<{className?:string;collisionAxis?:'dynamic'}>(children)?cloneElement(children,{className:'puck-section-flow',collisionAxis:'dynamic'}):children)),
 },
 categories:{
  layout:{title:'Estrutura e blocos livres',components:Object.keys(flexibleComponents) as (keyof ProofComponents)[]},
  navigation:{title:'Cabeçalhos e navegação',components:['navigation.inline-editorial','navigation.inline-warm','navigation.inline-structured']},
  hero:{title:'Aberturas',components:['hero.editorial-offset','hero.panorama-band','hero.typographic-rail','hero.full-bleed-editorial','hero.split-portrait','hero.split-media']},
  content:{title:'Apresentação e conteúdo',components:['content.editorial-rows','content.narrative-columns','content.editorial-profile','content.structured-statement']},
  practice:{title:'Áreas de atuação',components:['practice.editorial-accordion','practice.interactive-topic-selector','practice.editorial-list']},
  process:{title:'Etapas do atendimento',components:['process.split-sequence','process.horizontal-timeline','process.numbered-grid']},
  reviews:{title:'Avaliações',components:['social-proof.editorial-grid','social-proof.rating-summary','social-proof.compact-grid']},
  faq:{title:'Perguntas frequentes',components:['faq.wide-accordion']},
  location:{title:'Contato e localização',components:['location.editorial-map','location.warm-map','location.structured-map']},
  footer:{title:'Rodapés',components:['footer.editorial-columns','footer.compact-brand','footer.structured-columns']},
 },
})

export const puckConfigs:Record<VisualIdentityId,Config<ProofComponents,IdentityRootProps>>={
 'warm-burgundy':configFor('warm-burgundy'),
 'editorial-forest':configFor('editorial-forest'),
 'navy-mint':configFor('navy-mint'),
}
export const puckConfig=puckConfigs['editorial-forest']
