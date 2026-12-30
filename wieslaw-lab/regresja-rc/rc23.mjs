// Powtórzenie RC XXIII (wicedyrektor/rc23 @ 6dda969453583d4c2ee7ee95a03767faffa5f889) na bieżącym drzewie.
// rc23/http.mjs i rc23/probe.mjs to pliki Wicedyrektora bez zmian. Uruchamiane są, jak u niego, z osobnej kopii drzewa (sonda zapisuje bazy do katalogu roboczego).
// Jedyna adaptacja, robiona na kopii w chwili uruchomienia: sonda rozpoznaje dostawę III po początku SHA „5a90”; tutaj każde SHA inne niż II („37a9”) ma duszę.
//   node wieslaw-lab/regresja-rc/rc23.mjs <katalog-wynikow> [etykieta]
import {mkdtempSync,cpSync,readFileSync,writeFileSync,existsSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
const root=fileURLToPath(new URL('../../',import.meta.url)),tu=fileURLToPath(new URL('./rc23/',import.meta.url))
const wyniki=resolve(process.argv[2]??''),etykieta=process.argv[3]??'robocze'
if(!process.argv[2])throw Error('Podaj katalog wyników')
mkdirSync(wyniki,{recursive:true})
const tmp=mkdtempSync(join(tmpdir(),'rc23-'))
try{
  for(const k of ['one','js','wieslaw-lab'])if(existsSync(join(root,k)))cpSync(join(root,k),join(tmp,k),{recursive:true,filter:s=>!/[\\/](wyniki|node_modules)([\\/]|$)/.test(s)})
  cpSync(join(tu,'http.mjs'),join(tmp,'http.mjs'))
  const sonda=readFileSync(join(tu,'probe.mjs'),'utf8'),stare="III=sha.startsWith('5a90')"
  if(!sonda.includes(stare))throw Error('Sonda RC XXIII ma inną treść niż oczekiwana')
  writeFileSync(join(tmp,'probe.mjs'),sonda.replace(stare,"III=!sha.startsWith('37a9')"))
  const uruchom=(...a)=>execFileSync(process.execPath,a,{cwd:tmp,env:{...process.env,TZ:'Europe/Warsaw',NODE_NO_WARNINGS:'1'},encoding:'utf8',maxBuffer:1<<28})
  writeFileSync(join(wyniki,'rc23-http.json'),uruchom('http.mjs'))
  for(const cfg of ['dluga','krotka','oszczedna']){
    const surowe=uruchom('probe.mjs',etykieta,cfg);writeFileSync(join(wyniki,'rc23-sonda-'+cfg+'.json'),surowe)
    const {log,memories}=JSON.parse(surowe),sondy={}
    for(const id of ['now','aside','month','other']){const w=log.filter(x=>x.id===id);sondy[id]=w.filter(x=>JSON.stringify(x.messages??[]).includes(x.name)).length+'/'+memories.length}
    const zm=w=>{const c=w.filter(x=>x.input);return {wywolan:c.length,znakow:c.reduce((n,x)=>n+x.input,0)}}
    console.log(cfg,JSON.stringify({sondy,calosc:zm(log),maraton:zm(log.filter(x=>x.name==='maraton')),ochrona:log.filter(x=>x.name==='safety').map(x=>x.held),filtry:Object.fromEntries(log.filter(x=>x.id==='filter').map(x=>[x.name,x.silent?'[cisza]':x.output]))}))
  }
  console.log('http',readFileSync(join(wyniki,'rc23-http.json'),'utf8').replace(/\s+/g,' ').slice(0,900))
}finally{rmSync(tmp,{recursive:true,force:true})}
