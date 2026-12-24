import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {pamiecOsob} from './pamiec-osob.mjs'
import {skrotBriefu} from './widok-trenera.mjs'

const BETA={srodowisko:{beta:'Zamknięta Beta'}}
const PON='2026-12-21',WT='2026-12-22',DZIS='2026-12-23',CZW='2026-12-24'
const ID=n=>String(n).padStart(32,'0')
const osoba=(w,id)=>w.osoby.find(a=>a.id===id)

test('panel z pamięci mówi dokładnie to samo, co policzony od nowa, po każdej zmianie w dzienniku, planie, rozmowie i zgodach',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s,ania=()=>x.wejdz('ania'),piotr=()=>x.wejdz('piotr','trener')
  const oba=async s=>({panel:await ok('panelTrenera',{},s),nastepny:await ok('panelTrenera',{od:'2026-12-28'},s),brief:await ok('porannyBrief',{},s)})
  const wpis=async()=>(await ok('treningi',{},await ania())).wpisy.find(w=>w.dostawca!=='aktywnosc')
  const plan=async()=>ok('tydzienPlanu',{od:PON},await ania())
  const kroki={
    'trening w planie':async()=>ok('zlecBieg',{cel:'ania',id:null,data:WT,typ:'Spokojny bieg',metry:8000,wersja:0},await piotr()),
    'drugi trening':async()=>ok('zlecBieg',{cel:'ania',id:null,data:DZIS,typ:'Rower',metry:null,minuty:60,wersja:1},await piotr()),
    'bieg z ręki':async()=>ok('zapiszReczny',{utc:utc(WT+'T07:00:00Z'),metry:7600,czas:2400,wersja:0,potwierdzam:true},await ania()),
    'inna aktywność':async()=>ok('zapiszAktywnosc',{id:ID(1),wersja:0,rodzaj:'Trening siłowy',dzien:WT,minuty:40,metry:null},await ania()),
    'ocena dla trenera':async()=>{const w=await wpis();await ok('ocenaTreningu',{dostawca:w.dostawca,id:w.id,feel:'good',comment:'Dobrze',wersja:0,dlaTrenera:true},await ania())},
    'odpowiedź trenera':async()=>{const s=await piotr(),w=(await ok('treningi',{cel:'ania'},s)).wpisy.find(v=>v.znacznik);await ok('odpowiedzTreningu',{cel:'ania',dostawca:w.dostawca,id:w.id,znacznik:w.znacznik,tekst:'Super'},s)},
    'przesunięcie':async()=>{const p=await plan();await ok('przesunTrening',{id:p.jednostki.find(v=>v.typ==='Rower').id,wersja:p.wersje.trener,data:CZW},await ania())},
    'start':async()=>ok('zapiszStart',{id:ID(2),wersja:0,nazwa:'Bieg Trzech Króli',dzien:'2027-01-06',metry:10000,cel:null},await ania()),
    'grupa':async()=>ok('ustawGrupe',{cel:'ania',grupa:'Poranna',nalezy:true},await piotr()),
    'ocena drugiego treningu':async()=>ok('ocenaTreningu',{dostawca:'aktywnosc',id:ID(1),feel:'mid',comment:'',wersja:0,dlaTrenera:true},await ania()),
    'mniej zakresów':async()=>x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['odczucia']}),
    'bez planu':async()=>x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan']}),
    'nowa zgoda':async()=>{x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']});x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi'],tekst:'proba-zgody'})},
    'kolejny dzień':async()=>x.czas(utc(CZW+'T10:00:00Z'))
  }
  const rozne=new Map
  for(const [co,krok] of Object.entries(kroki)){
    const s=await piotr()
    assert.deepEqual(await oba(s),await oba(s),co+': drugi odczyt')
    await krok()
    const zPamieci=await oba(await piotr())
    await x.restart()
    const swiezy=await oba(await piotr())
    assert.deepEqual(zPamieci,swiezy,co)
    rozne.set(co,JSON.stringify(swiezy))
  }
  assert.deepEqual([...rozne].filter(([co,w],i,l)=>i&&l[i-1][1]===w).map(([co])=>co),[],'każdy krok naprawdę zmienia odpowiedź')
})

test('ukończona mobilność z Czesławem, której dziennik klubu nie zna, od razu zmienia panel',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s,ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  await ok('zlecBieg',{cel:'ania',id:null,data:DZIS,typ:'Mobilność',metry:null,minuty:15,wersja:0},piotr)
  const wykonane=async()=>osoba(await ok('panelTrenera',{},piotr),'ania').tydzien.plan.wykonane
  assert.equal(await wykonane(),0)
  for(let i=0;i<16;i++)await ok('krok',{tydzien:PON,dzien:2,wersja:i,plan:(await ok('seria',{},ania)).wersja},ania)
  assert.equal(await wykonane(),1)
})

test('bez zgody na plan osoba zostaje na liście, a trener wie tylko to, na co pozwoliła; bez żadnej zgody widzi samą liczbę',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s
  await ok('zlecBieg',{cel:'ania',id:null,data:DZIS,typ:'Spokojny bieg',metry:8000,wersja:0},await x.wejdz('piotr','trener'))
  await ok('zapiszReczny',{utc:utc(WT+'T07:00:00Z'),metry:7600,czas:2400,wersja:0,potwierdzam:true},await x.wejdz('ania'))
  await ok('zapiszStart',{id:ID(2),wersja:0,nazwa:'Bieg Sylwestrowy',dzien:'2026-12-31',metry:10000,cel:null},await x.wejdz('ania'))
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan']})
  let s=await x.wejdz('piotr','trener'),p=await ok('panelTrenera',{},s),a=osoba(p,'ania')
  assert.deepEqual([a.zakresy,a.ostatni,a.planDo,a.tydzien,a.sygnaly.map(v=>v.rodzaj)],[{plan:false,treningi:true},WT,undefined,undefined,['biegi bez rodzaju','brak zgody']])
  assert.deepEqual(p.wszyscy.map(o=>o.id),['ela'],'planu nie da się jej rozpisać')
  assert.deepEqual((await ok('panelTrenera',{lista:true},s)).wszyscy.map(o=>o.id),['ela'])
  let b=await ok('porannyBrief',{},s)
  assert.deepEqual([b.planDzis,b.planWczoraj,b.starty,b.bezPlanu.map(o=>o.id),b.bezZgody],[[],[],[],['ania'],0])
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi','odczucia']})
  s=await x.wejdz('piotr','trener')
  p=await ok('panelTrenera',{},s)
  b=await ok('porannyBrief',{},s)
  assert.deepEqual([p.osoby.map(o=>o.id),p.bezZgody,b.osob,b.bezZgody],[['ela'],1,1,1])
  assert.doesNotMatch(JSON.stringify([p,b]),/ania|Sylwestrowy/,'ani nazwiska, ani danych')
  for(const typ of ['panelTrenera','porannyBrief']){
    assert.equal(await x.st(typ,{},await x.wejdz('ania')),403)
    assert.equal(await x.st(typ,{},await x.wejdz('ewa','wlasciciel')),403)
    assert.doesNotMatch(JSON.stringify(await ok(typ,{},await x.wejdz('tola','trener'))),/ela|ania/i)
    assert.equal(await x.st(typ,{cel:'ela'},s),400)
  }
})

test('poranny przegląd: dziś, wczoraj, starty i osoby do uwagi z prawdziwych danych, bez zdrowia i bez zgadywania',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s,s=await x.wejdz('piotr','trener'),ania=await x.wejdz('ania')
  let w=0
  for(const [data,typ,o] of [[PON,'Trening siłowy',{metry:null,minuty:40}],[WT,'Spokojny bieg',{metry:8000}],[WT,'Rower',{metry:null,minuty:60}],[DZIS,'Długi bieg',{metry:16000}],[CZW,'Dzień wolny',{metry:null,minuty:null}]])
    await ok('zlecBieg',{cel:'ania',id:null,data,typ,wersja:w++,...o},s)
  await ok('zapiszReczny',{utc:utc(WT+'T07:00:00Z'),metry:7600,czas:2400,wersja:0,potwierdzam:true},ania)
  await ok('zapiszStart',{id:ID(2),wersja:0,nazwa:'Bieg Sylwestrowy',dzien:'2026-12-31',metry:10000,cel:null},ania)
  await ok('zapiszStart',{id:ID(3),wersja:0,nazwa:'Daleki start',dzien:'2027-03-31',metry:10000,cel:null},ania)
  for(const n of [1,2,3]){
    await ok('zapiszAktywnosc',{id:ID(n),wersja:0,rodzaj:'Rower',dzien:PON,minuty:60+n,metry:null},ania)
    await ok('ocenaTreningu',{dostawca:'aktywnosc',id:ID(n),feel:'bad',comment:'KANAREK',wersja:0,dlaTrenera:true},ania)
  }
  const p=osoba(await ok('panelTrenera',{},s),'ania'),b=await ok('porannyBrief',{},s)
  assert.ok(p.sygnaly.some(v=>v.rodzaj==='kilka ciężkich treningów'),'Zespół zna sygnał z odczuć')
  assert.equal(p.brief,undefined)
  assert.doesNotMatch(JSON.stringify(b),/ciężkich|KANAREK|feel|tetno/,'przegląd go nie powtarza')
  assert.deepEqual(b.planDzis.map(v=>[v.id,v.typ,v.cel.metry,v.stan]),[['ania','Długi bieg',16000,'zaplanowany']])
  assert.deepEqual(b.planWczoraj.map(v=>[v.typ,v.stan,v.wykonano??null]),[['Spokojny bieg','wykonany',{metry:7600,sekundy:2400}],['Rower','brak danych',null]])
  assert.deepEqual(b.starty.map(v=>[v.nazwa,v.start,v.dzien]),[['Konto ania','Bieg Sylwestrowy','2026-12-31']])
  assert.deepEqual(b.uwaga.map(v=>[v.id,v.sygnaly.map(z=>z.rodzaj)]),[['ania',['czeka na odpowiedź']],['ela',['brak planu na 7 dni']]])
  assert.equal(skrotBriefu(b),'Dziś trenuje 1 osoba · wczoraj wykonane 1 z 2, bez danych 1 · wymaga uwagi 2 osoby · starty w 14 dni 1.')
  assert.equal(skrotBriefu({planDzis:[],planWczoraj:[],uwaga:[],starty:[]}),'Dziś nikt nie ma treningu w planie · wczoraj bez treningów w planie.')
})

test('zgoda cofnięta w trakcie liczenia dużej grupy nie zostawia śladu w odpowiedzi',async t=>{
  const x=await swiat(t,BETA),s=await x.wejdz('piotr','trener')
  const odpowiedz=x.s.post('panelTrenera',{},s)
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi','odczucia']})
  const w=await odpowiedz
  if(w.s===200)assert.doesNotMatch(JSON.stringify(w.j),/ania/)
  else assert.ok([401,403,409].includes(w.s),w.s)
})

test('pamięć osób: zmiana wiersza unieważnia tylko tę osobę, a obce połączenie, nowa tabela i inny znacznik nie zostawiają starego wyniku',t=>{
  const katalog=mkdtempSync(join(tmpdir(),'pamiec-')),plik=join(katalog,'a.db'),db=new DatabaseSync(plik)
  t.after(()=>{db.close();rmSync(katalog,{recursive:true})})
  db.exec("PRAGMA journal_mode=WAL;CREATE TABLE wpisy(org TEXT NOT NULL,konto TEXT NOT NULL,n INTEGER,PRIMARY KEY(org,konto)) STRICT;CREATE TABLE inne(id INTEGER) STRICT")
  const p=pamiecOsob(db)
  let ile=0
  const licz=(konto,znacznik='z')=>p.trzymaj('o',konto,'stan',znacznik,()=>++ile)
  const nowe=(co,konto,tak)=>{const n=ile;licz(konto);assert.equal(ile>n,tak,co)}
  for(const k of ['a','b'])licz(k)
  nowe('bez zmian','a',false)
  db.exec("INSERT INTO inne VALUES(1)")
  nowe('tabela bez osoby','a',false)
  for(const [co,sql] of [['wstawienie',"INSERT INTO wpisy VALUES('o','a',1)"],['zamiana',"INSERT OR REPLACE INTO wpisy VALUES('o','a',2)"],['zmiana',"UPDATE wpisy SET n=3"],['usunięcie',"DELETE FROM wpisy"]]){
    db.exec(sql)
    nowe(co,'a',true)
    nowe(co+' cudzy','b',false)
  }
  db.exec("INSERT INTO wpisy VALUES('o','a',1);UPDATE wpisy SET konto='b'")
  nowe('przeniesienie: dawna osoba','a',true)
  nowe('przeniesienie: nowa osoba','b',true)
  db.exec("BEGIN;UPDATE wpisy SET n=9;ROLLBACK")
  nowe('wycofana transakcja','b',false)
  const obca=new DatabaseSync(plik)
  obca.exec('UPDATE wpisy SET n=10')
  obca.close()
  nowe('drugie połączenie','a',true)
  db.exec('CREATE TABLE nowa(org TEXT,konto TEXT) STRICT')
  nowe('nowa tabela','a',true)
  db.exec("INSERT INTO nowa VALUES('o','a')")
  nowe('wiersz nowej tabeli','a',true)
  licz('a','inny')
  assert.equal(p.jest('o','a','stan','inn'),true)
  nowe('inny znacznik','a',true)
  p.zapomnij('o','a')
  assert.equal(p.jest('o','a','stan','z'),false)
  p.zamknij()
  assert.equal(p.ile(),0)
})
