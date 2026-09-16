import {contentFor,demoLead} from '../data/defaults.ts'
import {createBuilderDocument} from '../types/builder.ts'
import {generateStaticHtml,renderPuckMarkup} from '../lib/static-export.ts'
import {preparePuckData} from './runtime.tsx'

const assert=(condition:unknown,message:string)=>{if(!condition)throw new Error(message)}
const document=createBuilderDocument('leticia')
const payload={lead:demoLead,content:contentFor(demoLead),document}
const data=await preparePuckData(payload)
const hero=data.content.find(item=>item.type==='hero.split-media')
assert(hero,'hero Puck ausente')
if(hero)hero.props.headline='Edição persistida no renderer único'
const previewMarkup=await renderPuckMarkup(payload,data)
const now=new Date().toISOString()
const exported=await generateStaticHtml({id:'parity',name:'Paridade',createdAt:now,updatedAt:now,...payload},data)
const exportedMarkup=exported.match(/<div id="root">([\s\S]*)<\/div><\/body>/)?.[1]
assert(previewMarkup===exportedMarkup,'preview e export devem produzir HTML idêntico pelo mesmo Puck Render')
assert(previewMarkup.includes('Edição persistida no renderer único'),'a edição precisa existir nos dois caminhos')
console.log('puck phase 4 parity: PASS')
