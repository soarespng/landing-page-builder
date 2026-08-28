import { createBuilderDocument } from '../types/builder.ts'
import type { SavedProject } from '../types/saved-project.ts'
import { parseProjects, projectSimilarity } from './project-store.ts'

function assert(condition:unknown,label:string){if(!condition)throw new Error(label)}
const one=createBuilderDocument('leticia');const same=createBuilderDocument('leticia');const other=createBuilderDocument('jonatas')
assert(projectSimilarity(one,same)===100,'documentos iguais devem ter similaridade total')
assert(projectSimilarity(one,other)<70,'famílias e estruturas diferentes não devem parecer iguais')
const parsed=parseProjects(JSON.stringify([{id:'old',name:'Antigo',createdAt:'x',updatedAt:'x',lead:{},content:{},document:{family:'erica',sections:[]}}] as unknown as SavedProject[]))
assert(parsed[0].document.version===3,'projeto salvo antigo deve ser migrado')
assert(parseProjects('inválido').length===0,'armazenamento inválido deve ter fallback seguro')
console.log('project-store: testes concluídos')
