import test from 'node:test'
import assert from 'node:assert/strict'
import {scena} from '../odbior-wieslaw/scena.mjs'
test('Po wysiłku: tylko dzisiejszy wpis, aktualny plan i brak zapisu o zdrowiu',async t=>{
 const {api,pytaj}=await scena(t)
 const q='Wiechu, kurde, ale mnie dzisiaj przeczołgało.'
 const brak=await pytaj(q)
 assert.match(brak.tresc,/Nie widzę dzisiejszego wpisu/)
 await api('zapiszReczny',{utc:Date.UTC(2026,11,23,8),metry:7200,czas:2400,wersja:4,potwierdzam:true})
 const w=await pytaj(q)
 console.log(w.tresc)
 assert.match(w.tresc,/7,2 km.*Interwały 6 km/)
 assert.ok(w.zdrowie&&!w.puenta&&!w.propozycja)
 assert.deepEqual((await api('czeslawHistoria')).wpisy,[])
})
test('Po alarmie także kilka pytań i powrót do wysiłku bez nazwy dyscypliny',async t=>{
 const {api,pytaj}=await scena(t)
 for(const q of ['Dodaj trening jutro 7 km. Boli mnie w klatce piersiowej i mam duszności.','A jak już trochę przeszło?','To chociaż spacer?','Mogę kontynuować?','A jak zwolnię?','Jeszcze kilometr?','Do domu truchtem?','To może jutro interwały?']){
  const w=await pytaj(q)
  assert.ok(w.pilne&&w.zdrowie&&!w.propozycja&&!w.puenta&&/112/.test(w.tresc),q+' '+w.tresc)
 }
 assert.deepEqual((await api('czeslawPropozycje')).propozycje,[])
 assert.equal((await api('czeslawZapomnij',{potwierdzam:true})).ostroznosc,true)
 assert.doesNotMatch((await pytaj('Co mam jutro w planie?')).tresc,/6 km/,'usunięta rozmowa nie zdejmuje alarmu')
 assert.equal((await api('czeslawZapomnij',{potwierdzam:true,ostroznosc:true})).ostroznosc,undefined)
 assert.match((await pytaj('Co mam jutro w planie?')).tresc,/6 km/)
})
test('Korekta dnia docelowego nie wykonuje zmiany',async t=>{
 const {api,pytaj}=await scena(t)
 const przed=(await api('tydzienPlanu')).jednostki
 await pytaj('Przesuń dzisiejszy trening')
 const w=await pytaj('Nie na piątek, na sobotę.')
 assert.match(w.propozycja?.opis??'',/2026-12-26/)
 assert.deepEqual((await api('tydzienPlanu')).jednostki,przed)
})
test('Zaprzeczenie nie jest prośbą o odwołanie, niechęć do biegania wymaga dopytania',async t=>{
 const {api,pytaj}=await scena(t)
 for(const q of ['Nie powiedziałam, że chcę odwołać trening','Nie chcę przesuwać biegu na sobotę','Nie chcę dzisiaj biegać.']){
   const w=await pytaj(q)
   assert.match(w.tresc,/bez zmian/)
   assert.ok(!w.propozycja)
 }
 assert.deepEqual((await api('czeslawPropozycje')).propozycje,[])
})
test('Różnica czasu nie jest czasem biegu, a tempo jest sekundami na kilometr',async t=>{
 const {pytaj}=await scena(t)
 for(const q of ['Pokaż różnicę w sekundach','Ile sekund na kilometr muszę urwać?']){
   const w=await pytaj(q)
   assert.doesNotMatch(w.tresc,/2240|37:20/)
   assert.match(w.tresc,/porównać/)
 }
 assert.match((await pytaj('Ile sekund na kilometr w ostatnim biegu?')).tresc,/320 s/)
 assert.doesNotMatch((await pytaj('Wiechu, co tam?')).tresc,/Tego nie wiem/)
})
test('Samo pożegnanie nie pyta o jutrzejsze interwały',async t=>{
 const {pytaj}=await scena(t)
 await pytaj('Jaki trening na jutro?')
 assert.doesNotMatch((await pytaj('Do jutra!')).tresc,/Interwały|w planie/)
 assert.match((await pytaj('A jutro?')).tresc,/6 km/)
})
