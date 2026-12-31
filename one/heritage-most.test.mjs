import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
import {portAktywnosci} from './heritage/aktywnosci.mjs'
import {historia} from './heritage/historia.mjs'
import {okresy,wynik} from './heritage/postep.mjs'
import {dziennikOne} from './heritage/one.mjs'
import {most} from './heritage/most.mjs'

const t=Date.parse('2026-03-29T02:00:00Z')
const a={org:'bm',konto:'b2',zatwierdzona:true,typ:'Start',id:'a',wersja:1,metry:5000,sekundy:1500,utc:t,zrodlo:'gps',aktywna:true}
const db=t=>{const d=new DatabaseSync(':memory:');t.after(()=>d.close());return d}

test('ponowne sprawdzenie nie przesuwa znacznika, nawet przy COMMIT zewnętrznej transakcji',ctx=>{
  const d=db(ctx)
  let wersja=1,zmiany=[a],awaria=false,wejscie=false,rewizja=1
  const port=portAktywnosci(d,{zegar:()=>t,autoryzuj:()=>({...a,uzytkownik:'u',rewizja,prawa:['sport']}),
    pobierz:k=>{
      if(wejscie)port(2,'sport')
      if(awaria)throw Error('offline')
      return {...k,wersja,zmiany,kompletna:true}
    }})
  const m=port(1,'sport'),nr=()=>d.prepare('SELECT wersja FROM heritage_rewizje').get().wersja
  wersja++
  d.exec('BEGIN IMMEDIATE')
  assert.throws(m.sprawdzAktualnosc)
  d.exec('COMMIT')
  assert.equal(nr(),1)
  wejscie=true
  assert.throws(()=>port(2,'sport'),{kod:409})
  wejscie=false
  awaria=true
  assert.throws(m.sprawdzAktualnosc,/offline/)
  awaria=false
  for(const z of [{jednostka:'km'},{metry:12},{wersja:2},{zrodlo:'gps2'}]){
    zmiany=[{...a,...z}]
    assert.throws(()=>port(2,'sport'))
  }
  zmiany=[a,{...a,wersja:2,metry:2}]
  const n=port(2,'sport')
  assert.equal(nr(),2)
  assert.throws(m.sprawdzAktualnosc)
  rewizja++
  assert.throws(n.sprawdzAktualnosc,{kod:403})
})

test('rozjemca nie nadpisuje decyzji ani historii wraz z powrotem do 5 km',async ctx=>{
  const h=historia(db(ctx),a),id='pierwsza_5tka'
  await h.ocen({nr:1,teraz:t,zmiany:[a]})
  const q={id,czas:t,stan:'zakwestionowana',powod:'Korekta zegarka',poprzednia:0}
  assert.throws(()=>h.decyzja(()=>null,q))
  h.decyzja(()=>'audyt',q)
  assert.throws(()=>h.decyzja(()=>'audyt',q))
  h.decyzja(()=>'audyt',{...q,stan:'unieważniona',poprzednia:1})
  const zmiany=[a,{...a,wersja:2,metry:4000,sekundy:2000}]
  assert.ok(!(await h.ocen({nr:2,teraz:t,zmiany})).spelnione.includes(id))
  const r=await h.ocen({nr:3,teraz:t,zmiany:[...zmiany,{...a,wersja:3}]})
  assert.ok(r.spelnione.includes(id))
  const b=r.lista.find(b=>b.id===id)
  assert.equal(b.nr,1)
  assert.equal(b.stan,'unieważniona')
  assert.equal(b.decyzje.length,2)
})

test('granice Warszawy, DST, wycofanie, przeniesienie startu i niepełny czas',()=>{
  const b={...a,id:'b',utc:t-7200000,sekundy:null}
  const cele={rok:{metry:10000,starty:2,dni:2,sekundy:1}}
  const r=okresy([a,b,a],t,cele)[2]
  assert.deepEqual(r.osiagniete,['metry','starty'])
  assert.equal(r.dni,1)
  assert.equal(r.sekundy,null)
  const z={...a,wersja:2,utc:Date.parse('2025-12-31T22:59Z')}
  assert.deepEqual(okresy([a,z],t).map(o=>o.metry),[0,0,0])
  assert.equal(okresy([a,{...z,utc:z.utc+60000}],t)[2].metry,5000)
  assert.equal(wynik('km',[a,b,b,{...a,wersja:2,aktywna:false}],b.utc,t,t),5)
})

test('para dostawca i id nie traci ukośników, prefiks i pomiar są niezmienne',ctx=>{
  const d=db(ctx),s={id:'s',rewizja:0}
  const w={...a,czas:1500,dzien:'2026-03-29',id:'c',dostawca:'a/b'}
  const wpisy=[w,{...w,id:'b/c',dostawca:'a'}]
  const historia=wpisy.map(z=>({...z,wersje:[{wersja:1,metry:z.metry,aktywny:true}]}))
  const m={wpisy,historia,wersja:1}
  const k={...a,rola:'zawodnik',wygasa:t+1,rewizja:0}
  const port=dziennikOne(d,{kontekst:()=>k,wykonaj:()=>m},()=>t)
  const ids=()=>port.odczyt(s).zmiany.map(z=>z.id)
  const przed=ids()
  assert.equal(new Set(przed).size,2)
  m.wersja++
  w.czas++
  assert.throws(ids)
  w.czas--
  historia[0].wersje[0].metry=w.metry=10
  assert.throws(ids)
  historia[0].wersje[0].metry=w.metry=5000
  historia[0].wersje.push({wersja:2,metry:5000,aktywny:false})
  wpisy.shift()
  assert.deepEqual(ids(),przed.slice(1))
  k.org='inna'
  assert.notDeepEqual(ids(),przed.slice(1))
  k.zablokowane=true
  assert.throws(ids)
})

test('One, zgoda na zakres, retry, komentarz i wycofanie dostępne przez jedną sesję',async ctx=>{
  let czas=t
  const p=platforma(dane,()=>czas),d=db(ctx)
  let api=most(d,p,()=>czas)
  const login=k=>({id:p.otworz(k,'bm','zawodnik'),rewizja:0})
  const x=login('b2'),y=login('demo'),druga=login('b2')
  const stan={typ:'stan'},sport={typ:'sport'},inbox={typ:'skrzynka'}
  for(const s of [x,y]){
    p.wykonaj(s.id,'importuj',{})
    await assert.rejects(api(s,sport),{kod:409})
    p.wykonaj(s.id,'rozstrzygnij',{wersja:1,decyzja:'duplikat'})
    await api(s,{typ:'profil',nazwa:'Biegacz',widok:'publiczny',klucz:'p'})
  }
  await assert.rejects(api(x,{...stan,konto:'demo'}))
  await api(x,{typ:'zapros',id:'demo',klucz:'z'})
  await api(y,{typ:'akceptuj',id:'b2',klucz:'a'})
  const m=await api(x,sport)
  assert.equal(m.biegi.length,1)
  assert.ok(m.spelnione.includes('pierwsza_5tka'))
  const q={typ:'udostepnij',id:m.biegi[0].id,wersja:2,zgoda:true,widok:'znajomi',pola:'dystans',klucz:'u'}
  for(const z of [{zgoda:false},{wersja:1},{pola:'gps'},{konto:'demo'},{zrodlo:'gps'}])
    await assert.rejects(api(x,{...q,...z}))
  await api(x,q)
  await api(druga,q)
  const wpisy=(await api(y,stan)).wpisy
  assert.equal(wpisy.length,1)
  assert.equal(wpisy[0].tresc,'Trening · 5 km')
  const id=wpisy[0].id,kom={typ:'komentarz',tresc:'<img onerror=alert(1)>',klucz:'k',id}
  await api(y,kom)
  const {nr,wpis:celKomentarza}=(await api(x,inbox)).find(w=>w.typ==='Komentarz')
  assert.equal(celKomentarza,id)
  await assert.rejects(api(y,{typ:'przeczytano',nr}))
  await api(x,{typ:'przeczytano',nr})
  api=most(d,p,()=>czas)
  assert.equal((await api(druga,inbox)).find(w=>w.nr===nr).nowa,false)
  await api(x,{typ:'cofnij',id,klucz:'c'})
  await assert.rejects(api(y,{...kom,klucz:'k2'}))
  assert.equal((await api(y,stan)).wpisy.length,0)
  assert.ok(!(await api(x,inbox)).some(w=>w.nr===nr))
  p.zamknij(x.id)
  await assert.rejects(api(x,stan))
  p.przelacz(y.id,'fit','klub')
  await assert.rejects(api(y,stan))
  czas+=1800001
  await assert.rejects(api(druga,stan))
})

import {uzgodnij,zdarzenia} from './heritage/most.mjs'
import {wyjasnij} from './heritage/akcje.mjs'
test('decyzja One dotyczy tylko importu, rozjemca ma pierwszeństwo, limit nie dowodzi wpłaty',()=>{
  const b={id:'a',stan:'ważna',decyzje:[]}
  const z={id:'a',zrodlo:'import',status:'unieważniona'}
  // „Odznaka zostaje” (Dyrektor, 31.12.2026): korekta treningu nie odbiera odznaki, a ocena z dziennika stoi obok.
  assert.deepEqual([uzgodnij([b],[z])[0].stan,uzgodnij([b],[z])[0].one],['ważna',z])
  assert.equal(uzgodnij([b],[{...z,zrodlo:'mobilność'}])[0].stan,b.stan)
  assert.equal(uzgodnij([{...b,decyzje:[{}]}],[z])[0].stan,b.stan)
  const r=wyjasnij({stan:'otwarte',brutto:{gps:2000,sprzet:4000,recznie:500},metry:5000})
  assert.equal(r.ponadLimity,1500)
  assert.equal(r.wplata,null)
})
test('dziewięć typów skrzynki, różne organizacje, odcięcie widoczności',()=>{
  const stan={kto:'a',osoby:[{id:'a'},{id:'b',znajomy:true},{id:'c'}],
    relacje:[{typ:'zapros',od:'c',do:'a'},{typ:'obserwuj',od:'b',do:'a'},{typ:'znajomi',od:'a',do:'b'}],
    wpisy:[{autor:'a',widok:'znajomi',komentarze:[{autor:'b',id:'k'}]}],
    pojedynki:['oczekuje','koniec'].map((stan,id)=>({stan,id,od:'b',do:'a'}))}
  const lista=org=>zdarzenia(org,stan,[{id:'b',stan:'ważna'}],[{osiagniete:['metry']}],[{procent:100}])
  assert.equal(new Set(lista('bm').map(w=>w.nr)).size,9)
  assert.deepEqual(lista('bm'),lista('bm'))
  assert.ok(lista('bm').every(w=>!lista('inna').some(z=>w.nr===z.nr)))
  stan.osoby=[{id:'a'}]
  assert.equal(lista('bm').length,3)
})
