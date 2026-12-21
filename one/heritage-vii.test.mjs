import test from 'node:test'
import assert from 'node:assert/strict'
import {klub} from './klub.mjs'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
import {wyzwania} from './odznaki.mjs'
import {postep} from './heritage/postep.mjs'
import {rejestr,grupa,zgodne,proba} from './heritage/ciaglosc.mjs'
import {kluczDaty} from './heritage/dzien.mjs'
import {kluczDaty as oryginal} from '../supabase/functions/_shared/reguly-treningow.mjs'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'

const czas=()=>Date.parse('2026-01-01T10:00Z')
function sesje(t){
  const plik=mkdtempSync(tmpdir()+'/ciaglosc-')+'/k.db'
  const p=platforma(dane,czas)
  const a=p.otworz('b2','bm','zawodnik'),b=p.otworz('demo','bm','zawodnik'),tr=p.otworz('demo','bm','trener')
  let k=klub(plik)
  t.after(()=>k.zamknij())
  const api=s=>(typ,q={})=>typ==='seria'?p.wykonaj(s,typ,q):k.wykonaj(p,s,typ,q)
  return {a,b,tr,p,api,restart(){k.zamknij();k=klub(plik)}}
}

test('VII • anonimowa mobilność z reakcjami, restart i wycofanie',async t=>{
  const {p,api,a,b,tr,restart}=sesje(t)
  p.wykonaj(tr,'szkic',{cel:'b2',z:'b2',dzien:0,wersja:1,wersjaZ:1,trening:'Mobilność'})
  p.wykonaj(tr,'zatwierdz',{cel:'b2',wersja:2})
  const q={dzien:0,tydzien:'2025-12-29',wersja:3}
  for(let i=0;i<16;i++)p.wykonaj(a,'krok',{...q,plan:3,wersja:i})
  api(a)('publikacja',q)
  const [w]=(await grupa(api(b))).tablica
  assert.ok(!('autor' in w||'konto' in w))
  api(b)('reakcja',{nr:w.nr})
  api(b)('wsparcie',{nr:w.nr})
  restart()
  const [moj]=(await grupa(api(a))).tablica
  assert.equal(moj.reakcje,1)
  assert.equal(moj.wsparcie,1)
  api(a)('wycofaj',q)
  restart()
  assert.deepEqual((await grupa(api(b))).tablica,[])
  assert.equal((await grupa(api(a))).tablica[0].wycofany,true)
  await assert.rejects(grupa(api(tr)))
})

test('VII • World zachowuje pierwsze zamknięcie i nie zasila zbiórki',async t=>{
  const {p,a,b,api,restart}=sesje(t)
  const q={kanal:'a'.repeat(32),nr:1,zrodlo:'symulacja',metry:120,punkty:20}
  p.wykonaj(a,'wynikGry',q)
  const w=await proba(api(a),true)
  restart()
  p.wykonaj(a,'wynikGry',{...q,nr:2,zrodlo:'gra'})
  assert.deepEqual(await proba(api(a),true),w)
  assert.equal(w.zaliczono,false)
  assert.equal((await proba(api(b))).stan,'brak')
  await assert.rejects(proba(()=>({...w,zaliczono:true})))
})

test('VII • archiwum zachowuje kolejność, osobne okna i zapisy bez wersji',()=>{
  const id='pierwszy_krok'
  const z={id,zrodlo:'import',data:'2026-01-01',status:'przyznana',wersja:1}
  const one={historia:[{id,dzien:z.data},{id:'starszy',dzien:z.data}],nieustalone:true,
    zmiany:[z,{...z,status:'unieważniona',wersja:2},{...z,zrodlo:'mobilność'},{...z,id:'osierocony'}]}
  const h=[{id,stan:'zakwestionowana',decyzje:[{nr:1}]}]
  const przed=structuredClone([one,h])
  const r=rejestr(one,h)
  assert.deepEqual(r,rejestr(one,h))
  assert.deepEqual([one,h],przed)
  assert.deepEqual(r.proby.map(w=>w.wspolna),[true,false,false])
  assert.deepEqual(r.proby.map(w=>w.stan),['przyznana','starszy zapis bez metadanych','brak zapisu nadania'])
  assert.deepEqual(r.proby[0].zmiany,one.zmiany.slice(0,3))
  assert.equal(r.nieustalone,true)
  assert.equal(rejestr({...one,zmiany:one.zmiany.slice(0,2)},h).proby[0].stan,'unieważniona')
})

test('VII • próg, daty i identyfikatory wydarzeń muszą się zgadzać',()=>{
  const a=postep([],czas()).archiwum
  assert.ok(zgodne(a,[...wyzwania].reverse()))
  for(const k of ['id','od','koniec','km'])assert.ok(!zgodne(a,[{...a[0],[k]:null},...a.slice(1)]))
  assert.ok(!zgodne(a,[a[0],a[0]]))
  assert.ok(!zgodne(a,a.slice(1)))
})

test('VII • dni warszawskie zgodne z oryginałem przy obu zmianach czasu',()=>{
  for(const t of ['2026-03-29','2026-10-25']){
    for(let i=-6;i<=28;i++){
      const d=new Date(Date.parse(t)+i*3600000)
      for(const v of [d,d.getTime(),d.toISOString()])assert.equal(kluczDaty(v),oryginal(v))
    }
  }
})
