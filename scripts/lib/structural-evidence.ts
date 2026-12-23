import {existsSync, readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {compareCompositions,compositionWeights,type Composition} from './visual-composition.ts'

export const structuralWidths = [1440,768,390] as const
type Interaction = {kind:string; index:number; composition:Composition; capture:{path:string; sha256:string}}
type FunctionCoverage = {role:string; status:string; region?:string}
type View = {width:number; composition?:Composition; interactions?:Interaction[]; structuralCaptures?:Array<{path:string;sha256:string}>; commercial?:{coverage:FunctionCoverage[]}}
type Report = {hash:string; views:View[]}
const digest=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex')
const viewportWeights = {1440:.4,768:.2,390:.4}

export function compareStructuralReports(before:Report,after:Report) {
  const viewports=structuralWidths.map(width=>{
    const a=before.views.find(v=>v.width===width),b=after.views.find(v=>v.width===width)
    const base=compareCompositions(a?.composition,b?.composition)
    if(base.status==='unknown')return {width,...base,interactionCoverage:'unknown'}
    const measured=a?.interactions!==undefined&&b?.interactions!==undefined
    const left=a?.interactions??[],right=b?.interactions??[]
    const key=(state:Interaction)=>state.kind+':'+state.index
    const all=[...new Set([...left,...right].map(key))]
    const interactionComparison=measured?all.map(id=>{
      const first=left.find(state=>key(state)===id),second=right.find(state=>key(state)===id)
      // An unmatched state in two observed enumerations is a structural difference.
      return first&&second?{id,...compareCompositions(first.composition,second.composition)}:{id,status:'different' as const,score:0}
    }):null
    const known=interactionComparison?.every(item=>item.status!=='unknown')??false
    const stateScore=known&&all.length?interactionComparison!.reduce((sum,item)=>sum+(item.score??0)/100,0)/all.length:null
    const components={...base.components}
    if(stateScore!==null)components.composition=.8*components.composition+.2*stateScore
    const score=Object.entries(compositionWeights).reduce((sum,[dimension,weight])=>sum+weight*components[dimension as keyof typeof components],0)*100
    return {width,...base,components,score:Math.round(score*100)/100,interactionCoverage:known?'measured':'unknown',interactionComparison}
  })
  const known=viewports.filter(view=>view.status==='measured')
  const score=known.length===structuralWidths.length
    ? Math.round(known.reduce((total,view)=>total+view.score!*viewportWeights[view.width],0)*100)/100 : null
  const sharedAcrossWidths=viewports.filter(view=>view.status==='measured' &&
    view.components.sequence===1 && view.components.composition===1).map(view=>view.width)
  return {status:score===null?'unknown' as const:'measured' as const,score,
    coverage:{expected:structuralWidths,measured:known.map(view=>view.width),
      interactionUnknown:viewports.filter(view=>view.interactionCoverage==='unknown').map(view=>view.width)},
    evidence:{beforeHash:before.hash,afterHash:after.hash},viewports,automaticRejection:false,
    reviewRecommendation:score===null?'Collect missing structural evidence.'
      : sharedAcrossWidths.length?'Review repeated region order and layout against the briefing.':'Review measured differences against the briefing.',
    suspiciousSimilarities:sharedAcrossWidths,
    limitations:['Initial heuristic weights; color, fonts and text are excluded. Observed states are sampled. A match does not imply poor design.']}
}

export function compareRefinementCoverage(before:Report,after:Report) {
  const viewports=structuralWidths.map(width=>{
    const previous=before.views.find(view=>view.width===width),current=after.views.find(view=>view.width===width)
    const prior=previous?.commercial?.coverage,currentCoverage=current?.commercial?.coverage
    if(!prior||!currentCoverage)return {width,status:'unknown' as const,lost:[] as string[],grouped:[],reassigned:[]}
    const completed=prior.filter(entry=>entry.status==='passed')
    const byRole=new Map(currentCoverage.map(entry=>[entry.role,entry]))
    const lost=completed.filter(entry=>byRole.get(entry.role)?.status!=='passed').map(entry=>entry.role)
    const reassigned=completed.flatMap(entry=>{
      const next=byRole.get(entry.role)
      return next?.status==='passed'&&next.region!==entry.region?[{role:entry.role,from:entry.region,to:next.region}]:[]
    })
    const resultingRegions=[...new Set(completed.map(entry=>byRole.get(entry.role)?.region).filter(Boolean))]
    const grouped=resultingRegions.flatMap(region=>{
      const roles=completed.filter(entry=>byRole.get(entry.role)?.status==='passed'&&byRole.get(entry.role)?.region===region)
      const from=[...new Set(roles.map(entry=>entry.region))]
      return from.length>1?[{region,from,roles:roles.map(entry=>entry.role)}]:[]
    })
    return {width,status:'measured' as const,lost,grouped,reassigned}
  })
  return {status:viewports.some(view=>view.lost.length)?'failed' as const
    :viewports.some(view=>view.status==='unknown')?'unknown' as const:'preserved' as const,viewports}
}

export type StructuralBaseline = {path:string; sha256:string}
export function saveStructuralBaseline(directory:string,cycle:number,reportPath:string,hash:string):StructuralBaseline {
  if(!/^qa\/[a-z0-9-]+\/report\.json$/.test(reportPath))throw Error('Relatório anterior de refinamento inválido.')
  const report=JSON.parse(readFileSync(join(directory,reportPath),'utf8'))
  if(report.hash!==hash||report.result!=='PASS')throw Error('Refinamento exige relatório anterior atual.')
  const path='refinements/'+cycle+'/structural-before.json'
  const bytes=Buffer.from(JSON.stringify({hash,report:reportPath,captures:report.captures,views:report.views.map((view:View)=>({
    width:view.width,composition:view.composition,interactions:view.interactions,structuralCaptures:view.structuralCaptures,commercial:view.commercial,
  }))},null,2)+'\n')
  const file=join(directory,path)
  if(existsSync(file)){
    if(digest(readFileSync(file))!==digest(bytes))throw Error('Evidência estrutural anterior foi alterada.')
  }else writeFileSync(file,bytes,{flag:'wx'})
  return {path,sha256:digest(bytes)}
}

export function assessStructuralRefinement(directory:string,refinement:{structuralBaseline?:StructuralBaseline; beforeHash?:string; attempts:number}|undefined,report:Report) {
  const baseline=refinement?.structuralBaseline
  if(!baseline)return undefined
  const expected='refinements/'+refinement.attempts+'/structural-before.json'
  if(baseline.path!==expected)throw Error('Caminho de evidência estrutural anterior inválido.')
  const bytes=readFileSync(join(directory,expected))
  if(digest(bytes)!==baseline.sha256)throw Error('Evidência estrutural anterior foi alterada.')
  const previous=JSON.parse(bytes.toString())
  if(previous.hash!==refinement.beforeHash)throw Error('Hash anterior do refinamento divergente.')
  return {baseline,comparison:compareStructuralReports(previous,report),commercial:compareRefinementCoverage(previous,report)}
}
