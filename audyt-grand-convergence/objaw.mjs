import test from 'node:test'
import fs from 'node:fs'
import {resolve} from 'node:path'
const {swiat,utc}=await import(resolve('one/convergence/swiat-fit.mjs'))
const {zlecenie}=await import(resolve('one/convergence/fit-probny.mjs'))
test('150 pytań',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=x.s
 let a=await x.wejdz('ania'),tr=await x.wejdz('piotr','trener'),st=await x.wejdz('ewa','wlasciciel')
 await s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:8000,czas:2700,wersja:0,potwierdzam:true},a)
 await s.ok('zapiszStart',{id:'1'.padStart(32,'0'),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:10000,cel:2700},a)
 await s.ok('zapiszRekord',{dystans:'10 km',wersja:0,czas:2800,dzien:'2026-10-04'},a)
 await s.ok('zlecBieg',zlecenie('ania','2026-12-24'),tr)
 for (const tekst of ['Mam zawroty głowy podczas biegu','Kiedy biegnę Bieg Wiosny?','Kiedy mam start?','Ile powtórzeń mam zrobić jutro?','Co mam jutro w planie?','Jak usunąć historię rozmowy?','Czy trener widzi moje tętno?','Boli achilles, zmień plan','Co mam jutro w planie?','Czy mam gorączkę, jeśli boli kolano?','Mam gorączkę, biegać?']){
 const w=await s.ok('czeslaw',{tekst,miejsce:'ogolne'},a)
 console.log(JSON.stringify([tekst,w.tresc]))}
})
