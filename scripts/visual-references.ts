import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {join,relative} from 'node:path'
import {chromium} from 'playwright'
import {ReferenceRepository,sha256,type VisualReference} from './lib/visual-references.ts'

const args=process.argv.slice(2),command=args.shift(),option=(key:string,fallback='')=>{const i=args.indexOf('--'+key);return i<0?fallback:args[i+1]},root=option('repository','visual-references'),repo=new ReferenceRepository(root)
// Conservative robots parser: combine matching agents, honor the longest applicable rule.
export function robotsAllowed(text:string,url:string,agent='VisualReferenceStudy'){
 const groups:{agents:string[];rules:{allow:boolean;path:string}[]}[]=[];let group={agents:[] as string[],rules:[] as {allow:boolean;path:string}[]},rulesStarted=false
 for(const line of text.split(/\r?\n/)){const clean=line.replace(/#.*/,'').trim(),colon=clean.indexOf(':');if(colon<0)continue;const key=clean.slice(0,colon).toLowerCase(),value=clean.slice(colon+1).trim();if(key==='user-agent'){if(rulesStarted){groups.push(group);group={agents:[],rules:[]};rulesStarted=false}group.agents.push(value.toLowerCase())}else if(['allow','disallow'].includes(key)&&value){rulesStarted=true;group.rules.push({allow:key==='allow',path:value})}}
 groups.push(group);const specific=groups.filter(g=>g.agents.some(a=>a!=='*'&&agent.toLowerCase().includes(a))),selected=specific.length?specific:groups.filter(g=>g.agents.includes('*')),p=new URL(url).pathname+new URL(url).search
 const matches=selected.flatMap(g=>g.rules).filter(r=>new RegExp('^'+r.path.split('*').map(x=>x.replace(/[.+?^${}()|[\]\\]/g,'\\$&')).join('.*').replace(/\\\$$/,'$')).test(p)).sort((a,b)=>b.path.length-a.path.length||Number(b.allow)-Number(a.allow))
 return matches[0]?.allow??true
}
async function capture(id:string){
 const r=repo.get(id);if(r.rights.status!=='permitted')throw Error('Somente metadados: licença/permissão não verificada para captura persistente.')
 if(r.captures.length&&!args.includes('--refresh')){for(const c of r.captures)repo.capture(c);console.log('cached',id);return}
 const origin=new URL(r.url).origin;let robotsStatus='unknown',allowed=false
 try{const response=await fetch(origin+'/robots.txt',{signal:AbortSignal.timeout(12000),headers:{'User-Agent':'VisualReferenceStudy/1.0 (local design study; no bulk crawl)'}});robotsStatus=String(response.status);if(response.ok){const text=await response.text();mkdirSync(join(root,'sources',id),{recursive:true});writeFileSync(join(root,'sources',id,'robots.txt'),text);allowed=robotsAllowed(text,r.url)}else allowed=response.status===404}catch{}
 if(!allowed){r.availability='blocked';r.observation.limitations.push('Captura interrompida: robots indisponível ou caminho vedado. Status '+robotsStatus);repo.upsert(r);console.log('robots-blocked',id);return}
 const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})});const stamp=new Date().toISOString().replace(/[:.]/g,'-'),captures:VisualReference['captures']=[]
 try{for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'});const response=await page.goto(r.url,{waitUntil:'domcontentloaded',timeout:30000});await page.waitForTimeout(1700)
  if(!response?.ok()||/captcha|verify you are human|access denied|just a moment/i.test((await page.locator('body').innerText()).slice(0,3000)))throw Error('Controle de acesso/status HTTP; captura interrompida.')
  // No login, consent acceptance, form, paywall or access-control interactions.
  await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(2500);const height=await page.evaluate(()=>document.documentElement.scrollHeight)
  const store=async(region:string,task:(p:string)=>Promise<unknown>)=>{const rel=`screenshots/${id}/${stamp}/${width}-${region}.png`,p=join(root,rel);mkdirSync(join(p,'..'),{recursive:true});await task(p);captures.push({path:rel,sha256:sha256(readFileSync(p)),width,height:region==='full'?height:1000,region})}
  await store('opening',p=>page.screenshot({path:p}));
  if(height<=25000){await page.evaluate(async()=>{for(let y=0;y<Math.min(document.documentElement.scrollHeight,25000);y+=900){scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}scrollTo(0,0)});await store('full',p=>page.screenshot({path:p,fullPage:true}))}
  for(const [name,selector] of [['header','header'],['main-start','main'],['footer','footer']] as const){const el=page.locator(selector).first();if(await el.count()){const box=await el.boundingBox();if(box&&box.height>0){const rel=`sections/${id}/${stamp}/${width}-${name}.png`,p=join(root,rel);mkdirSync(join(p,'..'),{recursive:true});await page.screenshot({path:p,clip:{x:Math.max(0,box.x),y:Math.max(0,box.y),width:Math.min(box.width,width),height:Math.min(box.height,1000)}}).then(()=>captures.push({path:rel,sha256:sha256(readFileSync(p)),width:Math.round(box.width),height:Math.min(box.height,1000),region:name})).catch(()=>{})}}}
  const metadata={url:page.url(),requested:r.url,capturedAt:new Date().toISOString(),width,height,title:await page.title(),robotsStatus,rights:r.rights,sections:await page.locator('h1,h2').allTextContents()};mkdirSync(join(root,'metadata',id),{recursive:true});writeFileSync(join(root,'metadata',id,`${stamp}-${width}.json`),JSON.stringify(metadata,null,2));await page.close()
 }
 r.availability='available';r.captures=captures;r.observation={status:'pending',notes:[],limitations:['Captura não equivale a inspeção visual; sem reutilização de marcas ou assets. Movimento não inferido de imagem estática.']};r.updatedAt=new Date().toISOString();repo.upsert(r);console.log('captured',id,captures.length)
 }catch(e){r.availability='blocked';r.observation.limitations.push(String(e));repo.upsert(r);console.log('blocked',id,String(e))}finally{await browser.close()}
}
if(command==='search'||command==='retrieve'){const query={area:option('area')||undefined,techniques:option('technique')?[option('technique')]:undefined,categories:option('category')?[option('category')]:undefined,limit:Number(option('limit','4'))};console.log(JSON.stringify(command==='search'?repo.search(query):repo.retrieve(query),null,2))}
else if(command==='capture'){await capture(option('id'))}
else if(command==='import'){const input=JSON.parse(readFileSync(option('file'),'utf8'));for(const r of input)repo.upsert(r);console.log('imported',input.length)}
else throw Error('Use import --file, capture --id, search/retrieve --area --technique [--repository].')
