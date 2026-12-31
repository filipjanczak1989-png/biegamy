// Pokaz integracji: atrapa One i Wiesław w osobnym procesie, z przełącznikiem i przyciskami awarii. Symulator, dane syntetyczne, bez klucza i mikrofonu.
//   node towarzysz/pokaz.mjs        adres pojawi się w konsoli
import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {atrapaOne} from './atrapa-one.mjs'
import {klientUslugi} from './klient.mjs'
const win=process.platform==='win32',dom=mkdtempSync(join(tmpdir(),'towarzysz-')),gniazdo=win?'\\\\.\\pipe\\wieslaw-'+randomUUID():join(dom,'w.sock'),zeton=randomUUID()
let proces=null,gotowy=false
const rusz=()=>new Promise(g=>{
  if(proces)return g(true)
  gotowy=false
  const p=proces=spawn(process.execPath,[fileURLToPath(new URL('./usluga.mjs',import.meta.url)),gniazdo],{env:{...process.env,ANTHROPIC_API_KEY:'',NODE_NO_WARNINGS:'1'},stdio:['ignore','pipe','ignore']})
  p.stdout.on('data',d=>{if(/gotowa/.test(d)){gotowy=true;g(true)}});p.on('exit',()=>{if(proces===p)proces=null;g(false)})
})
const komunikaty=new Map(),one=atrapaOne({wieslaw:klientUslugi(gniazdo),limitCzasu:4000,naZmiane:(k,s)=>{if(s.komunikat)komunikaty.set(k,s.komunikat)}}),p=one.pomocnik
const strona=readFileSync(new URL('./pokaz.html',import.meta.url),'utf8').replace('ZETON',zeton),skrypt=readFileSync(new URL('./pokaz-strona.mjs',import.meta.url))
const stan=k=>({pomocnik:p.stan(k),ochrona:one.ochrona(k),pytanie:one.pytanieOchrony(k),plan:one.plan(k),dziennik:one.dziennik(k),trwa:one.trwa(k),propozycja:one.propozycja(k),komunikat:komunikaty.get(k)??null,proces:!proces?'nie działa':gotowy?'działa':'startuje'})
const akcje={
  stan:()=>null,start:k=>one.start(k),stop:k=>one.stop(k),notatka:(k,d)=>one.zapiszNotatke(k,String(d.tekst).slice(0,500)),
  wlacz:k=>p.wlacz(k),wylacz:(k,d)=>p.wylacz(k,{pamiec:d.pamiec==='usun'?'usun':'zostaw'}),zgody:(k,d)=>p.ustawZgody(k,d),
  zapytaj:(k,d)=>{komunikaty.delete(k);return p.zapytaj(k,d.tekst)},zatwierdz:(k,d)=>one.zatwierdz(k,d.id),wyjasnij:(k,d)=>one.wyjasnij(k,d),
  // Awarie do pokazania: zabity i zawieszony proces. Dotyczą wyłącznie procesu uruchomionego przez ten pokaz.
  awaria:async(k,d)=>{if(d.co==='zabij'){proces?.kill('SIGCONT');proces?.kill('SIGKILL')}else if(d.co==='zawies'&&!win)proces?.kill('SIGSTOP');else if(d.co==='napraw'){proces?.kill('SIGCONT');await rusz()}return null}
}
const serwer=createServer(async(z,o)=>{
  const host='127.0.0.1:'+z.socket.localPort
  o.setHeader('cache-control','no-store');o.setHeader('content-security-policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
  try{
    if(z.headers.host!==host)throw Error()
    if(z.method==='GET'&&z.url==='/'){o.setHeader('content-type','text/html;charset=utf-8');return o.end(strona)}
    if(z.method==='GET'&&z.url==='/strona.mjs'){o.setHeader('content-type','text/javascript;charset=utf-8');return o.end(skrypt)}
    if(z.method!=='POST'||z.headers.origin!=='http://'+host||z.headers['x-zeton']!==zeton)throw Error()
    let t='';z.setEncoding('utf8');for await(const d of z){t+=d;if(t.length>4096)throw Error()}
    const d=JSON.parse(t);if(!['filip','kasia'].includes(d.konto)||!Object.hasOwn(akcje,d.akcja))throw Error()
    const wynik=await akcje[d.akcja](d.konto,d);o.setHeader('content-type','application/json');o.end(JSON.stringify({wynik,stan:stan(d.konto)}))
  }catch{o.writeHead(400);o.end('{}')}
})
const koniec=()=>{proces?.kill('SIGCONT');proces?.kill('SIGKILL');rmSync(dom,{recursive:true,force:true});process.exit(0)}
process.on('SIGINT',koniec);process.on('SIGTERM',koniec)
await rusz()
serwer.listen(Number(process.env.WIESLAW_PORT)||0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+serwer.address().port,'| POKAZ: atrapa One, symulator rozmowy, dane syntetyczne'))
