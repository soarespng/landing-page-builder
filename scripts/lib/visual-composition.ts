/** Browser measurements describe layout, never aesthetic quality. No source-specific selectors. */
export function measureComposition(){
 const box=(e:Element|null)=>{if(!e)return null;const b=e.getBoundingClientRect();return {x:Math.round(b.x/innerWidth*100)/100,y:Math.round((b.y+scrollY)/innerHeight*100)/100,width:Math.round(b.width/innerWidth*100)/100,height:Math.round(b.height/innerHeight*100)/100}}
 const hero=document.querySelector('main section'),title=box(hero?.querySelector('h1')||document.querySelector('h1')),image=box(hero?.querySelector('.photograph,img')||null)
 const imagePlacement=!image?'none':image.width>.75?'wide':title&&image.x+image.width/2<title.x+title.width/2-.15?'left':title&&image.x+image.width/2>title.x+title.width/2+.15?'right':'center'
 const regions=[...document.querySelectorAll('main>section')].map(e=>({id:e.id||null,box:box(e),display:getComputedStyle(e).display,columns:getComputedStyle(e).gridTemplateColumns,buttons:e.querySelectorAll('button').length,articles:e.querySelectorAll('article').length,photos:e.querySelectorAll('.photograph').length,heading:e.querySelector('h2')?.textContent?.trim()||null,background:getComputedStyle(e).backgroundColor}))
 const services=document.getElementById('atuacao'),contact=document.getElementById('contato')
 return {viewport:innerWidth,opening:{title,image,imagePlacement},services:{buttons:services?.querySelectorAll('button').length||0,articles:services?.querySelectorAll('article').length||0},contact:{map:box(contact?.querySelector('.map-raster,iframe')||null),address:box(contact?.querySelector('address')||null)},regions,limitations:['Geometry measured in current viewport, not aesthetic approval. Common patterns require visual judgment.']}
}
export function compareCompositions(a:ReturnType<typeof measureComposition>,b:ReturnType<typeof measureComposition>){
 const shared=[];if(a.opening.imagePlacement===b.opening.imagePlacement)shared.push('image-placement');if(a.services.buttons===b.services.buttons&&a.services.articles===b.services.articles)shared.push('service-controls');if(a.contact.map&&b.contact.map&&Math.abs(a.contact.map.width-b.contact.map.width)<.12)shared.push('map-width');if(a.regions.length===b.regions.length)shared.push('region-count')
 return {viewport:a.viewport,shared,requiresReview:shared.length>=3,automaticRejection:false,limitation:'Similaridade geométrica é sinal de revisão; comparar tipografia, ritmo, composição e pertinência nas capturas.'}
}
