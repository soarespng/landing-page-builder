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

export type DemoPrepareOptions=Parameters<typeof prepareFactory>[3]&{research?:Partial<ResearchLimits>;assetCatalog?:Parameters<typeof planDemoAssets>[2];mapIntegration?:MapIntegration;performance?:PerformanceConfig}
export async function prepareDemoFactory(root:string,directory:string,input:unknown,options:DemoPrepareOptions={},dependencies:Parameters<typeof enrichDemoContext>[2]={}){
 if(existsSync(directory))throw Error('Execução existente preservada; retome a orquestração sem preparar novamente.')
 if(options.performance)initPerformance(directory,options.performance)
 let source:Record<string,unknown>
 try{source=selectClient(input,options.businessId);assertLegalScope(source,options.professionalBrief)}catch(error){return {status:'insufficient-input',reason:String(error),modelCalls:0}}
 const brief=buildBusinessBriefing(normalizeBusiness(source)),legal=professionalBrief(brief,options.professionalBrief)
 const enrichment=await measurePerformance(directory,'factual-preparation',()=>enrichDemoContext(brief.contact.website,researchLimits(options.research),dependencies))
 for(const key of ['whatsapp','whatsappUrl']){const value=typeof source[key]==='string'?whatsappDestination(source[key] as string):null;if(value&&!enrichment.facts.some(f=>f.kind==='whatsapp'&&f.value===value))enrichment.facts.push({id:'explicit-'+key.toLowerCase(),kind:'whatsapp',value,sourceId:'input',sourcePath:key+'; explicitly identified WhatsApp, normalized destination',status:'source-declared',consultedAt:brief.collectedAt||new Date().toISOString(),requiresClientApproval:true})}
 const proposal=await measurePerformance(directory,'editorial-proposal',()=>createContentProposal(brief,legal,enrichment,!!options.product))
 if(proposal.generationGate.status!=='ready-for-demo-generation')return {status:'insufficient-input',reason:'Identidade mínima ausente.',modelCalls:0}
 const contacts=options.product?resolveProductContact(brief,proposal.facts):resolveContacts(brief,proposal.facts)
 proposal.generationGate.contact=contacts.primary?.url??null
 const v4=(options.visualQualityVersion||0)>=4
 const catalog=options.assetCatalog||(v4&&existsSync(join(root,'visual-assets/catalog.json'))?JSON.parse((await import('node:fs')).readFileSync(join(root,'visual-assets/catalog.json'),'utf8')):undefined)
 const repository=new ReferenceRepository(resolve(options.referenceRepository||join(root,'visual-references')))
 const visual=await measurePerformance(directory,'reference-context',()=>demoVisualContext(proposal,repository))
 const assets=await measurePerformance(directory,'asset-selection',()=>planDemoAssets(visual,options.visualAssets,catalog,options.visualQualityVersion||4,root,
  options.product?PRODUCT.minimum.images:2,options.product?(creativeMemoryRoot(root)&&creativeRunWithin(root,directory)?creativeEntries(root).flatMap((e:any)=>e.images.map((image:any)=>image.sha256)):recentVisualMedia(root)):undefined,directory))
 Object.assign(visual,{contacts})
 if(v4){const map=options.mapIntegration;assertEmbedRecord(map,source);Object.assign(visual,{qualityVersion:options.visualQualityVersion||4,location:locationPlan(brief,map,source)});Object.assign(assets.plan,{qualityVersion:options.visualQualityVersion||4,preparationStatus:assets.input?'licensed-candidates-prepared':'explicit-no-licensed-candidates',alternativeReviewRequired:true})}
 if(options.product){
  const location=locationPlan(brief,options.mapIntegration,source)
  Object.assign(visual,{location:{...location,previewMode:location.reliable?'automatic':null}})
  const minimum=minimumImages(options.product,brief.businessId)
  Object.assign(proposal,{productPlanning:{version:PRODUCT.version,roles:PRODUCT.roles,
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
