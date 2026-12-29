import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
import {csv,pole,NAGLOWKI,wierszeTreningow,wierszePlanu} from './eksport.mjs'
import {okresy} from './widok-okresu.mjs'
import {miedzyczasy,porownanieStartu,odliczanie} from './wyscig.mjs'
import {objetosc,szacunek1,rekordy,progresja} from './silownia.mjs'
import {wykonanie} from './wykonanie.mjs'

test('CSV: arkusz nie wykona formuły, przecinek dziesiętny, brak pomiaru zostaje pusty',()=>{
  for(const t of ['=1+1','+48','-2','@SUM(A1)','\t=1'])assert.ok(pole(t).replace(/^"/,'').startsWith("'"),t)
  assert.deepEqual([pole(null),pole(0),pole(-1.5),pole('a;b'),pole('a"b')],['','0','-1,5','"a;b"','"a""b"'])
  const w=wierszeTreningow([{dzien:'2026-12-01',grupa:'bieg',rodzaj:null,metry:10500,czas:3150,dostawca:'reczny'},{dzien:'2026-12-02',grupa:'sila',rodzaj:'Trening siłowy',metry:null,czas:2700,dostawca:'aktywnosc'}])
  assert.deepEqual(csv(NAGLOWKI.treningi,w).split('\r\n'),['\ufeffDzień;Grupa;Rodzaj;Dystans (km);Czas (min);W ruchu (min);Tempo (min/km);Tempo liczone z;Źródło','2026-12-01;bieg;;10,5;52,5;;5:00;czas całkowity;reczny','2026-12-02;sila;Trening siłowy;;45;;;;aktywnosc',''])
  const p=wierszePlanu({'2026-12-02':{plan:[]},'2026-12-01':{plan:[{typ:'Rower',metry:null,sekundy:3600,stan:'zaplanowany',wlasny:true}]}})
  assert.deepEqual(p,[['2026-12-01','Rower',undefined,undefined,null,60,'zaplanowany',null,null,'zawodnik']])
})

test('okresy kalendarza: luty, przełom roku, blok i droga do startu',()=>{
  const o=(d,x)=>Object.fromEntries(okresy(d,x).map(([id,,a,b])=>[id,a+' '+b]))
  assert.equal(o('2028-02-10').miesiac,'2028-02-01 2028-02-29')
  assert.deepEqual([o('2026-12-31').kwartal,o('2026-12-31').mezocykl],['2026-12-01 2027-02-28','2026-12-28 2027-01-24'])
  assert.equal(o('2026-12-23',{starty:[{id:'s',nazwa:'Zima',dzien:'2027-01-10'},{id:'p',nazwa:'Miniony',dzien:'2026-01-10'}]})['start:s'],'2026-12-21 2027-01-10')
  assert.equal(o('2026-12-23',{starty:[{id:'p',nazwa:'Miniony',dzien:'2026-01-10'}]})['start:p'],undefined)
})

test('start: międzyczasy domykają się na celu, a brak wyniku nie jest porównaniem',()=>{
  for(const strategia of ['rowno','negatywny','ostroznie','pozytywny'])for(const metry of [1500,10000,42195,100000]){
    const cel=Math.round(metry*.3),m=miedzyczasy({metry,cel,krok:metry<5000?400:1000,strategia,rozrzut:strategia==='rowno'?0:4,punkty:[]}),o=m.odcinki.at(-1)
    assert.ok(Math.abs(o.narastajaco-cel)<1&&o.do===metry,strategia+' '+metry)
    assert.ok(m.odcinki.every((x,i,l)=>x.tempo>0&&(!i||x.narastajaco>l[i-1].narastajaco)))
  }
  const plan={strategia:'rowno',rozrzut:0,punkty:[],raport:null}
  assert.equal(porownanieStartu({metry:10000,cel:3000,wynik:null,plan}).roznica,null)
  assert.equal(porownanieStartu({metry:10000,cel:3000,wynik:2950,plan}).roznica,-50)
  assert.deepEqual([odliczanie('2026-12-23','2026-12-23').dni,odliczanie('2026-10-24','2026-10-26').dni],[0,2],'zmiana czasu nie gubi dnia')
})

test('siła: objętość tylko z ciężarem, szacunek do dziesięciu powtórzeń, propozycja wymaga zapasu',()=>{
  const s={dzien:'2026-12-01',nazwa:'A',cwiczenia:[{nazwa:'Przysiad',uwagi:'',serie:[[8,60,null,3],[8,60,null,3]]},{nazwa:'Deska',uwagi:'',serie:[[null,null,60,null]]}]}
  assert.deepEqual([objetosc(s).kg,objetosc(s).serii],[960,3])
  assert.equal(szacunek1(50,12),null)
  assert.ok(Math.abs(szacunek1(100,5)-116.7)<.2)
  const r=rekordy([s,{...s,dzien:'2026-12-08',cwiczenia:[{nazwa:'Przysiad',uwagi:'',serie:[[3,80,null,0]]}]}])
  assert.equal(r.find(w=>w.nazwa==='Przysiad').ciezar.wartosc,80)
  assert.equal(r.find(w=>w.nazwa==='Deska').czas.wartosc,60)
  const c={nazwa:'Przysiad',serie:2,powt:8,sekundy:null,kg:60,rir:2}
  assert.equal(progresja(c,s)?.co,'dołóż')
  assert.notEqual(progresja(c,{...s,cwiczenia:[{nazwa:'Przysiad',uwagi:'',serie:[[8,60,null,0],[6,60,null,0]]}]})?.co,'dołóż')
})

test('interwały z przerwą na czas łączą się z biegiem tego dnia, a niepełny czas planu nie daje procentu',()=>{
  const j={id:1,data:'2026-12-01',typ:'Interwały',metry:9000,wersja:1,odcinki:[{rodzaj:'Rozgrzewka',metry:4000,powtorzenia:1,przerwa:0,tempo:null},{rodzaj:'Interwał',metry:1000,powtorzenia:5,przerwa:0,truchtSek:120,tempo:240}]}
  const w={id:'a',dostawca:'reczny',dzien:'2026-12-01',grupa:'bieg',metry:9400,czas:2800},bramka=[{dostawca:'reczny',id:'a',planned_training_id:null}]
  const licz=(plan,wpis=w)=>wykonanie({plan:[plan],wpisy:[wpis],biegi:bramka,dzis:'2026-12-02'}).jednostki[0]
  assert.deepEqual([licz(j).stan,licz(j).wykonanie.procent],['wykonany',{metry:104.4,sekundy:null}])
  assert.equal(licz(j,{...w,metry:2000}).stan,'brak danych','dystans musi być wiarygodny')
  const {odcinki,...km}=j
  assert.equal(licz(km).stan,'brak danych','o zwykłym biegu na kilometry nadal rozstrzyga bramka importów')
})

test('panel zespołu: szukanie, filtry i kolejność obejmują cały zespół, a ulubieni są prywatni dla trenera',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s,g=x.g
  for(let i=0;i<60;i++){
    const id='s'+String(i).padStart(2,'0')
    g.utworzKonto(SYSTEM,{id,nazwa:(i%2?'Łucja ':'Bartosz ')+i})
    g.nadajRole('ewa',{org:'bm',konto:id,rola:'zawodnik'})
    g.polaczZTrenerem('ewa',{org:'bm',zawodnik:id,trener:'piotr'})
    g.udzielZgody(id,{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi'],tekst:'proba-zgody'})
  }
  const p=await x.wejdz('piotr','trener'),wszyscy=async(q={})=>{const l=[];let r;for(let strona=0;!r||strona<r.stron;strona++){r=await ok('panelTrenera',{...q,strona},p);l.push(...r.osoby)}assert.equal(l.length,r.liczba);return l}
  assert.equal((await wszyscy()).length,62)
  assert.equal((await wszyscy({szukaj:'lucja'})).length,30,'bez ogonków')
  assert.equal((await wszyscy({szukaj:'nikt taki'})).length,0)
  await ok('ustawGrupe',{cel:'s59',grupa:'Ulubieni',nalezy:true},p)
  assert.deepEqual((await wszyscy({filtr:['ulubieni']})).map(o=>o.id),['s59'],'ulubiony z ostatniej strony')
  for(const cel of ['s00','s59'])await ok('ustawGrupe',{cel,grupa:'Biegówki',nalezy:true},p)
  const kryteria={szukaj:'lucja biegowki',grupa:'Biegówki',filtr:['ulubieni']}
  assert.deepEqual((await wszyscy(kryteria)).map(o=>[o.id,o.grupy]),[['s59',['Biegówki','Ulubieni']]])
  for(const cel of ['s00','s59'])await ok('ustawGrupe',{cel,grupa:'Biegówki',nalezy:false},p)
  assert.deepEqual(await wszyscy(kryteria),[])
  const ania=await x.wejdz('ania')
  await ok('zapiszStart',{id:'1'.padStart(32,'0'),wersja:0,nazwa:'Bieg zimowy',dzien:'2027-01-03',metry:5000,cel:null},ania)
  assert.equal((await wszyscy({sortuj:'start'}))[0].id,'ania')
  assert.deepEqual((await wszyscy({filtr:['start']})).map(o=>o.id),['ania'])
  await ok('wiadomosc',{cel:'ela',tekst:'Cześć',klucz:'a'.repeat(32)},p)
  const kontakt=await wszyscy({sortuj:'kontakt'})
  assert.deepEqual([kontakt[0].id,kontakt[0].kontakt,kontakt[1].kontakt],['ela','2026-12-23',null])
  for(const q of [{sortuj:'constructor'},{filtr:['inny']},{filtr:'ulubieni'},{szukaj:5},{szukaj:'x'.repeat(61)}])assert.equal(await x.st('panelTrenera',q,p),400,JSON.stringify(q))
  // Inny trener ze zgodą na tę samą osobę nie dowiaduje się, kogo Piotr dodał do ulubionych.
  g.zmienTrenera('ewa',{org:'bm',zawodnik:'s59',z:'piotr',na:'tola'})
  g.udzielZgody('s59',{org:'bm',odbiorca:'tola',zakresy:['plan','treningi'],tekst:'proba-zgody'})
  const tola=await ok('panelTrenera',{},await x.wejdz('tola','trener'))
  assert.deepEqual([tola.osoby[0].id,tola.osoby[0].ulubiony,tola.osoby[0].grupy],['s59',false,[]])
})
