import type {CommercialPlan} from './commercial-plan.ts'

export type RegionHint = {id:string; selector:string; roles:string[]}
export function compositionHints(plan?:CommercialPlan | null):RegionHint[] {
  return plan?.regions.map(region=>({id:region.id,selector:region.selector,roles:[region.primary,...region.secondary]})) ?? []
}

/** Serialized for Playwright. Appearance is evidence alongside the geometry score. */
export function measureComposition(hints:RegionHint[] = []) {
  const round = (n:number) => Math.round(n*100)/100
  const height = Math.max(innerHeight,document.documentElement.scrollHeight)
  const visible = (element:Element) => {
    const rect=element.getBoundingClientRect()
    if (!rect.width || !rect.height || rect.right<=0 || rect.left>=innerWidth) return false
    for (let node:Element|null=element;node;node=node.parentElement) {
      const style=getComputedStyle(node)
      if (node.hasAttribute('hidden') || node.hasAttribute('inert') || node.getAttribute('aria-hidden')==='true' ||
          style.visibility!=='visible' || style.display==='none' || Number(style.opacity)===0 || style.contentVisibility==='hidden') return false
      if (node instanceof HTMLDetailsElement && !node.open && node!==element &&
          !node.querySelector(':scope > summary')?.contains(element)) return false
      if (node!==element) {
        const clip=node.getBoundingClientRect()
        if (['hidden','clip'].includes(style.overflowY) && (rect.bottom<=clip.top || rect.top>=clip.bottom)) return false
        if (['hidden','clip'].includes(style.overflowX) && (rect.right<=clip.left || rect.left>=clip.right)) return false
      }
    }
    return true
  }
  const all = (element:ParentNode,selector:string) => [...element.querySelectorAll(selector)].filter(visible)
  const box = (element:Element) => {
    const b=element.getBoundingClientRect()
    return [round(b.left/innerWidth),round((b.top+scrollY)/height),round(b.width/innerWidth),round(b.height/height)]
  }
  const layout = (element:Element) => {
    const style=getComputedStyle(element),children=[...element.children].filter(visible)
    if (children.length<2) return null
    const first=children[0].getBoundingClientRect()
    const row=children.filter(c=>Math.abs(c.getBoundingClientRect().top-first.top)<12)
    const tracks=new Set(row.map(c=>Math.round(c.getBoundingClientRect().left/8))).size
    const type=style.display.includes('grid')?'grid':style.display.includes('flex')?'flex':tracks>1?'row':'stack'
    return type==='stack'?null:{type,columns:tracks,axis:style.display.includes('flex')?style.flexDirection:'',items:children.length}
  }
  const media = (element:Element) => {
    const parent=element.getBoundingClientRect()
    return (element.matches('img')?[element]:all(element,'img,video,canvas,svg:not([aria-hidden="true"])')).flatMap(item=>{
      const rect=item.getBoundingClientRect()
      if (rect.width<32 || rect.height<32) return []
      const x=(rect.left-parent.left + rect.width/2)/parent.width
      return [item.tagName.toLowerCase()+':'+(rect.width>=parent.width*.75?'wide':x<.4?'left':x>.6?'right':'center')]
    }).sort()
  }
  const describe=(element:Element,id:string,roles:string[])=>({
    id,roles,productRole:element.getAttribute('data-product-region'),box:box(element),
    layouts:[element,...element.querySelectorAll('*')].filter(visible).flatMap(node=>{const item=layout(node);return item?[item]:[]}),
    density:all(element,'h1,h2,h3,p,article,li,summary,button,a').length,
    media:media(element),
    cards:all(element,'article,[role="listitem"]').length,
    lists:all(element,'ul,ol,[role="list"]').length,
    disclosures:all(element,'details,[aria-expanded]').length,
    actions:all(element,'button,a[href]').length,
    maps:all(element,'[data-location-map],iframe').filter((item,index,items)=>!items.some((other,i)=>i!==index&&other.contains(item))).length,
    appearance:{
      typography:all(element,'h1,h2,h3,p').slice(0,8).map(node=>{
        const style=getComputedStyle(node)
        return [node.tagName,style.fontFamily,style.fontSize,style.lineHeight,style.fontWeight].join('|')
      }),
      surfaces:[...new Set([document.body,element,...all(element,'section,article,div').slice(0,32)].map(node=>getComputedStyle(node).backgroundColor)
        .filter(color=>color!=='rgba(0, 0, 0, 0)'))].sort(),
      graphics:all(element,'svg,canvas').filter(node=>node.getBoundingClientRect().width>=32&&node.getBoundingClientRect().height>=32).length,
    },
  })
  const planned=new Map<Element,RegionHint>(), unavailable:string[]=[]
  for (const hint of hints) {
    const matches=document.querySelectorAll(hint.selector)
    if(matches.length!==1 || !visible(matches[0]) || planned.has(matches[0])){unavailable.push(hint.id);continue}
    planned.set(matches[0],hint)
  }
  const header=all(document,'header,[role="banner"]').find(node=>!node.closest('main,article,section'))
  const footer=all(document,'footer,[role="contentinfo"]').find(node=>!node.closest('main,article,section'))
  const main=all(document,'main,[role="main"]')[0]
  const title=main && all(main,'h1')[0]
  const hero=title&&(title.closest('[data-product-hero],section,article,[role="region"]')||main)
  const inferred=main ? [...main.children].filter(node=>node.matches('section,article,[role="region"]')&&visible(node)) : []
  const marked=main?all(main,'[data-product-region],[data-product-contact]'):[]
  const independentMedia=main&&marked.length?all(main,'img').filter(img=>
    !img.closest('[data-product-hero],[data-product-region],[data-product-contact]')):[]
  const candidates=hints.length ? [...planned.keys()] : marked.length?[...marked,...independentMedia]:inferred
  const elements=[...new Set([...(header?[header]:[]), ...(hero?[hero]:[]), ...candidates,...(footer?[footer]:[])])]
    .sort((a,b)=>a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1)
  const regions=elements.map((element,index)=>{
    const hint=planned.get(element)
    const landmark=element===header?'header':element===footer?'footer':element===hero?'hero':null
    return describe(element,hint?.id??landmark??'region-'+index,
      [...new Set([...(landmark?[landmark]:[]),...(hint?.roles??(landmark?[]:['region']))])])
  })
  const nav=all(header??document,'nav,[role="navigation"]')[0]
  const summarize=(element:Element)=>{
    const links=all(element,'a[href]') as HTMLAnchorElement[]
    return {box:box(element),layouts:describe(element,'',[]).layouts,
      internal:links.filter(link=>link.getAttribute('href')?.startsWith('#')).length,
      external:links.filter(link=>!link.getAttribute('href')?.startsWith('#')).length,
      destinationRoles:links.flatMap(link=>{
        const href=link.getAttribute('href')??''
        if(!href.startsWith('#'))return []
        let id:string
        try{id=decodeURIComponent(href.slice(1))}catch{return []}
        const target=document.getElementById(id)
        return target ? planned.get(target)?.roles??['internal'] : []
      }).sort(),
      expandable:all(element,'button[aria-expanded][aria-controls]').length,
      address:all(element,'address').length, media:media(element)}
  }
  return {version:2 as const,viewport:innerWidth,regions,unavailable,
    navbar:header?summarize(header):nav?summarize(nav):null,footer:footer?summarize(footer):null,
    mappedRoles:hints.length>0,limitations:['Visible geometry is not aesthetic or commercial approval.']}
}

export type Composition = ReturnType<typeof measureComposition>
type Region = Composition['regions'][number]
type Landmark = NonNullable<Composition['navbar']>
export const compositionWeights = {sequence:.25,types:.10,composition:.25,distribution:.15,media:.10,navbar:.075,footer:.075}
const average=(items:number[])=>items.length?items.reduce((sum,n)=>sum+n,0)/items.length:1
const ratio=(a:number,b:number)=>Math.max(a,b)?Math.min(a,b)/Math.max(a,b):1
const geometry=(a:number[],b:number[])=>average(a.map((value,index)=>Math.max(0,1-Math.abs(value-b[index]))))
function jaccard(a:string[],b:string[]) {
  const counts = new Map<string,number>()
  for (const key of a) counts.set(key,(counts.get(key)??0)+1)
  let overlap=0
  for (const key of b) if ((counts.get(key)??0)>0) {overlap++;counts.set(key,counts.get(key)!-1)}
  return a.length||b.length?overlap/(a.length+b.length-overlap):1
}
function sequence(a:string[],b:string[]) {
  let previous=new Array<number>(b.length+1).fill(0)
  for (const key of a) {
    const current=[0]
    for (let i=0;i<b.length;i++)current.push(key===b[i]?previous[i]+1:Math.max(current[i],previous[i+1]))
    previous=current
  }
  return a.length||b.length?2*previous[b.length]/(a.length+b.length):1
}
const layoutSignature=(layouts:Region['layouts'])=>layouts.map(item=>[item.type,item.columns,item.axis,item.items].join(':'))
function landmark(a:Landmark|null,b:Landmark|null){
  if (!a||!b) return a===b?1:0
  return average([geometry(a.box,b.box),jaccard(layoutSignature(a.layouts),layoutSignature(b.layouts)),
    ratio(a.internal,b.internal),ratio(a.external,b.external),jaccard(a.destinationRoles,b.destinationRoles),
    ratio(a.expandable,b.expandable),ratio(a.address,b.address),jaccard(a.media,b.media)])
}
const features=(region:Region)=>[region.cards,region.lists,region.disclosures,region.actions,region.maps]
export function compareCompositions(a:Composition|undefined,b:Composition|undefined) {
  if (a?.version!==2||b?.version!==2||a.viewport!==b.viewport||a.unavailable.length||b.unavailable.length||
      !a.regions.length||!b.regions.length)
    return {status:'unknown' as const,score:null,reason:'Viewport, regions or planned selectors not verified',
      unavailable:[...(a?.unavailable??[]),...(b?.unavailable??[])]}
  const useProductRoles=a.regions.some(region=>region.productRole)&&b.regions.some(region=>region.productRole)
  const sequenceRole=(region:Region)=>useProductRoles&&region.productRole?'product:'+region.productRole:region.roles[0]
  const remaining=[...b.regions],pairs=a.regions.flatMap(left=>{
    const index=remaining.findIndex(right=>sequenceRole(right)===sequenceRole(left))
    return index<0?[]:[{left,right:remaining.splice(index,1)[0]}]
  })
  const total=Math.max(a.regions.length,b.regions.length)
  const paired=(score:(left:Region,right:Region)=>number)=>pairs.reduce((sum,p)=>sum+score(p.left,p.right),0)/total
  const components={
    sequence:sequence(a.regions.map(sequenceRole),b.regions.map(sequenceRole)),
    types:jaccard(a.regions.flatMap(r=>r.roles),b.regions.flatMap(r=>r.roles)),
    composition:paired((l,r)=>average([jaccard(layoutSignature(l.layouts),layoutSignature(r.layouts)),...features(l).map((n,i)=>ratio(n,features(r)[i]))])),
    distribution:paired((l,r)=>average([geometry(l.box,r.box),ratio(l.density,r.density)])),
    media:paired((l,r)=>jaccard(l.media,r.media)),
    navbar:landmark(a.navbar,b.navbar),footer:landmark(a.footer,b.footer),
  }
  const score=Object.entries(compositionWeights).reduce((sum,[key,weight])=>sum+weight*components[key as keyof typeof components],0)*100
  return {status:'measured' as const,score:Math.round(score*100)/100,components,
    equivalentRegions:pairs.map(({left,right})=>({left:left.id,right:right.id,roles:left.roles.filter(role=>right.roles.includes(role)),
      layoutChanged:jaccard(layoutSignature(left.layouts),layoutSignature(right.layouts))!==1,
      distributionChanged:geometry(left.box,right.box)!==1,
      mediaChanged:jaccard(left.media,right.media)!==1,
      appearance:left.appearance&&right.appearance?{
        typographyChanged:jaccard(left.appearance.typography,right.appearance.typography)!==1,
        surfacesChanged:jaccard(left.appearance.surfaces,right.appearance.surfaces)!==1,
        graphicsChanged:left.appearance.graphics!==right.appearance.graphics,
      }:null,
      contentStructureChanged:features(left).some((value,i)=>value!==features(right)[i])||left.density!==right.density})),
    removed:a.regions.filter(region=>!pairs.some(p=>p.left===region)).map(region=>region.id),added:remaining.map(region=>region.id)}
}
