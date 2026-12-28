import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {info} from './rejestr.mjs'

export function potwierdzSerwer({port,sha}){
 if(!info||sha!==info.sha||!/^\d+$/.test(port))throw Error('Nieznane wydanie')
 const folder=mkdtempSync(join(tmpdir(),'pa3-rejestr-'))
 for(const name of ['wydanie.mjs','REJESTR-WYDAN.json']){
   const dane=execFileSync('git',['show',info.rev+':one/koordynacja/'+name],{windowsHide:true})
   writeFileSync(join(folder,name),dane,{flag:'wx'})
 }
 console.log(execFileSync(process.execPath,[join(folder,'wydanie.mjs'),'sprawdz','http://127.0.0.1:'+port],{windowsHide:true,timeout:12000}).toString().trim())
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const {laboratorium}=await import('./rc2.mjs')
 const lab=laboratorium(process.env.LOCALAPPDATA,true,'produkt',false,false,true,false,false,potwierdzSerwer)
 try{await lab.otworz()}finally{await lab.zatrzymaj()}
}
