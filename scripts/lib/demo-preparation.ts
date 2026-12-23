import {existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {selectClient} from '../../src/studio/data/select-client.ts'
import {normalizeBusiness} from '../../src/studio/data/normalize-business.ts'
import {buildBusinessBriefing} from '../../src/studio/data/business-briefing.ts'
import {professionalBrief,assertLegalScope} from './legal-factory.ts'
import {createContentProposal} from './demo-content.ts'
import {enrichDemoContext,researchLimits,type ResearchLimits} from './demo-research.ts'
import {demoVisualContext,planDemoAssets} from './demo-visual.ts'
import {ReferenceRepository,recentVisualMedia} from './visual-references.ts'
import {prepareFactory} from './factory.ts'
import {persistV5Context} from './v5-context.ts'
import {initPerformance,flushPerformance,measurePerformance,type PerformanceConfig} from './performance.ts'
import {resolveContacts,resolveProductContact,locationPlan,whatsappDestination,assertEmbedRecord,type MapIntegration} from './contact-location.ts'
import {minimumImages,PRODUCT} from './factory-product.ts'
import {inspectVisualAsset,catalogRasterDimensions} from './visual-assets.ts'
import {creativeEntries,creativeMemoryRoot,creativeRunWithin} from './creative-memory.ts'

export type DemoPrepareOptions=Parameters<typeof prepareFactory>[3]&{research?:Partial<ResearchLimits>;assetCatalog?:Parameters<typeof planDemoAssets>[2];mapIntegration?:MapIntegration;performance?:PerformanceConfig;studio?:boolean;liteIndividual?:boolean;confirmWhatsapp?:string}
export async function prepareDemoFactory(root:string,directory:string,input:unknown,options:DemoPrepareOptions={},dependencies:Parameters<typeof enrichDemoContext>[2]={}){
 if(existsSync(directory))throw Error('Execução existente preservada; retome a orquestração sem preparar novamente.')
 if(options.performance)initPerformance(directory,options.performance)
 let source:Record<string,unknown>
 try{source=selectClient(input,options.businessId);assertLegalScope(source,options.professionalBrief)}catch(error){return {status:'insufficient-input',reason:String(error),modelCalls:0}}
 const brief=buildBusinessBriefing(normalizeBusiness(source)),legal=professionalBrief(brief,options.professionalBrief)
 const enrichment=await measurePerformance(directory,'factual-preparation',()=>enrichDemoContext(brief.contact.website,researchLimits(options.research),dependencies))
 for(const key of ['whatsapp','whatsappUrl']){const value=typeof source[key]==='string'?whatsappDestination(source[key] as string):null;if(value&&!enrichment.facts.some(f=>f.kind==='whatsapp'&&f.value===value))enrichment.facts.push({id:'explicit-'+key.toLowerCase(),kind:'whatsapp',value,sourceId:'input',sourcePath:key+'; explicitly identified WhatsApp, normalized destination',status:'source-declared',consultedAt:brief.collectedAt||new Date().toISOString(),requiresClientApproval:true})}
 if(options.liteIndividual){
  const configured=options.confirmWhatsapp??source.confirmedWhatsapp
  if(configured!==undefined){
   const value=typeof configured==='string'?whatsappDestination(configured):null
   if(!value)return {status:'insufficient-input',reason:'Informe um WhatsApp válido em confirmedWhatsapp ou --confirm-whatsapp.',modelCalls:0}
   enrichment.facts.push({id:'operator-whatsapp',kind:'whatsapp',value,sourceId:options.confirmWhatsapp===undefined?'input':'operator',
    sourcePath:options.confirmWhatsapp===undefined?'confirmedWhatsapp':'--confirm-whatsapp',status:'responsible-confirmed',
    consultedAt:new Date().toISOString(),requiresClientApproval:true})
  }
  const fields={ownerDescription:'owner-profile',description:'listing-description',practiceAreas:'practice-area',services:'service'} as const
  for(const [field,kind] of Object.entries(fields)){
   const raw=source[field]
   const entries=Array.isArray(raw)?raw.entries():[[null,raw]] as const
   for(const [index,item] of entries)if(typeof item==='string'&&item.trim())
    enrichment.facts.push({id:'listing-'+field+(index===null?'':'-'+index),kind,
     value:item.trim(),sourceId:'input',sourcePath:field+(index===null?'':'['+index+']'),status:'source-declared',
     consultedAt:brief.collectedAt||new Date().toISOString(),requiresClientApproval:true})
  }
 }
 const proposal=await measurePerformance(directory,'editorial-proposal',()=>createContentProposal(brief,legal,enrichment,!!options.product))
 if(proposal.generationGate.status!=='ready-for-demo-generation')return {status:'insufficient-input',reason:'Identidade mínima ausente.',modelCalls:0}
 const confirmedContact=options.liteIndividual&&proposal.facts.find(f=>f.kind==='contact'&&f.status==='responsible-confirmed'&&
  /^https:\/\/(?:wa\.me|(?:api|web|www)\.whatsapp\.com|whatsapp\.com)\//i.test(f.value))
 if(confirmedContact)proposal.facts.push({...confirmedContact,kind:'whatsapp',id:'profile-whatsapp'})
 const contacts=options.product?resolveProductContact(brief,proposal.facts,options.liteIndividual):resolveContacts(brief,proposal.facts)
 proposal.generationGate.contact=contacts.primary?.url??null
 const v4=(options.visualQualityVersion||0)>=4
 const catalog=options.assetCatalog||(v4&&existsSync(join(root,'visual-assets/catalog.json'))?JSON.parse((await import('node:fs')).readFileSync(join(root,'visual-assets/catalog.json'),'utf8')):undefined)
 const repository=new ReferenceRepository(resolve(options.referenceRepository||join(root,'visual-references')))
 const visual=await measurePerformance(directory,'reference-context',()=>demoVisualContext(proposal,repository))
 if(options.studio){
  const focus=visual.query.areas.join(' ')
  const techniques=/criminal|penal/.test(focus)?['type-photo-contrast','asymmetric-rail','split-action']:
   /familia|sucessoes|previdenciario/.test(focus)?['photographic-counterpoint','layered-composition','responsive-priority']:
   /empresarial|trabalhista|contratual/.test(focus)?['variable-scale-grid','visual-text-counterpoint','oversized-type']:
   ['serif-hierarchy','asymmetric-rail','visual-text-counterpoint']
  const fields=proposal.confirmedProfessionalFacts.fields
  const signals=[fields.audience,fields.positioning,fields.visualPreferences].map(f=>f?.value).join(' ')
  if(/fotogr|retrato|imagem/i.test(signals))techniques.push('photographic-counterpoint','type-photo-contrast')
  if(/editorial|tipograf|clássic/i.test(signals))techniques.push('serif-hierarchy','oversized-type')
  if(/empresa|gestor|corporativ/i.test(signals))techniques.push('split-action','variable-scale-grid')
  Object.assign(visual.query,{techniques:[...new Set(techniques)],limit:2,studio:true})
 }
 const assets=await measurePerformance(directory,'asset-selection',()=>planDemoAssets(visual,options.visualAssets,catalog,options.visualQualityVersion||4,root,
  options.studio?8:options.liteIndividual?6:options.product?PRODUCT.minimum.images:2,options.product?(creativeMemoryRoot(root)&&creativeRunWithin(root,directory)?creativeEntries(root).flatMap((e:any)=>e.images.map((image:any)=>image.sha256)):recentVisualMedia(root)):undefined,directory,options.studio))
 Object.assign(visual,{contacts})
 if(v4){const map=options.mapIntegration;assertEmbedRecord(map,source);Object.assign(visual,{qualityVersion:options.visualQualityVersion||4,location:locationPlan(brief,map,source)});Object.assign(assets.plan,{qualityVersion:options.visualQualityVersion||4,preparationStatus:assets.input?'licensed-candidates-prepared':'explicit-no-licensed-candidates',alternativeReviewRequired:true})}
 if(options.product){
  const location=locationPlan(brief,options.mapIntegration,source)
  Object.assign(visual,{location:{...location,previewMode:location.reliable?'automatic':null}})
  const minimum=minimumImages(options.product,brief.businessId)
  Object.assign(proposal,{productPlanning:options.liteIndividual?{liteContractVersion:2,minimumContentBlocks:3,images:minimum,map:location.reliable?PRODUCT.map:null}:{version:PRODUCT.version,roles:PRODUCT.roles,
   navbarDestinations:PRODUCT.minimum.navigation,faq:PRODUCT.minimum.faq,footer:'institutional',
   map:location.reliable?PRODUCT.map:'pending-address',images:minimum}})
  const hashes=new Set((assets.input?.assets??[]).filter(a=>a.kind!=='font').flatMap(a=>{
   const info=inspectVisualAsset(root,a,directory),dimensions=catalogRasterDimensions(info.bytes,info.ext)
   return dimensions&&Math.min(dimensions.width,dimensions.height)>=320?[info.sha256]:[]
  }))
  if(hashes.size<minimum)return {status:'insufficient-input',reason:`V6: mídia elegível insuficiente (${hashes.size}/${minimum}). Forneça manifesto local licenciado ou exceção explícita do proprietário.`,curation:assets.plan.curation,modelCalls:0}
 }
 prepareFactory(root,directory,source,{...options,mapIntegration:options.mapIntegration,referenceQuery:visual.query,visualAssets:assets.input,demoPreparation:{'ENRICHMENT.json':enrichment,'CONTENT-PROPOSAL.json':proposal,'VISUAL-CONTEXT.json':visual,'ASSET-PLAN.json':assets.plan}})
 if(options.visualQualityVersion===5)persistV5Context(directory)
 flushPerformance(directory)
 return {status:'ready-for-demo-generation',directory,research:enrichment.status,context:visual.visualContext,preparedAssets:assets.input?.assets.length||0}
}
