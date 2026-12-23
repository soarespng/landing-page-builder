import {spawnSync} from 'node:child_process'

function run(command:string,args:string[],cwd?:string){
 const result=spawnSync(command,args,{cwd,encoding:'utf8',windowsHide:true})
 if(result.status!==0)throw Error(result.stderr||String(result.error))
}
export function zipFolder(source:string,archive:string){
 if(process.platform==='win32')run('powershell',['-NoProfile','-Command',
  '& {param($source,$archive) Compress-Archive -Path (Join-Path $source *) -DestinationPath $archive -ErrorAction Stop}',source,archive])
 else run('zip',['-qr',archive,'.'],source)
}
export function expandZip(archive:string,destination:string){
 if(process.platform==='win32')run('powershell',['-NoProfile','-Command',
  '& {param($archive,$destination) Expand-Archive -LiteralPath $archive -DestinationPath $destination -ErrorAction Stop}',archive,destination])
 else run('unzip',['-q',archive,'-d',destination])
}
