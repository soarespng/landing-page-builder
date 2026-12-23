import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,readdirSync,realpathSync,renameSync,writeFileSync} from 'node:fs'
import {basename,isAbsolute,join,relative,resolve} from 'node:path'
import ts from 'typescript'

// Private history is enabled by default; "off" explicitly disables it.
export function creativeMemoryRoot(root:string){
 const value=process.env.FACTORY_CREATIVE_HISTORY??'clients/_creative-history/final03b'
 if(value==='off')return undefined
 const base=resolve(root,'clients'),dir=resolve(root,value),rel=relative(base,dir)
 if(!rel||rel.startsWith('..')||resolve(base,rel)!==dir)throw Error('Histórico criativo deve ficar em clients/.')
 return dir
}
const json=(p:string)=>JSON.parse(readFileSync(p,'utf8'))
const sha=(s:string|Buffer)=>createHash('sha256').update(s).digest('hex')
export function creativeRunWithin(root:string,directory:string){
 const base=resolve(root,'clients'),target=resolve(directory),valid=(b:string,t:string)=>{const rel=relative(b,t);return !!rel&&!rel.startsWith('..')&&!isAbsolute(rel)}
 if(!valid(base,target))return false
 return !existsSync(target)||!existsSync(base)||valid(realpathSync(base),realpathSync(target))
}
function literalHeadline(source:string):string|null{
 const file=ts.createSourceFile('App.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)
 let result:string|null=null
 const content=(node:ts.Node):string|null=>{
  if(ts.isJsxText(node))return node.text
  if(ts.isJsxSelfClosingElement(node)&&node.tagName.getText(file)==='br')return ' '
  if(ts.isJsxElement(node)){const parts=node.children.map(content);return parts.some(p=>p===null)?null:parts.join(' ')}
  return null
 }
 const visit=(node:ts.Node)=>{if(result===null&&ts.isJsxElement(node)&&node.openingElement.tagName.getText(file)==='h1'){const s=content(node);if(s)result=s.replace(/\s+/g,' ').trim()}ts.forEachChild(node,visit)}
 visit(file);return result
}
export function recordCreative(root:string,directory:string){
 const store=creativeMemoryRoot(root);if(!store)return
 if(!creativeRunWithin(root,directory))return
 const manifest=join(directory,'factory.json');if(!existsSync(manifest))return
 const state=json(manifest),app=join(directory,'site/src/App.tsx');if(!existsSync(app))return
 const reportPath=state.qa?.report&&join(directory,state.qa.report)
 const report=reportPath&&existsSync(reportPath)?json(reportPath):null
 const view=report?.views?.[0],regions=view?.composition?.regions??[]
 const hero=regions.find((r:any)=>r.roles?.includes('hero'))
 const media=hero?.media?.find((m:string)=>/^img:/.test(m))??null
 const grid=hero?.layouts?.find((l:any)=>l.type==='grid'&&l.columns>1)
 const layout=grid?`grid-${grid.columns}${media?' '+media:''}`:null
 const font=hero?.appearance?.typography?.find((s:string)=>s.startsWith('H1|'))?.split('|')[1]??null
 const family=font?( /sans-serif|Arial|Helvetica/i.test(font)?'sans-serif':/Georgia|Times|serif/i.test(font)?'serif':null):null
 const source=readFileSync(app,'utf8'),headline=literalHeadline(source)
 const foundImages=(view?.images??[]).filter((i:any)=>i.loaded&&i.renderedWidth>0).map((i:any)=>{
  let target='';try{target=basename(new URL(i.src).pathname)}catch{return null}
  const path=join(directory,'site/public/assets',target);return existsSync(path)?{target,sha256:sha(readFileSync(path))}:null
 }).filter(Boolean) as Array<{target:string;sha256:string}>
 const images=[...new Map(foundImages.map(image=>[image.sha256,image])).values()]
 const entry={version:1,id:sha(resolve(directory)),recordedAt:state.generation?.finishedAt??state.generation?.startedAt??new Date().toISOString(),
  layout,heroMedia:media,fontFamily:family,font,palette:hero?.appearance?.surfaces??[],headline,
  titleAlignment:null,heroImage:null,headlinePattern:headline?(headline.includes('?')?'pergunta':'afirmação'):null,
  header:regions.find((r:any)=>r.roles?.includes('header'))?.layouts??null,footer:regions.find((r:any)=>r.roles?.includes('footer'))?.layouts??null,
  regions:regions.map((r:any)=>r.productRole).filter(Boolean),
  cards:view?regions.reduce((n:number,r:any)=>n+(r.cards||0),0):null,imagesObserved:!!view,images}
 const entries=join(store,'entries');mkdirSync(entries,{recursive:true});const dest=join(entries,entry.id+'.json')
 const temp=dest+'.'+process.pid+'.tmp';writeFileSync(temp,JSON.stringify(entry,null,2)+'\n','utf8');renameSync(temp,dest)
 return entry
}
export function creativeEntries(root:string){
 const dir=creativeMemoryRoot(root);if(!dir||!existsSync(join(dir,'entries')))return []
 return readdirSync(join(dir,'entries')).filter(x=>x.endsWith('.json')).map(x=>json(join(dir,'entries',x))).sort((a,b)=>a.recordedAt.localeCompare(b.recordedAt)||a.id.localeCompare(b.id))
}
export function creativeSummary(root:string){
 const entries=creativeEntries(root)
 const topValues=(values:Array<string|null>)=>{const counts=new Map<string,number>();for(const v of values)if(v)counts.set(v,(counts.get(v)||0)+1);return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,4).map(([value,count])=>({value,count}))}
 const top=(key:string)=>topValues(entries.map(e=>e[key]))
 const imageCounts=new Map<string,{target:string;count:number}>()
 for(const e of entries)for(const image of e.images??[]){const old=imageCounts.get(image.sha256);imageCounts.set(image.sha256,{target:image.target,count:(old?.count??0)+1})}
 return {total:entries.length,heroLayouts:top('layout'),heroMedia:top('heroMedia'),fontFamilies:top('fontFamily'),headlinePatterns:top('headlinePattern'),
  regionOrders:topValues(entries.map(e=>e.regions?.length?e.regions.join(' > '):null)),
  unknown:{heroLayout:entries.filter(e=>!e.layout).length,heroMedia:entries.filter(e=>!e.heroMedia).length,heroImage:entries.filter(e=>!e.heroImage).length,fontFamily:entries.filter(e=>!e.fontFamily).length,headline:entries.filter(e=>!e.headline).length,images:entries.filter(e=>!e.imagesObserved).length},
  images:[...imageCounts].sort((a,b)=>b[1].count-a[1].count||a[0].localeCompare(b[0])).slice(0,4).map(([hash,v])=>({hash:hash.slice(0,12),...v})),
  recent:entries.slice(-6).map(e=>({layout:e.layout,heroMedia:e.heroMedia,fontFamily:e.fontFamily}))}
}
