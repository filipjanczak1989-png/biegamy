import {IMIE} from './czeslaw/tozsamosc.mjs'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {zamien} from './convergence/imie.mjs'
const czytaj=f=>readFileSync(new URL(f,import.meta.url))
const wersje=JSON.parse(czytaj('wersje.json'))
const pamiec=new Map()
function pobierz(f){
  if(!Object.hasOwn(wersje,f))throw Error('Nieznany składnik.')
  if(!pamiec.has(f)){
    const plik=czytaj(f.startsWith('world/')||f.startsWith('next-lokalny/')?f:'../'+f)
    const dane=f.endsWith('.png')?plik:plik.toString().replaceAll('\r','')
    if(createHash('sha256').update(dane).digest('hex')!==wersje[f])throw Error('Niezgodna wersja.')
    pamiec.set(f,dane)
  }
  return pamiec.get(f)
}
const next=f=>pobierz('next-lokalny/'+f)
// Next jest jedną stroną, a jej polityka wpuszcza skrypty i style po sumie treści. Nowe imię zmienia treść, więc suma idzie za nią.
function jednaStrona(html){
  const suma=t=>'sha256-'+createHash('sha256').update(t).digest('base64')
  let wynik=zamien(html)
  for(const [,,tresc] of html.matchAll(/<(script|style)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g))wynik=wynik.replace(suma(tresc),()=>suma(zamien(tresc)))
  return wynik
}
const world=f=>pobierz('world/'+f)
const trasa=new Map([
  ['wieslaw.webp',()=>czytaj('media/czeslaw.webp')],
  ['logo.png',()=>pobierz('logo_transparent.png')],
  ['postac.css',()=>next('css/czeslaw-demo.css')],
  ['alive.css',()=>next('czeslaw-next/alive/alive.css')],
  ['alive.js',()=>next('czeslaw-next/alive/alive.js')],
  ...['three.module.js','three.core.js'].map(n=>[n,()=>world('node_modules/three/build/'+n)]),
  ...['fitness.mjs','dekodery.mjs'].map(n=>[n,()=>pobierz('one/studio/'+n)]),
  ...['laboratorium.mjs','zycie.mjs','kolekcja.mjs','audio-world.mjs','bieznia.mjs','lekko.mjs','stadion.mjs','obiekt.mjs','jezioro.mjs','swiat.mjs','postac.mjs','gra.mjs','portret.mjs','trasy.mjs','atlas.mjs'].map(n=>[n,()=>world(n)]),
  // Ramka World nie ma prawa do pełnego ekranu, więc jej własny przycisk by nie działał. Włącza go One, nad ramką.
  // W niższym oknie tytuł trasy ma się zmieścić w menu bez przewijania w bok.
  ['styl.css',()=>world('styl.css')+'\n#pelny{display:none}\n#menu{overflow-x:hidden}\n@media(max-height:760px){#menu h1{font-size:clamp(2rem,6vh,2.8rem)}}\n'+czytaj('design3/world.css')],
  ['lokalne.mjs',()=>pobierz('one/czeslaw/lokalne.mjs')],
  ['start.mjs',()=>world('start.mjs').replace("  g.akcja('stop')",`
  if(arenaOd===null&&!wyprawa.punkt&&g.s.m>=1)parent.postMessage({typ:'wynik',punkty:g.s.wynik,metry:Math.floor(g.s.m),
    zrodlo:$('naped').value==='klawisze'?'gra':'symulacja'},location.origin)
  g.akcja('stop')`)],
  ['index.html',()=>world('index.html').replaceAll('="/','="/world/')]
])
// Oryginalny renderer i dopasowanie planu do logów z przypiętego kalendarza.
// Bez uruchamiania klienta usług, nawigacji zewnętrznej i formularzy zapisu.
function kalendarz(){
  const tekst=pobierz('kalendarz.html').split('\n')
  const fragment=(od,doWiersza)=>tekst.slice(od-1,doWiersza).join('\n')
  return fragment(1534,1543)+'\n'+fragment(1573,1601)+'\n'+fragment(1663,1898)+'\n'+czytaj('tydzien.js')
}
const dodatki=new Map([
  ['/podcast.html',()=>{
    const scena=next('czeslaw-next/alive/index.html').match(/<section id="scena"[\s\S]*?<\/section>/)[0]
    return `<!doctype html><html lang="pl"><meta charset="utf-8"><title>${IMIE} Studio</title>
    <link rel="stylesheet" href="/world/postac.css"><link rel="stylesheet" href="/gesty.css">
    <link rel="stylesheet" href="/podcast.css"><body>${scena.replace('id="scena"','id="postac"')}
    <div><b>BiegaMy · PRÓBA FIKCYJNA</b><p id="napis" aria-live="polite"></p></div>
    <script src="/world/alive.js"></script><script src="/napis.js"></script></body></html>`
  }],
  ['/gesty.css',()=>next('czeslaw-next/alive/alive.css').replaceAll('#scena','#postac')],
  ['/podcast.css',()=>czytaj('podcast.css')],
  ['/napis.js',()=>czytaj('napis.js')],
  ['/tydzien.js',kalendarz],
  ['/tydzien.css',()=>pobierz('css/styl-biegamy.css')+'\n'+pobierz('kalendarz.html').split('\n').slice(41,1011).join('\n')+'\n'+czytaj('tydzien.css')],
  ['/tydzien.html',()=>`<!doctype html><html lang="pl"><meta charset="utf-8"><title>Kalendarz</title>
  <link rel="stylesheet" href="/tydzien.css"><body><h2 id="week-label"></h2><span hidden id="week-total-km"></span>
  ${pobierz('kalendarz.html').split('\n').slice(1159,1163).join('\n')}
  <script src="/tydzien.js"></script></body></html>`],
  ['/prowadzenie.mjs',()=>czytaj('prowadzenie.mjs')],
  // Rysunek trenera dla wspólnego komponentu (widok-postaci.mjs). Te same przypięte pliki co w prowadzeniu ćwiczeń, tylko w cieniu strony.
  ['/postac/rysunek.html',()=>'<!doctype html><html lang="pl"><meta charset="utf-8"><title>'+IMIE+'</title><body>'+next('czeslaw-next/alive/index.html').match(/<section id="scena"[\s\S]*?<\/section>/)[0].replace(/<p id="podpis"[^>]*>[\s\S]*?<\/p>/,'')+'</body></html>'],
  ['/postac/rysunek.css',()=>next('css/czeslaw-demo.css').replaceAll(':root',':host')+'\n'+next('czeslaw-next/alive/alive.css')+'\n'+czytaj('postac.css')],
  ['/postac/portret.mjs',()=>world('portret.mjs')],
  ['/next.html',()=>jednaStrona(next('czeslaw-next.html'))]
])
for(const f of Object.keys(wersje)){
  if((f.startsWith('next-lokalny/')&&f.includes('/body/'))||f.startsWith('next-lokalny/js/')||f.startsWith('next-lokalny/czeslaw-next/vision/')){
    dodatki.set('/silnik/'+f.slice('next-lokalny/'.length),()=>pobierz(f))
  }
}
for(const [n,p] of trasa)dodatki.set('/world/'+n,p)
export const adresySkladnikow=()=>[...dodatki.keys()]
// Czy wszystko spod wskazanych adresów daje się złożyć z przypiętego wydania. pasuje: adres => tak albo nie.
export function sprawny(pasuje){
  const adresy=adresySkladnikow().filter(pasuje)
  try{for(const a of adresy)dodatki.get(a)();return adresy.length>0}catch{return false}
}
// Bez opcjonalnego Wiesława gra zostaje, a znika jej przewodnik: postać, imię i ustawienia. Pliki World są przypięte, więc robi to dopisany styl.
const BEZ_PRZEWODNIKA='\n.trener,label:has(#stylC),label:has(#lekt),label:has(#trener3),label:has(#glosAt){display:none!important}\n'
export function skladnik(req,res,{pomocnik=true}={}){
  const u=req.url
  if(!['GET','HEAD'].includes(req.method)||!dodatki.has(u))return false
  const typ={js:'text/javascript',mjs:'text/javascript',css:'text/css',html:'text/html',webp:'image/webp',png:'image/png'}[u.split('.').at(-1)]
  res.setHeader('Content-Type',typ+';charset=utf-8')
  const host='http://127.0.0.1:'+req.socket.localPort
  res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=(), bluetooth=()')
  const skrypty=u==='/next.html'?'':"script-src "+host+"; style-src "+host+";"
  res.setHeader('Content-Security-Policy',u==='/next.html'?
    "connect-src 'none'; frame-ancestors 'self'; worker-src 'none'":
    "default-src 'none'; "+skrypty+" img-src "+host+" data:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'")
  if(u.startsWith('/world/')&&req.headers.origin==='null')res.setHeader('Access-Control-Allow-Origin','null')
  // Przypięte pliki mają dawne imię trenera i zostają bez zmian. Człowiek dostaje obecne (czeslaw/JEDEN-WIESLAW.md, część 3).
  try{
    const tresc=!pomocnik&&u==='/world/styl.css'?dodatki.get(u)()+BEZ_PRZEWODNIKA:dodatki.get(u)()
    res.end(typeof tresc==='string'?zamien(tresc):tresc)
  }
  catch{res.writeHead(503).end('Brak zgodnej wersji modułu. Uruchom node one/instaluj.mjs w świeżej kopii.')}
  return true
}
