// Reprodukcja Klaudiusza III (24.12.2026): cofnięcie i ponowne nadanie samego zakresu zdrowotnego odsłaniało trenerowi dane sprzed cofnięcia.
// Naprawione w Genesis (most-one, poczatki) i w miejscach odczytu: convergence/CYKL-ZGODY.md. Próby są zielone, więc plik należy do zestawu.
// Treść prób bez zmian. Szersza próba, z restartem, pamięcią panelu, ponownym pokazaniem i zmianą trenera: privacy-odbior.test.mjs, odbiór 15.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,utc} from './convergence/swiat-fit.mjs'

const DZIS='2026-12-23',ID='1'.repeat(32)
const DANE={
  bol:{
    zapisz:ok=>ok('zapiszBol',{id:ID,wersja:0,dzien:'2026-12-21',miejsce:'Kolano',strona:'lewa',nasilenie:'Lekki',wplyw:'Trenuję mniej',opis:'DAWNE',stan:'trwa',koniec:null,dlaTrenera:true}),
    trener:['bol',{cel:'ania'}],zawodnik:['bol',{}]
  },
  odczucia:{
    zapisz:async ok=>{
      await ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:5000,czas:1500,wersja:0,potwierdzam:true})
      const [w]=(await ok('treningi',{})).wpisy
      await ok('ocenaTreningu',{dostawca:w.dostawca,id:w.id,feel:'good',comment:'DAWNE',wersja:0,dlaTrenera:true})
    },
    trener:['treningi',{cel:'ania'}],zawodnik:['treningi',{}]
  },
  zywienie:{
    zapisz:ok=>ok('wpisPosilku',{data:DZIS,klucz:ID,wersja:null,pora:0,nazwa:'DAWNE',kcal:500,etykieta:null,mikro:null}),
    trener:['zywienie',{cel:'ania',data:DZIS}],zawodnik:['zywienie',{data:DZIS}]
  },
  tetno:{
    zapisz:async(ok,x,ania)=>{
      await x.bieg('ania',ania,utc('2026-12-21T07:00:00Z'))
      await ok('ocenaBiegu',{plan:1,nr:13,wersja:0,feel:'great',comment:'Okrążenia',dlaTrenera:true})
    },
    trener:['pomiary',{cel:'ania',plan:1}],zawodnik:['pomiary',{plan:1}],slad:/"tetno":\d/
  }
}
for(const [zakres,d] of Object.entries(DANE))test('ponowny zakres „'+zakres+'” nie odsłania danych sprzed cofnięcia',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'},zakresy:['plan','treningi',zakres]}),q={org:'bm',odbiorca:'piotr',zakresy:[zakres]}
  const ania=await x.wejdz('ania')
  await d.zapisz((typ,q)=>x.s.ok(typ,q,ania),x,ania)
  const widzi=async(kto,rola,[typ,q])=>(d.slad??/DAWNE/).test(JSON.stringify((await x.s.post(typ,q,await x.wejdz(kto,rola))).j))
  assert.equal(await widzi('piotr','trener',d.trener),true,'przed cofnięciem trener widzi')
  x.g.cofnijZgody('ania',q)
  assert.equal(await widzi('piotr','trener',d.trener),false,'po cofnięciu trener nie widzi')
  x.g.udzielZgody('ania',{...q,tekst:'proba-zgody'})
  assert.equal(await widzi('ania','zawodnik',d.zawodnik),true,'zawodnik zachowuje własną historię')
  assert.equal(await widzi('piotr','trener',d.trener),false,'ponowny zakres odsłonił dawne dane')
})
