import type { BuilderDocument } from '../types/builder.ts'
import type { ComplianceIssue, ComplianceReport } from '../types/compliance.ts'
import type { LegalLead, SiteContent } from '../types/project.ts'
import { normalizeBusiness } from '../studio/data/normalize-business.ts'
import { resolvePrimaryCta } from '../studio/data/business-selectors.ts'

const promotional=/garantia|resultado garantido|melhor escrit[oó]rio|excel[eê]ncia|especialista|refer[eê]ncia|sucesso|ganhamos|venceremos|falar agora|sem compromisso/i
const rgb=(hex:string)=>{const clean=hex.replace('#','');if(!/^[0-9a-f]{6}$/i.test(clean))return null;return[0,2,4].map(index=>parseInt(clean.slice(index,index+2),16))}
const luminance=(hex:string)=>{const value=rgb(hex);if(!value)return null;const channels=value.map(channel=>{const normalized=channel/255;return normalized<=.03928?normalized/12.92:((normalized+.055)/1.055)**2.4});return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722}
export const contrastRatio=(first:string,second:string)=>{const a=luminance(first);const b=luminance(second);if(a===null||b===null)return 0;return(Math.max(a,b)+.05)/(Math.min(a,b)+.05)}

export function auditProject(lead:LegalLead,content:SiteContent,document:BuilderDocument):ComplianceReport{
 const issues:ComplianceIssue[]=[]
 const business=normalizeBusiness({...lead.raw,title:lead.name.value,phone:lead.phone.value,website:lead.website.value})
 const add=(id:string,severity:ComplianceIssue['severity'],field:string,title:string,description:string)=>issues.push({id,severity,field,title,description})
 if(!lead.name.value.trim())add('name','blocker','name','Nome profissional ausente','Confirme o nome que será publicado.')
 if(lead.category.status!=='confirmed')add('category','review','category','Área ainda não confirmada','A categoria importada não deve ser apresentada como especialidade certificada sem revisão.')
 if(lead.imageUrl.value&&lead.imageUrl.status!=='confirmed')add('image-rights','blocker','imageUrl','Uso da imagem não confirmado','Confirme autoria e autorização antes de exportar a fotografia importada.')
 if(lead.reputation.publish)add('reputation','review','reputation','Prova social habilitada','Revise a forma de apresentação da nota e das avaliações antes da publicação.')
 if(promotional.test(`${content.headline} ${content.introduction} ${content.primaryCta}`))add('promotional-copy','review','content','Copy potencialmente promocional','Revise expressões persuasivas, comparativas ou de autoengrandecimento.')
 if(business.metadata.permanentlyClosed)add('business-closed','blocker','metadata','Negócio permanentemente fechado','A publicação e os CTAs comerciais permanecem bloqueados até que esse dado seja corrigido.')
 else if(business.metadata.temporarilyClosed)add('business-temporarily-closed','review','metadata','Negócio temporariamente fechado','Revise disponibilidade, horários e texto dos CTAs antes de publicar.')
 if(!resolvePrimaryCta(business))add('contact','blocker','contact','Canal de contato ausente','Informe ao menos um canal real de contato.')
 if(!document.recipeId)add('direction','info','recipeId','Direção sem receita registrada','O projeto usa personalização manual e poderá ser salvo como nova receita.')
 if(contrastRatio(document.theme.text,document.theme.background)<4.5)add('contrast-body','blocker','theme','Contraste de leitura insuficiente','A combinação entre texto e fundo precisa atingir contraste mínimo para leitura confortável.')
 if(contrastRatio(document.theme.primary,document.theme.background)<3)add('contrast-primary','review','theme','Contraste principal baixo','Revise botões, títulos e superfícies que combinam a cor principal com o fundo.')
 for(const warning of lead.warnings)add(`lead-${issues.length}`,'review','lead','Dado importado pendente',warning)
 const blockers=issues.filter(issue=>issue.severity==='blocker').length
 const reviews=issues.filter(issue=>issue.severity==='review').length
 return{issues,blockers,reviews,readyToExport:blockers===0}
}
