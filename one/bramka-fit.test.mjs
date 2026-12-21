import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {klub} from './klub.mjs'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
import {czytajFit,probnyHash,kroki,proponuj} from './lapy.mjs'
import {probaFit} from './syntetyczny-fit.mjs'

function proba(t){
  const plik=join(mkdtempSync(join(tmpdir(),'one-bramka-')),'klub.db')
  let k,p,a,c,b
  function restart(){
    k?.zamknij()
    k=klub(plik)
    p=platforma(dane,Date.now,null,null,k.korekty,k.wyniki,k.importy.odczyt)
    a=p.otworz('b2','bm','zawodnik')
    b=p.otworz('b2','bm','zawodnik')
    c=p.otworz('demo','bm','trener')
    return {k,p,a,b,c,port:k.importy.port(p),restart,stan:()=>p.wykonaj(a,'porownaj')}
  }
  t.after(()=>k.zamknij())
  return restart()
}
const tel={id:'a',utc:Date.parse('2026-03-03T08:00Z'),strefa:'Europe/Warsaw',metry:5000,czas:1670,ruch:1500}
test('Dwie aktywności telefonu • rekonstrukcja One, rewizje, restart i izolacja',async t=>{
  const {p,k,a,b,c,stan,restart}=proba(t)
  const drugi={...tel,id:'b',utc:tel.utc+3600000}
  const dodaj=w=>k.importy.telefon(p,a,w)
  dodaj(tel)
  dodaj(drugi)
  const przed=stan()
  assert.equal(przed.wpisy.length,2)
  assert.equal(przed.wersja,2)
  const q={operacja:'opis',wersja:2,dostawca:'telefon',id:'b',opis:{nazwa:'Drugi bieg',czas:1780,ruch:1600}}
  await k.koryguj(p,a,q)
  await assert.rejects(k.koryguj(p,b,q),{kod:409})
  assert.throws(()=>dodaj({...drugi,metry:6000}),{kod:409})
  dodaj(drugi)
  const po=stan()
  assert.equal(po.wersja,3)
  assert.deepEqual(po.historia[0],przed.historia[0])
  assert.deepEqual(po.wpisy[0],przed.wpisy[0])
  assert.equal(po.wpisy[1].nazwa,'Drugi bieg')
  assert.equal(po.raport.tempo,310)
  assert.deepEqual(po.historia[1].wersje.map(z=>z.czas),[1670,1780])
  assert.deepEqual(p.wykonaj(c,'raportBiegu',{cel:'b2'}),po)
  for(const s of [p.otworz('demo','bm','zawodnik'),p.otworz('s1','klub','zawodnik')]){
    assert.equal(p.wykonaj(s,'porownaj').wpisy.length,0)
    await assert.rejects(k.koryguj(p,s,q))
  }
  const n=restart()
  n.k.importy.telefon(n.p,n.a,drugi)
  assert.deepEqual(n.stan(),po)
  n.p.wykonaj(n.a,'zgoda',{tak:false})
  assert.throws(()=>n.p.wykonaj(n.c,'raportBiegu',{cel:'b2'}),{kod:403})
})
