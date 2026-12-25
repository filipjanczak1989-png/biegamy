import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'

test('Dwa spokojne biegi: decyzja właściciela, konflikt, restart i zmiana planu',async t=>{
  const x=await swiat(t),s=x.s
  try{
    let tr=await x.wejdz('piotr','trener'),a=await x.wejdz('ania')
    const data='2026-12-14'
    const plan=(id,wersja,opis)=>s.ok('zlecBieg',{cel:'ania',id,wersja,data,metry:5000,typ:'Spokojny bieg',opis},tr)
    await plan(null,0,'Rano')
    await plan(null,1,'Wieczór')
    for(const wersja of [0,1])await s.ok('zapiszReczny',{utc:Date.parse(data+(wersja?'T16:00Z':'T08:00Z')),metry:5000,czas:1500,wersja,potwierdzam:true},a)
    const historia=()=>s.ok('historiaSerii',{},a)
    const h=await historia()
    assert.deepEqual(h.realizacja.map(r=>r.wykonanie),[null,null])
    const [w,v]=h.wybory
    const wybierz=(w,plan,kto=a)=>x.st('koryguj',{operacja:'przypisz',dostawca:w.dostawca,id:w.id,wersja:w.wersja,plan,stan:w.stan},kto)
    assert.equal(await wybierz(w,1,tr),403)
    assert.equal(await wybierz(w,1,await x.wejdz('ela')),409)
    assert.equal(await wybierz(w,99),409)
    assert.equal(await wybierz(w,2),200)
    assert.equal(await wybierz(v,2),409)
    assert.equal((await historia()).realizacja[0].wykonanie,null)
    const drugi=(await historia()).wybory.find(r=>r.id===v.id)
    assert.equal(await wybierz(drugi,2),409)
    assert.equal(await wybierz(drugi,1),200)
    await x.restart()
    a=await x.wejdz('ania')
    tr=await x.wejdz('piotr','trener')
    for(const wynik of [await historia(),await s.ok('historiaSerii',{cel:'ania'},tr)]){
      assert.deepEqual(wynik.importy.wyniki.map(r=>[r.utc,r.domkniecie]),[
        [Date.parse(data+'T08:00Z'),'bieg-2'],[Date.parse(data+'T16:00Z'),'bieg-1']])
      assert.deepEqual(wynik.realizacja.map(r=>r.wykonanie?.id),[v.id,w.id])
    }
    assert.equal((await s.ok('historiaSerii',{cel:'ania'},tr)).wybory,undefined)
    assert.equal((await x.dziennik(a)).wpisy.length,2)
    const stare=(await historia()).wybory.find(r=>r.id===w.id)
    await plan(2,2,'Nowe zalecenia')
    assert.equal(await wybierz(stare,null),409)
    const po=await historia()
    assert.equal(po.realizacja.find(r=>r.id===2).wykonanie,null)
    assert.equal(await wybierz(po.wybory.find(r=>r.id===w.id),2),200)
    assert.equal(await wybierz((await historia()).wybory.find(r=>r.id===w.id),null),200)
    assert.equal((await historia()).realizacja.find(r=>r.id===2).wykonanie,null)
    assert.equal((await x.dziennik(a)).wpisy.length,2)
    const zgoda={org:'bm',odbiorca:'piotr',zakresy:['plan']}
    x.g.cofnijZgody('ania',zgoda)
    assert.equal(await x.st('historiaSerii',{cel:'ania'},tr),401)
    x.g.udzielZgody('ania',{...zgoda,tekst:'proba-zgody'})
    tr=await x.wejdz('piotr','trener')
    assert.ok((await s.ok('historiaSerii',{cel:'ania'},tr)).realizacja.every(r=>!r.wykonanie))
    const raport=await s.ok('raportBiegu',{cel:'ania'},tr)
    assert.ok(raport.historia.every(w=>w.wersje.every(z=>!z.przypisanie)))
    a=await x.wejdz('ania')
    assert.ok((await x.dziennik(a)).historia.some(w=>w.wersje.some(z=>z.przypisanie)))

  }finally{await s.stop()}
})

test('GPX i równoczesne przypisania do tej samej jednostki',async t=>{
  const x=await swiat(t),s=x.s
  try{
    const a=await x.wejdz('ania'),tr=await x.wejdz('piotr','trener')
    for(const wersja of [0,1]){
      const data='2026-12-14'
      await s.ok('zlecBieg',{cel:'ania',id:null,wersja,data,metry:5000,typ:'Spokojny bieg'},tr)
      const utc=Date.parse(data+(wersja?'T16:00Z':'T08:00Z'))
      const lapy=[[(utc-Date.UTC(1989,11,31))/1000,1500000,null,500000,null,null,null,null,null]]
      await s.ok('zapiszGpx',{lapy,wersja,potwierdzam:true},a)
    }
    const {wybory}=await s.ok('historiaSerii',{},a)
    const proba=w=>x.st('koryguj',{operacja:'przypisz',dostawca:'gpx',id:w.id,wersja:w.wersja,plan:1,stan:w.stan},a)
    assert.deepEqual((await Promise.all(wybory.map(proba))).sort(),[200,409])
    const h=await s.ok('historiaSerii',{},a)
    assert.equal(h.realizacja[0].wykonanie.dostawca,'gpx')
    assert.equal(h.realizacja[1].wykonanie,null)
    const ponow=h.wybory.find(w=>w.id===h.realizacja[0].wykonanie.id)
    assert.equal(await proba(ponow),200)
    assert.equal((await x.dziennik(a)).wersja,3)
  }finally{await s.stop()}
})
