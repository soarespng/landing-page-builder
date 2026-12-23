import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {createHash} from 'node:crypto'
import {requireReferenceCritique} from './visual-references.ts'
import {validateV4Direction} from './visual-quality-v4.ts'
import {validateV5Direction} from './visual-quality-v5.ts'

const read=(file:string)=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
const sha=(value:string|Buffer)=>createHash('sha256').update(value).digest('hex')
export const ART_FILE='ART-DIRECTION.json'
export const ART_CRITERIA=['identity','composition','hierarchy','visualResources','typography','rhythm','coherence','originality','finish','segmentFit'] as const
const artGroups={concept:['thesis','visitorScene','memorableElement'],visual:['medium','meaning','implementation','provenance'],composition:['opening','readingOrder','interaction'],typography:['display','body','reason'],responsive:['desktop','tablet','mobile']}
const artLists={palette:['role','color','reason'],rhythm:['region','treatment','transition']}
const referenceFields=['source','influence','notCopied']
const minimumDecisionLength=12
export const ART_CONTRACT=`Antes de escrever React/CSS, grave ${ART_FILE} com version:1; ${Object.entries(artGroups).map(([group,keys])=>group+':{'+keys.join(',')+'}').join('; ')}; ${Object.entries(artLists).map(([group,keys])=>group+':[{'+keys.join(',')+'}]').join('; ')}; references:[{${referenceFields.join(',')}}] (pode ser vazio); rejectedAlternatives:[string]. composition.readingOrder é uma string na ordem de leitura; use frases ou uma sequência separada por setas. Decisões textuais exigem pelo menos ${minimumDecisionLength} caracteres, com exceção dos rótulos de região e papel da cor na V3. Use cores #rrggbb. O plano privado orienta a implementação e a revisão das capturas.`

export function normalizeArtDirection(candidate:any){
  const order=candidate?.composition?.readingOrder,regions=candidate?.composition?.regions
  if(!Array.isArray(order)||!Array.isArray(regions)||order.length!==regions.length||
    !order.every((name,index)=>typeof name==='string'&&name.trim()&&name===regions[index]?.region)||
    new Set(order).size!==order.length)return candidate
  return {...candidate,composition:{...candidate.composition,readingOrder:order.join(' → ')}}
}

export function artDirectionIssues(directory:string,d:any):string[]{
  const issues:string[]=[]
  const add=(message:string)=>{issues.push(message)}
  const state=existsSync(join(directory,'factory.json'))?read(join(directory,'factory.json')):{}
  const check=(value:unknown,path:string)=>{
    if(typeof value!=='string'||value.trim().length<minimumDecisionLength)add('Direção de arte incompleta: '+path)
  }
  if(d?.version!==1)add('Versão da direção de arte inválida.')
  for(const [group,keys] of Object.entries(artGroups))for(const key of keys)check(d?.[group]?.[key],group+'.'+key)
  for(const [field,keys] of Object.entries(artLists)){
    const items=d?.[field]
    if(!Array.isArray(items)||!items.length){add('Direção de arte incompleta: '+field);continue}
    for(const [index,item] of items.entries())for(const key of keys){
      const path=field+'['+index+'].'+key
      if(key==='color'){
        if(typeof item?.color!=='string'||!/^#[0-9a-f]{6}$/i.test(item.color))add(path+': Cor deve ser hexadecimal #rrggbb.')
      }else if(state.pipelineVersion===3&&['role','region'].includes(key)){
        if(typeof item?.[key]!=='string'||!item[key].trim())add(path+': Rótulo visual ausente.')
      }else check(item?.[key],path)
    }
  }
  if(!Array.isArray(d?.references))add('Referências devem registrar origem/influência ou lista vazia.')
  else for(const [index,r] of d.references.entries())for(const key of referenceFields)check(r?.[key],'references['+index+'].'+key)
  if(!Array.isArray(d?.rejectedAlternatives)||!d.rejectedAlternatives.length)add('Documente alternativas recusadas.')
  else for(const [index,r] of d.rejectedAlternatives.entries())check(r,'rejectedAlternatives['+index+']')
  if(state.visualQualityVersion>=4)validateV4Direction(d,add)
  if(state.visualQualityVersion===5)validateV5Direction(d,existsSync(join(directory,'VISUAL-ASSETS.json'))?read(join(directory,'VISUAL-ASSETS.json')).assets:[],add)
  return issues
}

export function validateArtDirection(directory:string,candidate?:unknown){
  const file=join(directory,ART_FILE)
  if(candidate===undefined&&!existsSync(file))throw Error('Direção de arte ausente: '+ART_FILE)
  const issues=artDirectionIssues(directory,candidate===undefined?read(file):candidate)
  if(issues.length)throw Error(issues.join('\n'))
  return {result:'PASS',hash:sha(candidate===undefined?readFileSync(file):JSON.stringify(candidate)),scope:'decision-record-shape-only',aestheticApproval:false}
}

/** Evidence-bound review; software verifies provenance/freshness, never claims to see aesthetic quality. */
export function validateArtReview(directory:string,record:any,currentHash:string){
  const direction=validateArtDirection(directory),state=read(join(directory,'factory.json'))
  if(record.hash!==currentHash||record.directionHash!==direction.hash||state.qa?.hash!==currentHash||state.qa?.status!=='PASS')throw Error('Revisão de arte exige direção, build/QA e hash atuais.')
  if(!/^[a-z0-9-]+$/.test(record.id||'')||!record.reviewer||!['approve','fix','reject'].includes(record.decision)||record.inspected!==true)throw Error('Revisão exige id, autor, decisão e inspeção declarada.')
  if(typeof state.qa.report!=='string'||!/^qa\/[a-z0-9-]+\/report\.json$/.test(state.qa.report))throw Error('Caminho QA inválido.')
  const qa=read(join(directory,state.qa.report))
  if(qa.hash!==currentHash||qa.result!=='PASS')throw Error('Relatório QA desatualizado.')
  const widths=[...new Set(qa.views.map((v:any)=>v.width))]
  if(![1440,768,390].every(w=>widths.includes(w)))throw Error('Revisão exige capturas reais desktop/tablet/mobile.')
  if(!Array.isArray(record.captures)||record.captures.length!==widths.length)throw Error('Inspecione todas as capturas completas do QA atual.')
  const paths=new Set<string>()
  for(const width of widths){
    const expected=dirname(state.qa.report).replaceAll('\\','/')+`/${width}-full.png`,capture=record.captures.find((c:any)=>c.width===width)
    if(capture?.path!==expected||!existsSync(join(directory,expected))||capture.sha256!==sha(readFileSync(join(directory,expected))))throw Error('Captura ausente, modificada ou fora do QA atual.')
    paths.add(expected)
  }
  for(const criterion of ART_CRITERIA){const a=record.assessment?.[criterion];if(!['pass','needs-work'].includes(a?.status)||typeof a.evidence!=='string'||a.evidence.trim().length<24||!Array.isArray(a.captures)||!a.captures.length||a.captures.some((p:string)=>!paths.has(p)))throw Error('Avalie com evidência visual: '+criterion)}
  if(!Array.isArray(record.findings)||!Array.isArray(record.limitations)||!record.limitations.length)throw Error('Registre achados e limites da avaliação.')
  for(const f of record.findings)if(!widths.includes(f.viewport)||!f.location||!f.problem||!f.impact)throw Error('Achado exige viewport, localização, problema e impacto.')
  if(record.decision==='approve'&&(record.findings.length||ART_CRITERIA.some(k=>record.assessment[k].status!=='pass')))throw Error('Arte reprovada/pendente não pode receber aprovação.')
  if(record.decision==='fix'&&!record.findings.length)throw Error('Refinamento exige achados concretos.')
  return {direction,qa}
}
export function recordArtReview(directory:string,record:any,currentHash:string){
  validateArtReview(directory,record,currentHash)
  if(read(join(directory,'factory.json')).pipelineVersion>=2&&record.decision==='approve')requireReferenceCritique(directory,currentHash)
  const folder=join(directory,'art-reviews');mkdirSync(folder,{recursive:true})
  const file=join(folder,record.id+'.json')
  writeFileSync(file,JSON.stringify({...record,recordedAt:new Date().toISOString()},null,2)+'\n',{flag:'wx'})
  const state=read(join(directory,'factory.json'));state.artReview={path:`art-reviews/${record.id}.json`,hash:currentHash,decision:record.decision};state.status=record.decision==='approve'?'awaiting-commercial-review':record.decision==='fix'?'needs-art-correction':'art-rejected'
  writeFileSync(join(directory,'factory.json'),JSON.stringify(state,null,2)+'\n')
  return state.artReview
}
export function requireArtApproval(directory:string,currentHash:string){
  const state=read(join(directory,'factory.json'))
  if(!state.artDirectionRequired)return // Preserve existing runs; never silently migrate their approval contract.
  requireReferenceCritique(directory,currentHash)
  if(state.artReview?.decision!=='approve'||state.artReview.hash!==currentHash||!/^art-reviews\/[a-z0-9-]+\.json$/.test(state.artReview.path||''))throw Error('Aprovação de arte com capturas atuais é obrigatória; QA técnico não aprova design.')
  const review=read(join(directory,state.artReview.path));validateArtReview(directory,review,currentHash)
  if(review.decision!=='approve')throw Error('Revisão de arte não aprovada.')
}
