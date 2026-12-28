import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {ACT_MAP} from '../supabase/functions/_shared/typ-aktywnosci.mjs'
import {isRunType} from '../supabase/functions/_shared/reguly-treningow.mjs'
import {AKTYWNOSCI,BIEGI,zZegarka} from './rodzaje.mjs'
import {treningiProbne,intervalsProbny} from './convergence/intervals-probny.mjs'
import {UJAWNIENIE} from './convergence/intervals.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'
import {typBiegu} from './heritage/typ.mjs'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {randomBytes} from 'node:crypto'

const BETA={srodowisko:{beta:'Zamknięta Beta'}},DZIS='2026-12-23'
const nr=n=>String(n).padStart(32,'0')
const rower=(o={})=>({id:nr(1),wersja:0,rodzaj:'Rower',dzien:DZIS,minuty:75,metry:31200,...o})
const sila=(o={})=>({id:nr(2),wersja:0,rodzaj:'Trening siłowy',dzien:'2026-12-22',minuty:40,metry:null,...o})

test('rower, siła i pozostałe mają własne miejsce i nie wchodzą do kilometrów biegowych, odznak ani wykonania planu',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s,ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  await ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:5000,czas:1500,wersja:0,potwierdzam:true},ania)
  const stan=async()=>JSON.stringify([await ok('porownaj',{},ania),await ok('wlasne',{tydzien:true},ania),await x.sport(ania),await ok('raportBiegu',{cel:'ania'},piotr),(await ok('historiaSerii',{},ania)).realizacja])
  const przed=await stan()
  await ok('zapiszAktywnosc',rower(),ania)
  await ok('zapiszAktywnosc',sila(),ania)
  await ok('zapiszAktywnosc',{id:nr(3),wersja:0,rodzaj:'Pływanie',dzien:DZIS,minuty:30,metry:1000},ania)
  assert.equal(await stan(),przed)
  const r=await ok('treningi',{},ania)
  assert.deepEqual(r.wpisy.map(w=>[w.grupa,w.rodzaj,w.metry,w.czas]).sort(),[['bieg',null,5000,1500],['inne','Pływanie',1000,1800],['rower','Rower',31200,4500],['sila','Trening siłowy',null,2400]])
  assert.deepEqual(r.tydzien,{od:'2026-12-21',bezRodzaju:1,grupy:{bieg:{ile:1,czas:1500,metry:5000},rower:{ile:1,czas:4500,metry:31200},sila:{ile:1,czas:2400},inne:{ile:1,czas:1800}}})
  assert.doesNotMatch(JSON.stringify(r),/ctl|atl|tsb|forma|obciazenie/i)
})

test('odczucia, odpowiedź trenera, korekta i wycofanie działają pod siłą tak samo jak pod biegiem',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s,ania=await x.wejdz('ania')
  assert.deepEqual([(await ok('zapiszAktywnosc',sila(),ania)).nowy,(await ok('zapiszAktywnosc',sila(),ania)).nowy],[true,false],'drugie kliknięcie to ten sam trening')
  assert.equal(await x.st('zapiszAktywnosc',sila({minuty:50}),ania),409)
  await ok('zapiszAktywnosc',sila({wersja:1,minuty:45}),ania)
  const w={dostawca:'aktywnosc',id:nr(2)}
  await ok('ocenaTreningu',{...w,feel:'great',comment:'Martwy ciąg',wersja:0,dlaTrenera:true},ania)
  let piotr=await x.wejdz('piotr','trener')
  const {wpisy:[u],czekaja}=await ok('treningi',{cel:'ania'},piotr)
  assert.deepEqual([u.czas,u.ocena.comment,czekaja.length],[2700,'Martwy ciąg',1])
  await ok('odpowiedzTreningu',{cel:'ania',...w,znacznik:u.znacznik,tekst:'Brawo'},piotr)
  assert.equal((await ok('powiadomienia',{},ania)).podTreningami,1)
  await ok('wycofajAktywnosc',{id:nr(2),wersja:2,aktywna:false},ania)
  assert.deepEqual((await ok('treningi',{cel:'ania'},piotr)).wpisy,[])
  const po=await ok('treningi',{},ania)
  assert.deepEqual([po.ile,po.wycofaneAktywnosci,po.wycofane.map(n=>n.comment)],[0,[{id:nr(2),dzien:'2026-12-22',rodzaj:'Trening siłowy',rewizja:3}],['Martwy ciąg']])
  await ok('wycofajAktywnosc',{id:nr(2),wersja:3,aktywna:true},ania)
  await x.restart()
  assert.equal((await ok('treningi',{},await x.wejdz('ania'))).wpisy[0].odpowiedzi[0].tekst,'Brawo')
  // Nowy trener nie dostaje treningów z poprzedniego okresu zgody.
  x.g.rozlaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'piotr',powod:'zmiana'})
  x.g.polaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'tola'})
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'tola',zakresy:['plan','treningi'],tekst:'proba-zgody'})
  assert.deepEqual((await ok('treningi',{cel:'ania'},await x.wejdz('tola','trener'))).wpisy,[])
})

test('cudze, zmyślone i niemożliwe aktywności dostają odmowę',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s,ania=await x.wejdz('ania'),ela=await x.wejdz('ela'),piotr=await x.wejdz('piotr','trener')
  await ok('zapiszAktywnosc',rower(),ania)
  for(const [q,kto,kod] of [[rower({id:nr(9)}),piotr,403],[rower({wersja:1,minuty:10}),ela,409],[rower({id:'x'}),ania,400],[rower({id:nr(9),rodzaj:'Spokojny bieg'}),ania,400],[rower({id:nr(9),rodzaj:'constructor'}),ania,400],
    [rower({id:nr(9),dzien:'2026-12-24'}),ania,400],[rower({id:nr(9),dzien:'2026-02-30'}),ania,400],[rower({id:nr(9),minuty:0}),ania,400],[rower({id:nr(9),minuty:2.5}),ania,400],[rower({id:nr(9),metry:-1}),ania,400],
    [sila({metry:100}),ania,400],[{...rower({id:nr(9)}),odbiorca:'x'},ania,400]])assert.equal(await x.st('zapiszAktywnosc',q,kto),kod,JSON.stringify(q))
  assert.equal(await x.st('wycofajAktywnosc',{id:nr(1),wersja:1,aktywna:false},ela),404)
  assert.equal(await x.st('przyjmijZZegarka',{id:nr(5),zegarek:'i1'},ania),404)
  assert.equal((await ok('treningi',{},ela)).ile,0)
})

test('rodzaj biegu podaje zawodnik, a bez niego bieg jest nieoznaczony, a nie spokojny',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s,ania=await x.wejdz('ania')
  await ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:5000,czas:1500,wersja:0,potwierdzam:true},ania)
  const [w]=(await ok('treningi',{},ania)).wpisy,q={dostawca:w.dostawca,id:w.id,rodzaj:'Interwały',wersja:0},przed=await ok('porownaj',{},ania)
  assert.equal(w.rodzaj,null)
  assert.deepEqual([await ok('rodzajBiegu',q,ania),await ok('rodzajBiegu',q,ania)],[{nowy:true},{nowy:false}])
  assert.equal(await x.st('rodzajBiegu',{...q,rodzaj:'Tempo'},ania),409)
  assert.equal(await x.st('rodzajBiegu',{...q,rodzaj:'Rower',wersja:1},ania),400)
  assert.equal(await x.st('rodzajBiegu',q,await x.wejdz('ela')),404)
  assert.equal(await x.st('rodzajBiegu',{...q,wersja:1},await x.wejdz('piotr','trener')),403)
  assert.deepEqual((await ok('treningi',{cel:'ania'},await x.wejdz('piotr','trener'))).wpisy[0].rodzaj,'Interwały')
  assert.deepEqual(await ok('porownaj',{},ania),przed,'wpis i jego historia w dzienniku biegów bez zmian')
})

test('słowniki zgadzają się ze starą aplikacją: każdy rodzaj z zegarka ma swoje miejsce, a biegi są biegami',()=>{
  for(const n of [...Object.values(ACT_MAP),'Zastępczy'])assert.ok(Object.hasOwn(AKTYWNOSCI,zZegarka(n)??''),n)
  assert.equal(zZegarka('Bieg bez czasu'),null)
  for(const r of BIEGI)assert.ok(isRunType(typBiegu({typTreningu:r})),r)
  for(const r of Object.keys(AKTYWNOSCI))assert.ok(!isRunType(r),r)
})

test('trening niebiegowy z zegarka trafia do dziennika tylko z decyzji zawodnika i tylko raz, a import zostaje nietknięty',async t=>{
  const icu=intervalsProbny()
  await icu.start()
  t.after(()=>icu.zamknij())
  treningiProbne(icu,'i7')
  const s=srodowisko(t,{docelowy:true,beta:'Zamknięta Beta',zegarek:{ustawienia:{klient:icu.klient,sekret:icu.sekret,powrot:'http://127.0.0.1:1/zegarek',klucz:randomBytes(32),adresy:icu.adresy()},zegar:()=>Date.now()}})
  await s.start()
  const zeton=await s.zarejestruj('ola','Ola')
  await s.toz(zeton,{typ:'zaloz',id:'studio',nazwa:'Studio',rodzaj:'studio',klucz:'o'})
  await s.cmd(zeton,'studio','wlasciciel',{typ:'zapros',konto:'ola',rola:'zawodnik',klucz:'z'})
  await s.toz(zeton,{typ:'odpowiedz',org:'studio',rola:'zawodnik',tak:true,klucz:'t'})
  const {sesja:ola}=await s.toz(zeton,{typ:'wejdz',org:'studio',rola:'zawodnik'}),{ok}=s
  const {adres}=await ok('zegarek',{typ:'polacz',ujawnienie:UJAWNIENIE.wersja},ola)
  await ok('zegarek',{typ:'powrot',kod:icu.wydaj('i7'),stan:new URL(adres).searchParams.get('state')},ola)
  await s.zegarek().gotowe()
  const baza=()=>{const db=new DatabaseSync(s.pliki.klub,{readOnly:true});try{return JSON.stringify([db.prepare('SELECT * FROM intervals_aktywnosci').all(),db.prepare('SELECT * FROM przyjete_importy').all()])}finally{db.close()}}
  const przed=baza(),{propozycje}=await ok('treningi',{},ola)
  assert.deepEqual(propozycje.map(w=>w.rodzaj),['Rower','Trening siłowy'])
  const q={id:nr(7),zegarek:propozycje[0].id}
  assert.deepEqual([(await ok('przyjmijZZegarka',q,ola)).nowy,(await ok('przyjmijZZegarka',{...q,id:nr(8)},ola)).nowy],[true,false])
  const r=await ok('treningi',{},ola),w=r.wpisy.find(w=>w.grupa==='rower')
  assert.deepEqual([r.propozycje.map(w=>w.rodzaj),w.metry,w.czas,w.zegarek],[['Trening siłowy'],31200,propozycje[0].czas,true])
  assert.equal(baza(),przed)
})

test('Bieg ręczny zachowuje rodzaj po utracie odpowiedzi i późniejszej korekcie',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s,a=await x.wejdz('ania')
  const q={utc:utc('2026-12-22T07:00:00Z'),metry:6200,czas:2040,wersja:0,potwierdzam:true,rodzaj:'Spokojny'}
  const wpisy=async()=>(await ok('treningi',{},a)).wpisy.map(w=>w.rodzaj)
  const {id}=await ok('zapiszReczny',q,a)
  assert.deepEqual(await wpisy(),['Spokojny'])
  await ok('rodzajBiegu',{dostawca:'reczny',id,rodzaj:'Tempo',wersja:1},a)
  assert.equal((await ok('zapiszReczny',q,a)).powtorzenie,true)
  assert.deepEqual(await wpisy(),['Tempo'])
})

test('PA2 • ponowienie zapisu po 310 s przez drugą kartę, osobna historia tego samego biegu u innej osoby',async t=>{
  const x=await swiat(t,BETA),{ok,post}=x.s
  const [a,b,trener]=await Promise.all([x.wejdz('ania'),x.wejdz('ela'),x.wejdz('piotr','trener')])
  const q={utc:utc('2026-12-22T07:00:00Z'),metry:7310,czas:2580,wersja:0,potwierdzam:true,rodzaj:'Spokojny'}
  const wpisy=async s=>(await ok('treningi',{},s)).wpisy.filter(w=>w.metry===q.metry)
  assert.equal((await post('zapiszReczny',q,trener)).s,403)
  const druga=await x.wejdz('ania')
  const wyniki=await Promise.all([a,druga].map(s=>ok('zapiszReczny',q,s)))
  assert.deepEqual(wyniki.map(r=>r.powtorzenie).sort(),[false,true])
  assert.equal(wyniki[0].id,wyniki[1].id)
  assert.equal((await wpisy(b)).length,0)
  t.mock.timers.tick(310000)
  assert.equal((await ok('zapiszReczny',q,druga)).powtorzenie,true)
  assert.equal((await ok('zapiszReczny',{...q,rodzaj:'Tempo'},b)).powtorzenie,false)
  assert.deepEqual((await wpisy(a)).map(w=>w.rodzaj),['Spokojny'])
  assert.deepEqual((await wpisy(b)).map(w=>w.rodzaj),['Tempo'])
})
