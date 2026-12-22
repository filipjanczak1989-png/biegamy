import {laboratoriumFit} from './dane.mjs'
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

function proba(t,polityka=laboratoriumFit){
  const plik=join(mkdtempSync(join(tmpdir(),'one-bramka-')),'klub.db')
  let k,p,a,c,b
  function restart(){
    k?.zamknij()
    k=klub(plik,polityka)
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

function trening(){
  const blok=(metry,powtorzenia=1)=>({rodzaj:'Bieg',metry,powtorzenia,tempo:null,przerwa:0})
  const odcinki=[blok(3000),{...blok(1000,6),rodzaj:'Interwał',tempo:205,tempoDo:210,truchtSek:120},blok(2000)]
  const plan={id:null,wersja:0,cel:'b2',data:'2026-03-03',typ:'Interwały',metry:11000,odcinki}
  const lapy=czytajFit(probaFit()),mapa=proponuj(lapy,kroki(odcinki))
  const plik={plan:1,nr:0,lapy,mapa,hash:probnyHash}
  return {plan,plik}
}
function partia({k,p,c,a}){
  const {plan,plik}=trening()
  k.terminy.zapisz(p,c,plan)
  k.terminy.importFit(p,a,plik)
  const {id}=k.terminy.rejestrFit(p,a).wpisy[0]
  return {plik,plan,ref:{id,wersja:1,plan:1,klucz:'odbior-fit'}}
}

test('FIT • zgoda na partię, odmowa i rollback przed COMMIT, dwa urządzenia, korekta, wycofanie',t=>{
  const x=proba(t),{p,k,a,b,c,port,stan}=x
  const {ref,plik}=partia(x)
  const tak=()=>{}
  const zatwierdz=(r=ref,s=a)=>port.zatwierdz(s,r,tak)
  assert.equal(stan().wpisy.length,0)
  for(const z of [{metry:1},{konto:'demo'},{wersja:2},{id:'a'.repeat(64)},{klucz:''},{plan:2}]){
    assert.throws(()=>zatwierdz({...ref,...z}))
  }
  assert.throws(()=>zatwierdz(ref,c),{kod:403})
  for(const s of [p.otworz('demo','bm','zawodnik'),p.otworz('s1','klub','zawodnik')])
    assert.throws(()=>zatwierdz(ref,s))
  assert.throws(()=>port.zatwierdz(a,ref,()=>{throw Error('przerwanie')}),/przerwanie/)
  assert.equal(stan().wersja,0)
  assert.throws(()=>port.zatwierdz(a,ref,()=>p.wykonaj(a,'zgoda',{tak:false})),{kod:409})
  assert.equal(stan().wersja,0)
  assert.throws(()=>zatwierdz(),{kod:403})
  p.wykonaj(a,'zgoda',{tak:true})
  const decyzja=zatwierdz()
  assert.equal(decyzja.stan,'zatwierdzona')
  assert.deepEqual(zatwierdz(ref,b),decyzja)
  assert.deepEqual(zatwierdz({...ref,klucz:'drugie'}),decyzja)
  assert.equal(stan().wersja,1)
  assert.equal(stan().wpisy[0].metry,12000)
  assert.equal(stan().wpisy[0].ruch,null)
  assert.equal(stan().wpisy[0].czas,3398)
  const n=x.restart()
  assert.deepEqual(n.port.zatwierdz(n.a,ref,tak),decyzja)
  const lapy=structuredClone(plik.lapy)
  lapy[0][3]+=300
  const nowa={...plik,lapy,id:ref.id,nr:13,hash:'d'.repeat(64)}
  n.k.terminy.importFit(n.p,n.a,nowa)
  assert.throws(()=>n.port.zatwierdz(n.a,ref,tak),{kod:409})
  assert.throws(()=>n.port.zatwierdz(n.a,{...ref,wersja:2},tak),{kod:409})
  const poprawka={...ref,wersja:2,klucz:'nowa'}
  assert.equal(n.port.zatwierdz(n.a,poprawka,tak).wpis,decyzja.wpis)
  assert.deepEqual(n.stan().historia[0].wersje.map(x=>x.metry),[12000,12003])
  assert.equal(n.stan().raport.metry,12003)
  n.k.terminy.importFit(n.p,n.a,{...nowa,nr:26,wycofaj:true,mapa:lapy.map(()=>0)})
  assert.throws(()=>n.port.zatwierdz(n.a,poprawka,tak),{kod:409})
  const koniec=n.restart().stan()
  assert.equal(koniec.wpisy.length,0)
  assert.equal(koniec.historia[0].wersje.at(-1).aktywny,false)
  assert.equal(koniec.raport.metry,0)
})
test('FIT • dwa źródła z tym samym początkiem wymagają jawnej decyzji dla konkretnego ID',t=>{
  const x=proba(t),{k,p,a,port,stan}=x
  const {ref}=partia(x)
  k.importy.telefon(p,a,tel)
  assert.throws(()=>port.zatwierdz(a,ref,()=>{}),{kod:409})
  const q={...ref,dziennik:1,wybor:'duplikat',dostawca:'telefon',wpis:'a'}
  for(const z of [{wpis:'b'},{dziennik:0},{dostawca:'zegarek'}])
    assert.throws(()=>k.importy.rozstrzygnij(p,a,{...q,...z}),{kod:409})
  const decyzja=k.importy.rozstrzygnij(p,a,q)
  assert.equal(decyzja.stan,'duplikat')
  assert.deepEqual(k.importy.rozstrzygnij(p,a,q),decyzja)
  assert.throws(()=>k.importy.rozstrzygnij(p,a,{...q,wybor:'osobny'}),{kod:409})
  assert.deepEqual(port.zatwierdz(a,ref,()=>{}),decyzja)
  assert.equal(stan().raport.metry,5000)
  assert.equal(stan().historia.length,1)
})

import {serwer} from './serwer.mjs'
import {once} from 'node:events'
test('HTTP • zatwierdzImport z dwóch urządzeń i zimny restart usługi',async t=>{
  const baza=join(mkdtempSync(join(tmpdir(),'one-http-fit-')),'klub.db')
  async function uruchom(){
    const k=klub(baza,laboratoriumFit),http=serwer(null,null,undefined,undefined,k).listen(0,'127.0.0.1')
    await once(http,'listening')
    const origin='http://127.0.0.1:'+http.address().port
    const zamknij=async()=>{
      if(!http.listening)return
      await new Promise(ok=>http.close(ok))
    }
    t.after(zamknij)
    async function post(typ,sesja,q={},status=200,rewizja=0){
      const r=await fetch(origin+'/v1',{method:'POST',headers:{origin,'content-type':'application/json'},
        body:JSON.stringify({typ,sesja,q,rewizja})})
      assert.equal(r.status,status,typ+' '+status+' / '+r.status)
      return r.json()
    }
    return {post,zamknij,login:konto=>post('demo',null,{konto})}
  }
  const {post,login,zamknij}=await uruchom()
  const a=await login('s1'),b=await login('s1'),c=await login('solo')
  const {plan,plik}=trening()
  await post('zlecBieg',c,{...plan,cel:'s1'})
  await post('importFit',a,plik)
  const {id}=(await post('rejestrFit',a)).wpisy[0]
  const q={typ:'zatwierdzImport',id,wersja:1,plan:1,klucz:'odbior-http'}
  await post('heritage',c,q,403)
  await post('heritage',a,q,409,null)
  await post('heritage',a,{...q,metry:20000},400)
  await post('heritage',a,{...q,wersja:2},409)
  await post('heritage',a,{...q,id:'e'.repeat(64)},409)
  assert.deepEqual((await post('porownaj',a)).wpisy,[])
  const wynik={stan:'zatwierdzona',dziennik:1}
  assert.deepEqual(await Promise.all([a,b].map(s=>post('heritage',s,q))),[wynik,wynik])
  const przed=await post('porownaj',a)
  assert.equal(przed.historia[0].wersje.length,1)
  assert.equal(przed.raport.metry,12000)
  await zamknij()
  const n=await uruchom()
  await n.post('heritage',a,q,401)
  const s=await n.login('s1')
  assert.deepEqual(await n.post('heritage',s,q),wynik)
  assert.deepEqual(await n.post('porownaj',s),przed)
})
test('Po ponownej zgodzie raport trenera nie ujawnia poprzednich importów ani ich liczby',t=>{
  const x=proba(t),{p,a,c,port}=x
  const raport=()=>p.wykonaj(c,'raportBiegu',{cel:'b2'})
  const pusty=raport()
  port.zatwierdz(a,partia(x).ref,()=>{})
  assert.equal(raport().wpisy.length,1)
  p.wykonaj(a,'zgoda',{tak:false})
  p.wykonaj(a,'zgoda',{tak:true})
  assert.deepEqual(raport(),pusty)
  assert.equal(x.stan().wpisy.length,1)
})

test('Nieaktualny plan nie przyjmuje ponowienia, historia pozostaje przypięta',t=>{
  const x=proba(t),{k,p,c,a,port,stan}=x
  const {plan,ref}=partia(x)
  port.zatwierdz(a,ref,()=>{})
  const przed=stan()
  k.terminy.zapisz(p,c,{...plan,wersja:1,id:1,data:'2026-03-04'})
  assert.throws(()=>port.zatwierdz(a,ref,()=>{}),{kod:409})
  assert.deepEqual(stan(),przed)
})
test('Nie zaokrąglaj centymetrów ani nie zapisuj przed zakończeniem kontroli',t=>{
  const x=proba(t),{p,k,a,port,stan}=x
  const {ref,plik}=partia(x)
  assert.throws(()=>port.zatwierdz(a,ref,async()=>{}),{kod:409})
  plik.lapy[0][3]+=1
  k.terminy.importFit(p,a,{...plik,id:ref.id,nr:13,hash:'d'.repeat(64)})
  assert.throws(()=>port.zatwierdz(a,{...ref,wersja:2},()=>{}),{kod:409})
  assert.equal(stan().wersja,0)
})

test('B6 • odmowa domyślna, decyzja operatora również przed COMMIT i przy ponowieniu',t=>{
  for(const dopuszczona of [undefined,()=>1,()=>({ok:true}),async()=>true,async()=>{throw Error()},()=>{throw Error()}]){
    const x=proba(t,{dopuszczona}),{ref}=partia(x)
    assert.throws(()=>x.port.zatwierdz(x.a,ref,()=>{}),{kod:403})
    assert.equal(x.stan().wersja,0)
  }
  let tak=true
  const x=proba(t,{dopuszczona:k=>tak&&k.org==='bm'&&k.konto==='b2'&&k.rola==='zawodnik'}),{ref}=partia(x)
  assert.throws(()=>x.port.zatwierdz(x.a,ref,()=>{tak=false}),{kod:403})
  assert.equal(x.stan().wersja,0)
  tak=true
  x.port.zatwierdz(x.b,ref,()=>{})
  tak=false
  assert.throws(()=>x.port.zatwierdz(x.a,ref,()=>{}),{kod:403})
  assert.equal(x.restart().stan().wersja,1)
})

test('B7/B8 • właściciel zachowuje interwały, korektę i wycofanie poza współpracą',t=>{
  const x=proba(t),{ref,plik,plan}=partia(x)
  const {p,k,a,b,c,port,stan}=x
  port.zatwierdz(a,ref,()=>{})
  assert.equal(stan().wpisy[0].typTreningu,'Interwały')
  assert.equal(stan().wpisy[0].typPlanu,plan.typ)
  assert.equal(stan().wpisy[0].typ,undefined)
  k.terminy.zapisz(p,c,{...plan,wersja:1,id:1,typ:'Spokojny bieg'})
  p.wykonaj(a,'zgoda',{tak:false})
  const q={id:ref.id,plan:1}
  assert.deepEqual(k.terminy.pomiary(p,a,q).odcinki,plan.odcinki)
  for(const s of [c,p.otworz('demo','bm','zawodnik'),p.otworz('s1','klub','zawodnik')])
    assert.throws(()=>k.terminy.pomiary(p,s,q))
  const nowa={...structuredClone(plik),...q,nr:13,hash:'e'.repeat(64)}
  nowa.lapy[0][3]+=300
  nowa.lapy.forEach(w=>w[0]+=3600)
  assert.equal(k.terminy.importFit(p,a,nowa).powtorzenie,false)
  assert.equal(k.terminy.importFit(p,b,nowa).powtorzenie,true)
  const korekta={...ref,wersja:2,klucz:'k2'}
  assert.deepEqual(port.zatwierdz(a,korekta,()=>{}),port.zatwierdz(b,korekta,()=>{}))
  assert.equal(stan().wpisy[0].metry,12003)
  assert.deepEqual(stan().historia[0].wersje.map(w=>w.typTreningu),['Interwały','Interwały'])
  assert.throws(()=>p.wykonaj(c,'raportBiegu',{cel:'b2'}),{kod:403})
  p.wykonaj(a,'zgoda',{tak:true})
  assert.deepEqual(p.wykonaj(c,'raportBiegu',{cel:'b2'}).wpisy,[])
  const n=x.restart()
  n.p.wykonaj(n.a,'zgoda',{tak:false})
  const powrot={...plik,...q,nr:26}
  n.k.terminy.importFit(n.p,n.a,powrot)
  n.port.zatwierdz(n.a,{...ref,wersja:3,klucz:'k3'},()=>{})
  assert.equal(n.stan().raport.metry,12000)
  const usun={...powrot,wycofaj:true,nr:39,mapa:plik.mapa.map(()=>0)}
  assert.equal(n.k.terminy.importFit(n.p,n.a,usun).powtorzenie,false)
  assert.equal(n.k.terminy.importFit(n.p,n.b,usun).powtorzenie,true)
  const po=n.restart().stan()
  assert.equal(po.wpisy.length,0)
  assert.deepEqual(po.historia[0].wersje.map(w=>w.metry),[12000,12003,12000,12000])
})
