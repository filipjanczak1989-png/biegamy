// F16, F20 i F16-PLAN: sprzeczny ślad nie ustanawia rekordu bez względu na drogę pliku, a osoba może potwierdzić dobry dystans.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {swiat} from './convergence/swiat-fit.mjs'
import {swiatPrzebiegu,doFit} from './swiat-przebieg.mjs'
import {bezPomiarow,czytajFit,jakoscZapisu,kroki,proponuj,zdaniaJakosci} from './lapy.mjs'
const UTC=Date.parse('2026-12-23T08:00:00Z'),DZIEN='2026-12-23'
// Licznik 10 km w godzinę, ślad o jedną trzecią krótszy.
function plik({luka=0,udzial=2/3}={}){
  const p=swiatPrzebiegu([{s:3600,v:10000/3600*udzial}],{utc:UTC,szum:0,tetno:false}),n=p.probki.length-1
  p.probki.forEach((x,i)=>{x.d=Math.round(1e6*i/n)/100})
  if(luka)p.probki=p.probki.filter(x=>x.t<600||x.t>600+luka)
  const b=doFit(p),slad={},lapy=czytajFit(b,slad)
  return {lapy,slad,hash:createHash('sha256').update(b).digest('hex')}
}
async function scena(t){
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok,post}=x.s,s=await x.wejdz('ania'),wersja=async()=>(await ok('porownaj',{},s)).wersja
  return {x,ok,post,s,wersja,rekord:async()=>(await ok('analiza',{},s)).rekordy.find(r=>r.dystans==='10 km')?.wyniki[0]?.czas??null,wpis:async()=>(await ok('treningi',{},s)).wpisy[0],
    dodaj:async(f,o={})=>ok('zapiszGpx',{lapy:bezPomiarow(f.lapy),wersja:await wersja(),zrodlo:'fit',potwierdzam:true,...o},s),
    potwierdz:async w=>post('koryguj',{operacja:'potwierdz',dostawca:w.dostawca,id:w.id,wersja:await wersja()},s)}
}
const ODCINKI=[{rodzaj:'Bieg',metry:10000,powtorzenia:1,tempo:null,przerwa:0}]

test('F16-PLAN: plik przypisany do planu niesie znak, trzyma go po zmianie przypisania i oddaje po potwierdzeniu',async t=>{
  const q=await scena(t),f=plik();f.lapy.at(-1)[8]=7
  assert.ok(f.slad.jakosc.slad)
  await q.ok('zlecBieg',{cel:'ania',data:DZIEN,typ:'Spokojny bieg',metry:10000,odcinki:ODCINKI,id:null,wersja:0},await q.x.wejdz('piotr','trener'))
  const z={plan:1,nr:0,lapy:f.lapy,mapa:proponuj(f.lapy,kroki(ODCINKI)),hash:f.hash}
  for(const slad of [false,'tak',1])assert.equal((await q.post('importFit',{...z,slad},q.s)).s,400)
  await q.ok('importFit',{...z,slad:true},q.s)
  assert.equal((await q.ok('importFit',z,q.s)).powtorzenie,true,'ekran bez śladu pod ręką nie zdejmuje znaku')
  const r=(await q.ok('rejestrFit',{},q.s)).wpisy[0];await q.x.s.her(q.s,{typ:'zatwierdzImport',id:r.id,plan:r.plan,wersja:r.wersja,klucz:'k'})
  assert.deepEqual([(await q.wpis()).doWyjasnienia,await q.rekord()],[true,null])
  assert.equal((await q.potwierdz(await q.wpis())).s,200)
  assert.deepEqual([(await q.wpis()).doWyjasnienia,await q.rekord()],[undefined,3600])
  assert.equal((await q.x.s.her(q.s,{typ:'sport'})).biegi.length,1,'Heritage przyjmuje rewizję z potwierdzeniem')
})
test('znak nie ginie przy tych samych liczbach ani przy ponownym imporcie pliku sprzed sprawdzania śladu',async t=>{
  const q=await scena(t),f=plik()
  await q.dodaj(f);assert.equal(await q.rekord(),3600)
  assert.equal((await q.dodaj(f,{slad:true})).powtorzenie,true)
  assert.deepEqual([(await q.wpis()).doWyjasnienia,await q.rekord(),(await q.ok('treningi',{},q.s)).ile],[true,null,1])
  await q.potwierdz(await q.wpis());await q.dodaj(f,{slad:true})
  assert.deepEqual([(await q.wpis()).doWyjasnienia,await q.rekord()],[undefined,3600],'decyzja osoby wygrywa z kolejnym importem')
  t.mock.timers.reset()
  const r=await scena(t);await r.ok('zapiszReczny',{utc:UTC,metry:10000,czas:3600,ruch:3600,wersja:0,potwierdzam:true},r.s)
  await r.dodaj(f,{slad:true,zamiast:true})
  assert.deepEqual([(await r.wpis()).metry,(await r.wpis()).doWyjasnienia,await r.rekord()],[10000,true,null])
})
test('luka nie wyłącza porównania śladu z licznikiem, a zgodny zapis z luką dalej jest zgodny',()=>{
  const zly=plik({luka:40}),dobry=plik({luka:40,udzial:1})
  assert.deepEqual([!!zly.slad.jakosc.slad,zdaniaJakosci(zly.slad.jakosc).length],[true,1])
  assert.equal(dobry.slad.jakosc.slad,undefined)
  // Zegarek zgubił zasięg na pół kilometra: licznik szedł, punktów nie ma. To luka w śladzie, a nie sprzeczność.
  const l=Array.from({length:601},(_,t)=>({t,cm:t*300,...(t>100&&t<270?{}:{sz:52+Math.min(t,100)*3/111195+Math.max(0,t-270)*3/111195,dl:17})}))
  assert.equal(jakoscZapisu(l),null)
})
