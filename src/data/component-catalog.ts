export type ModelId='jonatas'|'erica'|'leticia'
export type ComponentRole='navigation'|'hero'|'practice'|'process'|'reputation'|'faq'|'contact'|'footer'
export type ApprovedComponent={id:string;name:string;role:ComponentRole;family:ModelId;description:string;anchor:string;compatibleWith:ModelId[]}
export type ApprovedModel={id:ModelId;name:string;direction:string;promise:string;color:string;components:ApprovedComponent[]}

export const approvedModels:ApprovedModel[]=[
 {id:'jonatas',name:'Jonatas Andrade',direction:'Editorial documental',promise:'Autoridade sóbria, narrativa jurídica e composição fotográfica.',color:'#a8865d',components:[
  {id:'jonatas-nav',name:'Navegação editorial',role:'navigation',family:'jonatas',description:'Cabeçalho discreto integrado à abertura.',anchor:'topo',compatibleWith:['jonatas']},
  {id:'jonatas-hero',name:'Hero documental',role:'hero',family:'jonatas',description:'Imagem atmosférica, tipografia serifada e CTA direto.',anchor:'topo',compatibleWith:['jonatas']},
  {id:'jonatas-practice',name:'Índice de serviços',role:'practice',family:'jonatas',description:'Leitura sequencial, sem aparência de cards genéricos.',anchor:'atuacao',compatibleWith:['jonatas']},
  {id:'jonatas-faq',name:'FAQ sóbrio',role:'faq',family:'jonatas',description:'Acordeões densos e editoriais.',anchor:'duvidas',compatibleWith:['jonatas','leticia']},
  {id:'jonatas-contact',name:'Contato com mapa',role:'contact',family:'jonatas',description:'Localização e WhatsApp em fechamento institucional.',anchor:'contato',compatibleWith:['jonatas']},
 ]},
 {id:'erica',name:'Erica Bareze',direction:'Especialista dinâmica',promise:'Conteúdo guiado por situações, evidência acadêmica e navegação ativa.',color:'#7d2949',components:[
  {id:'erica-nav',name:'Navegação flutuante',role:'navigation',family:'erica',description:'Barra compacta e menu mobile em tela cheia.',anchor:'topo',compatibleWith:['erica']},
  {id:'erica-hero',name:'Hero de especialista',role:'hero',family:'erica',description:'Retrato recortado, órbitas e provas profissionais.',anchor:'topo',compatibleWith:['erica']},
  {id:'erica-situations',name:'Navegador por situações',role:'practice',family:'erica',description:'Conteúdo interativo orientado pelo problema do visitante.',anchor:'situacoes',compatibleWith:['erica']},
  {id:'erica-journey',name:'Jornada previdenciária',role:'process',family:'erica',description:'Fluxo visual de quatro etapas.',anchor:'jornada',compatibleWith:['erica']},
  {id:'erica-reputation',name:'Distribuição de avaliações',role:'reputation',family:'erica',description:'Prova social quantitativa com termos públicos.',anchor:'avaliacoes',compatibleWith:['erica']},
 ]},
 {id:'leticia',name:'Leticia Oliveira',direction:'Acolhimento visual',promise:'Leveza, retrato protagonista e explicação humana para temas familiares.',color:'#acd8d0',components:[
  {id:'leticia-nav',name:'Navegação acolhedora',role:'navigation',family:'leticia',description:'Marca compacta e CTA arredondado.',anchor:'inicio',compatibleWith:['leticia']},
  {id:'leticia-hero',name:'Hero orgânico',role:'hero',family:'leticia',description:'Retrato protagonista, superfície mint e prova flutuante.',anchor:'inicio',compatibleWith:['leticia']},
  {id:'leticia-services',name:'Lista editorial de assuntos',role:'practice',family:'leticia',description:'Linhas horizontais com aprofundamento textual.',anchor:'servicos',compatibleWith:['leticia']},
  {id:'leticia-path',name:'Caminho orientado',role:'process',family:'leticia',description:'Etapas verticais conectadas e ilustradas.',anchor:'caminho',compatibleWith:['leticia']},
  {id:'leticia-reputation',name:'Reputação unificada',role:'reputation',family:'leticia',description:'Nota, termos e ações em uma superfície editorial.',anchor:'avaliacoes',compatibleWith:['leticia']},
  {id:'leticia-faq',name:'FAQ acolhedor',role:'faq',family:'leticia',description:'Perguntas amplas com leitura tranquila.',anchor:'duvidas',compatibleWith:['leticia','jonatas']},
  {id:'leticia-contact',name:'Contato com mapa amplo',role:'contact',family:'leticia',description:'Painel de agendamento junto ao mapa incorporado.',anchor:'localizacao',compatibleWith:['leticia']},
 ]},
]

export const modelById=(id:ModelId)=>approvedModels.find(model=>model.id===id)!
