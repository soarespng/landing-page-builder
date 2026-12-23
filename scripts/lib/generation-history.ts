import {existsSync,mkdirSync,readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'

export const HISTORY_FILE='GENERATION-HISTORY.json'
// Controlled, abstract descriptors, never free client text. These describe, not prescribe, layouts.
export const SIGNATURE_VOCABULARY={
 hero:['typographic','asymmetric','layered','image-led','centered','editorial','other','omitted'],
 services:['editorial','list','grid','narrative','other','omitted'],
 professional:['portrait-led','typographic','editorial','integrated','other','omitted'],
 contact:['integrated','standalone','split','compact','other','omitted'],
 visualSignature:['serif-display','sans-display','mixed-type','warm-neutral','cool-neutral','high-contrast','photography','vector','typographic','layering','cutouts','motion','restrained']
} as const
export type CompositionSignature={hero:string;services:string;professional:string;contact:string;visualSignature:string[]}
export function safeSignature(input:any):CompositionSignature {
 const result:any={}
 for(const key of ['hero','services','professional','contact'] as const){
  if(!(SIGNATURE_VOCABULARY[key] as readonly unknown[]).includes(input?.[key]))throw Error('Assinatura abstrata inválida: '+key)
  result[key]=input[key]
 }
 if(!Array.isArray(input.visualSignature)||input.visualSignature.length<1||input.visualSignature.length>6||input.visualSignature.some((v:unknown)=>!(SIGNATURE_VOCABULARY.visualSignature as readonly unknown[]).includes(v)))throw Error('Assinatura visual exige descritores abstratos permitidos.')
 result.visualSignature=[...new Set(input.visualSignature)].sort()
 return result
}
const read=(p:string)=>JSON.parse(readFileSync(p,'utf8'))
export function generationHistory(root:string){
 const folder=join(root,'clients','_composition-history')
 const recent=existsSync(folder)?readdirSync(folder).filter(f=>/^[a-f0-9]{64}\.json$/.test(f)).map(f=>read(join(folder,f))).sort((a,b)=>String(b.completedAt).localeCompare(String(a.completedAt))).slice(0,12).map(r=>safeSignature(r.signature)):[]
 return {version:1,recentGenerations:recent}
}
export function repeatedComposition(signature:CompositionSignature,history:ReturnType<typeof generationHistory>){
 return history.recentGenerations.some(r=>['hero','services','professional','contact'].filter(k=>(r as any)[k]===(signature as any)[k]).length>=3)
}
export function recordGenerationHistory(root:string,directory:string,currentHash:string){
 const state=read(join(directory,'factory.json'))
 if(!(state.pipelineVersion>=2)||state.generation.status!=='completed'||state.qa?.status!=='PASS'||state.qa.hash!==currentHash)return
 const signature=safeSignature(read(join(directory,'GENERATION-TRACE.json')).compositionSignature)
 const folder=join(root,'clients','_composition-history');mkdirSync(folder,{recursive:true})
 // One entry per run, updated after refinement; path is a one-way key and is never in the payload.
 const key=createHash('sha256').update(directory).digest('hex')
 writeFileSync(join(folder,key+'.json'),JSON.stringify({version:1,completedAt:new Date().toISOString(),signature},null,2)+'\n')
}
