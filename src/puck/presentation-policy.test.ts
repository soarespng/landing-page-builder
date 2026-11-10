const assert:((condition:unknown,message?:string)=>asserts condition)&{equal:(actual:unknown,expected:unknown,message?:string)=>void;deepEqual:(actual:unknown,expected:unknown,message?:string)=>void}=Object.assign((condition:unknown,message='Assertion failed'):asserts condition=>{if(!condition)throw new Error(message)}, {
 equal:(actual:unknown,expected:unknown,message='Values differ')=>{if(actual!==expected)throw new Error(message)},
 deepEqual:(actual:unknown,expected:unknown,message='Structures differ')=>{if(JSON.stringify(actual)!==JSON.stringify(expected))throw new Error(message)},
})
import {normalizeBusiness} from '../studio/data/normalize-business.ts'
import {resolveStudioPage} from '../studio/runtime/resolve-studio-page.ts'
import {applyPresentationPolicy} from './presentation-policy.ts'
import {normalizedFromLead,preparePuckData} from './runtime.tsx'
import {generateStaticHtml} from '../lib/static-export.ts'

const raw={title:'Dra. Exemplo | Advogada Trabalhista em São Paulo',categoryName:'Advogado trabalhista',phone:'+55 11 94726-0081',address:'Rua Exemplo, 8, São Paulo',city:'São Paulo',imageUrl:'https://cdn.example.org/extract-photo.jpg',ownerUpdates:[{text:'Publicação sobre trabalho',imageUrl:'https://cdn.example.org/post.jpg'}],reviews:[{name:'Cliente',text:'Atenciosa.\nExplicou todas as etapas.',stars:5,reviewerPhotoUrl:'https://cdn.example.org/reviewer.jpg'}]}
const business=normalizeBusiness(raw)
const old={image:raw.imageUrl,images:[raw.imageUrl,'/images/propria.png'],nested:{image:raw.ownerUpdates[0].imageUrl,reviewerPhotoUrl:raw.reviews[0].reviewerPhotoUrl,mapEmbed:'https://maps.google.com/maps?q=example&output=embed'},identity:{whatsappHref:'https://wa.me/5511947260081'},cta:'Conversar pelo WhatsApp',headline:'Título editado',reviews:raw.reviews.map(({name,text,stars})=>({name,text,stars}))}
const clean=applyPresentationPolicy(old,business)
assert.equal(clean.image,undefined)
assert.deepEqual(clean.images,['/images/propria.png'])
assert.equal(clean.nested.image,undefined)
assert.equal(clean.nested.reviewerPhotoUrl,undefined)
assert.equal(clean.nested.mapEmbed,old.nested.mapEmbed,'Mapa e mídia fotográfica são políticas distintas')
assert.equal(clean.identity.whatsappHref,'tel:+5511947260081')
assert.equal(clean.cta,'Ligar')
assert.equal(clean.headline,old.headline)
assert.deepEqual(clean.reviews,old.reviews)
assert.equal(old.image,raw.imageUrl,'A migração de apresentação não altera o documento original')
assert.equal(business.raw.imageUrl,raw.imageUrl,'Fonte bruta continua disponível')

for(const family of ['jonatas','erica','leticia'] as const){
 const resolved=resolveStudioPage(raw,family)
 const payload={lead:resolved.lead,content:resolved.content,document:resolved.document}
 const data=await preparePuckData(payload)
 const hero=data.content.find(item=>item.type.startsWith('hero.'))!
 Object.assign(hero.props,{image:raw.imageUrl,headline:'Título manual preservado'})
 const restored=await preparePuckData({...payload,puckData:data})
 assert.equal((restored.content.find(item=>item.type===hero.type)?.props as {image?:string}).image,undefined)
 const html=await generateStaticHtml({id:'policy',name:'Policy',createdAt:'x',updatedAt:'x',...payload},data)
 assert(!html.includes(raw.imageUrl),'Exportação explícita de Puck antigo também filtra mídia importada')
 assert(html.includes('<iframe'),'Localização deve incorporar o mapa além do endereço')
 assert(html.includes('Título manual preservado'),'Filtrar mídia não sobrescreve copy')
 assert(html.includes('tel:+5511947260081'),'Telefone sem WhatsApp usa ligação')
 assert(!html.includes('Conversar pelo WhatsApp'),'Rótulo de contato acompanha seu canal')
}
const social=resolveStudioPage({...raw,website:'https://wa.me/5511999998888'},'leticia')
assert.equal(normalizedFromLead(social.lead).contact.whatsapp,'https://wa.me/5511999998888','URL original de WhatsApp sobrevive ao adaptador legado')
console.log('presentation-policy: PASS')
