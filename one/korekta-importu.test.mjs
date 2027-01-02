import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {klub} from './klub.mjs'
import {platforma} from './platforma.mjs'
import {archiwum} from './archiwum.mjs'
import {dane} from './dane.mjs'
import {celTygodnia} from './cele.mjs'
process.env.TZ='Europe/Warsaw'

test('korekta wpływa na raport obu ról, odznakę i cel, wycofanie i przywrócenie po restarcie',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'one-korekta-'))
  let k,d,p,s,c
  function uruchom(){
    k=klub(join(dir,'klub.db'))
    d=archiwum(join(dir,'decyzje.db'))
    p=platforma(dane,Date.now,d,null,k.korekty)
    s=p.otworz('b2','bm','zawodnik')
    c=p.otworz('demo','bm','trener')
  }
  function stop(){
    k.zamknij()
    d.zamknij()
  }
  uruchom()
  t.after(stop)
  const odczyt=()=>p.wykonaj(s,'porownaj')
  const raport=()=>p.wykonaj(c,'raportBiegu',{cel:'b2'})
  const korekta=(operacja,metry,wersja,dostawca='telefon')=>k.koryguj(p,s,{operacja,dostawca,wersja,...(metry===null?{}:{metry})})
  const status=async()=> (await k.medale(p,s,{})).zmiany.filter(z=>z.id==='pierwsza_5tka').at(-1)?.status
  p.wykonaj(s,'importuj')
  await assert.rejects(korekta('dystans',4000,1),{kod:409})
  p.wykonaj(s,'rozstrzygnij',{decyzja:'duplikat',wersja:1})
  await k.medale(p,s,{wersja:2})
  assert.equal(await status(),'przyznana')
  await assert.rejects(korekta('dystans',1,2,'zegarek'),{kod:400})
  await assert.rejects(korekta('dystans',-1,2),{kod:400})
  await assert.rejects(k.koryguj(p,c,{}),{kod:403})
  const rownolegle=await Promise.allSettled([korekta('dystans',4000,2),korekta('dystans',4000,2)])
  assert.equal(rownolegle.filter(x=>x.status==='fulfilled').length,1)
  assert.equal(rownolegle.find(x=>x.status==='rejected').reason.kod,409)
  assert.equal(await status(),'unieważniona')
  assert.deepEqual(raport(),odczyt())
  assert.equal(raport().raport.tempo,375)
  assert.equal(celTygodnia({cel:raport().cel,metry:raport().wpisy.map(w=>w.metry)}).pozostalo,26000)
  await korekta('wycofaj',null,3)
  stop()
  uruchom()
  assert.equal(odczyt().raport.liczba,0)
  assert.equal(raport().raport.tempo,null)
  await korekta('przywroc',null,4)
  assert.equal(odczyt().raport.metry,4000)
  assert.deepEqual((await korekta('dystans',5000,5)).nowe,[])
  assert.equal(await status(),'przyznana')
  assert.equal(odczyt().historia[0].wersje.length,5)
  const decyzja=decyzja=>p.wykonaj(s,'rozstrzygnij',{decyzja,wersja:odczyt().wersja})
  decyzja('cofnij')
  decyzja('osobny')
  await korekta('dystans',4000,8)
  await korekta('dystans',5500,9,'zegarek')
  assert.equal(await status(),'przyznana')
  decyzja('cofnij')
  stop()
  uruchom()
  const para=odczyt().para
  assert.equal(para.podobne[0].stan.metry,4000)
  assert.equal(para.wpis.metry,4990)
  assert.equal(para.wpis.stan.metry,5500)
  assert.equal(para.wpis.stan.aktywny,true)
  assert.equal(para.wpis.stan.wersja,2)
  assert.deepEqual(raport().para,para)
  para.wpis.stan.metry=0
  assert.equal(odczyt().para.wpis.stan.metry,5500)
  assert.equal(odczyt().raport.metry,4000)
  assert.equal((await k.medale(p,s,{})).nieustalone,true)
  decyzja('duplikat')
  stop()
  uruchom()
  assert.equal(await status(),'unieważniona')
  assert.equal(raport().raport.metry,4000)
  decyzja('cofnij')
  decyzja('osobny')
  await korekta('wycofaj',null,odczyt().wersja,'zegarek')
  decyzja('cofnij')
  stop()
  uruchom()
  assert.equal(odczyt().para.wpis.stan.aktywny,false)
  assert.equal(odczyt().para.wpis.stan.metry,5500)
  decyzja('osobny')
  assert.equal(raport().raport.liczba,1)
  assert.equal(raport().raport.metry,4000)
  assert.equal(odczyt().historia[1].wersje.at(-1).aktywny,false)
  assert.equal(p.wykonaj(p.otworz('f1','fit','zawodnik'),'porownaj').raport.liczba,0)
  p.wykonaj(s,'zgoda',{tak:false})
  assert.throws(raport,{kod:403})
})

test('Korekta jest związana z konkretnym wpisem. Stara komenda dotyczy tylko pierwotnej próby',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'one-id-'))
  const otworz=(staryFormat=false)=>{
    const k=klub(join(dir,'klub.db')),d=archiwum(join(dir,'decyzje.db'))
    const p=platforma(dane,Date.now,d,null,staryFormat?(...args)=>k.korekty(...args).map(({id,...stare})=>stare):k.korekty)
    const s=p.otworz('b2','bm','zawodnik')
    return {p,s,k,stop:()=>{k.zamknij();d.zamknij()}}
  }
  const {p,s,k,stop}=otworz()
  const q={operacja:'dystans',dostawca:'telefon',wersja:2,metry:4800}
  try{
    p.wykonaj(s,'importuj')
    p.wykonaj(s,'rozstrzygnij',{decyzja:'osobny',wersja:1})
    for(const id of ['inny','',null,42]){
      await assert.rejects(k.koryguj(p,s,{...q,id}),{kod:400})
      assert.equal(p.wykonaj(s,'porownaj').wersja,2)
      assert.deepEqual(k.korekty('bm','b2'),[])
    }
    await k.koryguj(p,s,{...q,id:'proba'})
    await k.koryguj(p,s,{...q,wersja:3,metry:4700})
    assert.deepEqual(k.korekty('bm','b2').map(x=>x.id),['proba','proba'])
  }finally{stop()}
  const stary=otworz(true)
  try{
    const r=stary.p.wykonaj(stary.s,'porownaj')
    assert.deepEqual(r.wpisy.map(x=>x.metry),[4700,4990])
    assert.equal(r.wersja,4)
  }finally{stary.stop()}
  const nowy=otworz()
  t.after(nowy.stop)
  const r=nowy.p.wykonaj(nowy.s,'porownaj')
  assert.deepEqual(r.historia.map(x=>[x.dostawca,x.id,x.wersje.at(-1).metry]),[['telefon','proba',4700],['zegarek','proba',4990]])
  assert.equal(r.wersja,4)
})

test('Opis importu • dwie role, konflikt, odtworzenie i cofnięcie zgody',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'one-opis-'))
  const otworz=()=>{
    const k=klub(join(dir,'klub.db')),d=archiwum(join(dir,'decyzje.db'))
    const p=platforma(dane,Date.now,d,null,k.korekty)
    const s=p.otworz('b2','bm','zawodnik'),c=p.otworz('demo','bm','trener')
    return {p,s,c,k,stop:()=>{k.zamknij();d.zamknij()}}
  }
  const q={operacja:'opis',id:'proba',dostawca:'telefon',wersja:2,opis:{nazwa:'Tempo',czas:1800,ruch:1600}}
  const {p,s,c,k,stop}=otworz()
  let wpis
  try{
    p.wykonaj(s,'importuj')
    p.wykonaj(s,'rozstrzygnij',{decyzja:'duplikat',wersja:1})
    await assert.rejects(k.koryguj(p,c,q),{kod:403})
    await assert.rejects(k.koryguj(p,s,{...q,id:'obcy'}),{kod:400})
    const spozniona=k.koryguj(p,s,q)
    p.wykonaj(s,'zgoda',{tak:false})
    await assert.rejects(spozniona,{kod:409})
    assert.equal(k.korekty('bm','b2').length,0)
    p.wykonaj(s,'zgoda',{tak:true})
    const wyniki=await Promise.allSettled([k.koryguj(p,s,q),k.koryguj(p,s,q)])
    assert.equal(wyniki.filter(w=>w.status==='fulfilled').length,1)
    assert.equal(wyniki.find(w=>w.status==='rejected').reason.kod,409)
    wpis=p.wykonaj(s,'porownaj')
    assert.equal(wpis.raport.tempo,320)
    assert.equal(wpis.wpisy[0].nazwa,'Tempo')
    p.wykonaj(s,'rozstrzygnij',{decyzja:'cofnij',wersja:wpis.wersja})
    const para=p.wykonaj(s,'porownaj').para.podobne[0]
    assert.equal(para.czas,1670)
    assert.equal(para.stan.czas,1800)
    assert.equal(para.stan.ruch,1600)
    wpis=p.wykonaj(s,'rozstrzygnij',{decyzja:'duplikat',wersja:wpis.wersja+1})
  }finally{stop()}
  const n=otworz()
  t.after(n.stop)
  const raport=()=>n.p.wykonaj(n.c,'raportBiegu',{cel:'b2'})
  assert.deepEqual(raport(),wpis)
  assert.equal(n.k.korekty('bm','b2').length,1)
  n.p.wykonaj(n.s,'zgoda',{tak:false})
  assert.throws(raport,{kod:403})
})
