import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {KOMUNIKATY,TYPY_ZDARZEN,odczytaj,sprawdzZdarzenie,wiersz} from './zdarzenia.mjs'
import {WEKTORY,przebieg} from './wektory.mjs'
import {ocen} from './sprawdz.mjs'

const tekst=l=>l.map(wiersz).join('')
test('każdy wektor jest poprawnym dziennikiem i wraca bez zmian',()=>{for(const w of WEKTORY)assert.deepEqual(odczytaj(tekst(w.zdarzenia)),{zdarzenia:w.zdarzenia,uciety:false,uszkodzony:null},w.nazwa)})
test('ucięty ogon w każdym bajcie ostatniego wiersza zabiera tylko ten wiersz',()=>{
  const l=przebieg().ruch(3,3).zdarzenia,caly=Buffer.from(tekst(l)),ostatni=Buffer.from(wiersz(l.at(-1))).length
  for(let i=1;i<=ostatni;i++){const r=odczytaj(caly.subarray(0,caly.length-i).toString());assert.equal(r.zdarzenia.length,l.length-1);assert.equal(r.uszkodzony,null);assert.equal(r.uciety,i<ostatni)}
})
test('uszkodzenie w środku zatrzymuje odczyt i podaje wiersz',()=>{
  const w=przebieg().ruch(5,3).zdarzenia.map(wiersz);w[4]=w[4].replace(/"t":\d+/,'"t":1')
  const r=odczytaj(w.join(''));assert.deepEqual([r.zdarzenia.length,r.uszkodzony],[4,5])
})
test('kształt jest zamknięty: obce pole, zła kolejność, cofnięty czas, wpis po końcu, drugi start',()=>{
  const l=przebieg().ruch(2,3).zakoncz().zdarzenia,[a,b]=l,k=l.at(-1),zle=(e,p)=>assert.throws(()=>sprawdzZdarzenie(e,p),/native-run/)
  zle({...b,imie:'Ania'},a);zle({...b,nr:3},a);zle({...l[3],t:0},l[2]);zle({...b,nr:k.nr+1,t:k.t},k);zle({...a,nr:2},a);zle({...b,typ:'toString'},a);zle({...b,v:2},a);zle(b,null)
  zle({...a,wlasciciel:'ania@example.com'},null);zle({...a,plan:{id:'p',wersja:1,odcinki:[{rodzaj:'bieg',metry:1000,sekundy:300}]}},null);zle({...l[2],lat:NaN},b)
})
test('ocena wektorów łapie błędy starego silnika',()=>{
  const n03=WEKTORY.find(w=>w.nazwa.startsWith('N03')),stan={metryZmierzone:3597,metrySzacowane:0,czasAktywnyMs:1260000}
  assert.equal(ocen(n03,{stan,komunikaty:['brak-sygnalu']}).length,3,'zgubione 183 m i brak komunikatu o powrocie')
  const n09=WEKTORY.find(w=>w.nazwa.startsWith('N09'))
  assert.equal(ocen(n09,{stan:{},komunikaty:Array(6).fill('za-szybko')}).length,1,'sześć powtórek')
})
test('dokument i kod mówią to samo',()=>{
  const d=readFileSync(new URL('native-run-v1.md',import.meta.url),'utf8')
  for(const x of [...TYPY_ZDARZEN,...KOMUNIKATY])assert.ok(d.includes(x),x)
})
