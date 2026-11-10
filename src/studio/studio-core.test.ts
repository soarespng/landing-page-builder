import { normalizeBusiness, parseRawBusinesses } from './data/normalize-business.ts'
import { getContentAvailability, getReputationStrength } from './data/content-availability.ts'
import { getBestReviews, getSupportedPracticeAreas, resolvePrimaryCta } from './data/business-selectors.ts'
import { resolveStudioPage } from './runtime/resolve-studio-page.ts'
import { resolveComponent } from '../lib/component-resolver.ts'

function assert(condition:unknown,label:string){if(!condition)throw new Error(label)}
const empty=normalizeBusiness({title:null,categories:null,location:null,reviews:null,imageUrls:['','']})
assert(empty.identity.name===''&&empty.identity.categories.length===0,'campos vazios devem normalizar sem placeholder')
assert(!getContentAvailability(empty).hasAnyImage,'mídia vazia não deve gerar slot')
assert(resolvePrimaryCta(empty)===undefined,'sem contato não deve gerar CTA')
const rich=normalizeBusiness({title:'Silva Advocacia',categoryName:'Advogado trabalhista',categories:['Advogado trabalhista','Advogado(a) civil','Advogado trabalhista'],phone:'(11) 99999-0000',website:'site.example.com',emails:['contato@example.com'],address:'Rua A, 10',city:'São Paulo',state:'SP',location:{lat:-23.5,lng:-46.6},totalScore:7,reviewsCount:-2,imageUrls:['https://example.com/a.jpg','https://example.com/a.jpg'],reviews:[{name:'A',text:'Atendimento cuidadoso e explicações concretas durante todo o processo.',stars:5},{name:'A',text:'Atendimento cuidadoso e explicações concretas durante todo o processo.',stars:5}],unknownFutureField:{ok:true}})
assert(rich.reputation?.rating===5&&rich.reputation.reviewsCount===0,'rating e contagem devem ser limitados')
assert(rich.media.images.length===0&&rich.raw.imageUrls?.length===2&&rich.raw.unknownFutureField!==undefined,'mídia extraída fica somente no raw preservado')
assert(getSupportedPracticeAreas(rich).length===2,'categorias jurídicas explícitas devem virar áreas suportadas')
assert(getBestReviews(rich).length===1,'reviews devem deduplicar')
assert(resolvePrimaryCta(rich)?.kind==='phone','telefone sem link explícito de WhatsApp deve usar ligação')
assert(getReputationStrength(5,1)==='weak'&&getReputationStrength(4.9,51)==='strong','força de reputação incorreta')
const poor=resolveStudioPage({title:'João',categoryName:'Advogado',city:'São Paulo',phone:'11999990000'},'jonatas')
assert(!poor.document.sections.find(section=>section.kind==='reputation')?.visible,'uma review ausente não deve gerar reputação')
assert(!poor.document.sections.find(section=>section.kind==='contact')?.visible===false,'contato real deve manter seção de contato')
const noContact=resolveStudioPage({title:'João',categoryName:'Advogado',city:'São Paulo'},'leticia')
assert(noContact.document.sections.find(section=>section.kind==='contact')?.visible,'cidade real pode manter localização textual sem CTA')
assert(noContact.content.primaryCta==='','sem canal não deve gerar label de CTA')
assert(parseRawBusinesses('[null,{"title":"A"}]').businesses.length===1,'import deve tolerar arrays parciais')

const complete=resolveStudioPage({title:'Completo Advocacia',categoryName:'Advogado trabalhista',categories:['Advogado trabalhista'],phone:'11999990000',emails:['contato@completo.test'],website:'https://completo.test',address:'Rua A, 10',city:'São Paulo',state:'SP',location:{lat:-23.5,lng:-46.6},openingHours:[{day:'Segunda',hours:'09:00 to 17:00'}],totalScore:4.9,reviewsCount:51,reviewsDistribution:{fiveStar:48,fourStar:3},reviews:[{name:'Cliente',text:'Explicou os documentos e os próximos passos com atenção.',stars:5}],reviewsTags:[{title:'atenção',count:12}],imageUrl:'https://example.com/office.jpg',instagrams:['https://instagram.com/completo'],ownerUpdates:[{text:'Informações recentes.',imageUrl:'https://example.com/update.jpg'}]},'erica')
assert(complete.availability.hasStrongSocialProof&&complete.document.sections.find(section=>section.kind==='reputation')?.visible,'caso completo deve permitir reputação forte')
assert(complete.availability.hasCoordinates&&!complete.availability.hasAnyImage,'caso completo mantém coordenadas mas não promove fotos extraídas')
const withoutImage=resolveStudioPage({title:'Sem Imagem',categoryName:'Advogado',phone:'11999990000'},'leticia')
assert(withoutImage.plan.primaryVisualAnchor==='heroTypography'&&!withoutImage.availability.hasAnyImage,'sem imagem deve selecionar hero tipográfico')
const withoutReviews=resolveStudioPage({title:'Sem Reviews',categoryName:'Advogado',phone:'11999990000'},'erica')
assert(!withoutReviews.document.sections.find(section=>section.kind==='reputation')?.visible,'sem reviews deve omitir reputação')
const oneReview=resolveStudioPage({title:'Uma Review',categoryName:'Advogado',phone:'11999990000',totalScore:5,reviewsCount:1,reviews:[{name:'A',text:'Atendimento cuidadoso.',stars:5}]},'leticia')
assert(!oneReview.document.sections.find(section=>section.kind==='reputation')?.visible,'uma review não deve virar seção de prova social')
const withoutAddress=resolveStudioPage({title:'Sem Endereço',categoryName:'Advogado',phone:'11999990000'},'jonatas')
assert(!withoutAddress.availability.hasFullAddress&&!withoutAddress.availability.hasCity&&!withoutAddress.availability.hasCoordinates,'sem endereço não deve fabricar localização')
const addressWithoutCoordinates=resolveStudioPage({title:'Endereço Textual',categoryName:'Advogado',phone:'11999990000',address:'Rua B, 20',city:'Campinas'},'leticia')
assert(addressWithoutCoordinates.document.sections.find(section=>section.kind==='contact')?.visible&&!addressWithoutCoordinates.availability.hasCoordinates,'endereço sem coordenadas deve usar localização textual')
const withoutPhone=resolveStudioPage({title:'Sem Telefone',categoryName:'Advogado',emails:['contato@example.com']},'erica')
assert(resolvePrimaryCta(withoutPhone.business)?.kind==='email'&&!withoutPhone.availability.hasWhatsapp,'sem telefone deve usar outro canal real')
const minimal=resolveStudioPage({title:'Mínimo',categoryName:'Advogado',city:'Recife'},'jonatas')
assert(minimal.document.sections.filter(section=>section.visible).length<=6,'dados mínimos não devem fabricar página extensa')
const closed=resolveStudioPage({title:'Fechado',categoryName:'Advogado',phone:'11999990000',permanentlyClosed:true},'erica')
assert(resolvePrimaryCta(closed.business)===undefined&&closed.plan.warnings.some(warning=>warning.code==='BUSINESS_PERMANENTLY_CLOSED'),'negócio fechado deve bloquear CTA comercial')

// Dupla validação do catálogo: o conteúdo canônico é o mesmo nas três identidades,
// enquanto cada uma pode resolver uma estrutura visual diferente para a mesma função.
const sharedRaw={title:'M. Mourão Advocacia',categoryName:'Advogado empresarial',categories:['Advogado empresarial','Advogado civil'],phone:'11999990000',address:'Av. Paulista, 1000',city:'São Paulo',totalScore:5,reviewsCount:49,reviews:[{name:'Cliente A',text:'Atendimento claro e cuidadoso em todas as etapas.',stars:5},{name:'Cliente B',text:'Orientação objetiva e comunicação muito atenciosa.',stars:5},{name:'Cliente C',text:'Equipe acessível e explicações fáceis de compreender.',stars:5}]}
const sharedPages=(['erica','jonatas','leticia'] as const).map(family=>resolveStudioPage(sharedRaw,family))
assert(sharedPages.every(page=>page.content.practiceAreas.length>0),'o mesmo JSON deve manter áreas canônicas renderizáveis nas três identidades')
assert(new Set(sharedPages.map(page=>JSON.stringify(page.content.practiceAreas))).size===1,'identidades diferentes não podem derivar conteúdos de atuação diferentes do mesmo JSON')
assert(new Set(sharedPages.map(page=>page.business.identity.name)).size===1,'trocar identidade não pode trocar o negócio normalizado')
assert(new Set(sharedPages.map(page=>page.document.sections.find(section=>section.kind==='practice')?.componentId)).size===3,'cada identidade deve poder usar componente próprio para as mesmas áreas')
const crossIdentitySection={...sharedPages[2].document.sections.find(section=>section.kind==='practice')!,variant:'jonatas' as const,componentId:'practice.editorial-accordion',componentVersion:1}
const crossIdentityResolution=resolveComponent(crossIdentitySection,'navy-mint')
assert(!crossIdentityResolution.fallbackUsed&&crossIdentityResolution.manifest.renderer==='practice.editorial-accordion','estrutura de outra variante deve resolver sem perder a identidade ativa')
const missingResolution=resolveComponent({...crossIdentitySection,componentId:'practice.imported-missing'},'navy-mint')
assert(missingResolution.fallbackUsed&&missingResolution.manifest.id==='practice.editorial-list','componente ausente deve cair no renderer da identidade ativa em vez de renderizar vazio')
console.log('studio-core: testes concluídos')
