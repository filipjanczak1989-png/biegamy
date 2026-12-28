import test from 'node:test'
import {resolve} from 'node:path'
const {swiat}=await import(resolve('one/convergence/swiat-fit.mjs'))
const {zlecenie}=await import(resolve('one/convergence/fit-probny.mjs'))
test('skutek',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=x.s
 let a=await x.wejdz('ania'),b=await x.wejdz('ela'),tr=await x.wejdz('piotr','trener')
 const get=(k,q={},who=a)=>s.ok(k,q,who)
 await get('zlecBieg',zlecenie('ania','2026-12-24'),tr)
 await get('zapiszStart',{id:'1'.padStart(32,'0'),wersja:0,nazwa:'Bieg nad Wartą',dzien:'2027-03-21',metry:10000,cel:2700})
 const q={utc:Date.parse('2026-12-22T07:00:00Z'),metry:5723,czas:1500,rodzaj:'Tempo',wersja:0,potwierdzam:true}
 const ref=await get('zapiszReczny',q)
 await get('ocenaTreningu',{id:ref.id,dostawca:'reczny',feel:'great',comment:'Zielony most',wersja:0,dlaTrenera:true})
 const retry=await get('zapiszReczny',q)
 const customer=await get('treningi'),coach=await get('treningi',{cel:'ania'},tr),other=await get('treningi',{},b)
 const race=await get('mojeStarty'),plan=await get('tydzienPlanu')
 const talk=[]
 for(const tekst of ['Boli mnie w klatce','Co mam robić?'])talk.push((await get('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true})).tresc)
 await x.restart();a=await x.wejdz('ania')
 const after=await get('treningi')
 console.log(JSON.stringify({ref,retry,customer,coach,other,race,plan,talk,after}))
})
