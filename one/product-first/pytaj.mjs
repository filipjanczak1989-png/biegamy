import test from 'node:test'
import fs from 'node:fs'
import {resolve} from 'node:path'
const {swiat,utc}=await import(resolve('one/convergence/swiat-fit.mjs'))
const {zlecenie}=await import(resolve('one/convergence/fit-probny.mjs'))
for(let j=0;j<1;j++)test('Grupa '+j,async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=x.s
 let a=await x.wejdz('ania'),tr=await x.wejdz('piotr','trener'),st=await x.wejdz('ewa','wlasciciel')
 await s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:(j+4)*1000,czas:(j+4)*(300+j*10),wersja:0,potwierdzam:true},a)
 await s.ok('zapiszStart',{id:'1'.padStart(32,'0'),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:10000,cel:2700+j*60},a)
 await s.ok('zapiszRekord',{dystans:'10 km',wersja:0,czas:3000+j*60,dzien:'2026-10-04'},a)
 await s.ok('zlecBieg',zlecenie('ania','2026-12-24'),tr)
 let i=0
 for(const line of fs.readFileSync(new URL('pytania.txt',import.meta.url),'utf8').trim().split('\n')){
 if(i>0)a=await x.wejdz('ania')
 tr=await x.wejdz('piotr','trener');st=await x.wejdz('ewa','wlasciciel')
 const [temat,...pytania]=line.split('|')
 for(const pytanie of pytania){
 const tekst=['','Wiesiu, ','Wiesławie, ','Wieśku, ','Wiesiek, ','Wiesław, ','Cześć. ','Hej! '][j]+pytanie
const start=performance.now()
 const w=await s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},temat==='studio'?st:temat==='trener'?tr:a)
 console.log(JSON.stringify([j,++i,temat,tekst,w.tresc,w.zrodlo,Math.round(performance.now()-start),!!w.propozycja,!!w.prezentacja?.emocja?.humor]))
 x.czas(Date.parse('2026-12-23T17:00:00Z')+i*15000)
 }}
})
