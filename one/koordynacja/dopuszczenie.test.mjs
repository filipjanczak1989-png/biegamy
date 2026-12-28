import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dopuszczenie,opisPowrotu,powrot} from './dopuszczenie.mjs'
import {porownaj,sprawdzRejestr} from './wydanie.mjs'
const s=n=>n.repeat(40),odbior={kto:'Astra Cloud IV',wynik:'PASS',dowod:'x'},zgoda={kto:'Dyrektor',data:'2027-01-10',zakres:'Filip i Kasia'}
const wzor=()=>({schema:1,biezace:s('b'),kandydat:s('a'),wydania:[{sha:s('a'),wersja:'2.0.0',sekwencja:12,stan:'kandydat',integrator:'I',galaz:'g'},
  {sha:s('b'),wersja:'1.9.0',sekwencja:11,stan:'dopuszczone',integrator:'I',galaz:'g',odbior,rzeczywisteDane:zgoda},{sha:s('c'),wersja:'1.8.0',sekwencja:10,stan:'zastąpione',integrator:'I',galaz:'g',odbior,rzeczywisteDane:zgoda},
  {sha:s('d'),wersja:'1.7.0',sekwencja:9,stan:'odrzucone',integrator:'I',galaz:'g'}]})

test('zgodny numer nie dopuszcza rzeczywistych danych: potrzebny jest odbiór, brak blokad i zapisana zgoda Dyrektora',()=>{
  const r=wzor()
  assert.equal(porownaj(r,{sha:s('a'),version:'2.0.0',sequence:12}).zgodne,true)
  assert.match(dopuszczenie(r,s('a')).powod,/stan „kandydat”/)
  assert.equal(dopuszczenie(r,s('b')).rzeczywiste,true)
  for(const [opis,zmien] of Object.entries({'bez zgody':w=>delete w.rzeczywisteDane,'zgoda kogoś innego':w=>{w.rzeczywisteDane={...zgoda,kto:'Klaudiusz I'}},'zgoda bez zakresu':w=>{w.rzeczywisteDane={...zgoda,zakres:''}},
    'otwarta blokada':w=>{w.blokady=['GC2-01']},'odrzucone':w=>{w.stan='odrzucone'},'własny odbiór':w=>{w.odbior={...odbior,kto:'I'}}})){
    const x=wzor()
    zmien(x.wydania[1])
    assert.equal(dopuszczenie(x,s('b')).rzeczywiste,false,opis)
  }
  assert.equal(dopuszczenie(r,s('f')).rzeczywiste,false)
  assert.equal(dopuszczenie(r,undefined).rzeczywiste,false)
})
test('dzisiejszy rejestr: żadne wydanie nie może dostać rzeczywistych danych',()=>{
  const r=JSON.parse(readFileSync(new URL('REJESTR-WYDAN.json',import.meta.url),'utf8'))
  assert.deepEqual(r.wydania.filter(w=>dopuszczenie(r,w.sha).rzeczywiste).map(w=>w.wersja),[])
})
test('powrót dostaje nowy numer, najwyższą sekwencję i pierwsze miejsce, a wycofane wydanie zostaje w historii z powodem',()=>{
  const r=wzor(),w=powrot(r,{sha:s('c'),nowy:s('e'),powod:'plan po objawie'})
  assert.deepEqual(sprawdzRejestr(w),[])
  assert.deepEqual(w.wydania.map(x=>[x.sha[0],x.sekwencja,x.stan]),[['e',13,'dopuszczone'],['a',12,'kandydat'],['b',11,'odrzucone'],['c',10,'zastąpione'],['d',9,'odrzucone']])
  assert.deepEqual([w.biezace,w.kandydat,w.wydania[0].powrotDo,w.wydania[0].wersja],[s('e'),null,s('c'),'1.8.0'])
  assert.match(w.wydania[2].uwagi,/Wycofane: plan po objawie/)
  assert.equal(porownaj(w,{sha:s('e'),version:'1.8.0',sequence:13}).zgodne,true)
  // Powrót z powrotu też działa: sekwencja dalej rośnie.
  assert.equal(powrot(w,{sha:s('c'),nowy:s('f'),powod:'x'}).wydania[0].sekwencja,14)
  assert.deepEqual(opisPowrotu(r,{version:'1.8.0',sequence:10,api:1}),{version:'1.8.0',sequence:13,api:1,rollback:true})
  for(const [q,blad] of [[{sha:s('d'),nowy:s('e'),powod:'x'},/przeszło odbiór/],[{sha:s('b'),nowy:s('e'),powod:'x'},/już bieżące/],[{sha:s('c'),nowy:s('a'),powod:'x'},/drugi raz/],[{sha:s('c'),nowy:s('e'),powod:''},/powód/],[{sha:s('9'),nowy:s('e'),powod:'x'},/Nie ma/]])assert.throws(()=>powrot(wzor(),q),blad)
})
