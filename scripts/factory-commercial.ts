import {resolve} from 'node:path'
import {identify,read,crm,researchWebsite,addResearch,draftProposal,qualify,attachPreview,approveOutreach,recordContact,recordResponse,setStatus,optOut,erase,recommendations} from './lib/factory-commercial.ts'
const [command,...args]=process.argv.slice(2),o:Record<string,string>={}
for(let i=0;i<args.length;i+=2){if(!args[i].startsWith('--')||!args[i+1]||args[i+1].startsWith('--'))throw Error('Use --opção valor');o[args[i].slice(2)]=args[i+1]}
for(const key of Object.keys(o))if(!['id','input','days','evidence','sender','note','batch','job','approval','at','response','status','reason'].includes(key))throw Error('Opção desconhecida: '+key)
const root=process.cwd();let result:any
if(command==='identify')result=identify(root,o.id,read(resolve(o.input)),o.days?Number(o.days):90)
else if(command==='research')result=o.evidence?addResearch(root,o.id,read(resolve(o.evidence))):await researchWebsite(root,o.id)
else if(command==='draft')result=draftProposal(root,o.id,o.sender)
else if(command==='qualify')result=qualify(root,o.id,o.note)
else if(command==='preview')result=attachPreview(root,o.id,resolve(o.batch),o.job)
else if(command==='approve')result=approveOutreach(root,o.id,read(resolve(o.approval)))
else if(command==='record-contact')result=recordContact(root,o.id,o.at)
else if(command==='record-response'){const response=read(resolve(o.response));result=recordResponse(root,o.id,response.text,response.at)}
else if(command==='status')result=o.id?crm(root).leads[o.id]:recommendations(root)
else if(command==='transition')result=setStatus(root,o.id,o.status,o.note)
else if(command==='opt-out')result=optOut(root,o.id,o.reason)
else if(command==='erase')result=erase(root,o.id)
else if(command==='follow-up')result=recommendations(root)
else throw Error('Comandos: identify | research | draft | qualify | preview | approve | record-contact | record-response | status | transition | opt-out | erase | follow-up. Nenhum comando envia mensagens.')
console.log(JSON.stringify(result,null,2))
