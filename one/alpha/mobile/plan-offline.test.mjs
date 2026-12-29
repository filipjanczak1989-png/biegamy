import test from 'node:test'
import assert from 'node:assert/strict'
import * as plan from '../../convergence/bez-internetu.mjs'
const klucz='one-plan-bez-internetu',tryb='one-wspolne-urzadzenie'
const k={konto:'filip',org:'klub',rola:'zawodnik',rewizja:1}
const odcinki=()=>import('../../odcinki.mjs')
const haslo=crypto.randomUUID()
const nowa=await plan.zgoda(k,haslo)
function przygotuj(t){
  const m=new Map()
  globalThis.document={querySelector:()=>({content:'tak'})}
  globalThis.localStorage={getItem:n=>m.get(n)??null,setItem:(n,w)=>m.set(n,w),removeItem:n=>m.delete(n)}
  t.after(()=>{delete globalThis.document;delete globalThis.localStorage})
  return m
}
const data=(od,n)=>new Date(Date.parse(od)+86400000*n).toISOString().slice(0,10)
function api(typ,{od}={}){
  if(typ==='kontekst')return k
  assert.equal(typ,'tydzienPlanu')
  return {od,do:data(od,6),wersje:{trener:1,wlasny:0},jednostki:[{data:od,typ:'Spokojny bieg',metry:7310,opis:'sekret',stan:'wykonany',ocena:5,pomiary:[140],historia:['sekret'],kandydaci:['sekret']}]}
}
const zapis=(teraz,serwer=api,w=nowa)=>plan.synchronizuj(k,serwer,w,{odcinki,teraz})
test('PA3-05 • hasło, zakres danych, niezgodny format, rozdzielenie kont',async t=>{
  const m=przygotuj(t),czas=Date.parse('2026-12-28T10:00Z')
  assert.equal(await zapis(czas),true)
  const kopia=m.get(klucz)
  assert.doesNotMatch(kopia,/Spokojny|sekret|7310|2026-/)
  assert.ok(!kopia.includes(haslo))
  assert.equal(plan.czytajPlan(czas),null)
  await assert.rejects(plan.otworz('inne hasło',czas))
  const p=await plan.otworz(haslo,czas)
  assert.deepEqual(p.dni['2026-12-28'],[{co:'Spokojny bieg · 7,31 km'}])
  assert.equal(Object.keys(p.dni).length,14)
  assert.deepEqual(p.dni['2027-01-01'],[])
  m.set(klucz,JSON.stringify({...JSON.parse(kopia),w:4}))
  assert.equal(await plan.otworz(haslo,czas),null)
  m.set(klucz,kopia)
  plan.tylkoDla('kasia')
  assert.equal(m.size,0)
})
test('PA3-05 • brak miejsca, odmowa, zmiana wersji i niepełny tydzień zachowują poprzedni czas',async t=>{
  const m=przygotuj(t),czas=Date.now()
  await zapis(czas)
  const kopia=m.get(klucz)
  for(const blad of ['426','503','401']){
    await assert.rejects(zapis(czas+1,()=>{throw Error(blad)},null))
  }
  let n=0
  await assert.rejects(zapis(czas+1,(...a)=>({...api(...a),wersje:{trener:++n}}),null))
  await assert.rejects(zapis(czas+1,()=>({}),null))
  localStorage.setItem=()=>{throw Error('QuotaExceededError')}
  assert.equal(await zapis(czas+1,api,null),false)
  assert.equal(m.get(klucz),kopia)
})
test('PA3-05 • współdzielenie i cofnięcie zgody przy oczekiwaniu na odpowiedź',async t=>{
  const m=przygotuj(t),czas=Date.now()
  for(const zmien of [()=>plan.usunPlan(),()=>m.set(tryb,'1')]){
    assert.equal(await zapis(czas),true)
    assert.equal(await zapis(czas+1,(typ,q)=>{if(typ==='kontekst')zmien();return api(typ,q)},null),false)
    assert.equal(m.has(klucz),false)
  }
  assert.equal(await zapis(czas),false)
  assert.equal(plan.wlacz(k.konto),false)
})
test('PA3-05 • Warszawa, północ, tydzień, zmiana roku oraz obie zmiany czasu',async t=>{
  const m=przygotuj(t)
  for(const [utc,d] of [['2026-03-29T00:59Z','2026-03-29'],['2026-03-29T01:01Z','2026-03-29'],['2026-10-25T00:59Z','2026-10-25'],['2026-10-25T01:01Z','2026-10-25'],['2026-12-31T22:59Z','2026-12-31'],['2026-12-31T23:00Z','2027-01-01']]){
    const czas=Date.parse(utc)
    assert.equal(await zapis(czas),true)
    const p=await plan.otworz(haslo,czas)
    assert.deepEqual(Object.keys(p.dni),Array.from({length:14},(_,i)=>data(d,i)))
    assert.equal(plan.aktualna(czas+14*86400000),null)
    assert.equal(m.size,0)
  }
})
test('Mobile Endurance • wersja w pamięci karty tylko po potwierdzonym zapisie planu',async t=>{
  przygotuj(t)
  const wersje=[],opcje={odcinki,potwierdzono:v=>wersje.push(v)}
  assert.equal(await plan.synchronizuj(k,api,nowa,opcje),true)
  assert.equal(wersje.length,1)
  const zmiana=(typ,q)=>typ==='kontekst'?k:{...api(typ,q),wersje:{trener:2,wlasny:0}}
  assert.equal(await plan.synchronizuj(k,zmiana,null,opcje),true)
  assert.notEqual(wersje[0],wersje[1])
  localStorage.setItem=()=>{throw Error('QuotaExceededError')}
  assert.equal(await plan.synchronizuj(k,api,null,opcje),false)
  assert.equal(wersje.length,2)
  assert.ok(!localStorage.getItem(klucz).includes('trener'))
})
test('RC3-04 • 5 km rano i ponownie wieczorem, pora tylko w szyfrogramie',async t=>{
  const m=przygotuj(t),czas=Date.parse('2026-12-28T10:00Z')
  const serwer=(typ,q)=>{
    const x=api(typ,q)
    if(typ==='kontekst')return x
    x.jednostki=['rano','wieczorem','opis prywatny'].map(pora=>({...x.jednostki[0],metry:5000,pora}))
    return x
  }
  assert.equal(await zapis(czas,serwer),true)
  assert.doesNotMatch(m.get(klucz),/wieczorem|opis prywatny|Spokojny bieg/)
  const p=await plan.otworz(haslo,czas)
  assert.deepEqual(p.dni['2026-12-28'],[
    {co:'Spokojny bieg · 5 km · rano',pora:'rano'},
    {co:'Spokojny bieg · 5 km · wieczorem',pora:'wieczorem'},
    {co:'Spokojny bieg · 5 km'}
  ])
})
