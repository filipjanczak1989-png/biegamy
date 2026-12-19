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
