import test from 'node:test'
import {appendFileSync,readFileSync,writeFileSync} from 'node:fs'
import {swiat,SRODA} from '../convergence/swiat-fit.mjs'
import {zlecenie} from '../convergence/fit-probny.mjs'
const grupa=process.argv[2]||'audyt',plik=process.argv[3]||grupa+'.jsonl'
test(grupa,async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=x.s
 let a,tr,st
 async function wejdz(){a=await x.wejdz('ania');tr=await x.wejdz('piotr','trener');st=await x.wejdz('ewa','wlasciciel')}
 await wejdz()
 await s.ok('zapiszReczny',{utc:Date.parse('2026-12-22T07:00:00Z'),metry:8000,czas:2700,wersja:0,potwierdzam:true},a)
 await s.ok('zapiszStart',{id:'1'.padStart(32,'0'),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:10000,cel:2700},a)
 await s.ok('zapiszRekord',{dystans:'10 km',wersja:0,czas:2800,dzien:'2026-10-04'},a)
 await s.ok('zlecBieg',zlecenie('ania','2026-12-24'),tr)
 writeFileSync(plik,'')
 let i=0
 for(const [temat,tekst,id] of JSON.parse(readFileSync(new URL(grupa+'.json',import.meta.url)))){
   if(i&&i%50===0)await wejdz()
   const start=performance.now(),w=await s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},temat==='studio'?st:temat==='trener'?tr:a)
   appendFileSync(plik,JSON.stringify({nr:++i,temat,tekst,id,ms:Math.round(performance.now()-start),...w})+'\n')
   x.czas(SRODA+i*15000)
 }
})
