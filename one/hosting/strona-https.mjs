// Strona One za prawdziwym Caddy, z konfiguracją z repozytorium: ten sam układ co na serwerze, tylko certyfikat wystawia lokalny
// urząd Caddy. Próbny wydawca logowania, dane syntetyczne, katalog tymczasowy. Używają jej proba-https.py i proba-offline.py.
// Pierwsza linia wyjścia to adres, druga: wydawca i konta. Koniec wejścia kończy pracę. Polecenia, każde z odpowiedzią „gotowe”:
//   przerwa      One staje, Caddy odpowiada 502
//   start        One wstaje na tych samych danych
//   cisza        serwer przyjmuje połączenia i milczy, jak przy bardzo słabym zasięgu
//   bez-zapasu   One wstaje z wyłączoną stroną zapasową (offline:false), czyli jako inne wydanie
import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import net from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gospodarz} from './gospodarz.mjs'
import {wydawcaProbny,nowySekret} from '../convergence/wydawca-probny.mjs'

const dir=mkdtempSync(join(tmpdir(),'strona-https-')),wolny=async()=>{const s=net.createServer().listen(0,'127.0.0.1');await once(s,'listening');const p=s.address().port;s.close();await once(s,'close');return p}
const [hs,h]=[await wolny(),await wolny()],domena='localhost:'+hs,strona='https://'+domena
const osoby=[['wiola@example.test','Wiola Właścicielka','trener'],['ania@example.test','Ania Zawodniczka','zawodnik']]
  .map(([email,nazwa,rola])=>({email,nazwa,rola,haslo:'proba-'+randomBytes(9).toString('base64url'),...(rola==='trener'?{totp:nowySekret()}:{})}))
const wydawca=wydawcaProbny(osoby,{dozwolone:o=>o===strona}),adres=await wydawca.start()
const wstan=dodatki=>gospodarz({tryb:'proba',beta:'Zamknięta Beta',katalog:join(dir,'bazy'),kopie:join(dir,'kopie'),logowanie:{wydawca:adres,klucz:wydawca.kluczPubliczny},pisz(){},...dodatki})
let usluga=await wstan()
const porty={port:usluga.port,zdrowie:usluga.zdrowie}
const plik=join(dir,'Caddyfile')
writeFileSync(plik,readFileSync(join(import.meta.dirname,'Caddyfile'),'utf8').replace('admin off','admin off\n\tlocal_certs\n\tskip_install_trust\n\thttp_port '+h+'\n\thttps_port '+hs+'\n\tstorage file_system '+join(dir,'caddy'))
  .replaceAll('127.0.0.1:8191','127.0.0.1:'+usluga.port).replaceAll('127.0.0.1:8192','127.0.0.1:'+usluga.zdrowie))
const caddy=spawn('caddy',['run','--config',plik,'--adapter','caddyfile'],{env:{...process.env,BIEGAMY_ONE_DOMENA:domena,BIEGAMY_ONE_EMAIL:'proba@example.test',HOME:dir,XDG_DATA_HOME:dir,XDG_CONFIG_HOME:dir},stdio:'ignore'})
let koniec=false
async function zamknij(kod){
  if(koniec)return
  koniec=true
  caddy.kill('SIGKILL')
  await usluga?.stop()
  await wydawca.zamknij()
  rmSync(dir,{recursive:true,force:true})
  process.exit(kod)
}
caddy.once('error',()=>{console.error('Brak programu caddy');void zamknij(2)})
// Powód trzeba nazwać: port z listy wolnych potrafi w tej chwili zająć inna próba i Caddy wtedy nie wstaje.
caddy.once('exit',kod=>{if(!koniec)console.error('Caddy zakończył pracę, kod '+kod);void zamknij(3)})
let kolejka=Promise.resolve()
createInterface({input:process.stdin}).on('line',polecenie=>{kolejka=kolejka.then(async()=>{
  await usluga?.stop()
  usluga=null
  if(polecenie==='cisza'){
    const polaczenia=new Set(),s=net.createServer(c=>{polaczenia.add(c);c.on('error',()=>{});c.once('close',()=>polaczenia.delete(c))}).listen(porty.port,'127.0.0.1')
    await once(s,'listening')
    usluga={stop:async()=>{s.close();for(const c of polaczenia)c.destroy();await once(s,'close')}}
  }else if(polecenie!=='przerwa')usluga=await wstan({...porty,offline:polecenie!=='bez-zapasu'})
  console.log('gotowe')
}).catch(e=>{console.error(e);void zamknij(4)})}).once('close',()=>void zamknij(0))
const korzen=join(dir,'caddy','pki','authorities','local','root.crt'),gotowe=()=>new Promise(ok=>net.connect(hs,'127.0.0.1').once('connect',function(){this.destroy();ok(true)}).once('error',()=>ok(false)))
for(let i=0;i<200&&!(existsSync(korzen)&&await gotowe());i++)await new Promise(r=>setTimeout(r,50))
console.log(strona+'\n'+JSON.stringify({wydawca:adres,osoby}))
