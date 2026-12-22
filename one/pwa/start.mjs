import {serwer,nasluch} from './serwer.mjs'
import {spawn} from 'node:child_process'
import {existsSync,readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {once} from 'node:events'

const dir=fileURLToPath(new URL('./www/',import.meta.url))
const profil=join(process.env.LOCALAPPDATA,'BiegaMy-One-Demo')
const adres=join(profil,'port.txt')
mkdirSync(profil,{recursive:true})
const port=existsSync(adres)?Number(readFileSync(adres,'utf8')):0
if(existsSync(adres)&&(!Number.isInteger(port)||port<1024||port>65535))process.exit(2)
const s=serwer(dir)
let url
try{
  const p=await nasluch(s,port)
  if(!port)writeFileSync(adres,String(p),{flag:'wx'})
  url='http://127.0.0.1:'+p+'/'
  // Po bezczynności wystarcza zainstalowana kopia offline. Ponowne kliknięcie wznawia serwer.
  const timer=setTimeout(()=>s.close(),180000)
  s.on('request',()=>timer.refresh())
}catch(e){
  if(e.code!=='EADDRINUSE'||!port)process.exit(2)
  url='http://127.0.0.1:'+port+'/'
  const r=await fetch(url+'sw.js',{redirect:'error',signal:AbortSignal.timeout(2500)})
  if(!r.ok||await r.text()!==readFileSync(join(dir,'sw.js'),'utf8'))process.exit(2)
}
const program=['Google/Chrome/Application/chrome.exe','Microsoft/Edge/Application/msedge.exe']
  .flatMap(f=>['ProgramFiles','ProgramFiles(x86)','LOCALAPPDATA'].filter(k=>process.env[k]).map(k=>join(process.env[k],f))).find(p=>existsSync(p))
if(!program)process.exit(3)
const okno=spawn(program,['--app='+url],{detached:true,stdio:'ignore'})
await once(okno,'spawn')
okno.unref()
