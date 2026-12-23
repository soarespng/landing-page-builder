/** Serialized into Playwright; keep browser-only helpers inside the function. */
export function visualMetrics(telephoneLinks?:string[]|void) {
  const visible=(e:Element)=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&!e.closest('[aria-hidden="true"]')}
  const rgb=(s:string)=>{const v=s.match(/[\d.]+/g)?.map(Number);return v&&v.length>=3?[v[0],v[1],v[2],v[3]??1]:null}
  const blend=(a:number[],b:number[])=>a.slice(0,3).map((v,i)=>v*a[3]+b[i]*(1-a[3])).concat(1)
  const luminance=(a:number[])=>a.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)
  const textElements=[...document.querySelectorAll('p,a,button,small,summary,label,li,h1,h2,h3,address,figcaption,span')].filter(e=>visible(e)&&[...e.childNodes].some(n=>n.nodeType===Node.TEXT_NODE&&n.textContent?.trim()))
  const smallText=textElements.filter(e=>parseFloat(getComputedStyle(e).fontSize)<12).map(e=>({text:e.textContent?.trim().slice(0,100),px:parseFloat(getComputedStyle(e).fontSize)}))
  const selector=(e:Element)=>e.id?'#'+CSS.escape(e.id):e.classList.length?e.tagName.toLowerCase()+[...e.classList].map(c=>'.'+CSS.escape(c)).join(''):e.tagName.toLowerCase()
  const contrastIssues:any[]=[],contrastUnmeasured:string[]=[],contrastExempt:string[]=[]
  for(const e of textElements){
    // WCAG 1.4.3 exempts text in inactive UI components; still keep it visible to inspection.
    if(e.closest(':disabled,[aria-disabled="true"]')){contrastExempt.push(e.textContent?.trim().slice(0,70)||'');continue}
    const style=getComputedStyle(e),layers:Element[]=[];let n:Element|null=e,unknown=false
    while(n){layers.unshift(n);const s=getComputedStyle(n);if(s.backgroundImage!=='none'||Number(s.opacity)<1||s.mixBlendMode!=='normal')unknown=true;n=n.parentElement}
    const fg=rgb(style.color)
    if(unknown||!fg){contrastUnmeasured.push(e.textContent?.trim().slice(0,70)||'');continue}
    let bg=[255,255,255,1]
    for(const layer of layers){const c=rgb(getComputedStyle(layer).backgroundColor);if(c)bg=blend(c,bg)}
    const ink=blend(fg,bg),a=luminance(ink),b=luminance(bg),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05)
    const large=parseFloat(style.fontSize)>=24||(parseFloat(style.fontSize)>=18.66&&Number(style.fontWeight)>=700),required=large?3:4.5
    if(ratio+.01<required)contrastIssues.push({text:e.textContent?.trim().slice(0,100),selector:selector(e),foreground:style.color,background:`rgb(${bg.slice(0,3).map(Math.round).join(', ')})`,opacity:style.opacity,ratio:Number(ratio.toFixed(2)),required})
  }
  const invalidLinks=[...document.querySelectorAll<HTMLAnchorElement>('a[href]')].filter(e=>{const href=e.getAttribute('href')?.trim()||'';if(!href||href==='#')return true;if(href.startsWith('#'))return false;if(/^tel:/i.test(href))return !telephoneLinks?.includes(href);try{const u=new URL(href,location.href);return !['https:','http:','mailto:'].includes(u.protocol)||Boolean(u.username||u.password)}catch{return true}}).map(e=>e.getAttribute('href'))
  const inaccessibleControls=[...document.querySelectorAll('button,a[href],input,select,textarea')].filter(e=>visible(e)&&!e.getAttribute('aria-label')&&!e.getAttribute('aria-labelledby')&&!e.textContent?.trim()&&!(e as HTMLInputElement).labels?.length&&!e.querySelector('img[alt]')).map(e=>e.outerHTML.slice(0,160))
  const clippedText=textElements.filter(e=>{const s=getComputedStyle(e),el=e as HTMLElement;return ['hidden','clip'].includes(s.overflowY)&&el.scrollHeight>el.clientHeight+2||['hidden','clip'].includes(s.overflowX)&&el.scrollWidth>el.clientWidth+2}).map(e=>e.textContent?.trim().slice(0,100))
  const encodingIssues=textElements.filter(e=>/[A-Za-zÀ-ÿ]\?[A-Za-zÀ-ÿ]|\uFFFD/.test(e.textContent||'')).map(e=>e.textContent?.trim().slice(0,100))
  return {smallText,contrastIssues,contrastUnmeasured,contrastExempt,invalidLinks,inaccessibleControls,clippedText,encodingIssues}
}
