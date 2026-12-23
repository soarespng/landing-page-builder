// Classification is advisory: it never deletes, moves or mutates run evidence.
export function classifyRetention(path:string,finalReport?:string){
 const p=path.replaceAll('\\','/'),parts=p.split('/'),name=parts.at(-1)??''
 const report=finalReport?.replaceAll('\\','/')
 const final=report&&/^qa\/[^/]+\/report\.json$/.test(report)?report.replace(/\/report\.json$/,''):undefined
 if(parts[0]==='qa'){
  if(/\.(json|md)$/i.test(name))return {class:'permanent-report',archiveEligible:false,reason:'Resultado de QA preservado.'}
  if(!final)return {class:'unknown-qa',archiveEligible:false,reason:'QA final não identificado; preservar até revisão.'}
  if(final&&(p===final||p.startsWith(final+'/')))return {class:'final-qa',archiveEligible:false,reason:'Evidência completa do QA final.'}
  return {class:'intermediate-qa',archiveEligible:true,reason:'Candidata somente após revisão, backup e verificação de restauração.'}
 }
 if(parts[0]==='snapshots')return {class:'rollback-snapshot',archiveEligible:true,reason:'Revisar versão, edições e rollback antes de arquivar; nunca apagar automaticamente.'}
 if(parts.includes('node_modules')||parts.includes('dist'))return {class:'reproducible-or-release',archiveEligible:false,reason:'Verificar lockfile e se é artefato de versão publicada.'}
 return {class:'permanent-or-review',archiveEligible:false,reason:'Preservar até classificação humana.'}
}
