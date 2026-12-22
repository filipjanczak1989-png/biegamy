// Strona One za prawdziwym Caddy, z konfiguracją z repozytorium: ten sam układ co na serwerze, tylko certyfikat wystawia lokalny
// urząd Caddy. Próbny wydawca logowania, dane syntetyczne, katalog tymczasowy. Używa jej proba-https.py.
// Pierwsza linia wyjścia to adres, druga: wydawca i konta. Koniec wejścia kończy pracę.
import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import net from 'node:net'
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
const usluga=await gospodarz({tryb:'proba',beta:'Zamknięta Beta',katalog:join(dir,'bazy'),kopie:join(dir,'kopie'),logowanie:{wydawca:adres,klucz:wydawca.kluczPubliczny},pisz(){}})
const plik=join(dir,'Caddyfile')
writeFileSync(plik,readFileSync(join(import.meta.dirname,'Caddyfile'),'utf8').replace('admin off','admin off\n\tlocal_certs\n\tskip_install_trust\n\thttp_port '+h+'\n\thttps_port '+hs+'\n\tstorage file_system '+join(dir,'caddy'))
  .replaceAll('127.0.0.1:8191','127.0.0.1:'+usluga.port).replaceAll('127.0.0.1:8192','127.0.0.1:'+usluga.zdrowie))
const caddy=spawn('caddy',['run','--config',plik,'--adapter','caddyfile'],{env:{...process.env,BIEGAMY_ONE_DOMENA:domena,BIEGAMY_ONE_EMAIL:'proba@example.test',HOME:dir,XDG_DATA_HOME:dir,XDG_CONFIG_HOME:dir},stdio:'ignore'})
let koniec=false
async function zamknij(kod){
  if(koniec)return
  koniec=true
  caddy.kill('SIGKILL')
  await usluga.stop()
  await wydawca.zamknij()
  rmSync(dir,{recursive:true,force:true})
  process.exit(kod)
}
caddy.once('error',()=>{console.error('Brak programu caddy');void zamknij(2)})
caddy.once('exit',()=>void zamknij(3))
process.stdin.once('end',()=>void zamknij(0))
process.stdin.resume()
const korzen=join(dir,'caddy','pki','authorities','local','root.crt'),gotowe=()=>new Promise(ok=>net.connect(hs,'127.0.0.1').once('connect',function(){this.destroy();ok(true)}).once('error',()=>ok(false)))
for(let i=0;i<200&&!(existsSync(korzen)&&await gotowe());i++)await new Promise(r=>setTimeout(r,50))
console.log(strona+'\n'+JSON.stringify({wydawca:adres,osoby}))
