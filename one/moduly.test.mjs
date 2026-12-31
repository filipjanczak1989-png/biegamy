// Moduły niezależne: kto za nie odpowiada, co wolno im robić i że niedopuszczony nie wychodzi z serwera ani nie zatrzymuje reszty One.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {MODULY,dopuszczenia,pozaOdbiorem} from './moduly.mjs'
import {adresySkladnikow} from './skladniki.mjs'
import {LABORATORIUM} from './laboratorium.mjs'
import {lista} from './convergence/kandydat.mjs'
import {POLECENIA_CZESLAWA} from './czeslaw-most.mjs'
import {aplikacja} from './convergence/aplikacja.mjs'
import {swiat} from './convergence/swiat-fit.mjs'
import {swiat as studio} from './studio/swiat-testowy.mjs'
import {dokumenty} from './convergence/dokumenty.mjs'

const kod=n=>readFileSync(new URL(n,import.meta.url),'utf8'),nalezy=(m,a)=>(m.adresy??[]).some(x=>x.endsWith('/')?a.startsWith(x):a===x)

test('każdy adres modułu ma jednego właściciela, a każdy moduł przypięte wydanie',()=>{
  for(const a of adresySkladnikow())assert.deepEqual(MODULY.filter(m=>nalezy(m,a)).length,1,a)
  for(const m of MODULY.filter(m=>!m.wlasne))for(const a of m.adresy??[])assert.ok(adresySkladnikow().some(x=>a.endsWith('/')?x.startsWith(a):x===a)||['/podcast.mjs','/pokaz.mjs'].includes(a),m.id+' '+a)
  assert.equal(new Set(MODULY.map(m=>m.id)).size,MODULY.length)
  for(const m of MODULY){
    assert.ok(['dopuszczony','laboratorium','tylko-laboratorium','niedopuszczony'].includes(m.stan),m.id)
    assert.match(m.commit,/^[0-9a-f]{8,40}$/,m.id)
    assert.ok(m.wlasciciel&&m.galaz&&(m.stan==='niedopuszczony'?m.powod:m.czyta&&m.zapisuje),m.id)
  }
  // To, co ekran nazywa laboratorium, i to, co mówi o tym spis, musi być tym samym.
  assert.deepEqual(MODULY.filter(m=>m.stan==='laboratorium').map(m=>m.nazwa).sort(),Object.keys(LABORATORIUM).sort())
  // Przypięte źródła pobiera instaluj.mjs. Inny commit w spisie oznaczałby inny moduł niż ten na dysku.
  for(const id of ['czeslaw-next','czeslaw-prowadzenie','kalendarz'])assert.ok(kod('instaluj.mjs').includes(MODULY.find(m=>m.id===id).commit),id)
})

test('każdy plik testów Wiesława i Studio OS stoi na liście swojego modułu, a lista nie wymienia plików, których nie ma',()=>{
  // Test spoza listy zostałby w bramce także wtedy, gdy jego moduł jest wyłączony z wydania.
  const naListach=MODULY.flatMap(m=>m.testy??[]),pliki=readdirSync(new URL('./',import.meta.url)).filter(n=>/^(czeslaw|wieslaw|tozsamosc-wieslawa|studio-os).*\.test\.mjs$/.test(n)).map(n=>'one/'+n)
  assert.deepEqual(pliki.filter(n=>!naListach.includes(n)),[])
  for(const n of naListach)assert.ok(existsSync(new URL('../'+n,import.meta.url)),n)
  assert.equal(new Set(naListach).size,naListach.length)
})

test('w tym wydaniu wszystkie moduły z ekranami są sprawne, a pozostałe są obok z podanym powodem',()=>{
  const d=dopuszczenia([],{wieslaw:true}),l=d.lista()
  assert.deepEqual(d.zamkniete,[])
  assert.deepEqual(l.filter(m=>m.stan==='niedopuszczony').map(m=>m.id),['miasto-wydarzenia','czeslaw-live','android'])
  assert.ok(l.filter(m=>m.stan==='niedopuszczony').every(m=>m.powod.length>20))
})

test('serwer może moduł wyłączyć, ale nie włączy niedopuszczonego ani nie przemilczy literówki',()=>{
  for(const zly of ['miasto-wydarzenia','czeslaw-live','android','wrold','World','constructor'])assert.throws(()=>dopuszczenia([zly]),{kod:503},zly)
  assert.deepEqual(dopuszczenia(['world'],{wieslaw:true}).zamkniete,['World'])
  assert.deepEqual(dopuszczenia(['world','czeslaw-prowadzenie'],{wieslaw:true}).lista().filter(m=>m.stan==='niedopuszczony').map(m=>m.id),['world','czeslaw-prowadzenie','miasto-wydarzenia','czeslaw-live','android'])
})

test('moduł z plikami spoza przypiętego wydania sam wypada, a sąsiad z tego samego źródła zostaje',()=>{
  const d=dopuszczenia([],{wieslaw:true,dziala:pasuje=>!pasuje('/next.html')})
  assert.deepEqual(d.zamkniete,['Wiesław Next'])
  assert.match(d.lista().find(m=>m.id==='czeslaw-next').powod,/nie zgadzają się z przypiętym wydaniem/)
  assert.deepEqual([d.adres('/next.html'),d.adres('/world/index.html'),d.adres('/silnik/czeslaw-next/body/sesja.mjs')],[true,false,false])
})

test('niedopuszczony World znika z serwera i z menu, a konto, plan, dziennik i dawne wyniki działają dalej',async t=>{
  let wylaczone=[]
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',wylaczone:()=>wylaczone}}),get=async a=>fetch(x.s.adres()+a),wynik={kanal:'a'.repeat(32),nr:1,punkty:10,metry:26,zrodlo:'gra'}
  let ania=await x.wejdz('ania')
  await x.s.ok('wynikGry',wynik,ania)
  assert.equal((await get('/world/index.html')).status,200)
  assert.doesNotMatch(await (await get('/')).text(),/data-zamkniete/)
  const przed=(await (await get('/wydanie')).json()).wydanie
  wylaczone=['world']
  await x.restart()
  ania=await x.wejdz('ania')
  for(const a of MODULY.find(m=>m.id==='world').adresy)assert.equal((await get(a)).status,503,a)
  assert.equal((await get('/world/index.html?x=1')).status,503)
  assert.match(await (await get('/')).text(),/<html lang="pl"[^>]* data-zamkniete="World"/)
  assert.equal(await x.st('wynikGry',{...wynik,nr:2},ania),503)
  assert.deepEqual(await x.s.ok('historiaGry',{},ania),[{zrodlo:'gra',punkty:10,metry:26}],'dawny wynik należy do osoby')
  // Wiesław prowadzi ćwiczenia dalej, choć część jego sceny leży pod adresami World.
  for(const a of ['/world/alive.js','/world/postac.css','/podcast.html','/prowadzenie.mjs','/next.html','/tydzien.html'])assert.equal((await get(a)).status,200,a)
  const piotr=await x.wejdz('piotr','trener')
  await x.s.ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-24',typ:'Spokojny bieg',metry:8000,wersja:0},piotr)
  assert.deepEqual((await x.s.ok('tydzienPlanu',{},ania)).jednostki.map(j=>j.metry),[8000])
  assert.equal(await x.st('porownaj',{},ania),200)
  // Otwarta strona dowie się o zmianie tak jak o nowym wydaniu.
  assert.notEqual((await (await get('/wydanie')).json()).wydanie,przed)
})

test('moduł w ramce nie ma dostępu do sieci, urządzeń ani danych poza tym, co One mu poda',async t=>{
  const x=await swiat(t,{})
  for(const a of ['/world/index.html','/next.html','/tydzien.html']){
    const r=await fetch(x.s.adres()+a),csp=r.headers.get('content-security-policy')
    assert.match(csp,a==='/next.html'?/connect-src 'none'/:/default-src 'none'/,a)
    assert.doesNotMatch(csp,/connect-src [^']/,a)
    assert.match(r.headers.get('permissions-policy'),/camera=\(\), microphone=\(\), geolocation=\(\), bluetooth=\(\)/,a)
  }
  // Ramka bez allow-same-origin nie przeczyta sesji ani pamięci One. Jedyny zapis z modułu to wynik wirtualny.
  const panel=kod('panel.mjs')
  assert.match(panel,/okno\.setAttribute\('sandbox','allow-scripts'\)/)
  assert.deepEqual(MODULY.filter(m=>!m.wlasne).flatMap(m=>m.polecenia??[]),['wynikGry'])
})

test('odbiór całości nie czeka na próby modułu niedopuszczonego, a na pozostałe tak',()=>{
  assert.deepEqual(pozaOdbiorem(),{testy:[],proby:[]},'dziś żaden moduł z próbami nie jest obok')
  const bez=id=>pozaOdbiorem(MODULY.map(m=>m.id===id?{...m,stan:'niedopuszczony'}:m))
  assert.deepEqual(bez('world'),{testy:['one/world/test.mjs'],proby:['--world','world-wyprawa','world-plan']})
  assert.deepEqual(bez('czeslaw-prowadzenie'),{testy:['one/next/test.mjs'],proby:[]})
  assert.deepEqual(MODULY.filter(m=>m.pomocnik).map(m=>m.id),['czeslaw-next','czeslaw-prowadzenie','czeslaw-rozmowa','wieslaw-rekomendacje'])
  const zwykla=lista([])
  assert.deepEqual(zwykla,['tests/*.test.js','one/*.test.mjs','one/world/test.mjs','one/next/test.mjs'])
  for(const m of MODULY)for(const p of m.testy??[]){
    // Próba modułu jest dziś obowiązkowa, a po jego odstawieniu znika tylko ona.
    assert.ok(zwykla.includes(p)||/^one\/[^/]+\.test\.mjs$/.test(p),p)
    const bez=lista([p])
    assert.ok(!bez.includes(p)&&!(bez.includes('one/*.test.mjs')&&/^one\/[^/]+$/.test(p))&&bez.length>=3,p)
  }
  assert.equal(lista(['one/czeslaw.test.mjs'],['czeslaw.test.mjs','klub.test.mjs','klub.mjs']).join(),'tests/*.test.js,one/klub.test.mjs,one/world/test.mjs,one/next/test.mjs')
  for(const p of MODULY.flatMap(m=>m.proby??[]))assert.ok(kod('convergence/warianty.mjs').includes("['"+p+"']"),p)
})

test('numer wydania zależy od tego, które moduły są zamknięte',()=>{
  const numer=z=>aplikacja('Zamknięta Beta').przygotuj({tresci:()=>[z.join('|'),'ekran']})
  assert.notEqual(numer(dopuszczenia().zamkniete),numer(dopuszczenia(['world']).zamkniete))
})

test('Wiesław rozmawia tylko w laboratorium, a wyłączony znika razem z poleceniami',async t=>{
  let wylaczone=[]
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',wylaczone:()=>wylaczone}}),strona=async()=>(await fetch(x.s.adres()+'/')).text(),kody=async id=>[await x.st('czeslawStart',{miejsce:'ogolne'},id),(await fetch(x.s.adres()+'/widok-czeslawa.mjs')).status]
  let ania=await x.wejdz('ania')
  assert.match(await strona(),/<html lang="pl"[^>]* data-czeslaw/)
  assert.deepEqual(await kody(ania),[200,200])
  wylaczone=['czeslaw-rozmowa']
  await x.restart()
  ania=await x.wejdz('ania')
  assert.doesNotMatch(await strona(),/data-czeslaw/)
  assert.deepEqual(await kody(ania),[503,503])
  assert.equal(await x.st('tydzienPlanu',{},ania),200)
  assert.deepEqual(MODULY.find(m=>m.id==='czeslaw-rozmowa').polecenia,[...POLECENIA_CZESLAWA])
  // Na serwerze Bety rozmowa nie powstaje niezależnie od spisu. Sprawdza to hosting-gospodarz.test.mjs.
  assert.match(kod('serwer.mjs'),/if\(tozsamosc\?\.laboratorium&&moduly\.dziala\('czeslaw-rozmowa'\)\)try\{czeslaw=/)
})

test('moduł, o którym polityka prywatności nie mówi, jest zamknięty, a obecny projekt polityki opisuje Studio OS',()=>{
  const polityka=dokumenty().strona('/prywatnosc'),{zapowiedz}=MODULY.find(m=>m.id==='studio-os')
  assert.deepEqual(dopuszczenia([],{wieslaw:true,polityka}).zamkniete,[])
  const d=dopuszczenia([],{wieslaw:true,polityka:polityka.replaceAll(zapowiedz,'Inny rozdział')})
  assert.deepEqual(d.zamkniete,['Studio OS'])
  assert.match(d.lista().find(m=>m.id==='studio-os').powod,/Polityka prywatności/)
  assert.deepEqual([d.polecenie('studioOs'),d.polecenie('urzadzenie'),d.adres('/stanowisko'),d.adres('/studio/widok.mjs'),d.polecenie('studio')],[true,true,true,true,false])
})

test('wyłączone Studio OS zabiera ekrany i urządzenia, a zapis na zajęcia opłacony karnetem przeżywa restart',async t=>{
  let wylaczone=[]
  const x=await studio(t,{osoby:2,serwer:{wylaczone:()=>wylaczone}}),get=a=>fetch(x.s.adres()+a),wizyty=async()=>(await x.s.ok('mojeWizyty',{grafik:true},await x.sesja('k1'))).terminy.map(w=>[w.zajecia,w.zapisany])
  const kody=async()=>[(await get('/stanowisko')).status,(await get('/studio/widok.mjs')).status,(await x.proba('k1','mojeStudio')).s,/ data-studio-os/.test(await (await get('/')).text())]
  await x.karnet('k1')
  const z=await x.zajecia()
  await x.zapisz('k1',z)
  assert.deepEqual([await kody(),await wizyty()],[[200,200,200,true],[[z,true]]])
  wylaczone=['studio-os']
  await x.restart()
  assert.deepEqual([await kody(),(await x.s.post('urzadzenie',{wersja:1,paruj:'1234567890'})).s],[[503,503,503,false],503])
  assert.deepEqual(await wizyty(),[[z,true]],'karnet i termin z dziennika zostają')
  assert.ok((await x.s.ok('studio',{},await x.sesja('wiola'))).zajecia.some(w=>w.id===z),'zwykłe studio One działa dalej')
  wylaczone=[]
  await x.restart()
  assert.deepEqual([await kody(),await wizyty()],[[200,200,200,true],[[z,true]]])
})
