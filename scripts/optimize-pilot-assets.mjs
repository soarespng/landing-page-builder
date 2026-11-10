import {chromium} from 'playwright'
import {readFile,writeFile} from 'node:fs/promises'
import path from 'node:path'
const files=process.argv.slice(2)
if(!files.length)throw new Error('Informe imagens locais para gerar cópias .webp.')
const browser=await chromium.launch({headless:true,channel:process.env.QA_BROWSER_CHANNEL||'msedge'})
try{
 const page=await browser.newPage()
 for(const file of files){
  const input=await readFile(file)
  const result=await page.evaluate(async base64=>{
   const image=new Image();image.src=`data:image/png;base64,${base64}`;await image.decode()
   const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight
   canvas.getContext('2d').drawImage(image,0,0)
   return canvas.toDataURL('image/webp',.84).split(',')[1]
  },input.toString('base64'))
  const output=path.join(path.dirname(file),path.basename(file,path.extname(file))+'.webp')
  await writeFile(output,Buffer.from(result,'base64'))
  console.log(`${output}: ${Buffer.from(result,'base64').length} bytes (original ${input.length})`)
 }
}finally{await browser.close()}
