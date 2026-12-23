import {strict as assert} from 'node:assert'
import {createServer} from 'node:http'
import {existsSync,mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {extname,join,resolve,sep} from 'node:path'
import {chromium} from 'playwright'
import {buildSubdirectory,prefixAssetLiterals} from './lib/subdirectory-build.ts'
const temp=resolve(tmpdir()),root=mkdtempSync(join(temp,'factory-subdir-'));assert(root.startsWith(temp+sep))
const server=createServer((req,res)=>{
 const p=new URL(req.url??'/','http://127.0.0.1').pathname,match=p.match(/^\/(alpha|beta)\/(.*)$/)
 if(!match){res.writeHead(404);res.end();return}
 const target=resolve(root,match[1]+'-out',match[2]||'index.html')
 if(!target.startsWith(join(root,match[1]+'-out')+sep)||!existsSync(target)){res.writeHead(404);res.end();return}
 const type:Record<string,string>={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'}
 res.setHeader('Content-Type',type[extname(target)]??'application/octet-stream');res.end(readFileSync(target))
})
try{
 const input=`const a='/assets/logo.svg';const b='https://example.test/assets/a.svg';const c='#contato';`
 const transformed=prefixAssetLiterals(input,'App.tsx','alpha')
 assert.match(transformed,/\/alpha\/assets\/logo\.svg/);assert.match(transformed,/https:\/\/example\.test\/assets\/a\.svg/);assert.match(transformed,/#contato/)
 for(const [name,color] of [['alpha','red'],['beta','blue']]){
  const site=join(root,name),out=join(root,name+'-out');mkdirSync(join(site,'public/assets'),{recursive:true});mkdirSync(out)
  writeFileSync(join(site,'index.html'),`<!doctype html><html><head><link rel="icon" href="/assets/shared.svg"></head><body><h1>${name}</h1><img><a href="#contato">Contato</a><section id="contato">Contato</section><script type="module" src="/main.ts"></script></body></html>`,'utf8')
  writeFileSync(join(site,'main.ts'),`import './style.css';document.querySelector('img')!.src='/assets/shared.svg';`,'utf8')
  writeFileSync(join(site,'style.css'),`body{background-image:url('/assets/shared.svg')}`,'utf8')
  writeFileSync(join(site,'public/assets/shared.svg'),`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="${color}"/></svg>`,'utf8')
  await buildSubdirectory(site,out,name)
 }
 await new Promise<void>(done=>server.listen(0,'127.0.0.1',done));const port=(server.address() as any).port
 const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
 try{for(const [name,color] of [['alpha','red'],['beta','blue']]){
  const page=await browser.newPage({viewport:{width:390,height:844}}),failed:string[]=[]
  page.on('response',r=>{if(r.status()>=400)failed.push(r.url())})
  await page.goto(`http://127.0.0.1:${port}/${name}/`,{waitUntil:'networkidle'})
  assert.equal(await page.locator('h1').innerText(),name);assert.equal(await page.locator('img').evaluate((i:HTMLImageElement)=>i.naturalWidth),40)
  assert.match(await page.locator('img').getAttribute('src')??'',new RegExp('^/'+name+'/assets/'))
  assert.match(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundImage),new RegExp('/'+name+'/assets/'))
  assert.match(await (await page.request.get(`http://127.0.0.1:${port}/${name}/assets/shared.svg`)).text(),new RegExp(color))
  assert.deepEqual(failed,[]);await page.close()
 }}finally{await browser.close()}
 console.log('subdirectory-build: PASS two independent fixture builds, CSS/JS/image/favicon namespaces')
}finally{if(server.listening)await new Promise<void>((done,reject)=>server.close(e=>e?reject(e):done()));rmSync(root,{recursive:true,force:true})}
