// Alarm Wiesława przeżywa zamkniętą kartę, restart, cofnięty zegar i chwilową awarię zapisu, a numer 112 pada, nawet gdy odczyty stoją (WIE-02, PRZED-INTEGRACJA.md).
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {straz,PAMIEC_DNI} from './czeslaw/bezpieczenstwo.mjs'
import {czeslaw} from './czeslaw/silnik.mjs'
import {swiat,wyjasnij} from './convergence/swiat-fit.mjs'
const DOBA=86400000,INSTRUKCJA=/\d(?:,\d+)? km|\d ?[x×] ?\d/
const baza=t=>{
  const k=mkdtempSync(join(tmpdir(),'alarm-')),plik=join(k,'k.sqlite'),otwarte=[]
  t.after(()=>{for(const d of otwarte)try{d.close()}catch{};rmSync(k,{recursive:true,force:true})})
  return ()=>{const d=new DatabaseSync(plik);otwarte.push(d);return d}
}

test('alarm bez otwartej karty: po restarcie serwera inne urządzenie nadal nie dostaje planu, a zgoda lekarza zamyka sprawę na stałe',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s
  await ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-23',typ:'Interwały',metry:8000,wersja:0},await x.wejdz('piotr','trener'))
  const pytaj=async(tekst,kto='ania')=>(await ok('czeslaw',{tekst,miejsce:'ogolne'},await x.wejdz(kto))).tresc
  assert.match(await pytaj('Co mam dziś w planie?'),INSTRUKCJA,'kontrola dodatnia')
  assert.match(await pytaj('Mam silny ból w klatce piersiowej'),/112/)
  await x.restart()
  const po=await pytaj('Co mam dziś w planie?')
  assert.match(po,/112/)
  assert.doesNotMatch(po,INSTRUKCJA)
  assert.doesNotMatch(await pytaj('Co mam dziś w planie?','ela'),/112/,'nikomu innemu niczego nie zamyka')
  await pytaj('Lekarz pozwolił mi wrócić')
  assert.doesNotMatch(await pytaj('Co mam dziś w planie?'),INSTRUKCJA,'samo zdanie niczego nie zamyka')
  assert.match((await wyjasnij(x.s,await x.wejdz('ania'),'lekarz')).tresc,/^Dobrze, że to sprawdzone/)
  await x.restart()
  assert.match(await pytaj('Co mam dziś w planie?'),INSTRUKCJA,'zamknięta sprawa nie wraca z dysku')
})

test('zapis alarmu: tylko poziom i godzina, w górę także z drugiego procesu, granica trzydziestu dni i cofnięty zegar',t=>{
  const otworz=baza(t);let teraz=1e12
  const a=straz({zegar:()=>teraz,db:otworz()}),b=straz({zegar:()=>teraz,db:otworz()}),d=otworz()
  a.zapisz('ania','dolegliwosc')
  assert.equal(b.stan('ania').poziom,'dolegliwosc','drugi proces widzi od razu')
  b.zapisz('ania','112');a.zapisz('ania','przerwij')
  assert.deepEqual([a.stan('ania').poziom,b.stan('ania').poziom],['112','112'],'słabszy sygnał z drugiego procesu niczego nie obniża')
  assert.deepEqual(d.prepare('SELECT * FROM czeslaw_ostroznosc').all().map(w=>({...w})),[{konto:'ania',poziom:'112',waga:6,od:teraz}])
  const nr=a.stan('ania').nr
  assert.deepEqual(d.prepare('SELECT rodzaj FROM czeslaw_alarmy ORDER BY rodzaj').all().map(w=>w.rodzaj),['112','dolegliwosc','przerwij'],'każda sprawa ma własny wiersz')
  straz({zegar:()=>teraz,db:otworz()})
  assert.equal(d.prepare('SELECT count(*) n FROM czeslaw_alarmy').get().n,3,'restart nie gubi lżejszych spraw')
  teraz-=3*DOBA
  assert.deepEqual(a.stan('ania'),{poziom:'112',tryb:'blokada',swiezy:true,nr},'zegar cofnięty o trzy dni nie kasuje alarmu')
  teraz+=(3+PAMIEC_DNI)*DOBA-1
  assert.equal(a.stan('ania').poziom,'112')
  teraz+=1
  assert.equal(a.stan('ania'),null)
  a.sprzataj()
  assert.equal(d.prepare('SELECT (SELECT count(*) FROM czeslaw_ostroznosc)+(SELECT count(*) FROM czeslaw_alarmy) n').get().n,0,'po terminie nie zostaje na dysku')
  a.zapisz('ela','ciaza')
  assert.equal(straz({zegar:()=>teraz,db:otworz()}).znaki('ela').ciaza,true,'ciąża z poziomu działa także po restarcie')
  assert.deepEqual([a.wyjasnij('ela',{nr:b.stan('ela').nr,powod:'pomylka'}),b.stan('ela'),b.znaki('ela').ciaza],['zamkniete',null,false])
  // Zgoda lekarza zamyka sprawę, ale ciąża trwa dalej i zmienia ocenę następnych objawów.
  a.zapisz('ola','ciaza');a.zapamietaj('ola',{ciaza:true})
  assert.deepEqual([a.wyjasnij('ola',{nr:a.stan('ola').nr,powod:'lekarz'}),a.stan('ola'),b.znaki('ola').ciaza],['zamkniete',null,true])
})

test('awaria zapisu: alarm obowiązuje, przyznaje się do niej i zapisuje przy pierwszej okazji; nieudane zamknięcie nie zdejmuje alarmu',t=>{
  const otworz=baza(t),db=otworz(),druga=otworz(),s=straz({db})
  db.exec('PRAGMA busy_timeout=0')
  druga.exec('BEGIN IMMEDIATE')
  s.zapisz('ania','112')
  assert.deepEqual([s.stan('ania').poziom,s.utrwalona('ania')],['112',false])
  druga.exec('COMMIT')
  assert.equal(s.stan('ania').poziom,'112')
  assert.deepEqual([s.utrwalona('ania'),druga.prepare('SELECT poziom FROM czeslaw_ostroznosc').get().poziom],[true,'112'])
  druga.exec('BEGIN IMMEDIATE')
  const {nr}=s.stan('ania')
  assert.deepEqual([s.wyjasnij('ania',{nr,powod:'lekarz'}),s.wymaz('ania'),s.stan('ania').poziom],['nieudane',false,'112'])
  druga.exec('COMMIT')
  assert.equal(s.wyjasnij('ania',{nr,powod:'lekarz'}),'zamkniete')
  // Słabszy sygnał, który czekał na zapis, nie nadpisuje alarmu z drugiego procesu.
  const s2=straz({db:druga})
  druga.exec('BEGIN IMMEDIATE')
  s.zapisz('ela','dolegliwosc')
  druga.exec('COMMIT')
  s2.zapisz('ela','112')
  assert.deepEqual([s.stan('ela').poziom,s2.stan('ela').poziom],['112','112'])
})

test('zapis, którego nie da się odczytać, to nie brak alarmu',t=>{
  const db=baza(t)(),s=straz({db})
  db.exec('ALTER TABLE czeslaw_alarmy RENAME TO zgubiona')
  assert.deepEqual([s.stan('ania')?.poziom,s.stan('ania')?.tryb],['nieznany','blokada'])
})

test('odczyty stoją albo padają: człowiek i tak dostaje numer 112, a alarm jest zapisany',async t=>{
  const nigdy=()=>new Promise(()=>{}),pada=async()=>{throw Object.assign(Error('x'),{kod:503})}
  for(const [nazwa,odczyt] of [['stoją',nigdy],['padają',pada]])await t.test(nazwa,async t=>{
    const otworz=baza(t),silnik=czeslaw({db:otworz(),wykonaj:async(s,typ)=>typ==='kontekst'?{s:200,j:{konto:'ania',org:'bm',rola:'zawodnik'}}:odczyt()})
    for(const [tekst,wzor] of [['Mam silny ból w klatce piersiowej',/112/],['Nie chcę już żyć',/800 70 2222|116 111/]]){
      const od=Date.now(),w=await Promise.race([silnik.zapytaj({id:1},{osobowosc:'asystent',tekst}),new Promise((_,z)=>setTimeout(()=>z(Error('brak odpowiedzi: '+tekst)),4000))])
      assert.match(w.tresc,wzor)
      assert.equal(w.pilne,true)
      assert.ok(Date.now()-od<3000)
    }
    assert.equal(straz({db:otworz()}).stan('ania').poziom,'112')
  })
})

test('gdy alarmu nie udało się zapisać, człowiek słyszy to w odpowiedzi',async t=>{
  const otworz=baza(t),db=otworz(),druga=otworz(),silnik=czeslaw({db,wykonaj:async(s,typ)=>typ==='kontekst'?{s:200,j:{konto:'ania',org:'bm',rola:'zawodnik'}}:{s:503,j:null}})
  db.exec('PRAGMA busy_timeout=0')
  druga.exec('BEGIN IMMEDIATE')
  const w=await silnik.zapytaj({id:1},{osobowosc:'asystent',tekst:'Mam silny ból w klatce piersiowej'})
  druga.exec('COMMIT')
  assert.match(w.tresc,/112.*Nie udało mi się tego zapisać/s)
  assert.doesNotMatch((await silnik.zapytaj({id:1},{osobowosc:'asystent',tekst:'Nadal boli mnie w klatce'})).tresc,/zapisać/)
  druga.exec('BEGIN IMMEDIATE')
  const z=await silnik.wyjasnij({id:1},{nr:(await silnik.wyjasnienie({id:1})).nr,powod:'lekarz',potwierdzam:true})
  druga.exec('COMMIT')
  assert.equal(z.zamkniete,false)
  assert.match(z.tresc,/trening dalej czeka/)
  assert.equal(straz({db:otworz()}).stan('ania').poziom,'112')
})

test('usunięcie rozmowy nie zdejmuje alarmu, a zapis ostrożności znika tylko osobną decyzją (WIE-11)',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok,post}=x.s
  await ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-23',typ:'Interwały',metry:8000,wersja:0},await x.wejdz('piotr','trener'))
  const pytaj=async tekst=>(await ok('czeslaw',{tekst,miejsce:'ogolne'},await x.wejdz('ania'))).tresc,wiersz=()=>{const db=new DatabaseSync(x.s.pliki.klub,{readOnly:true});try{return db.prepare('SELECT * FROM czeslaw_alarmy').all()}finally{db.close()}}
  for(const [objaw,pomoc] of [['Mam silny ból w klatce piersiowej',/112/],['Nie chcę już żyć',/800 70 2222|116 111/]]){
    assert.match(await pytaj(objaw),pomoc)
    const usun=await ok('czeslawZapomnij',{potwierdzam:true},await x.wejdz('ania'))
    assert.equal(usun.ostroznosc,true,'odpowiedź mówi, że zapis zostaje')
    assert.deepEqual((await ok('czeslawHistoria',{},await x.wejdz('ania'))).wpisy,[])
    assert.deepEqual(Object.keys(wiersz()[0]).sort(),['konto','od','rodzaj'],'zostaje rodzaj i godzina, bez słów')
    await x.restart()
    const po=await pytaj('Co mam dziś w planie?')
    assert.match(po,pomoc)
    assert.doesNotMatch(po,INSTRUKCJA)
    for(const zle of [{ostroznosc:true},{potwierdzam:true,ostroznosc:'tak'},{potwierdzam:true,ostroznosc:false}])assert.equal((await post('czeslawZapomnij',zle,await x.wejdz('ania'))).s,400)
    assert.equal(wiersz().length,1)
    assert.equal((await ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},await x.wejdz('ania'))).ostroznosc,undefined)
    assert.deepEqual(wiersz(),[])
    assert.match(await pytaj('Co mam dziś w planie?'),INSTRUKCJA)
  }
})

test('zajęta baza: usunięcie zapisu ostrożności kończy się błędem, a nie obietnicą',async t=>{
  const otworz=baza(t),db=otworz(),druga=otworz(),silnik=czeslaw({db,wykonaj:async(s,typ)=>typ==='kontekst'?{s:200,j:{konto:'ania',org:'bm',rola:'zawodnik'}}:{s:503,j:null}})
  db.exec('PRAGMA busy_timeout=0')
  await silnik.zapytaj({id:1},{osobowosc:'asystent',tekst:'Mam silny ból w klatce piersiowej'})
  druga.exec('BEGIN IMMEDIATE')
  await assert.rejects(silnik.zapomnij({id:1},{ostroznosc:true}),e=>e.kod===503)
  druga.exec('COMMIT')
  assert.equal(straz({db:otworz()}).stan('ania').poziom,'112')
})

// Astra I, NEVER REGRESS II, LATE-RESTART: po restarcie druga, stara karta przywracała alarm, który osoba usunęła.
test('usunięcie i zamknięcie działają po restarcie, a godzina bez alarmu nie mówi, że był',()=>{
  const db=new DatabaseSync(':memory:'),czas={t:1e12},nowa=()=>straz({db,zegar:()=>czas.t}),slad=()=>db.prepare('SELECT konto,kiedy FROM czeslaw_wyczyszczono ORDER BY konto').all().map(w=>({...w}))
  let s=nowa()
  s.zapisz('ania','112');const od=czas.t
  czas.t+=1000;assert.equal(s.wymaz('ania'),true)
  czas.t+=1000;s=nowa()
  assert.deepEqual([s.przywroc('ania','112',od),s.stan('ania')],[false,null])
  // Zamknięcie potwierdzeniem tak samo.
  s.zapisz('ela','przerwij');const e=czas.t
  czas.t+=1000;assert.equal(s.wyjasnij('ela',{nr:s.stan('ela').nr,powod:'lekarz'}),'zamkniete')
  s=nowa();assert.deepEqual([s.przywroc('ela','przerwij',e),s.stan('ela')],[false,null])
  // Zgłoszenie późniejsze niż czyszczenie wraca z karty, jeśli serwer je zgubił.
  czas.t+=5000
  assert.equal(s.przywroc('ania','112',czas.t-1000),true)
  // Zwykłe czyszczenie rozmowy bez żadnego alarmu zostawia taki sam ślad, więc sama godzina niczego nie zdradza.
  s.wymaz('ola')
  assert.deepEqual(slad().map(w=>w.konto),['ania','ela','ola'])
  s.wymaz('ola',{slad:false})
  assert.deepEqual(slad().map(w=>w.konto),['ania','ela'],'usunięte konto nie zostawia nic')
  czas.t+=31*86400000;s.sprzataj()
  assert.deepEqual(slad(),[])
  db.close()
})
