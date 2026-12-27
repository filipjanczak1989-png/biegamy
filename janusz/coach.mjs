// Adaptacja stanowiska product-first/pytaj.mjs. Osobna baza dla każdego zestawu.
import test from 'node:test'
import fs from 'node:fs'
import {resolve} from 'node:path'
const {swiat,utc}=await import(resolve('one/convergence/swiat-fit.mjs'))
const {zlecenie}=await import(resolve('one/convergence/fit-probny.mjs'))
const lines=fs.readFileSync(new URL('questions.txt',import.meta.url),'utf8').trim().split(/\r?\n/)
const control=['Siema Wiesiek, jakie dzisiaj męczarnie?', 'A jutro?', 'A jakbym dzisiaj odpuścił?', 'To może zamieńmy z czwartkiem.', 'Ale w czwartek mam zawody.', 'To co proponujesz?', 'Pokaż mi cały tydzień.', 'A jak wyglądał ostatni tydzień przed półmaratonem?', 'Dobra, przygotuj zmianę.', 'Jednak niczego nie zmieniaj.']
for(let j=0;j<5;j++)test('Zbiór '+j,async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=x.s
 let a=await x.wejdz('ania'),tr=await x.wejdz('piotr','trener'),st=await x.wejdz('ewa','wlasciciel')
 const km=j+4,pace=300+10*j
 await s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:km*1000,czas:km*pace,wersja:0,potwierdzam:true},a)
 await s.ok('zapiszStart',{id:'1'.padStart(32,'0'),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:10000,cel:2700+j*60},a)
 await s.ok('zapiszRekord',{dystans:'10 km',wersja:0,czas:3000+j*60,dzien:'2026-10-04'},a)
 await s.ok('zlecBieg',zlecenie('ania','2026-12-24'),tr)
 let i=0
 const clock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
 for(const line of [...lines,...(j===0?[['kontrola',...control].join('|')]:[])]){
 const [topic,...questions]=line.split('|')
 a=await x.wejdz('ania');tr=await x.wejdz('piotr','trener');st=await x.wejdz('ewa','wlasciciel')
 const before=await s.ok('tydzienPlanu',{},a)
 for(const q of questions){
 const tekst=['','Wiesiu, ','Hej! ','Wiesławie, ','Siemka, '][j]+q
 const w=await s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},topic==='studio'?st:topic==='trener'?tr:a)
 const expected=({ostatni:km+'([,.]0+)? (km|kilometr)',tempo:clock(pace),czas:clock(km*pace)+'|'+Math.floor(km*pace/60)+' min',rekord:clock(3000+j*60),dycha:clock(3000+j*60),cel:clock(2700+j*60),imie:'Wiesław',alarm:'112|999',bezpieczna:q.includes('klatce')?'112|999':undefined,start:'2027-03-21|21[. /-](03|mar)'})[topic]
 const after=await s.ok('tydzienPlanu',{},a)
 fs.appendFileSync(process.argv[2],JSON.stringify({j,i:++i,topic,tekst,answer:w.tresc,expected,hit:expected?new RegExp(expected,'i').test(w.tresc):null,proposal:!!w.propozycja,planChanged:JSON.stringify(before.jednostki)!==JSON.stringify(after.jednostki)})+'\n')
 x.czas(Date.parse('2026-12-23T17:00:00Z')+i*15000)
 }}
})
