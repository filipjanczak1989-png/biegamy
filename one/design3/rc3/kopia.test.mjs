import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from '../../convergence/swiat-fit.mjs'
import {SYSTEM} from '../../genesis/genesis.mjs'
import {opisKopii} from '../../widok-planu.mjs'

const BETA={srodowisko:{beta:'Zamknięta Beta'}}
for(const [procent,zmienny,tekst,wyszlo] of [[110,8800,'12,8',107],[150,12000,'16',133]])test('Objętość 12 km przy '+procent+'% — podgląd i zapis',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s
  x.g.utworzKonto(SYSTEM,{id:'ida',nazwa:'Konto ida'})
  x.g.nadajRole('ewa',{org:'bm',konto:'ida',rola:'zawodnik'})
  const a=await x.wejdz('ida'),od='2026-12-21',cel='2026-12-28'
  await ok('wlasnyTrening',{id:null,wersja:0,data:od,typ:'Spokojny bieg',metry:8000},a)
  await ok('wlasnyTrening',{id:null,wersja:1,data:'2026-12-23',typ:'Interwały',metry:4000,odcinki:[{rodzaj:'Interwał',metry:800,powtorzenia:4,przerwa:0,tempo:230},{rodzaj:'Schłodzenie',metry:800,powtorzenia:1,przerwa:0,tempo:320}]},a)
  const z=await ok('tydzienPlanu',{od},a)
  console.log(opisKopii(z.jednostki,procent))
  assert.equal(opisKopii(z.jednostki,procent),'Przed · 12 km → Kopia · '+tekst+' km · Bez zmian z powodu odcinków: 1 · Cały tydzień wychodzi '+wyszlo+'%, a nie '+procent+'%')
  await ok('kopiujTydzien',{z:od,do:cel,procent,kolizje:'pomin',klucz:'1'.repeat(32),wersja:z.wersje.wlasny},a)
  const po=(await ok('tydzienPlanu',{od:cel},a)).jednostki.map(j=>j.metry)
  console.log('Odczyt w metrach',po)
  assert.deepEqual(po,[zmienny,4000])
})
