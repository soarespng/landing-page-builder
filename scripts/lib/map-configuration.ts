import {readFileSync,writeFileSync,mkdirSync,copyFileSync,existsSync} from 'node:fs'
import {join,relative,dirname} from 'node:path'
import {read,files,siteHash,mapScaffoldHash} from './factory.ts'
import {locationPlan,businessMapData,assertEmbedRecord,type MapIntegration} from './contact-location.ts'
import {digestContent} from './demo-content.ts'
import {CREATION_CONTEXT,persistV5Context} from './v5-context.ts'

/** Explicit operator configuration revision, with snapshot; never a paid creation or human approval. */
export function configureNativeMap(directory:string,integration:MapIntegration,id:string){
 if(!/^[a-z0-9-]+$/.test(id))throw Error('Identificador de revisão inválido.')
 const state=read(join(directory,'factory.json'));if(!(state.visualQualityVersion>=4))throw Error('Configuração versionada exige execução V4 ou posterior.')
 if(existsSync(join(directory,'.demo.lock'))||existsSync(join(directory,'.refinement.lock')))throw Error('Aguarde a etapa ativa antes de alterar configuração.')
 if(state.mapPolicyVersion&&mapScaffoldHash(directory)!==state.mapScaffoldHash)throw Error('Mapa protegido alterado antes da revisão.')
 if(existsSync(join(directory,'entrada.json')))assertEmbedRecord(integration,read(join(directory,'entrada.json')))
 const brief=read(join(directory,'briefing.json')),record=existsSync(join(directory,'entrada.json'))?read(join(directory,'entrada.json')):{}
 const context=read(join(directory,'VISUAL-CONTEXT.json')),location=locationPlan(brief,integration,record),old=context.location?.embedUrl
 if(state.product&&location.reliable)location.previewMode='automatic'
 const locationFile=join(directory,'site/src/business-location.json'),usesData=existsSync(locationFile)
 if(!location.reliable||!location.embedUrl||(!usesData&&!old))throw Error('Endereço/configuração insuficientes; nenhuma alteração aplicada.')
 const targets=usesData?[locationFile]:files(join(directory,'site/src')).filter(f=>/\.(?:tsx?|json)$/.test(f)&&readFileSync(f,'utf8').includes(old))
 if(!usesData&&(targets.length!==1||readFileSync(targets[0],'utf8').split(old).length!==2))throw Error('Destino não é um literal único; preserve edição e adapte explicitamente o componente.')
 const folder=join(directory,'configuration-revisions',id);if(existsSync(folder))throw Error('Revisão existente preservada.')
 const beforeHash=siteHash(directory);mkdirSync(folder,{recursive:true})
 const owned=[join(directory,'factory.json'),join(directory,'VISUAL-CONTEXT.json'),...(existsSync(join(directory,CREATION_CONTEXT))?[join(directory,CREATION_CONTEXT)]:[]),...files(join(directory,'site'))]
 for(const file of owned){const destination=join(folder,'before',relative(directory,file));mkdirSync(dirname(destination),{recursive:true});copyFileSync(file,destination)}
 context.location=location;writeFileSync(join(directory,'VISUAL-CONTEXT.json'),JSON.stringify(context,null,2)+'\n')
 if(usesData)writeFileSync(locationFile,JSON.stringify({...businessMapData(brief,record,integration),...(state.product?{automatic:true}:{})},null,2)+'\n')
 else {
  writeFileSync(targets[0],readFileSync(targets[0],'utf8').replace(old,location.embedUrl))
  copyFileSync(new URL('../fixtures/LocationMapV4.tsx',import.meta.url),join(directory,'site/src/LocationMap.tsx'))
 }
 state.demoContracts['VISUAL-CONTEXT.json']=digestContent(context);state.status='awaiting-build';state.qa={status:'stale'};state.build={result:'stale'}
 if(state.mapPolicyVersion)state.mapScaffoldHash=mapScaffoldHash(directory)
 state.configurationRevisions=[...(state.configurationRevisions||[]),{id,kind:'native-google-map',beforeHash,at:new Date().toISOString(),source:integration.source,review:'Current version requires new QA and visual approval; previous critique remains historical.'}]
 writeFileSync(join(directory,'factory.json'),JSON.stringify(state,null,2)+'\n')
 if(state.visualQualityVersion===5)persistV5Context(directory)
 const receipt={id,beforeHash,afterHash:siteHash(directory),location,changed:[relative(directory,targets[0]).replaceAll('\\','/'),...(!usesData?['site/src/LocationMap.tsx']:[]),'VISUAL-CONTEXT.json'],modelCalls:0,publication:'blocked',humanApproval:'pending'}
 writeFileSync(join(folder,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');return receipt
}
