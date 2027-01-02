import test from 'node:test'
import assert from 'node:assert/strict'
import {ocena} from './odznaki.mjs'
import {dane} from './dane.mjs'
import {platforma} from './platforma.mjs'
import {klub} from './klub.mjs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdtempSync,rmSync} from 'node:fs'
process.env.TZ='Europe/Warsaw'
const teraz=Date.parse('2026-09-20T21:59:59Z')
const bieg={id:'a',typ:'Spokojny',utc:teraz-3600000,metry:5000,zrodlo:'gps'}
test('oryginalny próg i okno wyzwania również w dniu przyznania',async()=>{
  const wynik=await ocena([bieg,bieg],teraz)
  assert.ok(wynik.includes('pierwsza_5tka'))
  assert.ok(!wynik.includes('pierwsze_10km'))
  assert.ok(wynik.includes('razem_wrzesien_2026'))
  assert.ok(!(await ocena([bieg],teraz+1000)).includes('razem_wrzesien_2026'))
  assert.ok(!(await ocena([{...bieg,metry:4999}],teraz)).includes('pierwsza_5tka'))
  assert.ok((await ocena([{...bieg,metry:100000}],teraz)).includes('100km_wrzesien_2026'))
  assert.deepEqual(await ocena(['gra','symulacja'].map(zrodlo=>({...bieg,zrodlo})),teraz),[])
  await assert.rejects(ocena([bieg,{...bieg,metry:7000}],teraz))
})
test('dwa żądania, odrzucony import, cofnięcie, ponowienie i historia po restarcie',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'one-medale-'))
  const plik=join(dir,'klub.db')
  let k=klub(plik)
  t.after(()=>{k.zamknij();rmSync(dir,{recursive:true})})
  const p=platforma(dane)
  const a=p.otworz('b2','bm','zawodnik')
  const b=p.otworz('demo','bm','zawodnik')
  const c=p.otworz('demo','bm','trener')
  const policz=wersja=>k.medale(p,a,{wersja})
  await assert.rejects(k.medale(p,c,{}),{kod:403})
  await assert.rejects(k.medale(p,a,{id:'pierwszy_krok'}),{kod:400})
  p.wykonaj(a,'importuj')
  await assert.rejects(policz(1),{kod:409})
  const decyzja=(wersja,decyzja)=>p.wykonaj(a,'rozstrzygnij',{wersja,decyzja})
  decyzja(1,'duplikat')
  const r=await Promise.all([policz(2),policz(2)])
  assert.deepEqual(r.flatMap(x=>x.nowe),['nowy_rok','pierwsza_5tka','pierwszy_krok','zimowy_wojownik'])
  decyzja(2,'cofnij')
  await assert.rejects(policz(2),{kod:409})
  decyzja(3,'osobny')
  k.zamknij()
  k=klub(plik)
  assert.deepEqual((await policz(4)).nowe,[])
  assert.deepEqual((await k.medale(p,a,{})).historia,r[0].historia)
  assert.deepEqual((await k.medale(p,b,{})).historia,[])
})
