// Czwarte miejsce dla alarmu: urządzenie osoby (J17-02). Tu reguły pamięci i rozmowa z prawdziwym serwerem. Ekran sprawdza convergence/proba-ochrony.py.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,wyjasnij} from './convergence/swiat-fit.mjs'
import {otwarta,oddaj,zapamietaj,zapomnij} from './ochrona-urzadzenia.mjs'
const magazyn=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>void m.set(k,String(v)),removeItem:k=>void m.delete(k),wszystko:()=>JSON.stringify([...m])}}
const urzadzenie=t=>{for(const n of ['localStorage','sessionStorage']){const bylo=Object.getOwnPropertyDescriptor(globalThis,n);Object.defineProperty(globalThis,n,{value:magazyn(),configurable:true,writable:true});t.after(()=>bylo?Object.defineProperty(globalThis,n,bylo):delete globalThis[n])}}
const NR=()=>'112-'+(Date.now()-60000)

test('urządzenie pamięta tylko alarm, którego serwer nie utrwalił, osobno dla każdego konta, bez słów i nie dłużej niż 30 dni',t=>{
  urzadzenie(t)
  assert.equal(zapamietaj('ania',{dla:'ania',poziom:'112',nr:NR()}),false,'serwer ma go na dysku')
  assert.equal(otwarta('ania'),null)
  const nr=NR()
  assert.equal(zapamietaj('ania',{dla:'ania',poziom:'112',nr,nietrwale:true,tekst:'boli mnie w klatce'}),true)
  assert.deepEqual(otwarta('ania'),{dla:'ania',poziom:'112',nr})
  assert.equal(otwarta('ela'),null)
  assert.doesNotMatch(localStorage.wszystko(),/klatce/)
  zapomnij('ania')
  assert.deepEqual([otwarta('ania'),localStorage.getItem('one-ochrona')],[null,null])
  localStorage.setItem('one-ochrona',JSON.stringify({ania:{poziom:'112',nr:'112-'+(Date.now()-31*86400000)}}))
  assert.equal(otwarta('ania'),null)
  localStorage.setItem('one-ochrona','{zepsute')
  assert.equal(otwarta('ania'),null)
})
test('na urządzeniu wspólnym alarm zostaje w karcie, a nie na dysku telefonu',t=>{
  urzadzenie(t)
  localStorage.setItem('one-wspolne-urzadzenie','1')
  zapamietaj('ania',{dla:'ania',poziom:'kryzys',nr:'kryzys-'+Date.now(),nietrwale:true})
  assert.equal(localStorage.getItem('one-ochrona'),null)
  assert.ok(sessionStorage.getItem('one-ochrona'))
  zapomnij('ania')
})
test('serwer zgubił alarm: urządzenie oddaje go przed planem. Sprawy zamkniętej gdzie indziej i cudzej nie przywraca',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok,post}=x.s
  urzadzenie(t)
  await ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-23',typ:'Interwały',metry:6200,wersja:0},await x.wejdz('piotr','trener'))
  const a=await x.wejdz('ania'),api=s=>(typ,q)=>ok(typ,q,s),stoi=async()=>Boolean((await ok('tydzienPlanu',{},await x.wejdz('ania'))).wstrzymane)
  assert.equal(await oddaj('ania',api(a)),'nic')
  zapamietaj('ania',{dla:'ania',poziom:'112',nr:NR(),nietrwale:true})
  assert.equal(await stoi(),false)
  assert.equal(await oddaj('ania',api(a)),'oddana')
  assert.equal(await stoi(),true)
  assert.equal(otwarta('ania'),null,'serwer potwierdził zapis')
  await x.restart()
  assert.equal(await stoi(),true)
  // Osoba zamyka sprawę na innym urządzeniu, a to jeszcze o niej pamięta.
  const stary=(await ok('czeslawStart',{miejsce:'ogolne'},await x.wejdz('ania'))).wyjasnienie.nr
  zapamietaj('ania',{dla:'ania',poziom:'112',nr:stary,nietrwale:true})
  x.czas(Date.now()+60000)
  await wyjasnij(x.s,await x.wejdz('ania'))
  assert.equal(await oddaj('ania',api(await x.wejdz('ania'))),'oddana')
  assert.equal(await stoi(),false)
  // Cudzy numer niczego nie zmienia, a śmieci odpadają.
  await ok('czeslawStart',{miejsce:'ogolne',ostroznosc:{dla:'ela',poziom:'112',nr:NR()}},await x.wejdz('ania'))
  assert.equal(await stoi(),false)
  for(const zly of [{dla:'ania',poziom:'zmyslony',nr:NR()},{dla:'ania',poziom:'112',nr:'x'},{dla:'ania',poziom:'112',nr:NR(),nadmiar:1},'112'])assert.equal((await post('czeslawStart',{miejsce:'ogolne',ostroznosc:zly},await x.wejdz('ania'))).s,400)
})
// Osobna droga: okno rozmowy otwarte, zanim ekran „Dziś” zdążył oddać alarm. Podłożona usterka nr 436 (30.12.2026) przechodziła, bo sprawdzaliśmy tylko tamtą.
test('pierwsze otwarcie okna rozmowy też oddaje alarm z urządzenia, zanim pokaże odprawę',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s
  urzadzenie(t)
  await ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-23',typ:'Interwały',metry:6200,wersja:0},await x.wejdz('piotr','trener'))
  const a=await x.wejdz('ania'),stoi=async()=>Boolean((await ok('tydzienPlanu',{},await x.wejdz('ania'))).wstrzymane)
  assert.equal(await stoi(),false)
  const w=await ok('czeslawStart',{miejsce:'ogolne',ostroznosc:{dla:'ania',poziom:'112',nr:NR()}},a)
  assert.equal(w.wyjasnienie?.blokada,true,JSON.stringify(w.wyjasnienie))
  assert.equal(await stoi(),true)
})
test('serwer nie odpowiada: wpis zostaje na urządzeniu, a wynik mówi, że sprawa czeka',async t=>{
  urzadzenie(t)
  const nr=NR()
  zapamietaj('ania',{dla:'ania',poziom:'112',nr,nietrwale:true})
  assert.equal(await oddaj('ania',async()=>{throw Error('503')}),'czeka')
  assert.equal(otwarta('ania').nr,nr)
  assert.equal(await oddaj('ania',async()=>({ostroznosc:{dla:'ania',poziom:'112',nr,nietrwale:true}})),'czeka','serwer trzyma go tylko w pamięci')
  assert.equal(await oddaj('ania',async()=>({})),'oddana')
})
