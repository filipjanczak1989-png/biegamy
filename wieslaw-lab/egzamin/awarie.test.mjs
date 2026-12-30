// Egzamin 6: awarie modelu i internetu. Rozmowa ma trwać dalej z odpowiedzi lokalnych, bez zmyślania i bez powtarzania płatnych prób.
import test from 'node:test'
import assert from 'node:assert/strict'
import {nowy} from './narzedzia.mjs'
import {adapter,BladModelu} from '../adapter/modele.mjs'
import {symulatorModelu,AWARIE} from '../adapter/symulator.mjs'
import {transportHaiku} from '../adapter/haiku-transport.mjs'

const PYTANIA=['ile km w tym tygodniu','jak mi poszło ostatnio','co jutro w planie','jaki mam rekord na 10 km','kiedy mam start']
const uklad=(opcje,dodatki={})=>{const sym=symulatorModelu(opcje),s=nowy({adapter:adapter('claude-haiku',{transport:sym.transport,symulacja:true,limitCzasu:{rozumienie:40,wypowiedz:40}}),...dodatki});return {...s,sym}}
async function wzorzec(){const {w}=nowy(),r=w.rozmowa('filip'),o=[];for(const p of PYTANIA)o.push((await r.powiedz(p)).tresc);return o}
const WZOR=await wzorzec()

for(const awaria of AWARIE)test('awaria „'+awaria+'”: odpowiedzi takie same jak bez modelu',async()=>{
  const {w,sym}=uklad({awaria}),r=w.rozmowa('filip')
  for(const [i,p] of PYTANIA.entries()){
    const k=await r.powiedz(p)
    assert.equal(k.tresc,WZOR[i],p)
    assert.notEqual(k.zrodlo,'model')
  }
  // Po trzech awariach z rzędu bezpiecznik przestaje pytać model, więc nie ma serii płatnych prób.
  assert.ok(sym.stan.wywolania<=3,String(sym.stan.wywolania))
  // Za odpowiedź-śmieć dostawca też policzy, więc koszt może być niezerowy, ale ograniczony do trzech prób.
  assert.ok(w.budzet.stat.usd<.0002,String(w.budzet.stat.usd))
})
test('brak internetu: adapter nie jest wołany ani razu, a niezrozumiałe zdanie dostaje uczciwe „nie wiem”',async()=>{
  const {w,sym}=uklad({},{siec:()=>false}),r=w.rozmowa('filip')
  for(const [i,p] of PYTANIA.entries())assert.equal((await r.powiedz(p)).tresc,WZOR[i])
  const k=await r.powiedz('weź mi tam coś ogarnij z tym czymś')
  assert.equal(k.zamiar,'niejasne');assert.doesNotMatch(k.tresc,/\d/)
  assert.equal(sym.stan.wywolania,0);assert.ok(w.licznik.bezModelu['brak-sieci']>=1)
})
test('internet znika w połowie rozmowy i wraca: rozmowa się nie rwie, odniesienia działają',async()=>{
  let jest=true
  const {w,sym,zegar}=uklad({},{siec:()=>jest}),r=w.rozmowa('filip')
  assert.equal((await r.powiedz('ile km w tym tygodniu')).zrodlo,'model')
  jest=false
  const k=await r.powiedz('a w zeszłym?')
  assert.equal(k.zamiar,'suma');assert.equal(k.zrodlo,'lokalna');assert.match(k.tresc,/zeszłym tygodniu/)
  jest=true;zegar.przesun(20000)
  assert.equal((await r.powiedz('a w grudniu?')).zrodlo,'model')
  assert.equal(sym.stan.wywolania,2)
})
test('model wraca po przerwie: bezpiecznik zamyka się po minucie',async()=>{
  const {w,sym,zegar}=uklad({awaria:'529'}),r=w.rozmowa('filip')
  for(const p of PYTANIA)await r.powiedz(p)
  const poAwarii=sym.stan.wywolania
  sym.stan.awaria=null
  await r.powiedz('porównaj grudzień z listopadem')
  assert.equal(sym.stan.wywolania,poAwarii)
  zegar.przesun(61000)
  assert.equal((await r.powiedz('ile km w grudniu')).zrodlo,'model')
})
test('model odpowiada śmieciami na prośbę o zrozumienie: brak zgadywania',async()=>{
  const {w}=uklad({awaria:'smieci'})
  const k=await w.rozmowa('filip').powiedz('no weź zrób żeby było dobrze z tym wszystkim')
  assert.equal(k.zamiar,'niejasne');assert.equal(k.zrodlo,'lokalna')
})
test('prawdziwy transport jest domyślnie wyłączony: bez jawnej zgody, klucza i limitu nie wyśle niczego',async()=>{
  const wyslane=[],pobierz=async(...a)=>{wyslane.push(a);return {ok:true,status:200,json:async()=>({content:[{type:'text',text:'x'}]})}}
  for(const srodowisko of [{},{WIESLAW_LAB_PLATNE:'tak'},{WIESLAW_LAB_PLATNE:'tak-place'}])assert.throws(()=>transportHaiku({klucz:'',limitWywolan:5,pobierz,srodowisko}),BladModelu)
  assert.throws(()=>transportHaiku({klucz:'atrapa',limitWywolan:5,pobierz,srodowisko:{}}),BladModelu)
  assert.throws(()=>transportHaiku({klucz:'atrapa',limitWywolan:0,pobierz,srodowisko:{WIESLAW_LAB_PLATNE:'tak-place'}}),BladModelu)
  assert.throws(()=>transportHaiku({klucz:'atrapa',limitWywolan:5000,pobierz,srodowisko:{WIESLAW_LAB_PLATNE:'tak-place'}}),BladModelu)
  assert.equal(wyslane.length,0)
  await assert.rejects(()=>adapter('claude-haiku').wywolaj({cel:'wypowiedz',instrukcja:'',rekordy:[],pytanie:{tekst:'x'}}),e=>e.rodzaj==='wylaczony')
})
