import {existsSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {demoAgent,demoAgentBudget,objectSchema,stringSchema,stringsSchema} from './demo-agent.ts'
import {initPerformance,startPerformance,writePerformanceReport,type PerformanceConfig} from './performance.ts'

export const DIVERSITY_BRIEFS=[{context:'familia',scene:'Pessoa organizando uma mudança familiar e dúvidas iniciais; contexto temático proposto, sem prometer serviços.',need:'Compreender informações e preparar contato factual.'},{context:'empresarial',scene:'Pessoa responsável por uma pequena empresa, reunindo decisões e compromissos; hipótese demonstrativa.',need:'Compreender a questão empresarial e preparar informações para contato.'},{context:'imobiliario',scene:'Pessoa com documentos e dúvidas sobre uma relação imobiliária; hipótese demonstrativa, sem serviços confirmados.',need:'Relacionar documentos, pergunta e próxima ação informativa.'}]
export function compareVisualPlans(plans:any[]){
 if(plans.length!==3||new Set(plans.map(p=>p.context)).size!==3||DIVERSITY_BRIEFS.some(b=>!plans.some(p=>p.context===b.context)))throw Error('Diversity plan must cover three distinct legal contexts.')
 for(const p of plans)for(const key of ['concept','hero','secondaryMoment','typography','palette','rhythm','navbar','footer','interaction','media','signature'])if(typeof p[key]!=='string'||p[key].trim().length<24)throw Error('Visual plan lacks concrete composition: '+key)
 const pairs=[] as any[];for(let i=0;i<plans.length;i++)for(let j=i+1;j<plans.length;j++)pairs.push({contexts:[plans[i].context,plans[j].context],identicalSignature:plans[i].signature.toLowerCase().trim()===plans[j].signature.toLowerCase().trim(),sameHeroDescription:plans[i].hero.toLowerCase().trim()===plans[j].hero.toLowerCase().trim()})
 return {pairs,convergenceRisk:pairs.some(p=>p.identicalSignature||p.sameHeroDescription),aestheticApproval:false,limitation:'Literal comparison only. Different prose/palettes do not establish different rendered compositions. No full sites were generated.'}
}
export async function diversityPlan(root:string,directory:string,authorizeAI=false,performance?:PerformanceConfig,dependencies:any={}){
 if(!existsSync(directory)){mkdirSync(directory,{recursive:true});writeFileSync(join(directory,'factory.json'),JSON.stringify({version:1,mode:'plan-only-synthetic',demo:{agentBudget:demoAgentBudget({maxCalls:1,maxTools:0,timeoutMs:180000,maxReportedTokens:120000},0),calls:{}},publication:'disabled'},null,2));writeFileSync(join(directory,'PLAN-BRIEFS.json'),JSON.stringify(DIVERSITY_BRIEFS,null,2))}
 if(performance)initPerformance(directory,performance)
 const span=startPerformance(directory,'orchestration')
 try{
  if(!authorizeAI){span.finish('prepared-no-model-call');return {status:'prepared-no-model-call',completeGenerations:0}}
  const schema=objectSchema({plans:{type:'array',minItems:3,maxItems:3,items:objectSchema(Object.fromEntries(['context','concept','hero','secondaryMoment','typography','palette','rhythm','navbar','footer','interaction','media','signature'].map(k=>[k,k==='context'?{type:'string',enum:['familia','empresarial','imobiliario']}:{type:'string',minLength:24}])) )}})
  const product=readFileSync(join(root,'PRODUCT.md'),'utf8')
  const prompt=`Exercício econômico de direção visual, apenas planos, NÃO código/site. Zero ferramentas, zero arquivos escritos, zero pesquisa, zero subagentes. Produto para leitura direta: ${product}\nDados sintéticos não são credenciais. Briefs: ${JSON.stringify(DIVERSITY_BRIEFS)}. Para cada contexto proponha uma composição própria com hero, segundo momento, tipografia, paleta, ritmo, navbar/footer e interação. Nenhum serviço, biografia, OAB ou experiência atribuída a pessoa real. Tudo proposed/requiresClientApproval. Sem reutilizar layout de outro cliente. Assinatura descreve topologia, não cores. Diferenças devem vir da narrativa e necessidade, não só fonte/paleta. JSON no schema, descrições concretas concisas, até 3 parágrafos por plano. Isto é comparação de planos, sem aprovação estética ou teste de sites renderizados.`
  const result=await(dependencies.agent||demoAgent)(directory,'visual-plan-diversity',prompt,[],schema,dependencies),comparison=compareVisualPlans(result.plans)
  writeFileSync(join(directory,'DIVERSITY-PLANS.json'),JSON.stringify({version:1,status:'proposed',requiresClientApproval:true,plans:result.plans,comparison},null,2))
  writeFileSync(join(directory,'DIVERSITY-REPORT.md'),'# Economical diversity preflight\n\nOne bounded CLI turn; zero complete sites. Proposed synthetic plans, not factual client claims or rendered quality approval.\n\n'+result.plans.map((p:any)=>`## ${p.context}\n\n${p.concept}\n\nHero: ${p.hero}\n\nMiddle: ${p.secondaryMoment}\n\nType/palette: ${p.typography}; ${p.palette}\n\nRhythm: ${p.rhythm}\n\nNavbar/footer: ${p.navbar}; ${p.footer}\n\nInteraction/media: ${p.interaction}; ${p.media}\n\nSignature: ${p.signature}\n`).join('\n')+'\nLiteral convergence risk: '+comparison.convergenceRisk+'. '+comparison.limitation+'\n')
  span.finish();return {status:'plans-generated',completeGenerations:0,...comparison}
 }catch(error){span.finish('failed',{error});throw error}finally{writePerformanceReport(directory)}
}
