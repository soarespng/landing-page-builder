import { editorialContentFor } from '../data/editorial-content.ts'
import { createBuilderDocument } from '../types/builder.ts'
import { importGooglePlacesJson } from './google-places.ts'
import { generateStaticHtml, staticQa } from './static-export.ts'

function assert(condition:unknown,label:string){if(!condition)throw new Error(label)}
const lead=importGooglePlacesJson(JSON.stringify({title:'Almeida Advocacia',categoryName:'Escritório de advocacia',phone:'1140002040',city:'São Paulo'})).leads[0]
const project={id:'test',name:'Teste',createdAt:'x',updatedAt:'x',lead,content:editorialContentFor(lead),document:createBuilderDocument()} 
const html=generateStaticHtml(project)
assert(html.startsWith('<!doctype html>'),'export deve ser HTML autônomo')
assert(html.includes('Almeida Advocacia')&&html.includes('<style>'),'export deve conter conteúdo e CSS')
assert(staticQa(project).length===0,'projeto completo deve passar no QA estrutural')
project.content.headline='<script>alert(1)</script>'
assert(!generateStaticHtml(project).includes('<script>alert(1)</script>'),'conteúdo deve ser escapado')
console.log('static-export: testes concluídos')
