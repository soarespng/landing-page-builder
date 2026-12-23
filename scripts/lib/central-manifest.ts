import {randomBytes} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {readOperation} from './operation.ts'

const reserved=new Set(['admin','api','assets','static','access','favicon','robots','sitemap','login','logout','index','public','dashboard','vercel','_vercel'])
const path=(root:string)=>join(root,'clients/_operacao/final04b/manifest.json')
const read=(p:string)=>JSON.parse(readFileSync(p,'utf8'))
export function validatePublicSlug(slug:string){
 if(typeof slug!=='string'||slug.length<2||slug.length>60||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||reserved.has(slug))throw Error('Slug público inválido ou reservado.')
 return slug
}
export function normalizePublicSlug(value:string){
 if(typeof value!=='string')throw Error('Nome inválido.')
 return validatePublicSlug(value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60).replace(/-+$/,''))
}
function save(root:string,db:any){const dest=path(root);mkdirSync(join(root,'clients/_operacao/final04b'),{recursive:true});const tmp=dest+'.'+randomBytes(8).toString('hex')+'.tmp';writeFileSync(tmp,JSON.stringify(db,null,2)+'\n',{encoding:'utf8',flag:'wx'});renameSync(tmp,dest)}
export function readCentral(root:string){if(!existsSync(path(root)))throw Error('Execute central-init primeiro.');return read(path(root))}
export function initializeCentral(root:string){
 if(existsSync(path(root)))throw Error('Manifesto existente preservado.')
 const op=readOperation(root),preferred:Record<string,string>={
  'acs-advocacia-c7d6d5c356cb':'acs-advocacia',
  'advocacia-jacinto-piovesan-em-ipiranga-s-570c1a667311':'jacinto-piovesan',
  'santos-yazaki-advocacia-advogada-de-fami-c11ffb038c1d':'santos-yazaki',
  'advogada-em-pinheiros-d4bfcc9550cf':'advogada-pinheiros',
  'fernandes-augusto-advocacia-7025ec9e56ab':'fernandes-augusto',
 }
 const used=new Set<string>(),clients:Record<string,any>={}
 for(const c of Object.values(op.clients) as any[]){const slug=preferred[c.id]??normalizePublicSlug(c.id.replace(/-[0-9a-f]{12}$/,''));validatePublicSlug(slug);if(used.has(slug))throw Error('Colisão de slug: '+slug);used.add(slug)
  clients[c.id]={clientId:c.id,slug,publishedVersion:null,deployment:null,authorization:null,previous:[],status:'nao-publicado'}
 }
 const db={version:1,provider:'vercel',project:null,team:null,clients};save(root,db);return db
}
export function setPublicSlug(root:string,client:string,value:string){
 const db=readCentral(root),entry=db.clients[client];if(!entry)throw Error('Cliente não registrado.')
 const slug=validatePublicSlug(value);if(Object.values(db.clients).some((c:any)=>c.clientId!==client&&c.slug===slug))throw Error('Slug já utilizado.')
 if(entry.publishedVersion||entry.deployment)throw Error('Slug publicado exige revogação e migração verificadas; operação indisponível.')
 entry.slug=slug;entry.updatedAt=new Date().toISOString();save(root,db);return entry
}
export function centralStatus(root:string){const db=readCentral(root),op=readOperation(root);return {...db,clients:Object.fromEntries(Object.entries(db.clients).map(([id,entry]:[string,any])=>[id,{...entry,selectedRun:op.clients[id]?.selected??null,review:op.clients[id]?.review??null}]))}}
