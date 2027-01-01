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
  assert.equal(rejestr({...one,zmiany:one.zmiany.slice(0,2)},h).proby[0].stan,'przyznana · po korekcie')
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

import {wybor,pasuje,czasStartu} from './heritage/ciaglosc.mjs'
import {probaMigracji} from './heritage/proba-migracji.mjs'
import {DatabaseSync} from 'node:sqlite'
import {most} from './heritage/most.mjs'

test('VII • 2500 treningów, maksymalnie 10 na ekran, bez pól technicznych i starych kursorów',()=>{
  const lista=Array.from({length:2500},(_,i)=>({id:String(i),ext:'prywatne',utc:i}))
  let strona=wybor(lista,1)
  const ids=[]
  for(;;){
    assert.equal(strona.biegi.length,10)
    for(const b of strona.biegi){
      assert.ok(!('ext' in b))
      ids.push(b.id)
    }
    if(!strona.nastepna)break
    strona=wybor(lista,1,strona.nastepna)
  }
  assert.deepEqual(ids,lista.map(x=>x.id).reverse())
  assert.throws(()=>wybor(lista,2,{wersja:1,od:10}),{kod:409})
  assert.throws(()=>wybor(lista,2,{wersja:2,od:-10}),{kod:400})
})

test('VII • wybór nie uruchamia oceny medali, odmawia podmiany użytkownika i starej sesji',async t=>{
  const {p,a}=sesje(t)
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  const h=most(db,p,czas,()=>assert.fail('Nadmiarowa ocena'))
  const s={id:a,rewizja:p.kontekst(a).rewizja},q={typ:'strona',lista:'treningi',po:null}
  const strona=await h(s,q)
  assert.deepEqual(strona.biegi,[])
  await assert.rejects(h(s,{...q,konto:'demo'}),{kod:400})
  await assert.rejects(h({...s,rewizja:-1},q),{kod:403})
})

test('VII • wyniki zawodów, brak domniemania ukończenia i odrębne filtry',()=>{
  const w={nazwa:'Łódź',data:'2026-09-10',zgloszenie:true,stan:'DNS',wynikMs:null}
  assert.ok(pasuje(w,'DNS','łódź'))
  assert.ok(pasuje(w,'zgloszenie','09-10'))
  for(const f of ['ukończenie','wynik','rekord','DNF'])assert.ok(!pasuje(w,f,''))
  assert.equal(czasStartu(3601002),'1:00:01,002')
  assert.throws(()=>czasStartu(null))
})

test('VII • cztery archiwa, zdarzenia poza kolejnością, ponowienie i rollback',()=>{
  const a={org:'a',uid:'ten-sam',athlete:'z',proba:true},b={...a,org:'b'}
  const wpis=(rodzaj,nr,dane)=>({...a,id:rodzaj+nr,rodzaj,dane:{klucz:'x',czas:nr,nr,...dane}})
  const post=(nr,stan)=>wpis('tablica',nr,{stan,zasieg:'grupa'})
  const medal=(nr,status)=>wpis('próba',nr,{status,zrodlo:'mobilność',id:'pierwszy_krok'})
  const world=wpis('world',1,{stan:'archiwum',zrodlo:'gra',zaliczono:false})
  const h=[post(1,'publikacja'),post(2,'reakcja'),post(3,'wsparcie'),post(4,'wycofanie'),
    medal(1,'przyznana'),medal(2,'unieważniona'),world,wpis('wyzwanie',1,{...wyzwania[0],klucz:wyzwania[0].id})]
  const razem=[...h,...h.map(z=>({...z,...b}))]
  const r=probaMigracji([a,b],[...razem,...razem].reverse())
  assert.equal(r.po,probaMigracji([a,b],razem).przed)
  assert.equal(r.powtorzenia,16)
  assert.equal(r.bilans.length,8)
  assert.equal(r.pozostalo,0)
  for(const z of [post(5,'reakcja'),medal(4,'przyznana'),{...world,dane:{...world.dane,zaliczono:true}},
    {...world,dane:{...world.dane,kwota:NaN}},{...h[0],id:'inne'}])
    assert.throws(()=>probaMigracji([a],[...h,z]))
})
