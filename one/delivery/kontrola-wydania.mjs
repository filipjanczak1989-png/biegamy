import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {info,repo} from './rejestr.mjs'

export function potwierdzSerwer({port,sha}){
 if(!info||![info.sha,info.kandydat].includes(sha)||!/^\d+$/.test(port))throw Error('Nieznane wydanie')
 const folder=mkdtempSync(join(tmpdir(),'pa3-rejestr-'))
 for(const name of ['wydanie.mjs','REJESTR-WYDAN.json']){
   const dane=execFileSync('git',['show',info.rev+':one/koordynacja/'+name],{cwd:repo,windowsHide:true})
   writeFileSync(join(folder,name),dane,{flag:'wx'})
 }
 try{return execFileSync(process.execPath,[join(folder,'wydanie.mjs'),'sprawdz','http://127.0.0.1:'+port],{windowsHide:true,timeout:12000}).toString().trim()}catch(e){
   const tekst=e.stdout?.toString().trim()||'Nie udało się potwierdzić wersji serwera'
   throw Object.assign(Error(tekst),{code:'REJESTR'})
 }
}
