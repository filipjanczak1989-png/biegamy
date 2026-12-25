import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {swiat} from './convergence/swiat-fit.mjs'
import {ics,fitTreningu,krokiFit} from './wymiana.mjs'
import {setneZTekstu,wynikSlowem} from './widok-rekordow.mjs'
const ID=n=>String(n).padStart(32,'0')
const BETA={srodowisko:{beta:'Zamknięta Beta'}}
async function zaplecze(t){
  const x=await swiat(t,BETA),{ok}=x.s
  x.ania=await x.wejdz('ania');x.ela=await x.wejdz('ela');x.piotr=await x.wejdz('piotr','trener')
  let wersja=0
  x.plan=async(data,typ,metry,o={})=>ok('zlecBieg',{cel:'ania',id:null,data,typ,metry,wersja:wersja++,...o},x.piotr)
  x.bieg=async(dzien,metry,czas,s=x.ania)=>ok('zapiszReczny',{utc:Date.parse(dzien+'T09:00:00Z'),metry,czas,wersja:(await ok('treningi',{},s)).wersja??0,potwierdzam:true},s)
  return x
}
test('Kalendarz zespołu i zestawienie: te same liczby co u osoby, brak zgody bez liczb, tylko trener',async t=>{
  const x=await zaplecze(t),{ok}=x.s
  await x.plan('2026-12-22','Spokojny bieg',8000)
  await x.plan('2026-12-26','Długi bieg',20000)
  await x.bieg('2026-12-22',5000,1800)
  let k=await ok('kalendarzZespolu',{od:'2026-12-21',dni:7},x.piotr),a=k.osoby.find(o=>o.id==='ania')
  assert.deepEqual([k.do,k.liczba,k.stron,a.dni['2026-12-22'].map(j=>[j.typ,j.metry,j.stan]),a.dni['2026-12-26'].map(j=>j.metry)],['2026-12-27',2,1,[['Spokojny bieg',8000,'wykonany']],[20000]])
  const z=await ok('zestawienieZespolu',{od:'2026-12-21',do:'2026-12-27'},x.piotr),o=z.osoby.find(o=>o.id==='ania'),jeden=(await ok('kalendarzOkresu',{cel:'ania',od:'2026-12-21',do:'2026-12-27'},x.piotr)).tygodnie[0]
  assert.deepEqual([o.plan.jednostek,o.plan.wykonane,o.plan.przedNami,o.plan.metry,o.bieg.metry],[2,1,1,28000,5000])
  assert.deepEqual([o.plan.metry,o.bieg.metry],[jeden.bieg.planMetry,jeden.bieg.metry])
  assert.deepEqual([o.planDo,z.razem.trenowalo,z.razem.osob],['2026-12-26',1,2])
  const p=await ok('panelTrenera',{filtr:['inne wykonanie']},x.piotr)
  assert.deepEqual(p.osoby.map(o=>o.id),['ania'],'5 z 8 km to 63%, więc wykonanie jest inne niż plan')
  assert.deepEqual((await ok('panelTrenera',{filtr:['plan się kończy']},x.piotr)).osoby.map(o=>o.id),['ania'])
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
  k=await ok('kalendarzZespolu',{od:'2026-12-21',dni:7},await x.wejdz('piotr','trener'));a=k.osoby.find(o=>o.id==='ania')
  assert.deepEqual([a.dni,a.starty,a.brakZgody],[undefined,undefined,['treningi']])
  for(const [q,s] of [[{od:'2026-12-21',dni:8},400],[{od:'x',dni:7},400],[{od:'2026-12-21',dni:7,inne:1},400]])assert.equal(await x.st('kalendarzZespolu',q,await x.wejdz('piotr','trener')),s)
  assert.equal(await x.st('zestawienieZespolu',{od:'2026-12-21',do:'2027-12-27'},await x.wejdz('piotr','trener')),400)
  for(const typ of ['kalendarzZespolu','zestawienieZespolu'])assert.equal(await x.st(typ,typ==='kalendarzZespolu'?{od:'2026-12-21',dni:7}:{od:'2026-12-21',do:'2026-12-27'},await x.wejdz('ela')),403)
})
test('Sezon zapisuje się w całości albo wcale, z celem każdego tygodnia, i widzi go zawodnik',async t=>{
  const x=await zaplecze(t),{ok}=x.s,B=(nazwa,rodzaj,od,koniec,cele)=>({nazwa,rodzaj,od,do:koniec,cele})
  const q={cel:'ania',bloki:[B('Baza','Baza','2026-12-28','2027-01-24',[30000,33000,36000,27000]),B('Start: Dycha','Start','2027-01-25','2027-01-31',[15000])],zastap:[]}
  assert.deepEqual(await ok('zapiszSezon',q,x.piotr),{zapisano:2,zastapiono:0})
  const okres=async s=>(await ok('kalendarzOkresu',{...(s===x.piotr?{cel:'ania'}:{}),od:'2026-12-21',do:'2027-02-28'},s)).bloki
  const l=await okres(x.piotr)
  assert.deepEqual(l.map(b=>[b.nazwa,b.metryTygodnia,b.celeTygodni]),[['Baza',31500,[30000,33000,36000,27000]],['Start: Dycha',15000,[15000]]])
  assert.deepEqual((await okres(x.ania)).map(b=>b.celeTygodni),l.map(b=>b.celeTygodni))
  assert.equal(await x.st('zapiszSezon',q,x.piotr),409,'nakładanie bez jawnej zamiany')
  assert.equal(await x.st('zapiszSezon',{...q,zastap:[{id:l[0].id,wersja:1}]},x.piotr),409,'zamiana tylko części kolizji')
  assert.equal(await x.st('zapiszSezon',{...q,zastap:[...l.map(b=>({id:b.id,wersja:b.wersja})),{id:'f'.repeat(32),wersja:1}]},x.piotr),409,'zamiana czegoś, co nie koliduje')
  assert.equal((await okres(x.piotr)).length,2,'nieudany zapis niczego nie ruszył')
  assert.deepEqual(await ok('zapiszSezon',{...q,bloki:[B('Nowa','Budowa','2027-01-04','2027-01-31',[1000,2000,0,4000])],zastap:l.map(b=>({id:b.id,wersja:b.wersja}))},x.piotr),{zapisano:1,zastapiono:2})
  for(const zle of [[B('A','Baza','2026-12-28','2027-01-03',[1,2])],[B('A','Inne','2026-12-28','2027-01-03',[1])],[B('A','Baza','2026-12-28','2027-01-03',[1]),B('B','Baza','2027-01-03','2027-01-09',[1])],[]])assert.equal(await x.st('zapiszSezon',{cel:'ania',bloki:zle,zastap:[]},x.piotr),400)
  assert.equal(await x.st('zapiszSezon',q,x.ania),403)
  assert.equal(await x.st('zapiszSezon',{...q,cel:'nikt'},x.piotr),403)
})
test('Trendy, rekordy i kolejne wykonania jednostki: liczby, źródła i granice zgody',async t=>{
  const x=await zaplecze(t),{ok}=x.s
  await x.plan('2026-12-22','Bieg ciągły',10000)
  await x.bieg('2026-12-22',10000,2700)
  const tr=await ok('trendy',{skala:'tydzien'},x.ania)
  assert.deepEqual([tr.okresy.length,tr.okresy[0].bieg.metry,tr.okresy[0].plan.metry,tr.trend.metry.stan],[1,10000,10000,'za mało danych'])
  assert.deepEqual((await ok('trendy',{skala:'tydzien',cel:'ania'},x.piotr)).okresy,tr.okresy)
  for(const q of [{},{skala:'dzien'},{skala:'constructor'},{skala:'rok',ile:99},{skala:'rok',x:1}])assert.equal(await x.st('trendy',q,x.ania),400)
  await ok('zapiszTeczke',{rodzaj:'wynik',id:ID(1),wersja:0,dane:{metry:10000,setne:255012,dzien:'2025-05-10',zrodlo:'zawody',nazwa:'Bieg Majowy'}},x.ania)
  await ok('zapiszTeczke',{rodzaj:'wynik',id:ID(2),wersja:0,dane:{metry:400,setne:5842,dzien:'2026-12-01',zrodlo:'odcinek',nazwa:''}},x.ania)
  const r=await ok('rekordyOsoby',{},x.ania),dycha=r.dystanse.find(d=>d.metry===10000)
  assert.deepEqual([dycha.klasy.zawody.zyciowy.setne,dycha.klasy.trening.zyciowy.setne,dycha.klasy.trening.zyciowy.zrodlo,r.dystanse[0].nazwa,r.dystanse[0].klasy.trening.zyciowy.setne,r.wpisane.length],[255012,270000,'trening','400 m',5842,2])
  const u=await ok('rekordyOsoby',{cel:'ania'},x.piotr)
  assert.deepEqual([u.wpisane,u.dystanse.length],[undefined,2],'trener widzi wyniki z okresu zgody')
  for(const dane of [{metry:10000,setne:100,dzien:null,zrodlo:'zawody',nazwa:''},{metry:999,setne:20000,dzien:null,zrodlo:'zawody',nazwa:''},{metry:400,setne:6000,dzien:'2027-01-01',zrodlo:'zawody',nazwa:''},{metry:400,setne:6000,dzien:null,zrodlo:'world',nazwa:''}])
    assert.equal(await x.st('zapiszTeczke',{rodzaj:'wynik',id:ID(3),wersja:0,dane},x.ania),400,JSON.stringify(dane))
  const w=await ok('wykonaniaJednostki',{cel:'ania',typ:'Bieg ciągły'},x.piotr)
  assert.deepEqual(w.wykonania.map(j=>[j.data,j.taSama,j.wykonano.metry,j.wykonano.tempo]),[['2026-12-22',true,10000,270]])
  assert.equal(await x.st('wykonaniaJednostki',{typ:'Bieg ciągły',ile:21},x.ania),400)
  for(const typ of ['trendy','rekordyOsoby','wykonaniaJednostki'])assert.equal(await x.st(typ,{cel:'ania',...(typ==='trendy'?{skala:'rok'}:typ==='wykonaniaJednostki'?{typ:'Bieg ciągły'}:{})},x.ela),403)
})
test('Kalendarz do pliku: całe dni, znaki specjalne i linie do 75 bajtów',()=>{
  const t=ics([{id:'1',dzien:'2026-12-31',tytul:'Bieg; „ciągły”, 10 km',opis:'ąęśćżź '.repeat(20)+'\nkoniec\\'}],{teraz:Date.UTC(2026,11,23,17)}),l=t.split('\r\n')
  assert.ok(l.every(x=>new TextEncoder().encode(x).length<=75))
  assert.ok(t.includes('DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101\r\nSUMMARY:Bieg\\; „ciągły”\\, 10 km'))
  assert.ok(t.replaceAll('\r\n ','').includes('\\nkoniec\\\\')&&t.includes('DTSTAMP:20261223T170000Z')&&!/[^\r]\n/.test(t))
})
test('Trening do pliku FIT: powtórzenia bez przerwy po ostatnim, cele i za długi trening',()=>{
  const b={kroki:[{rodzaj:'Rozgrzewka',metry:3000},{powtorz:6,kroki:[{rodzaj:'Interwał',metry:1000,cel:{miara:'czas',od:216,do:222}}],przerwa:{rodzaj:'Trucht',sekundy:120}},{rodzaj:'Schłodzenie',metry:2000}]}
  const k=krokiFit(b).kroki
  assert.deepEqual(k.map(x=>x.powtorz?['×',x.powtorz,x.od]:x.trwanie),[[1,300000],[1,100000],[0,120000],['×',5,1],[1,100000],[1,200000]])
  assert.deepEqual(k[1].cel,[0,0,4505,4630],'1000 m w 216–222 s to 4,505–4,630 m/s')
  assert.throws(()=>krokiFit({kroki:Array.from({length:51},()=>({rodzaj:'Bieg',metry:100}))}),{kod:400})
  const f=fitTreningu(b,{nazwa:'6 × 1 km żółty',teraz:Date.UTC(2026,11,23)})
  assert.equal(f.krokow,6)
  assert.equal(String.fromCharCode(...f.bajty.slice(8,12)),'.FIT')
})
test('Wynik wpisany z ręki: setne, minuty i godziny',()=>{
  assert.deepEqual(['58,42','3:05,1','1:32:10','12:5','1:75:00','abc','0:59.99'].map(setneZTekstu),[5842,18510,553000,null,null,null,5999])
  assert.deepEqual([5842,18510,553000,30000].map(wynikSlowem),['0:58,42','3:05,10','1:32:10','5:00'])
})
test('Wiesław odpowiada trenerowi o zespole z zestawienia One i nie zna osób bez zgody',async t=>{
  const x=await zaplecze(t),{ok}=x.s
  await x.plan('2026-12-15','Bieg ciągły',10000)
  await x.plan('2026-12-17','Spokojny bieg',8000)
  await x.plan('2026-12-19','Długi bieg',18000)
  await x.bieg('2026-12-15',10000,2700)
  await ok('zapiszStart',{id:ID(4),wersja:0,nazwa:'Bieg Trzech Króli',dzien:'2027-01-06',metry:10000,cel:null},x.ania)
  const pytaj=async(tekst,cel)=>(await ok('czeslaw',{miejsce:cel?'zawodnik':'panel',tekst,...(cel?{cel}:{})},x.piotr)).tresc
  assert.match(await pytaj('Kto nie ma planu na przyszły tydzień?'),/Bez planu na przyszły tydzień \(28\.12–3\.01\): Konto ania, Konto ela\./)
  assert.match(await pytaj('Kto wykonał mniej niż połowę planu w zeszłym tygodniu?'),/Konto ania \(1 z 3.*\)/)
  assert.match(await pytaj('Kto ma zawody w najbliższych dwóch tygodniach?'),/Konto ania \(Bieg Trzech Króli, 6\.01, 10 km\)/)
  assert.match(await pytaj('Kto poprawił regularność?'),/Bez wcześniejszych wpisów do porównania: 1 osoba/)
  assert.match(await pytaj('Podsumuj zeszły tydzień grupy'),/Trenowało 1 z 2 osób, treningów 1, bieg 10 km\. Plan: wykonane 1 z 3\./)
  assert.match(await pytaj('Pokaż ostatnie cztery wykonania: bieg ciągły','ania'),/Bieg ciągły, ostatnie wykonania: 15\.12, 10 km, średnio 4:30\/km\./)
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
  x.piotr=await x.wejdz('piotr','trener')
  const po=await pytaj('Kto ma zawody w najbliższych dwóch tygodniach?')
  assert.doesNotMatch(po,/Trzech|ania/)
  assert.match(po,/Bez pełnej zgody, więc poza odpowiedzią: 1 osoba/)
})
test('Dwóch trenerów naraz: jedna zmiana wchodzi, druga dostaje konflikt, a przejście roku nie gubi dnia',async t=>{
  const x=await zaplecze(t),{ok}=x.s
  await x.plan('2026-12-30','Długi bieg',20000)
  await x.plan('2026-12-31','Spokojny bieg',8000)
  const dni=async(od,koniec)=>Object.entries((await ok('kalendarzOkresu',{od,do:koniec},x.ania)).dni).flatMap(([data,d])=>d.plan.map(j=>({id:j.id,data}))),id=(await dni('2026-12-28','2027-01-10')).map(j=>j.id)
  const q={cel:'ania',wersja:2,id,co:'przesun',dni:2},drugi=await x.wejdz('piotr','trener'),p=await ok('podgladZmian',q,x.piotr)
  const w=await Promise.all([x.piotr,drugi].map(s=>x.st('zmienWiele',{...q,podpis:p.podpis},s)))
  assert.deepEqual(w.sort(),[200,409])
  assert.deepEqual((await dni('2026-12-28','2027-01-10')).map(j=>j.data).sort(),['2027-01-01','2027-01-02'])
})
test('Zmiana czasu: kopia tygodnia przez 28 marca trzyma dni tygodnia',async t=>{
  const x=await zaplecze(t),{ok}=x.s
  await x.plan('2027-03-24','Bieg ciągły',10000)
  const dni=async()=>Object.entries((await ok('kalendarzOkresu',{od:'2027-03-22',do:'2027-04-04'},x.ania)).dni).flatMap(([data,d])=>d.plan.map(j=>({id:j.id,data}))),j=await dni()
  const q={cel:'ania',wersja:1,id:j.map(v=>v.id),co:'kopiuj',dni:7,razy:1}
  await ok('zmienWiele',{...q,podpis:(await ok('podgladZmian',q,x.piotr)).podpis},x.piotr)
  assert.deepEqual((await dni()).map(v=>v.data).sort(),['2027-03-24','2027-03-31'])
})
test('Trendy, rekordy i wykonania jednostki: obca osoba i trener bez zgody dostają odmowę, zanim serwer spojrzy na treść',async t=>{
  const x=await zaplecze(t)
  const P=[['trendy',{skala:'tydzien'}],['rekordyOsoby',{}],['wykonaniaJednostki',{typ:'Spokojny bieg'}]]
  for(const [typ,q] of P){
    assert.equal(await x.st(typ,{cel:'ania',...q},x.piotr),200,typ)
    for(const kto of [x.ela,await x.wejdz('tola','trener')])for(const zle of [q,{bzdura:1}])assert.equal(await x.st(typ,{cel:'ania',...zle},kto),403,typ)
  }
  for(const typ of ['kalendarzZespolu','zestawienieZespolu'])for(const kto of [x.ela,x.ania])assert.equal(await x.st(typ,{bzdura:1},kto),403,typ)
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
  const p=await x.wejdz('piotr','trener')
  for(const [typ,q] of P)assert.equal(await x.st(typ,{cel:'ania',...q},p),403,typ)
})
test('Połowa planu liczy tylko dni, które minęły, a czasy z World widzi wyłącznie właściciel',async t=>{
  const x=await zaplecze(t),{ok}=x.s
  await x.plan('2026-12-22','Spokojny bieg',8000)
  await x.plan('2026-12-26','Długi bieg',18000)
  await x.plan('2026-12-27','Spokojny bieg',6000)
  await x.bieg('2026-12-22',8000,2700)
  assert.match((await ok('czeslaw',{miejsce:'panel',tekst:'Kto wykonał mniej niż połowę planu w tym tygodniu?'},x.piotr)).tresc,/Nikt nie jest poniżej połowy planu/)
  const db=new DatabaseSync(x.s.pliki.klub)
  db.exec('CREATE TABLE IF NOT EXISTS u3_czas(org TEXT,konto TEXT,szlak TEXT,czas REAL,slad TEXT,PRIMARY KEY(org,konto,szlak))')
  db.prepare('INSERT INTO u3_czas VALUES(?,?,?,?,?)').run('bm','ania','las/trening/1',171.5,'[]')
  db.close()
  const swiatowe=async(q,s)=>(await ok('rekordyOsoby',q,s)).dystanse.filter(d=>d.klasy.world).map(d=>[d.metry,d.klasy.world.zyciowy.setne])
  assert.deepEqual(await swiatowe({},x.ania),[[800,17150]])
  assert.deepEqual(await swiatowe({cel:'ania'},x.piotr),[])
  assert.deepEqual(await swiatowe({},x.ela),[])
})
