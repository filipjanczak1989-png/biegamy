import test from 'node:test'
import assert from 'node:assert/strict'
import {wiarygodnosc,rejestr} from './diagnostyka.mjs'
test('Jakość dotyczy sygnału, nie ukrywa utraty ani wolnej analizy',()=>{
 const a={i:0,ms:2600,hz:10,pewnosc:80}
 for(const i of [0,1,3,9])assert.equal(wiarygodnosc({...a,i}),'WIARYGODNY')
 for(const d of [{i:4},{przerwy:1},{zaniki:1},{ms:500},{tempo:true},{hz:6},{pewnosc:62}]){
  assert.equal(wiarygodnosc({...a,...d}),'OGRANICZONY')
 }
 for(const d of [{demo:true},{pewnosc:0},{hz:5}])assert.equal(wiarygodnosc({...a,...d}),'NIEDOSTĘPNY')
 const r=rejestr(0)
 for(let t=0;t<=2300;t+=100)r.zmierz(t,{ile:0,pewnosc:84,faza:'A'})
 assert.equal(r.sygnal,'WIARYGODNY')
 r.zmierz(2400,null,'Brak osoby',true)
 assert.equal(r.sygnal,'NIEDOSTĘPNY')
})
