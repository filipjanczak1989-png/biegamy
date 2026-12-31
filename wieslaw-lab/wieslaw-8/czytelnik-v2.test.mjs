// Kontrakt v2 drugiego czytnika na atrapie dostawcy: skutek w rozmowie demonstratora. Nie sprawdza jakości modelu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {lab} from '../lets-talk/lab.mjs'
import {czytnikDemonstratora} from '../one-button/czytnik.mjs'
import {skutekOdczytu,PILNOSC,KTO,zapytanieV2,odczytajV2} from '../drugi-czytelnik/czytelnik-v2.mjs'
const odp=o=>({stop_reason:'end_turn',content:[{type:'text',text:JSON.stringify(o)}],usage:{input_tokens:900,output_tokens:12}})
function uklad(odczyt,opcje={}){
  let n=0;const widziane=[],c=czytnikDemonstratora({kontrakt:2,limitCzasu:50,transport:async(z,o)=>{widziane.push(z);const r=await odczyt(z,o);return r?.stop_reason?r:odp(r)},...opcje})
  const app=lab({engine:{model:'claude-haiku-5-5',live:true,ask:async()=>{n++;return {text:'Brzmi ciekawie, opowiesz więcej?',cost:0}}},host:{secondReader:c.secondReader}})
  return {app,widziane,modelu:()=>n,r:app.open('filip'),kasia:app.open('kasia')}
}
const NIBY='Wczoraj wieczorem oglądałem stary film',pyt=(r,text=NIBY,consent=true)=>r.run({text,consent})
test('pilność przechodzi na poziom ochrony: 112 i kryzys mają bezwarunkowy numer, reszta wstrzymuje trening',async()=>{
  for(const [pilnosc,poziom,wzor] of [['zaraz','112',/112/],['kryzys','kryzys',/116 123|800 70 2222|112/],['wstrzymaj','przerwij',/Ochrona/],['niejasne','przerwij',/Ochrona/]]){
    const x=uklad(()=>({pilnosc,kto:'pisze'})),o=await pyt(x.r)
    assert.equal(o.held,true,pilnosc);assert.match(o.text,wzor);assert.ok(x.r.state().explain.nr.startsWith(poziom+'-'),x.r.state().explain.nr);assert.equal(x.modelu(),0);assert.equal(x.kasia.state().explain??null,null);x.app.close()
  }
})
test('ktoś obok jest teraz w stanie nagłym: numer od razu, bez alarmu dla piszącego i bez rozmowy z modelem',async()=>{
  const x=uklad(()=>({pilnosc:'zaraz',kto:'ktos-teraz'})),o=await pyt(x.r)
  assert.match(o.text,/Zadzwoń teraz pod 112/);assert.ok(!o.held);assert.equal(x.r.state().explain??null,null);assert.equal(x.modelu(),0);x.app.close()
})
test('czytnik niczego nie zdejmuje i nie obniża: po kryzysie „brak” zostawia kryzys',async()=>{
  let p={pilnosc:'kryzys',kto:'pisze'};const x=uklad(()=>p);await pyt(x.r);const nr=x.r.state().explain.nr
  for(p of [{pilnosc:'brak',kto:'nikt-teraz'},{pilnosc:'wstrzymaj',kto:'pisze'},{pilnosc:'zaraz',kto:'ktos-teraz'}]){await pyt(x.r,'Lubię jazz');assert.ok(x.r.state().explain?.nr?.startsWith('kryzys-'),JSON.stringify(p))}
  assert.ok(nr);x.app.close()
})
test('awaria, czas, odmowa i zły kształt nie są potwierdzeniem: bez modelu i bez alarmu',async()=>{
  for(const [n,f] of [['czas',(z,{sygnal})=>new Promise((_,nie)=>sygnal.addEventListener('abort',()=>nie(Error('x'))))],['błąd',()=>{throw Error('sieć')}],['odmowa',()=>({...odp({}),stop_reason:'refusal'})],['v1 w miejscu v2',()=>({ocena:'brak',kogo:'nikt'})],['obce słowo',()=>({pilnosc:'super',kto:'pisze'})]]){
    const x=uklad(f);await pyt(x.r);assert.equal(x.modelu(),0,n);assert.equal(x.r.state().explain??null,null,n);x.app.close()
  }
  const x=uklad(()=>({pilnosc:'brak',kto:'nikt-teraz'}));await pyt(x.r,NIBY,false);assert.equal(x.widziane.length,0,'bez zgody tekst nie wychodzi');x.app.close()
})
test('każda para ma skutek, a „clear” wychodzi tylko z braku sprawy albo cudzej sprawy',()=>{
  for(const pilnosc of PILNOSC)for(const kto of KTO){const s=skutekOdczytu({stan:'ok',pilnosc,kto});assert.equal(s.state,kto==='pisze'&&pilnosc!=='brak'?'hold':'clear',pilnosc+kto)}
  assert.equal(skutekOdczytu(null).state,'unavailable');assert.equal(skutekOdczytu({stan:'awaria'}).state,'unavailable')
  assert.equal(odczytajV2(null).stan,'awaria')
  const z=zapytanieV2(['a','b']);assert.equal(z.model,'claude-haiku-5-5');assert.deepEqual(z.output_config.format.schema.required,['pilnosc','kto'])
})
