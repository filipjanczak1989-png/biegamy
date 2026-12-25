import test from 'node:test'
import fs from 'node:fs'
import {resolve} from 'node:path'
const {swiat,utc}=await import(resolve('one/convergence/swiat-fit.mjs'))
const {zlecenie}=await import(resolve('one/convergence/fit-probny.mjs'))
test('500 pytań',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=x.s
 let a=await x.wejdz('ania'),tr=await x.wejdz('piotr','trener'),st=await x.wejdz('ewa','wlasciciel')
 await s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:8000,czas:2700,wersja:0,potwierdzam:true},a)
 await s.ok('zapiszStart',{id:'1'.padStart(32,'0'),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:10000,cel:2700},a)
 await s.ok('zapiszRekord',{dystans:'10 km',wersja:0,czas:2800,dzien:'2026-10-04'},a)
 await s.ok('zlecBieg',zlecenie('ania','2026-12-24'),tr)
 let i=0
 for(const line of fs.readFileSync(new URL('pytania.txt',import.meta.url),'utf8').trim().split('\n')){
 if(i>0)a=await x.wejdz('ania')
 tr=await x.wejdz('piotr','trener');st=await x.wejdz('ewa','wlasciciel')
 const [temat,...pytania]=line.split('|')
 for(const tekst of pytania){
const start=performance.now()
 const w=await s.ok('czeslaw',{tekst,miejsce:'ogolne'},temat==='studio'?st:temat==='trener'?tr:a)
 console.log(JSON.stringify([++i,temat,tekst,w.tresc,w.zrodlo,Math.round(performance.now()-start),!!w.propozycja]))
 x.czas(Date.parse('2026-12-23T17:00:00Z')+i*15000)
 }}
})
