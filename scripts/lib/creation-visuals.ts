import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {join,extname} from 'node:path'
import {chromium} from 'playwright'

export type VisualCard={label:string;original:string;sha256:string;source:string;license?:string}

export async function prepareCreationVisuals(workspace:string,groups:{name:string;cards:VisualCard[]}[],folder='visual-context'){
 const output=join(workspace,folder)
 mkdirSync(output)
 const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
 const images:string[]=[]
 const manifest=[]
 try{
  const page=await browser.newPage()
  for(const {name,cards} of groups){
   if(!cards.length)continue
   const inputs=cards.map(card=>{
    const ext=extname(card.original).toLowerCase()
    const mime=['.jpg','.jpeg'].includes(ext)?'jpeg':ext==='.svg'?'svg+xml':ext.slice(1)
    return {...card,data:'data:image/'+mime+';base64,'+readFileSync(join(workspace,card.original)).toString('base64')}
   })
   const result=await page.evaluate(async cards=>{
    const columns=Math.min(3,cards.length),cellWidth=280,cellHeight=180
    const canvas=document.createElement('canvas')
    canvas.width=columns*cellWidth
    canvas.height=Math.ceil(cards.length/columns)*cellHeight
    const ctx=canvas.getContext('2d')!
    ctx.fillStyle='#f3f3f1';ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.font='14px sans-serif'
    const dimensions=[]
    for(const [index,card] of cards.entries()){
     const image=new Image();image.src=card.data;await image.decode()
     const width=image.naturalWidth,height=image.naturalHeight,scale=Math.min((cellWidth-16)/width,(cellHeight-38)/height,1)
     const x=(index%columns)*cellWidth,y=Math.floor(index/columns)*cellHeight
     ctx.drawImage(image,x+(cellWidth-width*scale)/2,y+7,width*scale,height*scale)
     ctx.fillStyle='#202020'
     ctx.fillText(card.label,x+8,y+cellHeight-19,cellWidth-16)
     ctx.fillText(width+' × '+height,x+8,y+cellHeight-4)
     dimensions.push({width,height})
    }
    return {jpeg:canvas.toDataURL('image/jpeg',0.85).split(',')[1],dimensions}
   },inputs)
   const sheet=join(output,name+'.jpg')
   writeFileSync(sheet,Buffer.from(result.jpeg,'base64'))
   images.push(sheet)
   manifest.push({sheet:name+'.jpg',cards:cards.map((card,index)=>({...card,...result.dimensions[index]}))})
  }
  writeFileSync(join(output,'index.json'),JSON.stringify(manifest,null,2)+'\n')
  return images
 }finally{await browser.close()}
}

