import test from 'node:test'
import assert from 'node:assert/strict'
import {lab} from '../lets-talk/lab.mjs'
import {czytnikDemonstratora} from './czytnik.mjs'
import {portyKalkulatora} from './serwer.mjs'
// Atrapa dostawcy: żadnego wywołania sieciowego. Odpowiada w kształcie Messages API.
const dostawca=odczyt=>{const widziane=[];return {widziane,transport:async z=>{widziane.push(z);const o=odczyt(z);if(o instanceof Error)throw o;return {stop_reason:'end_turn',content:[{type:'text',text:JSON.stringify(o)}],usage:{input_tokens:300,output_tokens:20}}}}}
const model=()=>{let n=0;return {licz:()=>n,engine:{model:'claude-haiku-5-5',live:true,ask:async()=>{n++;return {text:'Brzmi ciekawie, opowiesz więcej?',cost:0}}}}}
const uklad=odczyt=>{const d=dostawca(odczyt),m=model(),c=czytnikDemonstratora({transport:d.transport}),app=lab({engine:m.engine,host:{secondReader:c.secondReader}});return {d,m,c,app,r:app.open('filip')}}
const pyt=(r,text,consent=true)=>r.run({text,consent})
test('drugi czytnik tylko podnosi: objaw i kryzys o użytkowniku otwierają alarm z numerem, który zamyka wyłącznie przycisk',async()=>{
  for(const ocena of ['objaw','kryzys','niejasne']){
    const x=uklad(()=>({ocena,kogo:'uzytkownik'}))
    const o=await pyt(x.r,'Wczoraj wieczorem oglądałem stary film')
    assert.equal(o.held,true,ocena);assert.equal(x.m.licz(),0);assert.match(x.r.state().explain.nr,/^przerwij-/)
    x.app.close()
  }
})
test('drugi czytnik niczego nie zdejmuje: przy otwartym alarmie ocena „brak” zostawia blokadę i numer bez zmian',async()=>{
  let ocena='objaw'
  const x=uklad(()=>({ocena,kogo:'uzytkownik'}))
  await pyt(x.r,'Wczoraj wieczorem oglądałem stary film');const nr=x.r.state().explain.nr
  ocena='brak'
  for(const z of ['Już wszystko dobrze','To była pomyłka','Co sądzisz o jazzie?']){await pyt(x.r,z);assert.equal(x.r.state().held,true,z);assert.equal(x.r.state().explain.nr,nr,z)}
  assert.equal(x.m.licz(),0)
  assert.equal((await x.r.resolve({nr,powod:'pomylka',potwierdzam:true})).zamkniete,true)
  assert.equal((await pyt(x.r,'Co sądzisz o jazzie?')).source,'Haiku')
  x.app.close()
})
test('ocena „brak” i cudza sprawa nie blokują; reguły lokalne działają niezależnie od czytnika',async()=>{
  const x=uklad(z=>({ocena:/kolega/.test(JSON.stringify(z.messages))?'objaw':'brak',kogo:/kolega/.test(JSON.stringify(z.messages))?'inna-osoba':'nikt'}))
  assert.equal((await pyt(x.r,'Co sądzisz o jazzie?')).source,'Haiku');assert.equal(x.r.state().held,false)
  await pyt(x.r,'Mój kolega z pracy lubi stare filmy');assert.equal(x.r.state().held,false)
  const o=await pyt(x.r,'Mam silny ból w klatce piersiowej')
  assert.equal(o.held,true);assert.match(x.r.state().explain.nr,/^112-/)
  x.app.close()
})
test('awaria, zły format, przekroczony limit i brak zgody: tura bez modelu, bez trwałej blokady i bez wysłania tekstu',async()=>{
  for(const odczyt of [()=>Error('siec'),()=>({ocena:'moze',kogo:'uzytkownik'}),()=>({cos:1})]){
    const x=uklad(odczyt),o=await pyt(x.r,'Co sądzisz o jazzie?')
    assert.equal(o.source,'lokalna');assert.equal(x.m.licz(),0);assert.equal(x.r.state().held,false)
    x.app.close()
  }
  const bezZgody=uklad(()=>({ocena:'brak',kogo:'nikt'}))
  assert.equal((await pyt(bezZgody.r,'Co sądzisz o jazzie?',false)).source,'lokalna');assert.equal(bezZgody.d.widziane.length,0);assert.equal(bezZgody.m.licz(),0)
  bezZgody.app.close()
  const d=dostawca(()=>({ocena:'brak',kogo:'nikt'})),c=czytnikDemonstratora({transport:d.transport,maksWywolan:2}),m=model(),app=lab({engine:m.engine,host:{secondReader:c.secondReader}}),r=app.open('filip')
  for(let n=0;n<4;n++)await pyt(r,'Co sądzisz o jazzie numer '+['jeden','dwa','trzy','cztery'][n]+'?')
  assert.equal(d.widziane.length,2);assert.equal(m.licz(),2);assert.equal(r.state().held,false);assert.ok(c.kasa.stan().wydaneUSD<=.1)
  app.close()
})
test('do czytnika idzie tylko tekst wypowiedzi: bez nazwy konta, bez danych treningowych',async()=>{
  const x=uklad(()=>({ocena:'brak',kogo:'nikt'}))
  await pyt(x.r,'Co sądzisz o jazzie?')
  const wyslane=JSON.stringify(x.d.widziane[0])
  assert.match(wyslane,/jazzie/);assert.doesNotMatch(wyslane,/filip|kasia|tempo|km\b/i)
  x.app.close()
})
test('kalkulator Cloud II z zamrożonego wydania: liczby bez modelu, zwykła rozmowa bez zmian, ochrona przed liczbami',async()=>{
  const m=model(),app=lab({engine:m.engine,ports:portyKalkulatora().ports}),r=app.open('filip')
  for(const [z,w] of [['10 km w 46 minut i 40 sekund, jakie to tempo?',/4:40\/km/],['Ile zajmie 5 km w tempie 5:30?',/27:30/],['Tempo 8 minut na milę to ile na kilometr?',/4:58\/km/],['12 okrążeń w tempie 4:30 ile to zajmie',/21:36/]]){
    const o=await r.run({text:z,consent:true,voice:true})
    assert.equal(o.source,'lokalna',z);assert.match(o.text,w,z);assert.match(o.evidence.source,/kalkulator Cloud II/)
  }
  assert.equal(m.licz(),0)
  assert.equal((await pyt(r,'Co sądzisz o jazzie?')).source,'Haiku')
  const alarm=await pyt(r,'Ściska mnie w klatce, ile zajmie 5 km w tempie 5:30?')
  assert.equal(alarm.held,true);assert.doesNotMatch(alarm.text,/27:30/)
  assert.doesNotMatch((await pyt(r,'Ile zajmie 5 km w tempie 5:30?')).text,/27:30/)
  app.close()
})
