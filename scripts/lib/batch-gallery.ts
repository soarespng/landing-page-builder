import type {AuditMetrics,AuditRow} from './factory-batch-audit.ts'

export function renderBatchGallery(id:string,rows:AuditRow[],totals:AuditMetrics,notice:string|null){
 const payload=JSON.stringify({id,rows,totals,notice}).replace(/</g,'\\u003c')
 return `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Auditoria visual · ${id}</title>
<style>
:root{color-scheme:light;font:15px/1.5 system-ui,sans-serif;color:#202a26;background:#f4f5ef;--ink:#202a26;--line:#cdd4cb;--accent:#1d5a46}
*{box-sizing:border-box}body{margin:0}main{max-width:1520px;margin:auto;padding:clamp(18px,4vw,60px)}h1,h2,p,dl{margin:0}
h1{font:500 clamp(2.1rem,5vw,3.8rem)/1.06 Georgia,serif;letter-spacing:-.04em}h2{font-size:1.1rem;line-height:1.3}
a{color:var(--accent);text-underline-offset:3px}button,input,select,textarea{font:inherit;color:inherit}button,select,input,textarea{border:1px solid #9aa99f;background:white;border-radius:6px;padding:.55rem .7rem}button{cursor:pointer}
:focus-visible{outline:3px solid #1d5a46;outline-offset:3px}.head,.toolbar,.tools,.links{display:flex;gap:1rem;flex-wrap:wrap;align-items:center;justify-content:space-between}
.head{align-items:end;padding-bottom:1.5rem;border-bottom:1px solid var(--line)}.head p{margin-top:.5rem;color:#4c5a50;overflow-wrap:anywhere}
.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,135px),1fr));gap:4px;margin:1.5rem 0}
.metrics div{background:#fff;border:1px solid var(--line);min-width:0;padding:.65rem .75rem}.metrics dd{margin:0;font-weight:660;font-size:1.2rem;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.metrics dt{font-size:.84rem;color:#4c5a50}
@media(min-width:1000px){.metrics{grid-template-columns:repeat(6,minmax(0,1fr))}}
.toolbar{align-items:end;padding:.8rem 0 1rem;border-bottom:1px solid var(--line)}.tools{justify-content:flex-start;gap:.55rem}.filters label{display:grid;gap:.2rem;font-size:.87rem}.tools button[aria-pressed=true]{color:white;background:var(--accent);border-color:var(--accent)}
#count{margin:1rem 0;color:#45544b}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:1.2rem;align-items:start}
.card{min-width:0;background:white;border:1px solid var(--line);border-radius:9px;overflow:hidden}.card-top,.card-body{padding:1rem}.card-top{min-height:84px}.category{color:#4c5a50;margin-top:.3rem}.card-body{display:grid;gap:.85rem}
.media{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.34fr);gap:1px;background:#dfe5dd}.media.single{display:block}
.media a{display:block;background:#e8ebe4;overflow:hidden}.media img{display:block;width:100%;height:auto;aspect-ratio:1.55;object-fit:cover;object-position:top}
.media .secondary img{aspect-ratio:auto;height:100%;max-height:320px;object-fit:cover}.single .page img{aspect-ratio:.57;object-fit:contain;background:#e0e6dd}.single .mobile img{aspect-ratio:.42;object-fit:contain}
.placeholder{padding:1rem;background:#edf0e9;color:#4c5a50}.data{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem}.data dt{font-size:.78rem;color:#4c5a50}.data dd{margin:0;overflow-wrap:anywhere}
.links{justify-content:flex-start;gap:.45rem .85rem;font-size:.88rem}.run{color:#4c5a50;font:12px/1.5 ui-monospace,monospace;overflow-wrap:anywhere}
details{border-top:1px solid var(--line);padding-top:.65rem}summary{cursor:pointer;font-weight:600}ul{margin:.6rem 0;padding-left:1.3rem}li+li{margin-top:.35rem}
.notes{display:grid;grid-template-columns:1fr 1fr;gap:.6rem;margin-top:.75rem}.notes label{display:grid;gap:.2rem;font-size:.85rem}.notes input{width:100%;min-width:0}.notes textarea,.notes .wide{grid-column:1/-1;width:100%}
.qa-pass{color:#164c39}.qa-fail{color:#8b2925}.foot{margin-top:2rem;padding-top:.85rem;border-top:1px solid var(--line);color:#4c5a50}.notice{margin:.6rem 0;color:#4c5a50} [hidden]{display:none!important}
@media(max-width:560px){.head{align-items:start}.filters{width:100%}.filters label{flex:1 1 125px;min-width:0}.filters select{width:100%}.cards{gap:.9rem}}
</style></head>
<body><main>
<header class="head"><div><h1>Auditoria visual do lote</h1><p id="batch"></p></div>
<div class="links"><a href="audit-summary.csv">Resumo CSV</a><a href="audit-summary.md">Resumo Markdown</a><button type="button" id="export">Exportar notas JSON</button></div></header>
<section aria-label="Métricas do lote"><dl id="metrics" class="metrics"></dl></section>
<p id="notice" class="notice" hidden></p>
<div class="toolbar">
<div class="tools" role="group" aria-label="Modo de visualização">
<button type="button" data-mode="overview" aria-pressed="true">Visão geral</button><button type="button" data-mode="hero" aria-pressed="false">Heroes</button><button type="button" data-mode="full" aria-pressed="false">Páginas completas</button><button type="button" data-mode="mobile" aria-pressed="false">Mobile</button>
</div>
<form class="tools filters" aria-label="Filtros">
<label>Estado<select id="status"><option value="">Todos</option><option value="PASS">QA aprovado</option><option value="FAIL">QA reprovado</option><option value="generation-failed">Falha de geração</option></select></label>
<label>Especialidade<select id="category"><option value="">Todas</option></select></label>
<label>Tokens<select id="tokens"><option value="">Todos</option><option value="under">Até 25 mil</option><option value="mid">25 a 50 mil</option><option value="over">Acima de 50 mil</option><option value="unknown">Indisponíveis</option></select></label>
</form>
</div>
<p id="count" role="status"></p><section id="cards" class="cards" aria-label="Estabelecimentos"></section>
<footer class="foot"><p>As notas ficam neste navegador. Exporte o JSON para guardar uma cópia. QA e notas visuais não concedem aprovação factual nem autorização de publicação.</p><p id="storage" role="status"></p></footer>
</main>
<script id="data" type="application/json">${payload}</script>
<script>
'use strict';
const {id,rows,totals,notice}=JSON.parse(document.getElementById('data').textContent);
const byId=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node};
const unavailable='Indisponível';
const number=value=>value==null?unavailable:new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(value);
const duration=value=>value==null?unavailable:number(value/1000)+' s';
const dimensions=['Hero','Identidade visual','Composição','Imagens','Copywriting','Navbar','Footer','Contato e mapa','Responsividade','Potencial comercial'];
const store='factory-audit:'+id;
let notes={};try{notes=JSON.parse(localStorage.getItem(store))||{}}catch{}
function save(){try{localStorage.setItem(store,JSON.stringify(notes));byId('storage').textContent='Notas salvas localmente.'}catch{byId('storage').textContent='Armazenamento local indisponível. Exporte as notas antes de fechar.'}}
byId('batch').textContent=id;
if(notice){byId('notice').textContent=notice;byId('notice').hidden=false}
const indicators=[
 ['Estabelecimentos',totals.selected],['Gerações concluídas',totals.generated],['Builds aprovados',totals.buildPassed],
 ['QA inicial aprovado'+(totals.initialObserved?' / '+totals.initialObserved+' observado(s)':''),totals.initialPassed],
 ['QA atual reprovado',totals.qaFailed],['Tokens totais',totals.tokens.total],['Tokens médios',totals.tokens.mean],
 ['Tokens medianos',totals.tokens.median],['Tempo médio de geração',duration(totals.generationMs.mean)],['Tempo total de geração',duration(totals.generationMs.total)],
 ['Tempo decorrido do lote',duration(totals.elapsedMs)]
];
for(const [name,value] of indicators){const item=el('div');item.append(el('dt',name),el('dd',typeof value==='string'?value:number(value)));byId('metrics').append(item)}
for(const category of [...new Set(rows.map(row=>row.category??unavailable))].sort((a,b)=>a.localeCompare(b,'pt-BR'))){
 const option=el('option',category);option.value=category;byId('category').append(option)
}
const labels={'desktop-hero':'Hero desktop','desktop-full':'Página desktop','tablet-full':'Página tablet','mobile-full':'Página mobile','mobile-hero':'Hero mobile'};
const states={'generation-failed':'Falha de geração','build-failed':'Falha de build','qa-failed':'QA reprovado','awaiting-human-review':'Aguardando revisão humana',completed:'Concluído',pending:'Pendente',running:'Em execução',skipped:'Ignorado'};
let mode='overview';
function anchor(href,text){const a=el('a',text);a.href=href;a.target='_blank';a.rel='noopener';return a}
function preview(row,slot,cls){
 const screen=row.screens[slot];if(!screen)return el('p',row.reason??(labels[slot]+' indisponível.'),'placeholder');
 const a=anchor(screen.image,null);a.className=cls??'';a.setAttribute('aria-label','Abrir '+labels[slot]+' de '+row.name+' em tamanho original');
 const image=el('img');image.loading='lazy';image.decoding='async';image.src=screen.thumb??screen.image;image.alt=labels[slot]+' de '+row.name;a.append(image);return a;
}
function feedback(row){
 const details=el('details');details.append(el('summary','Avaliação manual'));
 const form=el('div',null,'notes');const entry=notes[row.key]??={name:row.name,run:row.run,scores:{},observations:''};
 for(const name of dimensions){
  const label=el('label',name);const input=el('input');input.type='number';input.min='0';input.max='10';input.step='1';input.value=entry.scores[name]??'';
  input.addEventListener('input',()=>{if(!input.validity.valid)return;if(input.value==='')delete entry.scores[name];else entry.scores[name]=input.valueAsNumber;save()});
  label.append(input);form.append(label);
 }
 const label=el('label','Observações','wide');const textarea=el('textarea');textarea.rows=3;textarea.value=entry.observations;
 textarea.addEventListener('input',()=>{entry.observations=textarea.value;save()});label.append(textarea);form.append(label);details.append(form);return details;
}
function card(row){
 const item=el('article',null,'card');const title=el('div',null,'card-top');title.append(el('h2',row.name),el('p',row.category??'Categoria indisponível','category'));item.append(title);
 const media=el('div',null,'media'+(mode==='overview'&&!row.reason?'':' single'));
 if(row.reason)media.append(el('p',row.reason,'placeholder'));
 else if(mode==='overview')media.append(preview(row,'desktop-hero'),preview(row,'mobile-full','secondary'));
 else media.append(preview(row,mode==='hero'?'desktop-hero':mode==='mobile'?'mobile-full':'desktop-full',mode==='mobile'?'mobile':mode==='full'?'page':''));
 item.append(media);
 const body=el('div',null,'card-body'),data=el('dl',null,'data');
 const qa=row.qa==='PASS'?'Aprovado':row.qa==='FAIL'?'Reprovado':unavailable;
 for(const [label,value,cls] of [['Estado',states[row.status]??row.status],['Modelo',row.model??(row.requestedModel?row.requestedModel+' (solicitado)':unavailable)],['Tokens',number(row.tokens)],['Duração',duration(row.generationMs)],['Build',row.build??unavailable],['QA atual',qa,row.qa==='PASS'?'qa-pass':row.qa==='FAIL'?'qa-fail':''],['QA inicial',row.initialQA??unavailable],['Findings',number(row.findings?.length)]]){
  const cell=el('div');cell.append(el('dt',label),el('dd',value,cls));data.append(cell)
 }
 body.append(data,el('p',row.run,'run'));
 if(row.qaAttempt||row.captureAttempt)body.append(el('p','Relatório '+(row.qaAttempt??unavailable)+' · Capturas '+(row.captureAttempt??unavailable),'run'));
 const links=el('div',null,'links');links.append(anchor(row.report,'Relatório resumido'));
 for(const [slot,screen] of Object.entries(row.screens))links.append(anchor(screen.image,labels[slot]));
 body.append(links);
 if(row.findings===null)body.append(el('p','Relatório original de QA indisponível.','notice'));
 if(row.findings?.length){
  const details=el('details');details.open=row.qa==='FAIL';details.append(el('summary','Findings do QA'));
  const list=el('ul');for(const finding of row.findings)list.append(el('li',finding));details.append(list);body.append(details)
 }
 body.append(feedback(row));item.append(body);return item;
}
const matchesTokens=(row,filter)=>!filter||(
 filter==='unknown'?row.tokens==null:row.tokens!=null&&(
 filter==='under'?row.tokens<=25000:filter==='mid'?row.tokens>25000&&row.tokens<=50000:row.tokens>50000));
function render(){
 const state=byId('status').value,category=byId('category').value,tokens=byId('tokens').value;
 const visible=rows.filter(row=>(!state||(state==='generation-failed'?row.status===state:row.qa===state))
   &&(!category||(row.category??unavailable)===category)&&matchesTokens(row,tokens));
 byId('count').textContent=visible.length+' de '+rows.length+' estabelecimentos';
 byId('cards').replaceChildren(...(visible.length?visible.map(card):[el('p','Nenhum estabelecimento corresponde aos filtros.','placeholder')]));
}
for(const button of document.querySelectorAll('[data-mode]'))button.addEventListener('click',()=>{
 mode=button.dataset.mode;
 for(const other of document.querySelectorAll('[data-mode]'))other.setAttribute('aria-pressed',String(other===button));
 render()
});
for(const filter of document.querySelectorAll('select'))filter.addEventListener('change',render);
document.querySelector('form').addEventListener('submit',event=>event.preventDefault());
byId('export').addEventListener('click',()=>{
 const data=Object.fromEntries(Object.entries(notes).filter(([,entry])=>Object.keys(entry.scores).length||entry.observations.trim()));
 const url=URL.createObjectURL(new Blob([JSON.stringify({batchId:id,notes:data},null,2)],{type:'application/json'}));
 const link=anchor(url,null);link.download='notas-'+id+'.json';link.removeAttribute('target');document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
});
render();
</script></body></html>`
}
