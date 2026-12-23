import {readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {COMMERCIAL_MATRIX,COMMERCIAL_PLAN,type CommercialMatrix,type CommercialPlan} from '../lib/commercial-plan.ts'

export const commercialCopy = {
  brand:'Advocacia de teste',
  offer:'Orientação sobre direito do trabalho',
  audience:'Para pessoas com dúvidas no trabalho',
  need:'Organize documentos de desligamento',
  next:'Enviar uma dúvida por e-mail',
  attendance:'Separe o contrato antes do primeiro contato.',
  closing:'Guarde os documentos para a conversa inicial.',
  contact:'Contato profissional',
}
export function commercialFixturePlan(matrix:CommercialMatrix, extraNavigation = false,c = commercialCopy):CommercialPlan {
  const regions:CommercialPlan['regions'] = [
    {id:'header',selector:'header',primary:'navigation',secondary:['professional'],content:c.brand,data:['professional'],
      composition:'Marca e lista curta em linha',journey:'Orientação inicial',action:'Links internos',reason:'Permite chegar imediatamente às informações procuradas.'},
    {id:'opening',selector:'#opening',primary:'value',secondary:['service','audience','next-step','cta'],content:c.offer,data:[],
      composition:'Título seguido de descrição e link',journey:'Abertura',action:c.next,reason:'Define público, problema e ação na primeira dobra.'},
    {id:'middle',selector:'#middle',primary:'attendance',secondary:[],content:c.attendance,data:[],
      composition:'Parágrafo editorial',journey:'Preparação',action:'Separar documentos',reason:'Explica como preparar informações para conversar.'},
    {id:'footer',selector:'footer',primary:'closing',secondary:[],content:c.closing,data:[],
      composition:'Faixa compacta',journey:'Fechamento',action:'Guardar documentos',reason:'Recapitula uma ação útil ligada ao atendimento.'},
  ]
  const coverage:CommercialPlan['coverage'] = [
    {role:'professional',region:'header',excerpt:c.brand},{role:'navigation',region:'header',excerpt:c.brand},
    {role:'value',region:'opening',excerpt:c.offer},{role:'service',region:'opening',excerpt:c.offer},
    {role:'audience',region:'opening',excerpt:c.audience},{role:'next-step',region:'opening',excerpt:c.next},
    {role:'cta',region:'opening',excerpt:c.next},{role:'attendance',region:'middle',excerpt:c.attendance},
    {role:'closing',region:'footer',excerpt:c.closing},
  ]
  if (matrix.functions.find(row=>row.role==='contact')?.applicability==='required') {
    regions.push({id:'contact',selector:'#contact',primary:'contact',secondary:[],content:c.contact,data:['contact'],
      composition:'Bloco factual',journey:'Contato',action:'Ver o canal factual',reason:'Disponibiliza os dados factuais do cadastro.'})
    coverage.push({role:'contact',region:'contact',excerpt:c.contact})
  }
  return {version:1,regions,coverage,
    omissions:matrix.functions.filter(row=>row.applicability==='not-applicable').map(row=>({role:row.role,reason:row.omissionReason!})),
    opening:{region:'opening',offer:c.offer,audience:c.audience,need:c.need,next:c.next,identity:matrix.strategy?.identity},
    cta:{region:'opening',label:c.next,href:matrix.principalAction ?? '#middle'},
    navbar:{region:'header',identity:c.brand,composition:'Marca e links em linha',mobile:'Links ajustam em linha',reason:'Lista curta permite navegação direta.',
      alignment:'Marca à esquerda',hierarchy:'Marca distingue a origem',ctaDecision:'CTA no hero, sem cópia na navegação',
      menu:'inline',destinations:[{label:'Início',region:'opening'},{label:'Preparação',region:'middle'},
        ...(extraNavigation ? [{label:'Contato',region:'contact'}] : [])]},
    footer:{region:'footer',identity:matrix.strategy?.identity??c.brand,next:matrix.strategy?c.next:undefined,composition:'Faixa compacta e legível',mobile:'Mesmo conteúdo em coluna',
      reason:'Encerramento orientador sem duplicar os dados completos do contato.',closing:c.closing,
      contactDecision:'Contato em região própria quando houver canal.',institutionalDecision:'Identidade informativa, sem credenciais inventadas.'},
  }
}
export function writeCommercialFixturePlan(directory:string,copy=commercialCopy) {
  const matrix=JSON.parse(readFileSync(join(directory,COMMERCIAL_MATRIX),'utf8')) as CommercialMatrix
  const plan=commercialFixturePlan(matrix,false,copy)
  writeFileSync(join(directory,COMMERCIAL_PLAN),JSON.stringify(plan))
  return plan
}
