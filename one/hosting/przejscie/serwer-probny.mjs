// Stary adres BiegaMy.run na tym komputerze: prawdziwy Caddy, One z przeniesioną syntetyczną bazą i zastępcza stara aplikacja, która ma prawdziwy
// service worker, manifest i dokumenty z repozytorium, a ekrany próbne. Prawdziwych ekranów nie uruchamiamy, bo łączą się z produkcją.
// Pierwsza linia: adres, druga: wydawca i konta. Potem każda linia wejścia „stara” albo „one” przełącza stronę i kończy się słowem gotowe.
import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {copyFileSync,existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import net from 'node:net'
import {dirname,join} from 'node:path'
import {createInterface} from 'node:readline'
import {nowySekret,wydawcaProbny} from '../../convergence/wydawca-probny.mjs'
import {OSOBY,uid} from '../../migracja/stara-probna.mjs'
import {ath,scena} from '../../migracja/swiat-probny.mjs'
import {wczytaj} from '../../migracja/wczytaj.mjs'
import {gospodarz} from '../gospodarz.mjs'
import {przedStartem} from '../kopie.mjs'
import {caddyfile} from '../vps/obsluga.mjs'
import {DO_ONE} from './strona.mjs'

const REPO=join(import.meta.dirname,'../../..'),teraz=Date.now()-3600000,s=scena({teraz}),katalog=s.nowy(),kopie=join(s.dir,'kopie'),pliki=join(s.dir,'stara')
const wolny=async()=>{const x=net.createServer().listen(0,'127.0.0.1');await once(x,'listening');const p=x.address().port;x.close();await once(x,'close');return p}
const [hs,h]=[await wolny(),await wolny()],domena='localhost:'+hs,strona='https://'+domena
przedStartem({katalog,kopie})
await wczytaj({paczka:s.eksportuj(teraz).paczka,katalog,wlasciciel:ath('trener')})
const konta=Object.fromEntries(['ala','trener'].map(n=>[n,{id:uid(100000+OSOBY[n]),email:n+'@example.test',haslo:'proba-'+randomBytes(9).toString('base64url'),nazwa:n,rola:n==='trener'?n:'zawodnik',...(n==='trener'?{totp:nowySekret()}:{})}]))
const wydawca=wydawcaProbny(Object.values(konta),{dozwolone:o=>o===strona}),adres=await wydawca.start()
const usluga=await gospodarz({tryb:'proba',beta:'Zamknięta Beta',katalog,kopie,logowanie:{wydawca:adres,klucz:wydawca.kluczPubliczny,zmianaHasla:strona+'/index.html',noweKonto:strona+'/index.html#dolacz'},pisz(){}})

// Zastępcza stara aplikacja. Listę plików dyktuje prawdziwy sw.js: gdyby czegoś brakowało, nie zainstalowałby się.
const zapisz=(n,t)=>{const p=join(pliki,n);mkdirSync(dirname(p),{recursive:true});writeFileSync(p,t)}
const prawdziwe=['sw.js','manifest.json','404.html','privacy.html','icon-192.png','icon-512.png']
const lista=[...readFileSync(join(REPO,'sw.js'),'utf8').match(/const PRECACHE_URLS = \[([\s\S]*?)\n\];/)[1].replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm,'').matchAll(/'(\/[^']*)'/g)].map(m=>m[1])
const ekran=(n,tresc='<input id="notatka">')=>`<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>${n}</title><link rel="manifest" href="/manifest.json"></head><body><h1>Stara aplikacja</h1><p id="kto"></p>${tresc}<script src="/proba-starej.js"></script></body></html>`
for(const n of [...lista,...DO_ONE.map(x=>x+'.html')])if(n!=='/')zapisz(n,n.endsWith('.html')?ekran(n):n.endsWith('.json')?'{}':'')
// Strona konta. Jak dawna: kto ma sesję, idzie od razu do aplikacji, chyba że przyszedł z linku o nowym haśle.
zapisz('index.html',ekran('/','<h2>Konto BiegaMy.run</h2><script>if(localStorage.getItem("sb-127-auth-token")&&!/reset=1/.test(location.search))location.replace("/zawodnik.html")</script>'))
zapisz('dla-fabianka.html','<!doctype html><html lang="pl"><title>Akcja</title><h1>Strona akcji</h1></html>')
// Tak zapisuje i odnawia sesję supabase-js: cały obiekt pod jednym kluczem, nowy żeton przy każdym odnowieniu.
zapisz('proba-starej.js',`const K='sb-127-auth-token',W=${JSON.stringify(adres)},N={'content-type':'application/json',apikey:${JSON.stringify(wydawca.kluczPubliczny)}}
const popros=async(t,q)=>{const r=await fetch(W+'/token?grant_type='+t,{method:'POST',headers:N,body:JSON.stringify(q)});if(!r.ok)throw Error(r.status);const s=await r.json();localStorage.setItem(K,JSON.stringify(s));return s}
window.stara={zaloguj:(email,password)=>popros('password',{email,password}).then(s=>s.user.id),odnow:()=>popros('refresh_token',{refresh_token:JSON.parse(localStorage.getItem(K)).refresh_token}).then(s=>s.user.id)}
document.querySelector('#kto').textContent=localStorage.getItem(K)?'zalogowana':'wylogowana'
navigator.serviceWorker.register('/sw.js')`)
for(const n of prawdziwe)copyFileSync(join(REPO,n),join(pliki,n))

const plik=join(s.dir,'Caddyfile'),szablon=readFileSync(join(import.meta.dirname,'../Caddyfile'),'utf8')
let caddy=null
async function przelacz(tryb){
  // Jak systemctl restart: Caddy żegna się z przeglądarkami, zanim ustąpi następnemu.
  if(caddy){const k=once(caddy,'exit');caddy.kill('SIGTERM');await k}
  const tresc=caddyfile(szablon,[{domena:'one.localhost',port:1,zdrowie:2}],'proba@example.test',{domena,tryb,stara:pliki,przejscie:import.meta.dirname})
  writeFileSync(plik,tresc.replace('admin off','admin off\n\tlocal_certs\n\tskip_install_trust\n\thttp_port '+h+'\n\thttps_port '+hs+'\n\tstorage file_system '+join(s.dir,'caddy'))
    .replaceAll('127.0.0.1:8191','127.0.0.1:'+usluga.port).replaceAll('127.0.0.1:8192','127.0.0.1:'+usluga.zdrowie))
  caddy=spawn('caddy',['run','--config',plik,'--adapter','caddyfile'],{env:{PATH:process.env.PATH,HOME:s.dir,XDG_DATA_HOME:s.dir,XDG_CONFIG_HOME:s.dir},stdio:['ignore','ignore','pipe']})
  let dziennik=''
  caddy.stderr.on('data',d=>{dziennik+=d})
  const gotowe=()=>new Promise(ok=>net.connect(hs,'127.0.0.1').once('connect',function(){this.destroy();ok(true)}).once('error',()=>ok(false)))
  for(let i=0;i<200&&caddy.exitCode===null&&!(existsSync(join(s.dir,'caddy','pki','authorities','local','root.crt'))&&await gotowe());i++)await new Promise(r=>setTimeout(r,50))
  if(caddy.exitCode!==null)throw Error('Caddy nie wstał: '+dziennik.slice(-600))
}
async function koniec(kod){caddy?.kill('SIGKILL');await usluga.stop();await wydawca.zamknij();s.zamknij();process.exit(kod)}
try{
  await przelacz('stara')
  console.log(strona)
  console.log(JSON.stringify({wydawca:adres,konta}))
  for await(const linia of createInterface({input:process.stdin})){await przelacz(linia.trim());console.log('gotowe')}
  await koniec(0)
}catch(e){console.error(e.message);await koniec(1)}
