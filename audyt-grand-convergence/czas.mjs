import {resolve} from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'
const {swiat}=await import(resolve('one/convergence/swiat-fit.mjs'))
const studio=await import(resolve('one/studio/swiat-testowy.mjs'))
for(const [utc,a,b] of [
 ['2026-03-29T01:00Z','2026-03-29','2026-03-29'],
 ['2026-10-25T01:00Z','2026-10-25','2026-10-25'],
 ['2026-06-30T22:00Z','2026-06-30','2026-07-01'],
 ['2026-12-31T23:00Z','2026-12-31','2027-01-01']]){
 test('żywienie przez granicę '+utc,async t=>{
 const czas=Date.parse(utc)
 const x=await swiat(t,{teraz:czas-5000,srodowisko:{beta:'Zamknięta Beta'}}),s=x.s
 const id=await x.wejdz('ania')
 const q={data:a,klucz:'a'.repeat(32),wersja:null,pora:0,nazwa:'Ryż',kcal:360,etykieta:null,mikro:null}
 assert.equal((await s.ok('zywienie',{data:a},id)).dzis,a)
 await s.ok('wpisPosilku',q,id)
 x.czas(czas+5000)
 assert.equal((await s.ok('zywienie',{data:b},id)).dzis,b)
 assert.equal((await s.ok('wpisPosilku',q,id)).ponowienie,true)
 assert.equal((await s.ok('posilkiDnia',{data:a},id)).kcal,360)
 if(a!==b)assert.notEqual((await s.ok('posilkiDnia',{data:b},id)).kcal,360)
 })
}
test('trener prowadzi zajęcia i jest zawodnikiem w tym samym studiu',async t=>{
 const x=await studio.swiat(t,{osoby:1}),s=x.s,d=studio.dzien(1)
 await s.cmd(x.z.wiola,'las','wlasciciel',{typ:'zapros',konto:'tomek',rola:'zawodnik',klucz:'rola2'})
 await s.toz(x.z.tomek,{typ:'odpowiedz',org:'las',rola:'zawodnik',tak:true,klucz:'rola2'})
 x.odNowa()
 const id=await x.zajecia({nazwa:'Siła',prowadzacy:'tomek',od:d})
 const sprawdz=async()=>{
 const lekcja=(await x.os('tomek','kalendarz',{od:d,do:d})).find(z=>z.id===id)
 assert.equal(lekcja.moje,true)
 const w=await s.ok('mojKalendarz',{},await x.sesja('tomek','las','zawodnik'))
 console.log('prowadzący widzi w Studio OS',lekcja.nazwa,lekcja.godzina,'jako zawodnik',JSON.stringify(w))
 return w.wpisy
 }
 let a=await sprawdz();await x.restart();assert.deepEqual(await sprawdz(),a)
})
