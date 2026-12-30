// Alarm Wiesława przeżywa zamkniętą kartę, restart, cofnięty zegar i chwilową awarię zapisu, a numer 112 pada, nawet gdy odczyty stoją (WIE-02, PRZED-INTEGRACJA.md).
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {straz,PAMIEC_DNI} from './czeslaw/bezpieczenstwo.mjs'
import {czeslaw} from './czeslaw/silnik.mjs'
import {swiat} from './convergence/swiat-fit.mjs'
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
  teraz-=3*DOBA
  assert.deepEqual(a.stan('ania'),{poziom:'112',tryb:'blokada',swiezy:true},'zegar cofnięty o trzy dni nie kasuje alarmu')
  teraz+=(3+PAMIEC_DNI)*DOBA-1
  assert.equal(a.stan('ania').poziom,'112')
  teraz+=1
  assert.equal(a.stan('ania'),null)
  a.sprzataj()
  assert.equal(d.prepare('SELECT count(*) n FROM czeslaw_ostroznosc').get().n,0,'po terminie nie zostaje na dysku')
  a.zapisz('ela','ciaza')
  assert.equal(straz({zegar:()=>teraz,db:otworz()}).znaki('ela').ciaza,true,'ciąża z poziomu działa także po restarcie')
  assert.deepEqual([a.zamknij('ela'),b.stan('ela')],[true,null])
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
  assert.deepEqual([s.zamknij('ania'),s.stan('ania').poziom],[false,'112'])
  druga.exec('COMMIT')
  assert.equal(s.zamknij('ania'),true)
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
  db.exec('ALTER TABLE czeslaw_ostroznosc RENAME TO zgubiona')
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
  const z=await silnik.zapytaj({id:1},{osobowosc:'asystent',tekst:'Lekarz pozwolił mi wrócić'})
  druga.exec('COMMIT')
  assert.match(z.tresc,/ostrożność na razie zostaje/)
  assert.equal(straz({db:otworz()}).stan('ania').poziom,'112')
})
