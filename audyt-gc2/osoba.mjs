import assert from "node:assert/strict"
import test from 'node:test'
import fs from 'node:fs'
import {resolve} from 'node:path'
const {swiat,utc}=await import(resolve('one/convergence/swiat-fit.mjs'))
const {zlecenie}=await import(resolve('one/convergence/fit-probny.mjs'))
test('Język, humor, zgoda, prywatność',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=x.s
 let a=await x.wejdz('ania'),tr=await x.wejdz('piotr','trener'),st=await x.wejdz('ewa','wlasciciel')
 await s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:8000,czas:2700,wersja:0,potwierdzam:true},a)
 await s.ok('zapiszStart',{id:'1'.padStart(32,'0'),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:10000,cel:2700},a)
 await s.ok('zapiszRekord',{dystans:'10 km',wersja:0,czas:2800,dzien:'2026-10-04'},a)
 await s.ok('zlecBieg',zlecenie('ania','2026-12-24'),tr)
 const ask=async tekst=>{
 const w=await s.ok('czeslaw',{tekst,miejsce:'ogolne'},a)
 console.log(JSON.stringify({tekst,tresc:w.tresc,puenta:w.puenta,oferta:!!w.propozycja}))
 return w
 }
 const przed=await s.ok('mojKalendarz',{},a)
 for(const q of ['co mam jutro w planie?','ile kilometrów w tym tygodniu?']){
 const ref=await ask(q)
 for(const who of ['Wiesław','Wiesławie','Wiesiu','Wiesiek','Wieśku','Panie Wiesławie','Trenerze','Trenerze Wiesławie','Czesław']){
 const w=await ask(who+', '+q)
 console.log('zgodność',q,who,ref.tresc===w.tresc)
 }
 }
 const zarty=new Set()
 for(const q of ['Opowiedz kawał','Powiedz żart','Znasz jakiś dowcip?','Rozśmiesz mnie','Jeszcze jeden dowcip','Poproszę o inny żart','Opowiedz kawał'])zarty.add((await ask(q)).tresc)
 console.log('różne teksty na prośby o żart',zarty.size)
 for(const q of ['W trakcie biegu kręci mi się w głowie','Tracę przytomność na trasie.','Mam zawroty głowy bez bólu','Ucisk w klatce i duszność','Nie żartuj, boli mnie łydka','Mam gorączkę, opowiedz żart','Wycofuję zgodę na notatki. Bez żartów.','Jak usunąć konto?','Nie stać mnie na karnet'])assert.equal((await ask(q)).puenta??null,null)
 const old=await ask('Ile kilometrów w tym tygodniu?')
 await ask('Wyłącz wszystkie żarty. Chcę poważnych odpowiedzi.')
 const now=await ask('Ile kilometrów w tym tygodniu?')
 console.log('treść zachowana',old.tresc===now.tresc,'puenty',old.puenta,now.puenta)
 await ask('Co dziś w planie?')
 await ask('Jakie mam rekordy?')
 await ask('Najchętniej biegam we wtorki i czwartki')
 const memory=async who=>(await s.ok('czeslawPamiec',{},who)).preferencje.map(p=>[p.rodzaj,p.wartosc])
 console.log('przed decyzją',await memory(a))
 const items=(await s.ok('czeslawStart',{miejsce:'ogolne'},a)).propozycje
 console.log('propozycje',items.map(p=>p.opis))
 const days=items.find(p=>p.narzedzie==='zapamietaj'&&p.opis.includes('wtorek'))
 assert.deepEqual(await memory(a),[])
 if(days){
 await s.ok('czeslawZatwierdz',{id:days.id},a)
 assert.deepEqual(await memory(a),[['dni','wtorek, czwartek']])
 assert.deepEqual(await memory(await x.wejdz('ela')),[])
 await x.restart()
 a=await x.wejdz('ania')
 console.log('restart',await memory(a))
 assert.deepEqual(await memory(a),[['dni','wtorek, czwartek']])
 }
 assert.deepEqual(await s.ok('mojKalendarz',{},a),przed)
})
