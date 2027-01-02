import test from 'node:test'
import assert from 'node:assert/strict'
import {podgladImportu,realizacjaBiegow} from './plan-importu.mjs'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
import {klub} from './klub.mjs'
import {archiwum} from './archiwum.mjs'

const cel='b2'
const w={id:'czwartek',athlete_id:'profil',date:'2026-01-01',type:'Bieg',distance_km:10,status:'planned'}
const paczka=(...plany)=>({org:'bm',konto:cel,zawodnik:'profil',plany})
function otworz(t){
  const k=klub()
  const a=archiwum(':memory:')
  t.after(()=>{k.zamknij();a.zamknij()})
  const p=platforma(dane,Date.now,a,null,k.korekty)
  const s=p.otworz(cel,'bm','zawodnik')
  const c=p.otworz('demo','bm','trener')
  const wpisy=()=>podgladImportu(p,s,()=>paczka(w))
  const decyzja=(decyzja,wersja)=>p.wykonaj(s,'rozstrzygnij',{decyzja,wersja})
  return {p,s,c,wpisy,decyzja,k}
}
test('Rozstrzygnięcie, próg połowy dystansu, korekta i wycofanie w obu rolach',async t=>{
  const {p,s,c,wpisy,decyzja,k}=otworz(t)
  const trener=()=>podgladImportu(p,c,q=>{
    assert.deepEqual(q,{org:'bm',konto:cel,daty:[w.date]})
    return paczka(w)
  },cel)
  assert.equal((await wpisy()).stan,'brak wpisów')
  p.wykonaj(s,'importuj')
  assert.equal((await wpisy()).stan,'konflikt')
  decyzja('duplikat',1)
  assert.deepEqual(await trener(),await wpisy())
  assert.equal((await trener()).wyniki[0].planned_training_id,w.id)
  await k.koryguj(p,s,{operacja:'dystans',dostawca:'telefon',wersja:2,metry:4999})
  const r=await trener()
  assert.deepEqual(r,await wpisy())
  assert.equal(r.wyniki[0].domkniecie,w.id)
  assert.equal(r.wyniki[0].planned_training_id,null)
  await k.koryguj(p,s,{operacja:'wycofaj',dostawca:'telefon',wersja:3})
  assert.equal((await trener()).stan,'brak wpisów')
  assert.equal(w.status,'planned')
})
test('Jeden plan zajmuje najwyżej jeden log, pominięcia i niejednoznaczność pozostają',async t=>{
  const {p,s,decyzja}=otworz(t)
  p.wykonaj(s,'importuj')
  decyzja('osobny',1)
  const ocen=async(...plany)=>(await podgladImportu(p,s,()=>paczka(...plany))).wyniki
  assert.deepEqual((await ocen(w)).map(x=>x.domkniecie),[w.id,null])
  for(const status of ['done','missed','excused']){
    assert.ok((await ocen({...w,status})).every(x=>x.domkniecie===null))
  }
  assert.ok((await ocen(w,{...w,id:'drugi'})).every(x=>x.domkniecie===null))
  await assert.rejects(ocen(w,w),{kod:503})
  await assert.rejects(ocen({...w,distance_km:Infinity}),{kod:503})
  assert.equal((await podgladImportu(p,s,()=>null)).stan,'brak źródła')
})
test('Brak odczytu innej organizacji i publikacji po zmianie wersji lub cofnięciu zgody',async t=>{
  const {p,s,c,decyzja}=otworz(t)
  p.wykonaj(s,'importuj')
  decyzja('duplikat',1)
  const obcy=p.otworz('solo','klub','trener')
  await assert.rejects(podgladImportu(p,obcy,()=>assert.fail(),cel),{kod:403})
  await assert.rejects(podgladImportu(p,s,()=>assert.fail(),'demo'),{kod:403})
  for(const dane of [{...paczka(w),org:'fit'},paczka({...w,athlete_id:'inne'}),paczka({...w,date:'2026-01-02'})]){
    await assert.rejects(podgladImportu(p,s,()=>dane),{kod:503})
  }
  const a=podgladImportu(p,c,()=>paczka(w),cel)
  decyzja('cofnij',2)
  await assert.rejects(a,{kod:409})
  decyzja('duplikat',3)
  const b=podgladImportu(p,c,()=>paczka(w),cel)
  p.wykonaj(s,'zgoda',{tak:false})
  await assert.rejects(b,{kod:409})
})

import {serwer} from './serwer.mjs'
import {once} from 'node:events'
test('Historia przez HTTP. Zaufany kalendarz, odmowa, awaria i ponowienie',async t=>{
  let tryb='ok'
  const odczyt=({konto},sygnal)=>{
    if(tryb==='czas')return new Promise((_,odmowa)=>sygnal.addEventListener('abort',odmowa,{once:true}))
    if(tryb==='blad')throw Error('Awaria lokalna')
    if(tryb==='inny')return {...paczka(w),konto:'demo'}
    assert.equal(konto,cel)
    return paczka(w)
  }
  const http=serwer(null,null,dane,null,klub(),odczyt).listen(0,'127.0.0.1')
  t.after(()=>{http.close();http.closeAllConnections()})
  await once(http,'listening')
  const origin='http://127.0.0.1:'+http.address().port
  const post=async(typ,q,sesja,kod=200)=>{
    const r=await fetch(origin+'/v1',{method:'POST',headers:{origin,'content-type':'application/json'},
      body:JSON.stringify({typ,q,sesja,rewizja:0}),signal:AbortSignal.timeout(6000)})
    assert.equal(r.status,kod)
    return r.json()
  }
  const a=await post('demo',{konto:cel})
  const c=await post('demo',{konto:'demo'})
  await post('importuj',{},a)
  await post('rozstrzygnij',{wersja:1,decyzja:'duplikat'},a)
  await post('historiaSerii',{plany:[w]},a,400)
  const h=()=>post('historiaSerii',{},a)
  const r=await h()
  assert.equal(r.importy.wyniki[0].planned_training_id,w.id)
  assert.deepEqual((await post('historiaSerii',{cel},c)).importy,r.importy)
  tryb='inny'
  await post('historiaSerii',{},a,503)
  for(tryb of ['blad','czas']){
    const b=await h()
    assert.deepEqual(b.wykonanie,r.wykonanie)
    assert.deepEqual(b.importy,{stan:'awaria',wyniki:[]})
  }
  tryb='ok'
  assert.deepEqual(await h(),r)
})

test('Raport obu ról wymaga wiarygodnego dopasowania i przelicza korektę oraz wycofanie',async t=>{
  const {p,s,c,decyzja,k}=otworz(t)
  const plan={plan:[{id:1,data:w.date,typ:'Spokojny bieg',metry:10000,wersja:1}]}
  const odczyt=()=>paczka({...w,id:'bieg-1'})
  const raport=async()=>realizacjaBiegow(plan,await podgladImportu(p,s,odczyt))
  p.wykonaj(s,'importuj')
  assert.equal(await raport(),null)
  decyzja('duplikat',1)
  assert.deepEqual(await raport(),realizacjaBiegow(plan,await podgladImportu(p,c,odczyt,cel)))
  assert.equal((await raport())[0].wykonanie.procent,50)
  const korekta=metry=>k.koryguj(p,s,{operacja:'dystans',dostawca:'telefon',wersja:metry===4999?2:3,metry})
  await korekta(4999)
  assert.equal((await raport())[0].wykonanie,null)
  await korekta(11000)
  assert.equal((await raport())[0].wykonanie.roznica,1000)
  await k.koryguj(p,s,{operacja:'wycofaj',dostawca:'telefon',wersja:4})
  assert.equal((await raport())[0].wykonanie,null)
  p.wykonaj(s,'zgoda',{tak:false})
  await assert.rejects(podgladImportu(p,c,odczyt,cel),{kod:403})
})

test('Raport nie przypisuje tej samej aktywności dwóm planom ani nie sumuje powtórzonego planu',()=>{
  const b={id:1,data:w.date,typ:'Bieg',metry:5000,wersja:1}
  const a={id:'proba',dostawca:'telefon',data:w.date,metry:5000,
    planned_training_id:'bieg-1',domkniecie:'bieg-1'}
  const drugi={...a,planned_training_id:'bieg-2',domkniecie:'bieg-2'}
  const wynik=(wyniki,plan=[b,{...b,id:2}])=>realizacjaBiegow({plan},{stan:'podgląd',wyniki})
  assert.throws(()=>wynik([a,drugi]),{kod:503})
  assert.throws(()=>wynik([a],[b,b]),{kod:503})
  for(const z of [{id:undefined},{dostawca:''},{dostawca:null},{id:' '}])
    assert.throws(()=>wynik([{...a,...z}]),{kod:503})
  const osobne=wynik([a,{...drugi,dostawca:'zegarek'}])
  assert.deepEqual(osobne.map(w=>w.wykonanie.dostawca),['telefon','zegarek'])
  assert.deepEqual(wynik([a]).map(w=>w.wykonanie?.metry??null),[5000,null])
})
