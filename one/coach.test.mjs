import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {dane} from './dane.mjs'
import {platforma} from './platforma.mjs'
import {seriaSQLite} from './seria-sqlite.mjs'

const q={cel:'b2',z:'demo',caly:true,wersja:1,wersjaZ:1}
function proba(t){
  const plik=join(mkdtempSync(join(tmpdir(),'one-plan-')),'plan.db')
  let baza
  t.after(()=>baza?.zamknij())
  return (konfiguracja=dane)=>{
    baza?.zamknij()
    baza=seriaSQLite(plik)
    const p=platforma(konfiguracja,()=>Date.parse('2026-03-05T19:00Z'),null,baza)
    const c=p.otworz('demo','bm','trener')
    const a=p.otworz('b2','bm','zawodnik')
    const trener=(typ,q={})=>p.wykonaj(c,typ,q)
    return {p,c,a,trener,profil:()=>trener('pulpit',{cel:'b2'}).profil}
  }
}
test('kopia i zamiana zachowują szkic, decyzję, historię i parametry po restartach',t=>{
  const otworz=proba(t)
  const x=otworz()
  const stary=x.profil()
  x.trener('szkic',q)
  const y=otworz()
  assert.deepEqual(y.p.wykonaj(y.a,'wlasne').plan,stary.plan)
  assert.equal(y.profil().szkic?.z,'demo')
  assert.throws(()=>y.p.wykonaj(x.c,'plan'),{kod:401})
  y.trener('zatwierdz',{cel:q.cel,wersja:2})
  assert.throws(()=>y.trener('zatwierdz',{cel:q.cel,wersja:2}),{kod:409})
  const z=otworz()
  assert.equal(z.profil().historia.length,1)
  assert.equal(z.profil().tempo,stary.tempo)
  assert.equal(z.profil().cel,stary.cel)
  assert.deepEqual(z.profil().historia[0].przed,stary.plan)
  z.trener('szkic',{cel:'b2',z:'b2',wersja:3,wersjaZ:3,dzien:1,przenies:2})
  const v=otworz()
  v.trener('odrzuc',{cel:q.cel,wersja:4})
  const po=otworz().profil()
  assert.equal(po.szkic,null)
  assert.deepEqual(po.historia.map(w=>w.typ),['zatwierdz','odrzuc'])
  assert.deepEqual(po.plan,po.historia[0].propozycja)
})
test('cofnięcie zgody nie pozwala przywrócić szkicu po ponownym logowaniu',t=>{
  const otworz=proba(t)
  const x=otworz()
  x.trener('szkic',q)
  x.p.wykonaj(x.a,'zgoda',{tak:false})
  const y=otworz()
  assert.throws(()=>y.trener('raportSerii',{cel:'b2'}),{kod:403})
  y.p.wykonaj(y.a,'zgoda',{tak:true})
  const z=otworz()
  assert.equal(z.profil().szkic,null)
  assert.throws(()=>z.trener('zatwierdz',{cel:'b2',wersja:4}),{kod:409})
})

test('wycofanie zgody źródła anuluje oczekującą kopię także po restarcie',t=>{
  const otworz=proba(t)
  const x=otworz()
  x.trener('szkic',q)
  const s=x.p.otworz('demo','bm','zawodnik')
  x.p.wykonaj(s,'zgoda',{tak:false})
  assert.equal(x.profil().szkic,null)
  const y=otworz()
  assert.equal(y.profil().szkic,null)
  assert.throws(()=>y.trener('zatwierdz',{cel:q.cel,wersja:2}),{kod:409})
})

import {klub} from './klub.mjs'
test('raport po zmianie roli i restarcie, komentarz i odtworzenie wymagające decyzji',async t=>{
  const otworz=proba(t)
  const plik=join(mkdtempSync(join(tmpdir(),'one-sezon-')),'klub.db')
  let k=klub(plik)
  t.after(()=>k.zamknij())
  const x=otworz()
  const stary=x.profil().plan
  x.trener('szkic',q)
  x.trener('zatwierdz',{cel:'b2',wersja:2})
  const {tydzien,wersja}=x.p.wykonaj(x.a,'seria')
  for(let i=0;i<16;i++)x.p.wykonaj(x.a,'krok',{tydzien,dzien:1,plan:wersja,wersja:i})
  await k.sesje(x.p,x.a,'zapisSerii',{tydzien,dzien:1,wersja},Date.parse('2025-12-31T23:10Z'))
  const cel='b2'
  const h=await k.sesje(x.p,x.c,'historiaSerii',{cel})
  await k.sesje(x.p,x.c,'komentuj',{cel,nr:h.wyniki[0].nr,wybor:1})
  k.zamknij()
  k=klub(plik)
  const {p,c,a}=otworz()
  const sezon=(s,rok=null)=>k.sesje(p,s,'sezon',{cel,rok})
  const w=p.przelacz(c,'bm','wlasciciel')
  await assert.rejects(sezon(w),{kod:403})
  await assert.rejects(sezon(c),{kod:401})
  await assert.rejects(sezon(a),{kod:403})
  const r=p.przelacz(w,'bm','trener')
  const raport=await sezon(r)
  assert.deepEqual(raport.miesiace.map(m=>[m.miesiac,m.zapisy,m.uwagi]),[['2026-03',0,0],['2026-01',1,1]])
  await assert.rejects(sezon(r,2025),{kod:400})
  const przywroc={cel,z:cel,wersja:3,wersjaZ:3,przywroc:2}
  p.wykonaj(r,'szkic',przywroc)
  assert.notDeepEqual(p.wykonaj(a,'wlasne').plan,stary)
  p.wykonaj(r,'zatwierdz',{cel,wersja:4})
  assert.deepEqual(p.wykonaj(a,'wlasne').plan,stary)
  assert.throws(()=>p.wykonaj(r,'szkic',przywroc),{kod:409})
  p.wykonaj(a,'zgoda',{tak:false})
  await assert.rejects(sezon(r),{kod:403})
})

import {grupa} from './zespol.mjs'
test('kopiowanie spoza strony wyników zachowuje parametry i sprawdza ponownie wersję źródła',()=>{
  for(const n of [5,25,100,500]){
    const p=platforma(grupa(n))
    const c=p.otworz('demo','bm','trener')
    const pulpit=tekst=>p.wykonaj(c,'pulpit',{tekst})
    const cel=pulpit('Zawodnik '+String(n).padStart(2,'0')).profil
    const z=pulpit('Zawodnik 01').profil
    p.wykonaj(c,'szkic',{...q,cel:cel.id,z:z.id})
    p.wykonaj(c,'szkic',{cel:z.id,z:z.id,wersja:1,wersjaZ:1,dzien:1,trening:'Odpoczynek'})
    assert.throws(()=>p.wykonaj(c,'zatwierdz',{cel:cel.id,wersja:2}),{kod:409})
    assert.equal(pulpit(cel.nazwa).profil.tempo,cel.tempo)
    assert.deepEqual(pulpit(cel.nazwa).profil.plan,cel.plan)
  }
})
