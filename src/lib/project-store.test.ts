import { createBuilderDocument } from '../types/builder.ts'
import type { SavedProject } from '../types/saved-project.ts'
import { parseProjects, projectSimilarity } from './project-store.ts'
import { builtInComponentManifests, isComponentManifest, parseComponentManifests } from './component-catalog-store.ts'

function assert(condition:unknown,label:string){if(!condition)throw new Error(label)}
const one=createBuilderDocument('leticia');const same=createBuilderDocument('leticia');const other=createBuilderDocument('jonatas')
assert(projectSimilarity(one,same)===100,'documentos iguais devem ter similaridade total')
assert(projectSimilarity(one,other)<70,'famílias e estruturas diferentes não devem parecer iguais')
const parsed=parseProjects(JSON.stringify([{id:'old',name:'Antigo',createdAt:'x',updatedAt:'x',lead:{},content:{},document:{family:'erica',sections:[]}}] as unknown as SavedProject[]))
assert(parsed[0].document.version===4&&parsed[0].document.identityId==='warm-burgundy','projeto salvo antigo deve migrar versão e identidade')
assert(parsed[0].document.sections.length===0,'migração deve preservar estrutura vazia explícita')
const manifest={schemaVersion:1,id:'social-proof.custom-grid',version:1,name:'Grid customizado',role:'reputation',renderer:'social-proof.compact-grid',requiredData:['reputation'],allowedProps:{limit:'number'},allowedStyles:['density'],fallback:'omit'} as const
assert(isComponentManifest(manifest),'manifesto semântico válido deve ser aceito')
assert(parseComponentManifests(JSON.stringify([manifest,{id:'inválido'}])).length===1,'catálogo deve descartar manifestos inválidos')
assert(builtInComponentManifests().every(item=>item.id.includes('.')&&item.version===1),'componentes internos devem usar IDs semânticos versionados')
assert(parseProjects('inválido').length===0,'armazenamento inválido deve ter fallback seguro')
console.log('project-store: testes concluídos')
