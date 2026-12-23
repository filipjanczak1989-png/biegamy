import test from 'node:test'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {dane} from './dane.mjs'
import {platforma} from './platforma.mjs'
import {klub} from './klub.mjs'
import {kalendarzBiegow} from './terminy.mjs'
import {podgladImportu} from './plan-importu.mjs'

const q={cel:'b2',data:'2026-01-01',typ:'Spokojny bieg',metry:10000,id:null,wersja:0}
function otworz(t,plik=':memory:'){
  const k=klub(plik)
  t.after(()=>k.zamknij())
  const p=platforma(dane,Date.now,undefined,null,k.korekty)
  const c=p.otworz('demo','bm','trener')
  const s=p.otworz('b2','bm','zawodnik')
  const a=p.otworz('demo','bm','zawodnik')
  const zapis=(d={},id=c)=>k.terminy.zapisz(p,id,{...q,...d})
  const plan=(id=s,cel)=>k.terminy.czytaj(p,id,cel)
  const decyzja=(d={},id=c)=>k.terminy.decyzjaBiegu(p,id,{cel:q.cel,id:1,wersja:1,decyzja:'odwołano',...d})
  return {p,z:k.terminy,c,s,a,zapis,plan,decyzja}
}
test('Dwie karty, ponowienie i przeniesienie przy zachowaniu historii',async t=>{
  const {plan,zapis,c}=otworz(t)
  const wyniki=await Promise.allSettled([10000,10000,5000].map(async metry=>zapis({metry})))
  assert.deepEqual(wyniki.map(x=>x.value?.ponowienie??x.reason.kod),[false,true,409])
  assert.throws(()=>zapis({id:1,wersja:1}),{kod:409})
  zapis({id:1,wersja:1,data:'2028-02-29'})
  assert.throws(()=>zapis({id:2,wersja:2}),{kod:409})
  zapis({wersja:2,metry:5000})
  assert.deepEqual(plan(),plan(c,q.cel))
  assert.deepEqual(plan().plan.map(x=>x.id),[3,1])
  assert.deepEqual(plan().historia.map(x=>x.wersja),[3,2,1])
})
test('Po zamknięciu i ponownym otwarciu ta sama wersja i brak drugiego zapisu',async t=>{
  const plik=join(mkdtempSync(join(tmpdir(),'termin-')),'klub.db')
  await t.test('zapis',t=>assert.equal(otworz(t,plik).zapis().wersja,1))
  const {plan,zapis}=otworz(t,plik)
  assert.equal(zapis().ponowienie,true)
  assert.equal(plan().historia.length,1)
  assert.equal(plan().plan[0].data,q.data)
})
test('Dane, zakres ról, rozdział profili i cofnięta zgoda',t=>{
  const {plan,zapis,p,c,s,a}=otworz(t)
  for(const d of [{data:'2026-02-29'},{metry:0},{metry:1.2},{metry:'3'},{typ:'Mobilność'},{org:'bm'},{id:1},{wersja:-1}]){
    assert.throws(()=>zapis(d),{kod:400})
  }
  assert.throws(()=>zapis({},s),{kod:403})
  assert.throws(()=>plan(a,q.cel),{kod:403})
  assert.throws(()=>plan(p.otworz('demo','bm','wlasciciel')),{kod:403})
  zapis()
  assert.equal(plan(a).plan.length,0)
  p.wykonaj(s,'zgoda',{tak:false})
  assert.equal(plan(),null)
  assert.throws(()=>plan(c,q.cel),{kod:403})
  assert.throws(()=>zapis({wersja:1}),{kod:403})
})
test('Reguła oryginalnego importu pracuje na ostatniej wersji bez podwójnego przypisania',async t=>{
  const {plan,zapis,p,s}=otworz(t)
  p.wykonaj(s,'importuj')
  p.wykonaj(s,'rozstrzygnij',{decyzja:'duplikat',wersja:1})
  const sprawdz=async()=> (await podgladImportu(p,s,kalendarzBiegow(plan()))).wyniki[0]?.planned_training_id
  zapis()
  assert.equal(await sprawdz(),'bieg-1')
  zapis({id:1,wersja:1,metry:10001})
  assert.equal(await sprawdz(),null)
  zapis({id:1,wersja:2,metry:6000})
  assert.equal(await sprawdz(),'bieg-1')
  zapis({wersja:3,metry:6000})
  assert.equal(await sprawdz(),null)
})

test('Dzień i paliwo po zmianie daty nie zawierają poprzedniej wersji',t=>{
  const k=klub()
  t.after(()=>k.zamknij())
  const p=platforma(dane,()=>Date.parse('2025-12-31T23:10Z'))
  const c=p.otworz('demo','bm','trener')
  const s=p.otworz('b2','bm','zawodnik')
  const dzien=()=>k.wykonaj(p,s,'dzien',{})
  const przed=dzien()
  assert.equal(przed.data,q.data)
  k.terminy.zapisz(p,c,{...q,typ:'Długi bieg'})
  assert.deepEqual(dzien().tydzien.biegowy[3],[{id:1,typ:'Długi bieg',metry:10000}])
  const paliwo=globalThis.BM_JEDZENIE_PALIWO
  assert.deepEqual(dzien().wskazowka,paliwo.TEKSTY[paliwo.kategoria(q.data,[{date:q.data,type:'Długi bieg'}],[])])
  k.terminy.zapisz(p,c,{...q,id:1,wersja:1,data:'2026-01-02'})
  const po=dzien()
  assert.deepEqual(po.tydzien.biegowy[3],[])
  assert.deepEqual(po.tydzien.biegowy[4],[{id:1,typ:q.typ,metry:q.metry}])
  assert.deepEqual(po.wskazowka,przed.wskazowka)
  k.terminy.zapisz(p,c,{...q,wersja:2})
  p.wykonaj(s,'zgoda',{tak:false})
  assert.deepEqual(dzien().tydzien.biegowy.flat(),[])
})

import {serwer} from './serwer.mjs'
import {once} from 'node:events'
test('HTTP odrzuca utraconą aktualizację i dawną rewizję dostępu',async t=>{
  const http=serwer().listen(0,'127.0.0.1')
  t.after(()=>{http.close();http.closeAllConnections()})
  await once(http,'listening')
  const origin='http://127.0.0.1:'+http.address().port
  const post=(typ,q,sesja)=>fetch(origin+'/v1',{method:'POST',headers:{origin,'content-type':'application/json'},
    body:JSON.stringify({typ,q,sesja,rewizja:0}),signal:AbortSignal.timeout(6000)})
  const a=await (await post('demo',{konto:q.cel})).json()
  const c=await (await post('demo',{konto:'demo'})).json()
  assert.equal((await post('zlecBieg',q,a)).status,403)
  const r=await Promise.all([q,{...q,metry:7000}].map(d=>post('zlecBieg',d,c)))
  assert.deepEqual(r.map(w=>w.status).sort(),[200,409])
  const h=await (await post('historiaSerii',{},a)).json()
  assert.equal(h.biegi.historia.length,1)
  const zmiana={cel:q.cel,id:1,wersja:1,decyzja:'odwołano'}
  assert.equal((await post('decyzjaBiegu',zmiana,a)).status,403)
  const para=await Promise.all([1,2].map(()=>post('decyzjaBiegu',zmiana,c).then(x=>x.json())))
  assert.deepEqual(para.map(x=>x.ponowienie).sort(),[false,true])
  assert.equal((await post('zlecBieg',{...q,wersja:1,id:1,metry:100},c)).status,409)
  assert.equal((await post('zgoda',{tak:false},a)).status,200)
  assert.equal((await post('decyzjaBiegu',{...zmiana,wersja:2,decyzja:'przywrócono'},c)).status,409)
  assert.equal((await post('zlecBieg',{...q,wersja:1},c)).status,409)
})

test('Spóźniony odczyt nie ukrywa nowej korekty ani nie wpływa na skrzynkę',t=>{
  const k=klub()
  t.after(()=>k.zamknij())
  const p=platforma(dane)
  const c=p.otworz('demo','bm','trener')
  const s=p.otworz('b2','bm','zawodnik')
  const odczyt=(wersja,id=s)=>k.terminy.odczytano(p,id,{wersja})
  const info=()=>k.wykonaj(p,s,'powiadomienia',{})
  k.terminy.zapisz(p,c,q)
  k.terminy.zapisz(p,c,{...q,id:1,wersja:1,metry:3000})
  assert.throws(()=>odczyt(1,c),{kod:403})
  assert.throws(()=>odczyt(3),{kod:409})
  assert.throws(()=>odczyt('1'),{kod:400})
  assert.equal(info().biegi.nieprzeczytane,2)
  assert.equal(odczyt(1).powtorzenie,false)
  assert.equal(info().biegi.nieprzeczytane,1)
  assert.equal(info().nowe,0)
  odczyt(2)
  assert.equal(odczyt(1).powtorzenie,true)
  assert.equal(info().biegi,undefined)
  p.wykonaj(s,'zgoda',{tak:false})
  assert.throws(()=>odczyt(2),{kod:403})
  assert.deepEqual(info(),{dostepne:false})
})

test('Zmiana trenera izoluje wersje i potwierdzenia w tej samej bazie',t=>{
  const k=klub()
  t.after(()=>k.zamknij())
  const p=platforma(dane)
  k.terminy.zapisz(p,p.otworz('demo','bm','trener'),q)
  k.terminy.odczytano(p,p.otworz('b2','bm','zawodnik'),{wersja:1})
  const d=structuredClone(dane)
  d.konta.push({id:'drugi',role:[{org:'bm',rola:'trener',miejsca:['a']}]})
  d.organizacje[0].osoby[1].trener='drugi'
  const inna=platforma(d)
  const s=inna.otworz('b2','bm','zawodnik')
  const c=inna.otworz('drugi','bm','trener')
  assert.throws(()=>k.terminy.czytaj(inna,inna.otworz('demo','bm','trener'),'b2'),{kod:403})
  assert.deepEqual(k.terminy.czytaj(inna,c,q.cel).historia,[])
  assert.deepEqual(k.terminy.powiadomienie(inna,s),{wersja:0,nieprzeczytane:0})
  k.terminy.zapisz(inna,c,{...q,metry:6000})
  assert.equal(k.terminy.powiadomienie(inna,s).nieprzeczytane,1)
  assert.deepEqual(k.terminy.czytaj(inna,s).plan.map(w=>w.metry),[6000])
})

test('Historia 61 wersji w obu rolach zachowuje najstarszy aktywny bieg i granice stron',t=>{
  const k=klub()
  t.after(()=>k.zamknij())
  const p=platforma(dane)
  const c=p.otworz('demo','bm','trener')
  const s=p.otworz('b2','bm','zawodnik')
  const z=k.terminy
  z.zapisz(p,c,q)
  for(let i=1;i<=60;i++)z.zapisz(p,c,{...q,id:i===1?null:2,metry:i*100,wersja:i})
  const h=z.czytaj(p,s)
  assert.deepEqual(h.plan.map(w=>w.wersja),[1,61])
  assert.equal(h.historia.length,30)
  const parametry={wersja:61,od:h.starsze}
  const druga=z.historiaBiegow(p,s,parametry)
  assert.deepEqual(druga,z.historiaBiegow(p,c,{...parametry,cel:q.cel}))
  assert.equal(druga.nowsze,61)
  assert.equal(druga.starsze,1)
  const koniec=z.historiaBiegow(p,s,{wersja:61,od:1})
  assert.equal(koniec.starsze,null)
  assert.deepEqual([...h.historia,...druga.historia,...koniec.historia].map(w=>w.wersja),Array.from({length:61},(_,i)=>61-i))
  assert.throws(()=>z.historiaBiegow(p,s,{...parametry,cel:'demo'}),{kod:400})
  assert.throws(()=>z.historiaBiegow(p,s,{...parametry,od:30}),{kod:400})
  z.zapisz(p,c,{...q,wersja:61})
  assert.throws(()=>z.historiaBiegow(p,s,parametry),{kod:409})
  p.wykonaj(s,'zgoda',{tak:false})
  assert.throws(()=>z.historiaBiegow(p,c,{...parametry,cel:q.cel}),{kod:403})
})

test('Odwołanie zachowuje numer, historię i zakres. Powrót tylko na decyzję trenera',async t=>{
  const plik=join(mkdtempSync(join(tmpdir(),'odwolanie-')),'klub.db')
  await t.test('decyzja',t=>{
    const {zapis,decyzja,plan,s}=otworz(t,plik)
    zapis()
    assert.throws(()=>decyzja({},s),{kod:403})
    assert.throws(()=>decyzja({metry:5000}),{kod:400})
    assert.throws(()=>decyzja({decyzja:'przywrócono'}),{kod:409})
    assert.equal(decyzja().wersja,2)
    assert.throws(()=>zapis({id:1,wersja:1}),{kod:409})
    assert.deepEqual(plan().plan,[])
  })
  const {plan,zapis,decyzja}=otworz(t,plik)
  assert.equal(decyzja().ponowienie,true)
  assert.equal(plan().odwolane[0].metry,10000)
  assert.throws(()=>decyzja({wersja:2}),{kod:409})
  assert.throws(()=>zapis({id:1,wersja:2,metry:2000}),{kod:409})
  const powrot={wersja:2,decyzja:'przywrócono'}
  assert.equal(decyzja(powrot).wersja,3)
  assert.equal(decyzja(powrot).ponowienie,true)
  assert.equal(plan().plan[0].id,1)
  assert.deepEqual(plan().historia.map(x=>x.decyzja),['przywrócono','odwołano','zapis'])
  assert.deepEqual(plan().odwolane,[])
  assert.throws(()=>decyzja(),{kod:409})
})

test('Odwołanie zdejmuje bieg z tygodnia i paliwa, ponowienie zapisu nie wskrzesza planu',t=>{
  const k=klub()
  t.after(()=>k.zamknij())
  const p=platforma(dane,()=>Date.parse('2025-12-31T23:10Z'))
  const c=p.otworz('demo','bm','trener')
  const s=p.otworz('b2','bm','zawodnik')
  const dzien=()=>k.wykonaj(p,s,'dzien',{})
  const przed=dzien()
  const zlecenie={...q,typ:'Długi bieg'}
  k.terminy.zapisz(p,c,zlecenie)
  const paliwo=dzien().wskazowka
  k.terminy.decyzjaBiegu(p,c,{cel:q.cel,wersja:1,id:1,decyzja:'odwołano'})
  assert.deepEqual(dzien().tydzien.biegowy.flat(),[])
  assert.deepEqual(dzien().wskazowka,przed.wskazowka)
  assert.equal(kalendarzBiegow(k.terminy.czytaj(p,s))({daty:[q.data]}),null)
  assert.throws(()=>k.terminy.zapisz(p,c,{...zlecenie,id:1,wersja:1}),{kod:409})
  k.terminy.decyzjaBiegu(p,c,{cel:q.cel,wersja:2,id:1,decyzja:'przywrócono'})
  assert.equal(dzien().tydzien.biegowy.flat().length,1)
  assert.deepEqual(dzien().wskazowka,paliwo)
})

test('Wpis sprzed wprowadzenia decyzji zachowuje datę, wersję, dystans i czas',t=>{
  const plik=join(mkdtempSync(join(tmpdir(),'plan-xi-')),'klub.db')
  const db=new DatabaseSync(plik)
  try{
    db.exec(`PRAGMA application_id=0x424d4b31;
      PRAGMA user_version=1;
      CREATE TABLE zdarzenia(nr INTEGER PRIMARY KEY, org TEXT, konto TEXT, rodzaj TEXT, data TEXT,
        autor TEXT, klucz TEXT, wartosc INTEGER, UNIQUE(org,konto,autor,klucz)) STRICT;
      CREATE TABLE plan_biegow(org TEXT,konto TEXT,trener TEXT,wersja INTEGER,id INTEGER,
      data TEXT,typ TEXT,metry INTEGER,czas INTEGER,PRIMARY KEY(org,konto,trener,wersja)) STRICT`)
    db.prepare('INSERT INTO plan_biegow VALUES(?,?,?,?,?,?,?,?,?)').run('bm','b2','demo',1,1,q.data,q.typ,q.metry,987)
  }finally{db.close()}
  const {plan,decyzja}=otworz(t,plik)
  const wpis=plan().plan[0]
  assert.deepEqual({...wpis},{id:1,wersja:1,data:q.data,typ:q.typ,metry:q.metry,czas:987,decyzja:'zapis'})
  decyzja()
  assert.deepEqual(plan().historia[1],wpis)
})

const pakiet={cel:'b2',wersja:2,id:[1,2],dni:7,doKogo:[{cel:'b2',wersja:2},{cel:'demo',wersja:0}]}
function dwaDni(t,plik){
  const h=otworz(t,plik)
  h.zapis({data:'2026-12-29'})
  h.zapis({wersja:1,data:'2026-12-31',metry:7000})
  return h
}
test('Blok dwóch osób po restarcie i cofnięcie bez kasowania historii',async t=>{
  const plik=join(mkdtempSync(join(tmpdir(),'blok-')),'klub.db')
  let nr
  await t.test('zapis',t=>{
    const {z,p,c,s,plan}=dwaDni(t,plik)
    const wynik=z.kopiuj(p,c,pakiet)
    nr=wynik.nr
    assert.equal(wynik.ponowienie,false)
    assert.equal(plan(c,'b2').kopia.nr,nr)
    assert.deepEqual(plan(c,'b2').kopia.odbiorcy,['Zawodnik 02','Zawodnik 01'])
    assert.throws(()=>p.nazwaPodopiecznego(s,'demo'),{kod:403})
    assert.equal(plan(s).kopia,undefined)
    assert.equal(plan().plan.length,4)
  })
  const {p,z,c,s,a,plan}=otworz(t,plik)
  assert.equal(z.kopiuj(p,c,pakiet).ponowienie,true)
  assert.deepEqual(plan(a).plan.map(w=>w.data),['2027-01-05','2027-01-07'])
  assert.deepEqual(plan(a).plan.map(w=>w.metry),[10000,7000])
  const cofnij={cel:'b2',nr}
  assert.throws(()=>z.cofnij(p,s,cofnij),{kod:403})
  assert.equal(z.cofnij(p,c,cofnij).ponowienie,false)
  assert.equal(z.cofnij(p,c,cofnij).ponowienie,true)
  assert.equal(plan(a).plan.length,0)
  assert.equal(plan(a).historia.length,4)
  assert.deepEqual(plan().plan.map(w=>w.id),[1,2])
  assert.throws(()=>z.kopiuj(p,c,pakiet),{kod:409})
})
test('Kolizja u ostatniego odbiorcy nie zapisuje nawet pierwszej kopii',t=>{
  const {p,z,c,a,s,plan,zapis}=dwaDni(t)
  for(const id of [[1,1],[],[1,3]])assert.throws(()=>z.kopiuj(p,c,{...pakiet,id}),{kod:400})
  assert.throws(()=>z.kopiuj(p,s,pakiet),{kod:403})
  assert.throws(()=>z.kopiuj(p,c,{...pakiet,dni:0}),{kod:409})
  assert.throws(()=>z.kopiuj(p,c,{...pakiet,doKogo:[...pakiet.doKogo,{cel:'f1',wersja:0}]}),{kod:403})
  zapis({cel:'demo',data:'2027-01-07',metry:7000})
  assert.throws(()=>z.kopiuj(p,c,pakiet),{kod:409})
  assert.throws(()=>z.kopiuj(p,c,{...pakiet,doKogo:[pakiet.doKogo[0],{cel:'demo',wersja:1}]}),{kod:409})
  assert.equal(plan(a).wersja,1)
  assert.equal(plan().wersja,2)
  assert.equal(plan(c,'b2').kopia,undefined)
})
test('Nowszy zapis lub cofnięta zgoda zatrzymują grupowe cofnięcie',t=>{
  const {p,z,c,a,plan,zapis}=dwaDni(t)
  const {nr}=z.kopiuj(p,c,pakiet)
  zapis({cel:'demo',id:1,wersja:2,metry:5500})
  assert.throws(()=>z.cofnij(p,c,{cel:'b2',nr}),{kod:409})
  assert.equal(plan().wersja,4)
  assert.equal(plan(c,'b2').kopia,undefined)
  p.wykonaj(a,'zgoda',{tak:false})
  assert.throws(()=>z.cofnij(p,c,{cel:'b2',nr}),{kod:403})
  assert.throws(()=>z.kopiuj(p,c,pakiet),{kod:403})
  assert.equal(plan().plan.length,4)
})

test('Odcinki i trucht pozostają w planie, historii i kopii po restarcie',async t=>{
  const plik=join(mkdtempSync(join(tmpdir(),'odcinki-')),'klub.db')
  const szybki={rodzaj:'Interwał',metry:400,powtorzenia:5,przerwa:200,tempo:245}
  const faza={rodzaj:'Rozgrzewka',metry:1200,powtorzenia:1,przerwa:0,tempo:null}
  const odcinki=[faza,szybki]
  const {rozpisz}=await import('./odcinki.mjs')
  assert.equal(rozpisz(odcinki).metry,4000)
  await t.test('spójna suma i odmowa zawodnikowi',t=>{
    const {z,p,c,s,zapis,plan}=otworz(t,plik)
    const b={odcinki,metry:4000}
    assert.throws(()=>zapis({...b,odcinki:[{...faza,przerwa:100},szybki]}),{kod:400})
    assert.throws(()=>zapis(b,s),{kod:403})
    assert.throws(()=>zapis({...b,metry:4200}),{kod:400})
    for(const blad of [{tempo:0},{rodzaj:'Inny'},{powtorzenia:1},{metry:-1},{przerwa:0.1},{wlasne:true}])
      assert.throws(()=>zapis({...b,odcinki:[faza,{...szybki,...blad}]}),{kod:400})
    zapis(b)
    assert.equal(zapis(b).ponowienie,true)
    assert.deepEqual(plan().plan[0].odcinki,odcinki)
    z.kopiuj(p,c,{cel:'b2',wersja:1,id:[1],dni:7,doKogo:[{cel:'demo',wersja:0}]})
  })
  const {p,z,s,a,zapis,plan,decyzja}=otworz(t,plik)
  assert.deepEqual(plan(a).plan[0].odcinki,odcinki)
  assert.deepEqual(z.tydzien(p,s,'2025-12-29')[3][0].odcinki,odcinki)
  const nowe=[faza,{...szybki,tempo:250}]
  assert.doesNotThrow(()=>zapis({id:1,wersja:1,metry:4000,odcinki:nowe}))
  decyzja({wersja:2})
  decyzja({wersja:3,decyzja:'przywrócono'})
  assert.deepEqual(plan().plan[0].odcinki,nowe)
  assert.deepEqual(plan().historia.at(-1).odcinki,odcinki)
  assert.deepEqual(plan(a).plan[0].odcinki,odcinki)
})

test('Mieszany plan ma dwa niezależne wymiary, zachowuje zakres tempa i wyklucza zgadywanie importu',async t=>{
  const {rozpisz}=await import('./odcinki.mjs')
  const {realizacjaBiegow}=await import('./plan-importu.mjs')
  const {raport}=await import('./okres.mjs')
  const rozgrzewka={rodzaj:'Rozgrzewka',metry:3000,powtorzenia:1,przerwa:0,tempo:null}
  const szybki={rodzaj:'Interwał',metry:1000,powtorzenia:6,przerwa:0,tempo:205,tempoDo:210,truchtSek:120}
  const odcinki=[rozgrzewka,szybki,{...rozgrzewka,metry:2000,rodzaj:'Schłodzenie'}]
  const wynik=rozpisz(odcinki)
  assert.equal(wynik.metry,11000)
  assert.equal(wynik.sekundy,600)
  assert.match(wynik.opis,/3:25 do 3:30 min\/km/)
  for(const z of [{tempoDo:200},{truchtSek:-5},{postojSek:1},{przerwa:100},{sekundy:50},{tempo:null}]){
    assert.throws(()=>rozpisz([{...szybki,...z}]),{kod:400})
  }
  const plik=join(mkdtempSync(join(tmpdir(),'mieszany-')),'klub.db')
  await t.test('decyzja i kopia',t=>{
    const {z,p,c,s,zapis}=otworz(t,plik)
    const b={odcinki,metry:11000}
    assert.throws(()=>zapis(b,s),{kod:403})
    zapis(b)
    assert.equal(zapis(b).ponowienie,true)
    z.kopiuj(p,c,{cel:'b2',wersja:1,id:[1],dni:7,doKogo:[{cel:'demo',wersja:0}]})
  })
  const {plan,a,zapis}=otworz(t,plik)
  assert.deepEqual(plan(a).plan[0].odcinki,odcinki)
  assert.deepEqual(kalendarzBiegow(plan())({daty:[q.data]}).plany,[])
  const tylkoCzas=[{rodzaj:'Fartlek',sekundy:60,powtorzenia:4,przerwa:0,tempo:null,postojSek:30}]
  assert.throws(()=>zapis({id:1,wersja:1,metry:0,odcinki:tylkoCzas}),{kod:400})
  zapis({id:1,wersja:1,metry:null,odcinki:tylkoCzas})
  assert.equal(plan().plan[0].metry,null)
  assert.deepEqual(plan().historia.at(-1).odcinki,odcinki)
  const r=raport(realizacjaBiegow(plan(),{stan:'brak wpisów',wyniki:[]}),q.data,'rok')
  assert.equal(r.planMetry,null)
  assert.equal(r.planSekundy,330)
  assert.equal(r.procent,null)
})

test('Kopia dwóch różnych czasów tego samego dnia, bez duplikatu ani częściowego zapisu',t=>{
  const {p,z,c,a,zapis,plan}=otworz(t)
  const etap={rodzaj:'Bieg',powtorzenia:1,przerwa:0,tempo:null}
  const dodaj=(sekundy,wersja)=>zapis({metry:null,wersja,odcinki:[{...etap,sekundy}]})
  dodaj(600,0)
  dodaj(1200,1)
  const kopia={cel:'b2',wersja:2,id:[1,2],dni:7,doKogo:[{cel:'demo',wersja:0}]}
  assert.doesNotThrow(()=>z.kopiuj(p,c,kopia))
  assert.equal(z.kopiuj(p,c,kopia).ponowienie,true)
  assert.deepEqual(plan(a).plan.map(w=>w.odcinki[0].sekundy).sort((a,b)=>a-b),[600,1200])
  dodaj(300,2)
  assert.throws(()=>z.kopiuj(p,c,{...kopia,wersja:3,id:[3,2],doKogo:[{cel:'demo',wersja:2}]}),{kod:409})
  assert.equal(plan(a).historia.length,2)
  // Inny czas to inny trening, także obok zaplanowanych wcześniej.
  assert.equal(z.kopiuj(p,c,{...kopia,wersja:3,id:[3],doKogo:[{cel:'demo',wersja:2}]}).ponowienie,false)
  assert.deepEqual(plan(a).plan.map(w=>w.odcinki[0].sekundy).sort((a,b)=>a-b),[300,600,1200])
})

test('Cele odcinka pozostają instrukcją trenera po ponownym otwarciu, zmiana samej kadencji tworzy wersję',async t=>{
  const plik=join(mkdtempSync(join(tmpdir(),'cele-etapu-')),'klub.db')
  const etap={rodzaj:'Bieg',powtorzenia:1,przerwa:0,tempo:null,metry:10000,strefa:3,kadencja:174}
  const {rozpisz}=await import('./odcinki.mjs')
  await t.test('tylko trener, bez wartości pustych i spoza zakresu',t=>{
    const {zapis,s}=otworz(t,plik)
    const b={odcinki:[etap]}
    assert.throws(()=>zapis(b,s),{kod:403})
    for(const blad of [{strefa:0},{strefa:6},{strefa:'2'},{kadencja:null},{kadencja:0},{kadencja:180.5},{kadencja:301}])
      assert.throws(()=>zapis({odcinki:[{...etap,...blad}]}),{kod:400})
    zapis(b)
    assert.equal(zapis({odcinki:[{kadencja:174,...etap}]}).ponowienie,true)
    assert.throws(()=>zapis({odcinki:[{...etap,kadencja:176}]}),{kod:409})
    zapis({wersja:1,id:1,odcinki:[{...etap,kadencja:176}]})
  })
  const {plan,c}=otworz(t,plik)
  assert.deepEqual(plan(),plan(c,'b2'))
  assert.deepEqual(plan().historia.map(w=>w.odcinki[0].kadencja),[176,174])
  assert.match(rozpisz(plan().plan[0].odcinki).opis,/strefa tętna 3 · 176 kroków\/min/)
})
