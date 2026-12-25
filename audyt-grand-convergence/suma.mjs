import {resolve} from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'
const {swiat,utc}=await import(resolve('one/convergence/swiat-fit.mjs'))
const {SYSTEM}=await import(resolve('one/genesis/genesis.mjs'))
test('Wspólna tożsamość • kilometr gry, ponowienie i restart wobec udziału w ulicy',async t=>{
 const ulica={org:'bm',id:'suma',nazwa:'Trzy osoby',wersja:1,okno:{start:'2026-12-01',koniec:'2026-12-31',limitM:30000,celM:20000,wystartowala:true,zamknieta:false}}
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',ulica}}),{s,g}=x
 g.utworzKonto(SYSTEM,{id:'jan',nazwa:'Jan'})
 g.nadajRole('ewa',{org:'bm',konto:'jan',rola:'zawodnik'})
 const id=await x.wejdz('ania')
 const udział=(a,op)=>s.ok('udzialUlica',{op,id:'suma',...(op==='dolacz'?{zgoda:true}:{})},a)
 const metry=async a=>(await s.her(a,{typ:'akcje'})).ulica?.metry
 for(const [a,m] of [[id,4000],[await x.wejdz('ela'),5000],[await x.wejdz('jan'),6000]]){
 await s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:m,czas:m*.3,wersja:0,potwierdzam:true},a)
 await udział(a,'dolacz')
 if(m===5000)assert.equal(await metry(id),undefined)
 }
 const przed=await x.sport(id)
 console.log('pola',Object.keys(przed))
 assert.equal(await metry(id),15000)
 const klucz='polska/rower/symulator/false'
 for(let i=0;i<2;i++)await s.ok('atlas',{op:'duch',klucz,slad:Array.from({length:161},(_,j)=>j*.8)},id)
 assert.deepEqual(await x.sport(id),przed)
 assert.equal(await metry(id),15000)
 console.log('15 km, po grze i ponowieniu 15 km, identyczny widok sport')
 await x.restart()
 const ponownie=await x.wejdz('ania')
 assert.equal(await metry(ponownie),15000)
 const po=await s.ok('atlas',{op:'stan'},ponownie)
 assert.ok(JSON.stringify(po).includes(klucz))
 await udział(ponownie,'wyjdz')
 assert.equal(await metry(ponownie),undefined)
 await udział(ponownie,'dolacz')
 assert.equal(await metry(ponownie),15000)
 console.log('duch zachowany, wycofanie i ponowne dołączenie OK')
})
