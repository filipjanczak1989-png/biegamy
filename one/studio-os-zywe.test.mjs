import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,klucz,dzien,DZIS} from './studio/swiat-testowy.mjs'
import {BIBLIOTEKA,sprawdzKroki} from './studio/scenariusze.mjs'
import {krokW,kwestia} from './studio/zywe.mjs'

test('biblioteka: każdy scenariusz przechodzi własne reguły, ma ciepły początek i koniec, a oddechu nikt nie wstrzymuje',()=>{
  assert.equal(new Set(BIBLIOTEKA.map(s=>s.id)).size,BIBLIOTEKA.length)
  for(const s of BIBLIOTEKA){
    sprawdzKroki(s.kroki)
    assert.ok(s.kroki[0].wysilek<=3&&s.kroki.at(-1).wysilek<=2,s.id)
    assert.doesNotMatch(JSON.stringify(s),/wim hof|wstrzym|km\/h|%/i)
  }
  const l=[{nazwa:'A',sekundy:60,wskazowka:'Raz.'},{nazwa:'B',sekundy:30,wskazowka:''}]
  assert.deepEqual([krokW(l,0).nr,krokW(l,59999).nr,krokW(l,60000).nr,krokW(l,90000)],[0,0,1,null])
  assert.equal(kwestia(krokW(l,50000),l[1]),'A. Raz. Za chwilę: B.')
})
async function zajecia(t,{osoby=3,...q}={}){
  const x=await swiat(t,{osoby})
  x.a=await x.zajecia({godzina:'10:30',limit:10,prowadzacy:'tomek',...q})
  for(let i=1;i<=osoby;i++){await x.karnet('k'+i);await x.zapisz('k'+i,x.a)}
  return x
}
test('zajęcia na żywo: trener prowadzi, wynik liczy kroki, pseudonim jest dobrowolny, a podsumowanie powstaje samo',async t=>{
  const x=await zajecia(t),{os,odmowa}=x,id=klucz()
  await odmowa(403,'rita','zacznijZajecia',{klucz:id,zajecia:x.a,scenariusz:'wspolna-trasa',prowadzi:'trener',tryb:'mieszany'})
  await os('tomek','zacznijZajecia',{klucz:id,zajecia:x.a,scenariusz:'wspolna-trasa',prowadzi:'trener',tryb:'mieszany'})
  await odmowa(409,'wiola','zacznijZajecia',{klucz:klucz(),zajecia:x.a,scenariusz:'wspolna-trasa',prowadzi:'trener',tryb:'sala'},/już trwają/)
  await odmowa(409,'k1','dolaczDoZajec',{id,zdalnie:false,pseudonim:null},/recepcji/)
  await os('tomek','obecnosc',{zajecia:x.a,konto:'k1'})
  await os('k1','dolaczDoZajec',{id,zdalnie:false,pseudonim:null})
  await os('k2','dolaczDoZajec',{id,zdalnie:true,pseudonim:'Kometa'})
  await odmowa(409,'k3','dolaczDoZajec',{id,zdalnie:true,pseudonim:'kometa'},/zajęty/)
  await odmowa(400,'k3','dolaczDoZajec',{id,zdalnie:true,pseudonim:'<b>x</b>'})
  await os('k1','potwierdzKrok',{id,krok:0})
  await odmowa(409,'k1','potwierdzKrok',{id,krok:1},/jeszcze się nie/)
  await os('tomek','sterujZajeciami',{id,akcja:'pauza'})
  t.mock.timers.tick(120000)
  let w=await os('tomek','sterujZajeciami',{id,akcja:'wznow'})
  assert.equal(w.minelo,0,'przerwa nie zjada zajęć')
  w=await os('tomek','sterujZajeciami',{id,akcja:'nastepny'})
  assert.equal(w.krok.nazwa,'Brzeg')
  await os('k1','potwierdzKrok',{id,krok:1});await os('k1','potwierdzKrok',{id,krok:1})
  await os('k2','potwierdzKrok',{id,krok:0})
  const tab=(await os('k2','zywe'))[0].tablica
  assert.deepEqual(tab.wiersze.map(u=>[u.kto,u.kroki]),[['Uczestnik 1',2],['Kometa',1]])
  assert.doesNotMatch(JSON.stringify(tab),/k1|k2|Osoba/)
  await odmowa(403,'k1','sterujZajeciami',{id,akcja:'koniec'})
  const p=await os('tomek','sterujZajeciami',{id,akcja:'koniec'})
  assert.deepEqual([p.osob,p.zdalnie,p.wspolnie],[2,1,30])
  assert.match((await os('k1','mojeStudio')).komunikaty[0].tekst,/Na zajęciach: 2 osoby.*Twoje kroki: 2 z 5/)
  await odmowa(409,'k1','potwierdzKrok',{id,krok:0})
  // Nic z tego nie weszło do dziennika sportu.
  assert.deepEqual((await x.s.ok('wlasne',{},await x.sesja('k1'))).metry,[])
})
test('zajęcia Wiesława i World: kwestie ze scenariusza, dystans tylko w zajęciach, porzucone zajęcia kończą się same',async t=>{
  const x=await zajecia(t,{prowadzacy:'czeslaw'}),{os}=x,id=klucz()
  const urz=async rola=>{
    const u=await os('wiola','dodajUrzadzenie',{rola,nazwa:rola,lokalizacja:'a'}),{kod}=await os('wiola','parujUrzadzenie',{id:u.id}),{zeton}=(await x.s.surowe('urzadzenie',{wersja:1,paruj:kod})).j
    let nr=0
    return (zdarzenie,dane)=>x.s.surowe('urzadzenie',{wersja:1,zeton,nr:++nr,zdarzenie,dane}).then(r=>r.j)
  }
  const cz=await urz('trener'),world=await urz('world')
  assert.equal((await cz('obecnosc',{stan:'gotowe'})).stan.zywa,null)
  await os('max','zacznijZajecia',{klucz:id,zajecia:x.a,scenariusz:'wspolna-trasa',prowadzi:'czeslaw',tryb:'wirtualny'})
  await os('k1','dolaczDoZajec',{id,zdalnie:true,pseudonim:null});await os('k2','dolaczDoZajec',{id,zdalnie:true,pseudonim:'Kometa'})
  assert.match((await cz('obecnosc',{stan:'zajete'})).stan.zywa.kwestia,/^Zbiórka\. Przywitaj się/)
  await world('postep',{miejsce:1,metry:800});await world('postep',{miejsce:1,metry:700})
  const w=(await world('postep',{miejsce:2,metry:500})).stan.zywa
  assert.deepEqual(w.uczestnicy.map(u=>[u.miejsce,u.metry]),[[1,800],[2,500]],'spóźniony odczyt nie cofa dystansu')
  await x.czas(DZIS,'10:46')
  assert.deepEqual(await os('wiola','zywe'),[])
  const m=(await os('k1','minioneZajecia'))[0]
  assert.deepEqual([m.metry,m.osob],[1300,2])
  assert.match(m.tekst,/1300 m.*bez wpływu na dziennik/)
})
test('wyzwanie klientów i liga studiów: udział za zgodą, liczby zbiorcze, próg pięciu osób i wyjście z ligi',async t=>{
  const x=await swiat(t,{osoby:5,drugie:true}),{os,odmowa}=x
  const w=klucz()
  await os('max','dodajWyzwanie',{klucz:w,nazwa:'Sto wejść razem',cel:10,od:DZIS,do:dzien(20)})
  for(const k of ['k1','k2'])await os(k,'udzialWWyzwaniu',{id:w,tak:true})
  for(let i=1;i<=5;i++){
    await x.karnet('k'+i)
    const o=await os('rita','odprawa',{konto:'k'+i,miejsce:'a'});await os('rita','wpusc',{odprawa:o.odprawa})
  }
  assert.deepEqual([(await os('k1','wyzwania'))[0]].map(z=>[z.osob,z.wynik,z.moje,z.procent]),[[2,2,1,20]])
  await os('k2','udzialWWyzwaniu',{id:w,tak:false})
  assert.equal((await os('wiola','wyzwania'))[0].wynik,1)
  const {id,kod}=await os('wiola','zalozLige',{klucz:klucz(),nazwa:'Las kontra Bór',miara:'wizyty',od:DZIS,do:dzien(20)})
  await odmowa(404,'wera','dolaczDoLigi',{kod:'0'.repeat(20)})
  assert.deepEqual(await os('wera','ligi'),[],'bez kodu studio nie wie o lidze')
  await os('wera','obiekt')
  await os('wera','dolaczDoLigi',{kod})
  const l=(await os('wera','ligi'))[0]
  assert.equal('kod' in l,false)
  assert.deepEqual(l.studia,[{nazwa:'Studio Las',my:false,wynik:1},{nazwa:'Studio Bór',my:true,wynik:null,za_malo:true}])
  await os('wera','opuscLige',{id})
  assert.equal((await os('wiola','ligi'))[0].studia.length,1)
})
