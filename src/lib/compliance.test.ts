import { editorialContentFor } from '../data/editorial-content.ts'
import { createBuilderDocument } from '../types/builder.ts'
import { importGooglePlacesJson } from './google-places.ts'
import { auditProject, contrastRatio } from './compliance.ts'

function assert(condition:unknown,label:string){if(!condition)throw new Error(label)}
const demoLead=importGooglePlacesJson(JSON.stringify({title:'Almeida Advocacia',categoryName:'Escritório de advocacia',phone:'1140002040'})).leads[0]
const base=auditProject(demoLead,editorialContentFor(demoLead),createBuilderDocument())
assert(base.readyToExport,'demo sem imagem importada deve poder avançar')
const imageLead={...demoLead,imageUrl:{value:'https://example.com/photo.jpg',status:'imported',source:'google-places'} as const}
const image=auditProject(imageLead,editorialContentFor(imageLead),createBuilderDocument())
assert(!image.readyToExport&&image.issues.some(issue=>issue.id==='image-rights'),'imagem sem autorização deve bloquear exportação')
const promotional=editorialContentFor(demoLead);promotional.headline='O melhor escritório com resultado garantido'
assert(auditProject(demoLead,promotional,createBuilderDocument()).issues.some(issue=>issue.id==='promotional-copy'),'copy promocional deve exigir revisão')
assert(contrastRatio('#000000','#ffffff')===21,'contraste preto e branco deve ser 21:1')
const lowContrast=createBuilderDocument();lowContrast.theme.text='#777777';lowContrast.theme.background='#777777'
assert(!auditProject(demoLead,editorialContentFor(demoLead),lowContrast).readyToExport,'baixo contraste deve bloquear exportação')
console.log('compliance: testes concluídos')
