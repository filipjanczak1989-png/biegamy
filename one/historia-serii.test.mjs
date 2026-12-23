import test from 'node:test'
import {mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {seriaSQLite} from './seria-sqlite.mjs'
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
  await assert.rejects(api(c,'komentuj',{...q,nr:String(q.nr)}),{kod:400})
  await assert.rejects(api(c,'komentuj',{...q,cel:'demo'}),{kod:409})
  await api(c,'komentuj',q)
  assert.equal((await api(a,'historiaSerii')).wyniki[0].komentarz,r.uwagi[1])
  p.wykonaj(a,'zgoda',{tak:false})
  await assert.rejects(api(c,'historiaSerii',{cel}),{kod:403})
  assert.equal((await api(a,'historiaSerii')).wyniki[0].komentarz,null)
})

test('Bieżący plan i archiwum przy ponownym zleceniu oraz przełomie roku',async t=>{
  const k=klub()
  t.after(k.zamknij)
  let teraz=Date.parse('2026-01-04T22:59:00Z')
  const p=platforma(dane,()=>teraz)
  const a=p.otworz('b2','bm','zawodnik')
  const c=p.otworz('demo','bm','trener')
  const cel='b2'
  const historia=id=>k.sesje(p,id,'historiaSerii',id===c?{cel}:{})
  const porownaj=async oczekiwane=>{
    for(const id of [a,c]){
      const h=await historia(id)
      assert.deepEqual(h.wykonanie,oczekiwane)
      assert.equal(h.zaplanowane,oczekiwane.length)
      assert.equal(h.cel,oczekiwane.filter(w=>w.kroki===16).length)
    }
  }
  const {tydzien,wersja}=p.wykonaj(a,'seria')
  assert.equal(tydzien,'2025-12-29')
  const dzien=1
  const krok=i=>p.wykonaj(a,'krok',{tydzien,dzien,plan:wersja,wersja:i})
  krok(0)
  krok(0)
  await porownaj([{dzien,kroki:1,zapis:false}])
  for(let i=1;i<16;i++)krok(i)
  await porownaj([{dzien,kroki:16,zapis:false}])
  await k.sesje(p,a,'zapisSerii',{tydzien,dzien,wersja})
  await porownaj([{dzien,kroki:16,zapis:true}])
  function zmien(trening){
    const v=p.wykonaj(a,'seria').wersja
    p.wykonaj(c,'szkic',{cel,z:cel,dzien,wersja:v,wersjaZ:v,trening})
    p.wykonaj(c,'zatwierdz',{cel,wersja:v+1})
  }
  zmien('Odpoczynek')
  await porownaj([])
  zmien('Mobilność')
  await porownaj([{dzien,kroki:0,zapis:false}])
  await assert.rejects(k.sesje(p,a,'zapisSerii',{tydzien,dzien,wersja}),{kod:409})
  teraz+=60000
  assert.equal((await historia(a)).tydzien,'2026-01-05')
  assert.deepEqual((await historia(c)).wyniki,[])
  assert.equal((await historia(a)).wyniki[0].aktualna,false)
  await porownaj([{dzien,kroki:0,zapis:false}])
  p.wykonaj(a,'zgoda',{tak:false})
  await assert.rejects(historia(c),{kod:403})
})

test('Bieżąca seria zachowuje status zapisu poza pierwszą stroną historii',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'one-starsze-'))
  const plik=join(dir,'klub.sqlite')
  const serie=join(dir,'serie.sqlite')
  let baza=seriaSQLite(serie)
  let k=klub(plik)
  t.after(()=>{
    k.zamknij()
    baza.zamknij()
  })
  const teraz=()=>Date.parse('2026-03-30T12:00Z')
  const p=platforma(dane,teraz,undefined,baza)
  const a=p.otworz('b2','bm','zawodnik')
  const c=p.otworz('demo','bm','trener')
  const cel='b2'
  function zmien(trening){
    const wersja=p.wykonaj(a,'seria').wersja
    p.wykonaj(c,'szkic',{cel,z:cel,dzien:0,wersja,wersjaZ:wersja,trening})
    p.wykonaj(c,'zatwierdz',{cel,wersja:wersja+1})
  }
  async function wykonaj(dzien){
    const {tydzien,wersja}=p.wykonaj(a,'seria')
    for(let i=0;i<16;i++)p.wykonaj(a,'krok',{tydzien,dzien,plan:wersja,wersja:i})
    await k.sesje(p,a,'zapisSerii',{tydzien,dzien,wersja})
  }
  await wykonaj(1)
  for(let i=0;i<30;i++){
    zmien('Mobilność')
    await wykonaj(0)
    zmien('Odpoczynek')
  }
  const h=await k.sesje(p,a,'historiaSerii',{})
  assert.equal(h.wyniki.length,30)
  assert.equal(h.nastepna,h.wyniki.at(-1).nr)
  const q={przed:h.nastepna}
  const druga=await k.sesje(p,a,'historiaSerii',q)
  assert.equal(druga.wyniki.length,1)
  assert.equal(druga.nastepna,null)
  assert.equal(druga.wyniki[0].aktualna,true)
  assert.ok(druga.wyniki[0].nr<h.nastepna)
  const b=p.otworz('demo','bm','zawodnik')
  await assert.rejects(k.sesje(p,b,'historiaSerii',q),{kod:403})
  await assert.rejects(k.sesje(p,c,'historiaSerii',{...q,cel}),{kod:403})
  await assert.rejects(k.sesje(p,a,'historiaSerii',{przed:1.5}),{kod:400})
  assert.deepEqual(h.wykonanie,[{dzien:1,kroki:16,zapis:true}])
  k.zamknij()
  baza.zamknij()
  baza=seriaSQLite(serie)
  k=klub(plik)
  const po=platforma(dane,teraz,undefined,baza)
  const nowe=po.otworz('b2','bm','zawodnik')
  await assert.rejects(k.sesje(po,a,'historiaSerii',q),{kod:401})
  assert.deepEqual(await k.sesje(po,nowe,'historiaSerii',q),druga)
  const trener=po.otworz('demo','bm','trener')
  assert.deepEqual((await k.sesje(po,trener,'historiaSerii',{cel})).wykonanie,h.wykonanie)
})
