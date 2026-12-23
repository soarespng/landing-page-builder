import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {HISTORY_FILE,safeSignature,repeatedComposition} from './generation-history.ts'

export const PIPELINE_DEFAULTS={buildMs:120000,qaMs:180000,reviewMs:600000,maxRefinements:1,maxPatchFiles:8,maxSiteFiles:64}
export function pipelineLimits(input:Partial<typeof PIPELINE_DEFAULTS>={}){
 const result={...PIPELINE_DEFAULTS,...input}
 for(const k of ['buildMs','qaMs','reviewMs'] as const)if(!Number.isInteger(result[k])||result[k]<1000||result[k]>900000)throw Error('Limite de etapa inválido: '+k)
 if(!Number.isInteger(result.maxRefinements)||result.maxRefinements<0||result.maxRefinements>3)throw Error('Refinamentos: inteiro de 0–3.')
 if(!Number.isInteger(result.maxPatchFiles)||result.maxPatchFiles<1||result.maxPatchFiles>20)throw Error('Arquivos por correção: inteiro de 1–20.')
 if(!Number.isInteger(result.maxSiteFiles)||result.maxSiteFiles<16||result.maxSiteFiles>200)throw Error('Arquivos do site: inteiro de 16–200.')
 return result
}
export const SPATIAL_CONTRACT=`Em composition.regions:[{region,distribution,proportions,alignment,layering,textImage,transition,recurring,verification}], descreva todas as regiões escolhidas e as omissões justificadas. Explique distribuição, proporções aproximadas, hierarquia/alinhamentos, sobreposições, recortes e profundidade (ou sua ausência deliberada), relação texto/imagem, transições e elemento recorrente. verification diz onde conferir a decisão em 1440/768/390. Uma ideia visual identificável deve conectar abertura, meio e fechamento; a solução pode ser tipográfica, fotográfica, editorial ou gráfica. Recursos são escolhas, sem quota de shapes, imagens, movimento ou 3D. Justifique a adequação ao briefing e transforme princípios observados em composição original.`
export const TRACE_DECISION_CONTRACT=`Cada decisão do trace inclui id único, referenceId, technique, region, decision, fit, notCopied, spatialApplication (aplicação espacial concreta), transformation (transformação original) e verification (como conferir a presença nas capturas). Manifesto é hipótese de implementação, não prova de influência visual.`
const read=(p:string)=>JSON.parse(readFileSync(p,'utf8'))
const text=(value:unknown)=>typeof value==='string'&&value.trim().length>=12
export function validatePipelineDecisions(directory:string){
 const state=read(join(directory,'factory.json'));if(!(state.pipelineVersion>=2))return
 const historyBytes=readFileSync(join(directory,HISTORY_FILE))
 if(createHash('sha256').update(historyBytes).digest('hex')!==state.generationHistoryHash)throw Error('Histórico de planejamento alterado.')
 const history=JSON.parse(historyBytes.toString()),trace=read(join(directory,'GENERATION-TRACE.json')),art=read(join(directory,'ART-DIRECTION.json'))
 const ids=new Set<string>()
 for(const d of trace.decisions){if(!/^[a-z0-9-]+$/.test(d.id||'')||ids.has(d.id)||['spatialApplication','transformation','verification'].some(k=>!text(d[k])))throw Error('Decisão espacial incompleta ou id duplicado.');ids.add(d.id)}
 if(!Array.isArray(art.composition.regions)||!art.composition.regions.length)throw Error('Planeje decisões espaciais por região.')
 for(const region of art.composition.regions)for(const key of ['region','distribution','proportions','alignment','layering','textImage','transition','recurring','verification'])if(!(state.pipelineVersion===3&&key==='region'?typeof region[key]==='string'&&region[key].trim().length>0:text(region[key])))throw Error('Decisão espacial incompleta: '+key)
 const signature=safeSignature(trace.compositionSignature)
 if(repeatedComposition(signature,history)&&!text(trace.reuseReason))throw Error('Composição recorrente exige justificativa de adequação; não é rejeição automática.')
 return {signature,comparison:'declarations-only; requires screenshot inspection'}
}
