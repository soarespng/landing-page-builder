export type ModelId='jonatas'|'erica'|'leticia'
export type ComponentRole='navigation'|'hero'|'practice'|'process'|'reputation'|'faq'|'contact'|'footer'
export type ApprovedComponent={id:string;name:string;role:ComponentRole;family:ModelId;description:string;anchor:string;compatibleWith:ModelId[]}
export type ApprovedModel={id:ModelId;identityId:'warm-burgundy'|'editorial-forest'|'navy-mint';name:string;direction:string;promise:string;color:string;components:ApprovedComponent[]}

export const approvedModels:ApprovedModel[]=[
 {id:'jonatas',identityId:'editorial-forest',name:'Editorial Forest',direction:'Editorial documental',promise:'Autoridade sóbria, narrativa jurídica e composição fotográfica.',color:'#a8865d',components:[
  {id:'navigation.inline-editorial',name:'Navegação editorial',role:'navigation',family:'jonatas',description:'Cabeçalho discreto integrado à abertura.',anchor:'topo',compatibleWith:['jonatas']},
  {id:'hero.full-bleed-editorial',name:'Hero editorial com imagem',role:'hero',family:'jonatas',description:'Imagem atmosférica, tipografia serifada e CTA direto.',anchor:'topo',compatibleWith:['jonatas']},
  {id:'practice.editorial-accordion',name:'Acordeão editorial de atuação',role:'practice',family:'jonatas',description:'Leitura sequencial com aprofundamento por assunto.',anchor:'atuacao',compatibleWith:['jonatas']},
  {id:'faq.wide-accordion',name:'FAQ em acordeão amplo',role:'faq',family:'jonatas',description:'Acordeões densos e editoriais.',anchor:'duvidas',compatibleWith:['jonatas','leticia']},
  {id:'location.editorial-map',name:'Localização editorial com mapa',role:'contact',family:'jonatas',description:'Localização e contato em fechamento institucional.',anchor:'contato',compatibleWith:['jonatas']},
 ]},
 {id:'erica',identityId:'warm-burgundy',name:'Warm Burgundy',direction:'Warm comercial',promise:'Conteúdo guiado por situações, superfícies quentes e navegação ativa.',color:'#7d2949',components:[
  {id:'navigation.inline-warm',name:'Navegação warm',role:'navigation',family:'erica',description:'Barra compacta e menu mobile em tela cheia.',anchor:'topo',compatibleWith:['erica']},
  {id:'hero.split-portrait',name:'Hero dividido com retrato',role:'hero',family:'erica',description:'Retrato, composição orgânica e prova pública.',anchor:'topo',compatibleWith:['erica']},
  {id:'practice.interactive-topic-selector',name:'Seletor interativo de assuntos',role:'practice',family:'erica',description:'Conteúdo orientado pelo problema do visitante.',anchor:'situacoes',compatibleWith:['erica']},
  {id:'process.horizontal-timeline',name:'Linha do tempo horizontal',role:'process',family:'erica',description:'Fluxo visual de quatro etapas.',anchor:'jornada',compatibleWith:['erica']},
  {id:'social-proof.rating-summary',name:'Resumo de nota e avaliações',role:'reputation',family:'erica',description:'Nota pública, avaliações e distribuição.',anchor:'avaliacoes',compatibleWith:['erica']},
 ]},
 {id:'leticia',identityId:'navy-mint',name:'Navy Mint',direction:'Clean estruturado',promise:'Clareza, grid consistente e contraste navy-mint.',color:'#acd8d0',components:[
  {id:'navigation.inline-structured',name:'Navegação estruturada',role:'navigation',family:'leticia',description:'Marca compacta e CTA claro.',anchor:'inicio',compatibleWith:['leticia']},
  {id:'hero.split-media',name:'Hero dividido com mídia',role:'hero',family:'leticia',description:'Texto, mídia ou composição tipográfica e metadata.',anchor:'inicio',compatibleWith:['leticia']},
  {id:'practice.editorial-list',name:'Lista editorial de atuação',role:'practice',family:'leticia',description:'Linhas horizontais com aprofundamento textual.',anchor:'servicos',compatibleWith:['leticia']},
  {id:'process.numbered-grid',name:'Processo numerado em grid',role:'process',family:'leticia',description:'Etapas numeradas sobre grid responsiva.',anchor:'caminho',compatibleWith:['leticia']},
  {id:'social-proof.compact-grid',name:'Galeria compacta de avaliações',role:'reputation',family:'leticia',description:'Nota e depoimentos reais em grid compacto.',anchor:'avaliacoes',compatibleWith:['leticia']},
  {id:'faq.wide-accordion',name:'FAQ em acordeão amplo',role:'faq',family:'leticia',description:'Perguntas em composição distinta do processo.',anchor:'duvidas',compatibleWith:['leticia','jonatas']},
  {id:'location.structured-map',name:'Localização estruturada com mapa',role:'contact',family:'leticia',description:'Informações e mapa incorporado.',anchor:'localizacao',compatibleWith:['leticia']},
 ]},
]

export const modelById=(id:ModelId)=>approvedModels.find(model=>model.id===id)!
