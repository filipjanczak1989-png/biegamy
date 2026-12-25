// Jeden kalendarz: trening, start, zajęcia i stanowisko stoją na jednej osi, a każdy wpis nadal mieszka tylko w swoim miejscu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {kalendarzOsoby} from './kalendarz-osoby.mjs'
import {swiat,klucz,dzien,DZIS} from './studio/swiat-testowy.mjs'

test('jeden kalendarz: plan, start, zajęcia, kolejka i rezerwacja stanowiska w jednym tygodniu, po kolei i tylko własne',async t=>{
  let wylaczone=[]
  const x=await swiat(t,{osoby:3,drugie:true,serwer:{wylaczone:()=>wylaczone}}),{s,os}=x
  for(const k of ['k1','k2','k3'])await x.karnet(k)
  const st=(await os('wiola','stanowisko',{sala:'a-1',nazwa:'Bieżnia 1',rodzaj:'bieznia'})).id
  const a=await x.zajecia({godzina:'18:00'}),b=await x.zajecia({nazwa:'Siła',godzina:'19:00',limit:1,od:dzien(2)})
  await x.zapisz('k1',a)
  await x.zapisz('k2',b)
  await s.ok('czekaj',{zajecia:b,cykl:0},await x.sesja('k1'))
  await os('k1','zarezerwujStanowisko',{klucz:klucz(),stanowisko:st,dzien:dzien(1),od:'12:00',minuty:60})
  const ja=await x.sesja('k1')
  await s.ok('wlasnyTrening',{id:null,wersja:0,data:DZIS,typ:'Spokojny bieg',metry:5000},ja)
  await s.ok('zapiszStart',{id:'a'.repeat(32),wersja:0,nazwa:'Bieg Trzech Króli',dzien:dzien(2),metry:10000,cel:null},ja)
  await s.ok('zapiszStart',{id:'b'.repeat(32),wersja:0,nazwa:'Za miesiąc',dzien:dzien(30),metry:10000,cel:null},ja)
  const skrot=k=>k.wpisy.map(w=>[w.dzien,w.co,w.godzina,w.nazwa,w.stan])
  const k=await s.ok('mojKalendarz',{},ja)
  assert.deepEqual([k.od,k.do,k.dzis,k.brakuje],[DZIS,dzien(6),DZIS,[]])
  assert.deepEqual(skrot(k),[[DZIS,'trening',null,'Spokojny bieg','zaplanowany'],[DZIS,'zajecia','18:00','Interwały','zapisany'],[dzien(1),'stanowisko','12:00','Bieżnia 1','rezerwacja'],
    [dzien(2),'start',null,'Bieg Trzech Króli','plan'],[dzien(2),'zajecia','19:00','Siła','w kolejce']])
  assert.deepEqual(skrot(await s.ok('mojKalendarz',{od:dzien(30)},ja)).map(w=>w[3]),['Za miesiąc'])
  // Druga klientka widzi tylko swoje. Trener i właścicielka nie mają tego widoku.
  assert.deepEqual(skrot(await s.ok('mojKalendarz',{},await x.sesja('k2'))),[[dzien(2),'zajecia','19:00','Siła','zapisany']])
  for(const kto of ['tomek','wiola','rita'])assert.equal((await s.post('mojKalendarz',{},await x.sesja(kto))).s,403,kto)
  for(const q of [{od:'jutro'},{cel:'k1'},{od:DZIS,cel:'k1'}])assert.equal((await s.post('mojKalendarz',q,ja)).s,400,JSON.stringify(q))
  assert.equal((await s.surowe('mojKalendarz',{},ja,'dawna')).s,409,'pytanie wysłane przed zmianą dostępu')
  // Zmiana w miejscu, w którym wpis mieszka, zmienia kalendarz bez żadnej synchronizacji.
  await os('wiola','odwolajZajecia',{zajecia:a,powod:'Choroba prowadzącego'})
  await s.ok('usunStart',{id:'a'.repeat(32),wersja:1},ja)
  await s.ok('nieCzekaj',{zajecia:b,cykl:0},ja)
  assert.deepEqual(skrot(await s.ok('mojKalendarz',{},ja)).map(w=>w[1]),['trening','stanowisko'])
  await x.czas(dzien(1),'09:00')
  await x.restart()
  assert.deepEqual(skrot(await s.ok('mojKalendarz',{},await x.sesja('k1'))).map(w=>[w[1],w[4]]),[['trening','brak danych'],['stanowisko','rezerwacja']])
  // Studio OS wyłączone na serwerze: kalendarz nie pokazuje rezerwacji, których nie ma gdzie zmienić, i nie mówi o awarii.
  wylaczone=['studio-os']
  await x.restart()
  const bezStudia=await s.ok('mojKalendarz',{},await x.sesja('k1'))
  assert.deepEqual([bezStudia.wpisy.map(w=>w.co),bezStudia.brakuje],[['trening'],[]])
})

test('jeden kalendarz: brakująca część jest nazwana, a zmiana dostępu zamyka całość',()=>{
  const p={kontekst:()=>({rola:'zawodnik'}),wykonaj:()=>({wpisy:[],terminy:[]})},czesc={plan:()=>({jednostki:[]}),starty:()=>({starty:[]})}
  const rzuc=kod=>()=>{throw Object.assign(Error('x'),kod?{kod}:{})},licz=(zmiany,port=p)=>kalendarzOsoby(port,'s',{},{...czesc,...zmiany})
  assert.deepEqual(licz({}).brakuje,[])
  assert.deepEqual(licz({plan:rzuc(),starty:rzuc(503)}).brakuje,['plan','starty'])
  assert.deepEqual(licz({stanowiska:rzuc(500)}).brakuje,['rezerwacje stanowisk'])
  // Klub bez studia: ta część nie dotyczy osoby, więc nie ma czego brakować.
  assert.deepEqual(licz({},{...p,wykonaj:rzuc(403)}).brakuje,[])
  for(const kod of [401,409])assert.throws(()=>licz({plan:rzuc(kod)}),{kod})
  assert.throws(()=>licz({},{...p,kontekst:()=>({rola:'zawodnik',zablokowane:true})}),{kod:403})
  // Druga organizacja: jej brak jest nazwany razem z nią, a utracony w tej chwili dostęp do niej nie zamyka kalendarza.
  const dwie=(zmiany,kod)=>licz({inne:fn=>[fn('druga')],plan:(_,s)=>{if(s==='druga')rzuc(kod)();return {jednostki:[]}},...zmiany},{...p,kontekst:s=>({rola:'zawodnik',nazwa:s==='druga'?'Studio Bór':'Las'})})
  assert.deepEqual(dwie({},500).brakuje,['plan (Studio Bór)'])
  for(const kod of [401,409])assert.deepEqual([dwie({},kod).brakuje,dwie({},kod).wpisy],[[],[]])
})

test('jeden kalendarz nie ma własnej bazy: czyta, a nie zapisuje',()=>{
  const kod=readFileSync(new URL('kalendarz-osoby.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(kod,/CREATE|INSERT|UPDATE|DELETE|sqlite|prepare\(/i)
})
