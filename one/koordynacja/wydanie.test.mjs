import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sprawdzRejestr,porownaj} from './wydanie.mjs'
const r=JSON.parse(readFileSync(new URL('REJESTR-WYDAN.json',import.meta.url),'utf8')),kopia=()=>structuredClone(r)
const a='a'.repeat(40),b='b'.repeat(40),wzor=()=>({schema:1,biezace:b,kandydat:a,wydania:[{sha:a,wersja:'2.0.0',sekwencja:9,stan:'kandydat',integrator:'I',galaz:'g'},{sha:b,wersja:'1.9.0',sekwencja:8,stan:'zastąpione',integrator:'I',galaz:'g'}]})
test('rejestr wydań w repozytorium jest poprawny',()=>assert.deepEqual(sprawdzRejestr(kopia()),[]))
test('rejestr nie przyjmie skróconego numeru, własnego odbioru, cofniętej sekwencji ani nieznanego bieżącego wydania',()=>{
  assert.deepEqual(sprawdzRejestr(wzor()),[])
  for(const [opis,zmien] of Object.entries({'skrócony numer':x=>{x.wydania[0].sha=x.kandydat='a'.repeat(8)},'własny odbiór':x=>{Object.assign(x.wydania[1],{stan:'dopuszczone',odbior:{kto:'I',wynik:'PASS',dowod:'x'}})},
    'dopuszczenie bez dowodu':x=>{Object.assign(x.wydania[1],{stan:'dopuszczone',odbior:{kto:'IV',wynik:'PASS'}})},'sekwencja w górę':x=>{x.wydania[1].sekwencja=10},'bieżące spoza listy':x=>{x.biezace='c'.repeat(40)},
    'kandydat zastąpiony':x=>{x.kandydat=b},'odrzucone bez wyjątku':x=>{x.wydania[1].stan='odrzucone'},'ten sam numer dwa razy':x=>{x.wydania[1].sha=x.biezace=a}})){
    const x=wzor()
    zmien(x)
    assert.ok(sprawdzRejestr(x).length,opis)
  }
  const x=wzor()
  Object.assign(x.wydania[1],{stan:'dopuszczone',odbior:{kto:'IV',wynik:'PASS',dowod:'x'}})
  assert.deepEqual(sprawdzRejestr(x),[])
})
test('Centrum dowiaduje się, że uruchomiło starsze, obce albo podmienione wydanie',()=>{
  const x=wzor(),o=(sha,version,sequence)=>porownaj(x,{sha,version,sequence})
  assert.deepEqual([o(b,'1.9.0',8).zgodne,o(a,'2.0.0',9).zgodne],[true,true])
  assert.match(o(a,'2.0.0',9).tekst,/^Kandydat 2\.0\.0/)
  assert.equal(o(a,'2.0.1',9).zgodne,false)
  assert.match(o('c'.repeat(40),'1.0.0',1).tekst,/spoza rejestru\. Bieżące to 1\.9\.0/)
  assert.equal(porownaj(x,null).zgodne,false)
})

test('kontrakt wydania: jeden numer Git to jedna wersja i jedna sekwencja, w obie strony',()=>{
  const {wydania}=JSON.parse(readFileSync(new URL('./REJESTR-WYDAN.json',import.meta.url),'utf8'))
  for(const pole of ['sha','wersja','sekwencja'])assert.equal(new Set(wydania.map(w=>w[pole])).size,wydania.length,'powtórzone pole '+pole)
})
