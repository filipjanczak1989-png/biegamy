import {createServer,createConnection} from 'node:net'
import {createHash,randomBytes} from 'node:crypto'
import {appendFileSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {once} from 'node:events'

// Jedna próba na kliknięcie. Po błędzie tylko świadoma diagnostyka odblokowuje start.
export function jedenStart(fn){
  let blad=false,trwa=false
  async function start(...args){
    if(blad||trwa)throw Object.assign(Error('Start wstrzymany'),{code:'WSTRZYMANO'})
    trwa=true
    try{return await fn(...args)}catch(e){blad=true;throw e}finally{trwa=false}
  }
  start.odblokuj=()=>{if(!trwa)blad=false}
  return start
}

// Nazwany potok Windows znika z procesem, również przy awarii. Nie przechowujemy
// portów, kodów logowania ani PID do późniejszego kończenia procesów.
export async function startCentrum({utworz,otworz,profil,teraz=Date.now}){
  const plik=join(profil,'start.log'),klucz=join(profil,'okno.key')
  const log=etap=>{
    try{
      const wpis=new Date().toISOString()+' pid='+process.pid+' rodzic='+process.ppid+' '+etap+'\n'
      if(statSync(plik,{throwIfNoEntry:false})?.size>32768)writeFileSync(plik,wpis)
      else appendFileSync(plik,wpis)
    }catch{}
  }
  const id=createHash('sha256').update(profil).digest('hex').slice(0,24)
  const path=process.platform==='win32'?'\\\\.\\pipe\\BiegaMyCentrumII-'+id:join(profil,'okno.sock')
  const sekret=randomBytes(32).toString('hex')
  let panel,ostatnio=-Infinity,otwieram=false
  async function pokaz(){
    if(!panel||otwieram||teraz()-ostatnio<5000)return
    otwieram=true
    ostatnio=teraz()
    try{await otworz(panel.adres);log('okno')}finally{otwieram=false}
  }
  const blokada=createServer(socket=>{
    socket.on('error',()=>{})
    socket.setTimeout(1800,()=>socket.destroy())
    socket.once('data',async dane=>{
      if(dane.toString()!==sekret)return socket.destroy()
      try{await pokaz();socket.end('ok')}catch{log('blad-okna');socket.end('blad')}
    })
  })
  let koniec
  const zwolnij=()=>koniec??=new Promise(ok=>blokada.close(ok))
  try{
    mkdirSync(profil,{recursive:true})
    blokada.listen(path)
    await once(blokada,'listening')
  }catch(e){
    if(e.code!=='EADDRINUSE')return {kod:11}
    // Kolejny skrót nie może uruchomić serwera, nawet gdy pierwszy nie odpowie.
    try{
      const token=readFileSync(klucz,'utf8')
      if(!/^[a-f0-9]{64}$/.test(token))return {kod:13}
      const socket=createConnection(path)
      socket.setTimeout(2500,()=>socket.destroy())
      socket.on('error',()=>{})
      const kod=await new Promise(ok=>{
        socket.once('data',buf=>ok(buf.toString()==='ok'?0:12))
        socket.once('close',()=>ok(13))
        socket.once('connect',()=>socket.write(token))
      })
      socket.destroy()
      return {kod}
    }catch{return {kod:13}}
  }
  try{
    writeFileSync(klucz,sekret,{mode:0o600})
    log('start')
    panel=await utworz()
    panel.poZamknieciu?.(()=>{log('koniec');void zwolnij()})
    await pokaz()
    return {kod:0,zwolnij}
  }catch{
    log(panel?'blad-okna':'blad-panelu')
    panel?.zamknij()
    await zwolnij()
    return {kod:panel?12:11}
  }
}
