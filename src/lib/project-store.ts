import { migrateBuilderDocument } from '../types/builder.ts'
import type { SavedProject } from '../types/saved-project.ts'

const storageKey='advocacia-builder-projects-v2'
const recipeStorageKey='advocacia-builder-recipes-v2'
export const projectId=()=>globalThis.crypto?.randomUUID?.()||`project-${Date.now()}-${Math.random().toString(16).slice(2)}`

export function parseProjects(raw:string|null):SavedProject[]{
 if(!raw)return[]
 try{const values=JSON.parse(raw) as SavedProject[];return Array.isArray(values)?values.map(project=>({...project,document:migrateBuilderDocument(project.document)})):[]}catch{return[]}
}

export function loadProjects(){return parseProjects(localStorage.getItem(storageKey))}
export function writeProjects(projects:SavedProject[]){localStorage.setItem(storageKey,JSON.stringify(projects))}
export function upsertProject(project:SavedProject){const projects=loadProjects();const index=projects.findIndex(item=>item.id===project.id);if(index>=0)projects[index]=project;else projects.unshift(project);writeProjects(projects);return projects}
export function saveCustomRecipe(name:string,document:SavedProject['document']){const current=JSON.parse(localStorage.getItem(recipeStorageKey)||'[]') as Array<{id:string;name:string;document:SavedProject['document'];createdAt:string}>;const recipe={id:projectId(),name,document,createdAt:new Date().toISOString()};localStorage.setItem(recipeStorageKey,JSON.stringify([recipe,...current]));return recipe}

const eq=(a:unknown,b:unknown)=>a===b?1:0
export function projectSimilarity(a:SavedProject['document'],b:SavedProject['document']){
 const count=Math.max(a.sections.length,b.sections.length,1);let sectionScore=0
 for(let index=0;index<count;index++){const left=a.sections[index];const right=b.sections[index];if(left&&right)sectionScore+=(eq(left.kind,right.kind)+eq(left.variant,right.variant))/2}
 const colors=[a.theme.primary,a.theme.accent,a.theme.background].filter((value,index)=>value===[b.theme.primary,b.theme.accent,b.theme.background][index]).length/3
 const identity=(eq(a.family,b.family)+eq(a.recipeId,b.recipeId))/2
 return Math.round((sectionScore/count*.55+colors*.2+identity*.25)*100)
}

export function closestProject(document:SavedProject['document'],projects:SavedProject[],excludeId?:string){return projects.filter(project=>project.id!==excludeId).map(project=>({project,similarity:projectSimilarity(document,project.document)})).sort((a,b)=>b.similarity-a.similarity)[0]}
