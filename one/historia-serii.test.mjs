import test from 'node:test'
import assert from 'node:assert/strict'
import {klub} from './klub.mjs'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
process.env.TZ='Europe/Warsaw'

test('trener zatwierdza plan, zawodnik wykonuje, zapisuje i sprawdza cel, trener komentuje',async t=>{
  const k=klub()
  t.after(k.zamknij)
  const p=platforma(dane)
  const a=p.otworz('b2','bm','zawodnik')
  const b=p.otworz('demo','bm','zawodnik')
  const c=p.otworz('demo','bm','trener')
  const obcy=p.otworz('solo','klub','trener')
  const cel='b2'
  const api=(s,typ,q={})=>k.sesje(p,s,typ,q)
  p.wykonaj(c,'szkic',{cel,z:cel,dzien:0,wersja:1,wersjaZ:1,trening:'Mobilność'})
  p.wykonaj(c,'zatwierdz',{cel,wersja:2})
  assert.equal(p.wykonaj(a,'wlasne').plan[0],'Mobilność')
  const {tydzien,wersja}=p.wykonaj(a,'seria')
  const param={tydzien,wersja}
  const zapisz=()=>api(a,'zapisSerii',{...param,dzien:0})
  await assert.rejects(zapisz(),{kod:409})
  for(let i=0;i<16;i++)p.wykonaj(a,'krok',{tydzien,dzien:0,plan:wersja,wersja:i})
  assert.deepEqual((await Promise.all([zapisz(),zapisz()])).map(r=>r.nowy),[true,false])
  const h=await api(a,'historiaSerii')
  assert.equal(h.cel,1)
  assert.equal(h.wyniki.length,1)
  assert.equal((await api(b,'historiaSerii')).wyniki.length,0)
  assert.ok((await api(a,'ocenSerie',param)).nowe.includes('pierwszy_krok'))
  assert.deepEqual((await api(a,'ocenSerie',param)).nowe,[])
  assert.equal((await k.medale(p,a,{})).historia.some(w=>w.id==='pierwsza_5tka'),false)
  const r=await api(c,'historiaSerii',{cel})
  const q={cel,nr:r.wyniki[0].nr,wybor:1}
  await assert.rejects(api(obcy,'komentuj',q),{kod:403})
  await api(c,'komentuj',q)
  assert.equal((await api(a,'historiaSerii')).wyniki[0].komentarz,r.uwagi[1])
  p.wykonaj(a,'zgoda',{tak:false})
  await assert.rejects(api(c,'historiaSerii',{cel}),{kod:403})
  assert.equal((await api(a,'historiaSerii')).wyniki[0].komentarz,null)
})
