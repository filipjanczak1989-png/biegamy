// RC XXXIX: starsza kopia bazy nie może zabrać potwierdzonych treningów i wiadomości. Świadek leży poza katalogiem danych.
import test from 'node:test'
import assert from 'node:assert/strict'
import {cpSync,existsSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {swiat,utc,znajomosc} from './convergence/swiat-fit.mjs'
import {katalogProby} from './convergence/katalog-proby.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
import {PAMIEC_WPISOW} from './swiadek-wpisow.mjs'
const DOBA=86400000,klucz=n=>String(n).padStart(32,'0')
async function scena(t){
  const k=katalogProby('wpisy-'),dane=join(k,'dane'),obraz=join(k,'obraz'),gdzie=join(k,'swiadek-one');mkdirSync(dane)
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',wieslaw:false,katalogProby:dane}}),{s}=x,{ok}=s,kto=id=>id==='piotr'?x.wejdz(id,'trener'):x.wejdz(id)
  Object.assign(x,{ok,kto,dane,obraz,gdzie,plik:()=>join(gdzie,readdirSync(gdzie).find(n=>n.endsWith('-wpisy.sqlite'))),
    async bieg(id,dzien,metry){const a=await kto(id),{wersja}=await ok('porownaj',{},a);return ok('zapiszReczny',{utc:utc(dzien+'T07:00:00Z'),metry,czas:1500,wersja,potwierdzam:true},a)},
    async popraw(id,w,q){const a=await kto(id);return ok('koryguj',{wersja:(await ok('porownaj',{},a)).wersja,id:w.id,dostawca:w.dostawca,...q},a)},
    async metry(id){return (await ok('porownaj',{},await kto(id))).wpisy.map(w=>w.metry).sort((a,b)=>a-b)},
    async kopia(){await s.stop();cpSync(dane,obraz,{recursive:true});x.g=await s.start(x.zasiej)},
    async cofnij(czym=()=>{}){await s.stop();rmSync(dane,{recursive:true});cpSync(obraz,dane,{recursive:true});await czym();x.g=await s.start(x.zasiej)},
    baza(f){const db=new DatabaseSync(join(dane,'klub.sqlite'));try{return f(db)}finally{db.close()}},
    u(f){const db=new DatabaseSync(x.plik());try{return f(db)}finally{db.close()}}})
  return x
}

test('po cofnięciu bazy dziennik jest taki, jaki potwierdził serwer: nowe biegi, poprawki, wycofanie, inne aktywności i wiadomości. Bez świadka ta sama kopia je gubi',async t=>{
  const x=await scena(t),{ok}=x
  await x.bieg('ania','2026-12-20',5000)
  await znajomosc(x,await x.kto('ania'),await x.kto('ela'))
  await ok('napisz',{do:'ela',klucz:klucz(1),tekst:'Przed kopią'},await x.kto('ania'))
  await x.kopia()
  await x.bieg('ania','2026-12-21',6000);await x.bieg('ania','2026-12-22',7000);await x.bieg('ela','2026-12-22',8000)
  const wpisy=(await ok('porownaj',{},await x.kto('ania'))).wpisy,w=m=>wpisy.find(q=>q.metry===m)
  await x.popraw('ania',w(5000),{operacja:'dystans',metry:5500})
  await x.popraw('ania',w(6000),{operacja:'dystans',metry:6100});await x.popraw('ania',w(6000),{operacja:'dystans',metry:6200})
  await x.popraw('ania',w(7000),{operacja:'wycofaj'})
  await ok('zapiszAktywnosc',{id:klucz(7),wersja:0,rodzaj:'Rower',dzien:'2026-12-22',minuty:75,metry:31200},await x.kto('ania'))
  await ok('napisz',{do:'ania',klucz:klucz(2),tekst:'Po kopii'},await x.kto('ela'))
  await ok('napisz',{do:'ela',klucz:klucz(3),tekst:'Tego nie chcę'},await x.kto('ania'))
  await ok('wiadomosc',{cel:'ania',klucz:klucz(4),tekst:'Dobra robota'},await x.kto('piotr'))
  const nr=(await ok('rozmowa',{z:'ela'},await x.kto('ania'))).wiadomosci?.find(q=>q.tekst==='Przed kopią')?.nr
  await ok('wycofajWiadomosc',{z:'ela',nr},await x.kto('ania'))
  const stan=async()=>{const a=await x.kto('ania');return {ania:await x.metry('ania'),ela:await x.metry('ela'),ile:(await ok('treningi',{},a)).ile,sport:(await x.sport(a)).biegi.map(b=>b.metry).sort(),
    rozmowa:x.baza(db=>db.prepare('SELECT autor,tekst,stan FROM wiadomosci_zawodnikow ORDER BY klucz').all().map(r=>({...r}))),trener:JSON.stringify(await ok('skrzynka',{},a)).includes('Dobra robota')}}
  const przed=await stan()
  assert.deepEqual([przed.ania,przed.trener],[[5500,6200],true]);assert.equal(przed.rozmowa[0].stan,'wycofana')
  await x.cofnij()
  assert.deepEqual(await stan(),przed)
  await x.cofnij()
  assert.deepEqual(await stan(),przed,'drugi powrót tej samej kopii niczego nie podwaja')
  await x.bieg('ania','2026-12-23',9000)
  assert.deepEqual(await x.metry('ania'),[5500,6200,9000],'dalsza praca bez przeszkód')
  await x.cofnij(()=>rmSync(x.plik()))
  assert.deepEqual(await x.metry('ania'),[5000],'kontrola: bez świadka brakuje wszystkiego, co było po kopii')
})

test('świadek nie wskrzesza: usunięte konto, konto usunięte w wydaniu bez świadka i wiersz skasowany w bazie nie wracają',async t=>{
  const x=await scena(t)
  await x.kopia()
  await x.bieg('ania','2026-12-21',6000);await x.bieg('ela','2026-12-21',7000)
  assert.equal(x.u(w=>w.prepare("SELECT count(*) n FROM wpisy WHERE kto='ania'").get().n),1)
  await x.s.stop()
  // Dawne wydanie: usuwa konto z baz, a świadka nie zna.
  const schowany=readFileSync(x.plik());x.g=await x.s.start(x.zasiej)
  x.g.usunKonto(SYSTEM,{konto:'ania',powod:'decyzja-operatora'})
  await x.ok('porownaj',{},await x.kto('ela'))
  assert.equal(x.u(w=>w.prepare("SELECT count(*) n FROM wpisy WHERE kto='ania' OR drugi='ania'").get().n),0,'usunięcie konta czyści świadka')
  assert.ok(!readFileSync(x.plik()).includes('"ania"'),'także z wolnych stron pliku')
  await x.s.stop();writeFileSync(x.plik(),schowany);x.g=await x.s.start(x.zasiej)
  assert.equal(x.baza(db=>db.prepare("SELECT count(*) n FROM przyjete_importy WHERE konto='ania'").get().n),0)
  assert.equal(x.u(w=>w.prepare("SELECT count(*) n FROM wpisy WHERE kto='ania'").get().n),0)
  assert.deepEqual(await x.metry('ela'),[7000],'pozostałych osób to nie dotyczy')
})

test('wspólna wersja o innej treści: obowiązuje baza. Praca wydania bez świadka dopisuje się do niego przy następnym starcie',async t=>{
  const x=await scena(t)
  await x.bieg('ania','2026-12-20',5000);await x.kopia()
  const [w]=(await x.ok('porownaj',{},await x.kto('ania'))).wpisy
  await x.popraw('ania',w,{operacja:'dystans',metry:5500});await x.popraw('ania',w,{operacja:'dystans',metry:5600})
  // Na starszej kopii popracowało wydanie, które świadka nie zna, i zapisało inną poprawkę oraz nowy bieg.
  const obok=x.plik(),schowany=()=>readFileSync(obok);await x.s.stop();const po=schowany()
  await x.s.start(x.zasiej);await x.cofnij(()=>rmSync(obok))
  await x.popraw('ania',w,{operacja:'dystans',metry:4900});await x.bieg('ania','2026-12-22',7000)
  await x.s.stop();writeFileSync(obok,po);x.g=await x.s.start(x.zasiej)
  assert.deepEqual(await x.metry('ania'),[4900,7000],'żadna wersja świadka nie wchodzi na inną historię')
  await x.kopia();await x.s.stop()
  assert.ok(x.u(q=>q.prepare('SELECT wiersz FROM wpisy').all().some(w=>/7000/.test(w.wiersz))),'bieg zapisany bez świadka jest już u niego')
  x.g=await x.s.start(x.zasiej)
})

test('zepsuty świadek nie zatrzymuje One, a baza nie dostaje żadnej nowej tabeli ani wyzwalacza',async t=>{
  const x=await scena(t),budowa=()=>x.baza(db=>db.prepare("SELECT type,name FROM sqlite_master WHERE name LIKE '%swiadek%' OR name LIKE '%wpisy%' ORDER BY name").all().map(r=>r.name)),przed=budowa()
  await x.bieg('ania','2026-12-21',6000)
  assert.deepEqual(budowa(),przed)
  assert.ok(!przed.some(n=>/swiadek|wpisy_stan/.test(n)))
  await x.s.stop();writeFileSync(x.plik(),'to nie jest baza '.repeat(400));x.g=await x.s.start(x.zasiej)
  assert.deepEqual(await x.metry('ania'),[6000])
  await x.bieg('ania','2026-12-22',7000)
  assert.deepEqual(await x.metry('ania'),[6000,7000])
})

test('świadek pamięta 90 dni, a wycofana transakcja nic po sobie nie zostawia',async t=>{
  const x=await scena(t),ile=()=>x.u(w=>w.prepare('SELECT count(*) n FROM wpisy').get().n)
  await x.bieg('ania','2026-12-21',6000)
  assert.equal(ile(),1)
  // Ten sam klucz z inną treścią: baza odmawia i świadek nie zna tej próby.
  const a=await x.kto('ania'),{wersja}=await x.ok('porownaj',{},a)
  assert.equal(await x.st('zapiszReczny',{utc:utc('2026-12-21T07:05:00Z'),metry:6050,czas:1500,wersja,potwierdzam:true},a),409)
  assert.equal(ile(),1)
  await x.s.stop();x.czas(Date.now()+(PAMIEC_WPISOW+1)*DOBA);x.g=await x.s.start(x.zasiej)
  assert.equal(ile(),0)
  assert.deepEqual(await x.metry('ania'),[6000],'w bazie zostaje')
  assert.ok(existsSync(x.plik()))
})
