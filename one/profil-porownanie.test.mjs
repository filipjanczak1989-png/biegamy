import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,utc,znajomosc} from './convergence/swiat-fit.mjs'
import {podsumuj,okresy} from './porownywarka.mjs'

const BETA={srodowisko:{beta:'Zamknięta Beta'}},ID=n=>String(n).padStart(32,'0')
const bieg=(dzien,metry,czas)=>({utc:utc(dzien+'T07:00:00Z'),metry,czas,wersja:0,potwierdzam:true})
const P=(o={})=>({wersja:0,cel:'Poprawa wyniku',opisCelu:'Złamać 50 minut',dystans:'10 km',odRoku:2019,dni:[5,1,3],dlugiBieg:5,pora:'Rano',nawierzchnie:['Góry','Asfalt'],sprzet:'Zegarek Garmin',uwagi:'Pracuję zmianowo.\nWolę telefon.',...o})
const klub=async(t,o={})=>{
  const x=await swiat(t,{...BETA,...o})
  x.ania=await x.wejdz('ania')
  x.ela=await x.wejdz('ela')
  return x
}

test('profil sportowy: deklaracje obok dziennika, stary ekran, granice pól, bez wagi i tętna',async t=>{
  const x=await klub(t),{ok}=x.s
  const pusty=await ok('profilSportowy',{},x.ania)
  assert.deepEqual([pusty.wersja,pusty.dane.cel,pusty.dane.dni,pusty.wypelniono,pusty.dziennik,pusty.rok.biegi,pusty.starty],[0,null,[],0,null,0,[]])
  await ok('zapiszReczny',bieg('2026-12-22',10000,3100),x.ania)
  await ok('zapiszStart',{id:ID(1),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:10000,cel:3000},x.ania)
  assert.deepEqual([await ok('zapiszProfilSportowy',P(),x.ania),await ok('zapiszProfilSportowy',P(),x.ania)],[{wersja:1,ponowienie:false},{wersja:1,ponowienie:true}])
  assert.equal(await x.st('zapiszProfilSportowy',P({pora:'Wieczorem'}),x.ania),409)
  const p=await ok('profilSportowy',{},x.ania)
  assert.deepEqual([p.dane.dni,p.dane.nawierzchnie,p.wypelniono,p.pol,p.rok,p.rekordy[1],p.starty],[[1,3,5],['Asfalt','Góry'],10,10,{biegi:1,metry:10000,bezDystansu:0},{dystans:'10 km',czas:3100,dzien:'2026-12-22',skad:'dziennik'},[{nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:10000,cel:3000}]])
  for(const o of [{cel:'Schudnąć'},{opisCelu:'a'.repeat(201)},{dystans:'7 km'},{odRoku:1900},{odRoku:2027},{dni:[7]},{dni:[1,1]},{dlugiBieg:0},{pora:'Nocą'},{nawierzchnie:['Lód']},{sprzet:'a\nb'},{uwagi:' a'},{waga:60},{tetnoMax:190}])
    assert.equal(await x.st('zapiszProfilSportowy',P({wersja:1,...o}),x.ania),400,JSON.stringify(o))
  // Trener ze zgodą na plan i treningi widzi, nie zmienia. Bez jednej z nich nie widzi. Inni nie widzą nigdy.
  let piotr=await x.wejdz('piotr','trener')
  assert.deepEqual([(await ok('profilSportowy',{cel:'ania'},piotr)).dane.uwagi,(await ok('profilSportowy',{cel:'ania'},piotr)).podopieczny],['Pracuję zmianowo.\nWolę telefon.','Konto ania'])
  assert.equal(await x.st('zapiszProfilSportowy',P({wersja:1}),piotr),403)
  for(const [kto,rola] of [['ela','zawodnik'],['tola','trener'],['ewa','wlasciciel']])assert.equal(await x.st('profilSportowy',{cel:'ania'},await x.wejdz(kto,rola)),403,kto)
  for(const zakres of ['plan','treningi']){
    x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:[zakres]})
    assert.equal(await x.st('profilSportowy',{cel:'ania'},await x.wejdz('piotr','trener')),403,zakres)
    x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:[zakres],tekst:'proba-zgody'})
  }
})

test('porównywarka zawodników: wyłączona domyślnie, wzajemna, tylko znajomi i tylko wspólne kategorie, a odmowa niczego nie zdradza',async t=>{
  const x=await klub(t),{ok}=x.s
  await ok('zapiszReczny',bieg('2026-12-22',10000,3100),x.ania)
  await ok('zapiszReczny',bieg('2026-12-21',5000,1500),x.ela)
  await ok('zapiszReczny',{...bieg('2026-12-08',15000,4800),wersja:1},x.ela)
  const ustaw=async(s,kategorie)=>ok('ustawPorownania',{wersja:(await ok('porownanie',{},s)).wersja,kategorie},s)
  assert.deepEqual(await ok('porownanie',{},x.ania),{wersja:0,kategorie:[],osoby:[]})
  // Obie włączyły, ale się nie znają.
  await ustaw(x.ania,['kilometry','rekordy'])
  await ustaw(x.ela,['kilometry'])
  assert.deepEqual((await ok('porownanie',{},x.ania)).osoby,[])
  assert.equal(await x.st('porownanie',{z:'ela'},x.ania),403)
  await znajomosc(x,x.ania,x.ela)
  assert.deepEqual((await ok('porownanie',{},x.ania)).osoby.map(o=>[o.id,o.nazwa,o.kategorie]),[['ela','Ela',['kilometry']]])
  const w=await ok('porownanie',{z:'ela'},x.ania)
  assert.deepEqual(w.strony.map(s=>[s.nazwa,s.okresy.map(o=>[o.metry,o.biegi,o.najdluzszy]),s.rekordy]),[['Ty',[[10000,1,10000],[null,0,null],[10000,1,10000]],undefined],['Ela',[[5000,1,5000],[15000,1,15000],[20000,2,15000]],undefined]])
  assert.deepEqual(w.kategorie,['kilometry'])
  assert.doesNotMatch(JSON.stringify(w),/tetno|feel|comment|dostawca|utc/)
  await ustaw(x.ela,['rekordy','kilometry'])
  const r=await ok('porownanie',{z:'ela'},x.ania)
  assert.deepEqual(r.strony.map(s=>[s.rekordy['5 km']?.czas??null,s.rekordy['10 km']?.czas??null,s.rekordy['5 km']?.skad??null]),[[null,3100,null],[1500,null,'dziennik']])
  // Każda droga do odmowy daje tę samą odpowiedź.
  const odmowa=async()=>{assert.equal(await x.st('porownanie',{z:'ela'},x.ania),403);assert.deepEqual((await ok('porownanie',{},x.ania)).osoby,[])}
  await ustaw(x.ela,[])
  await odmowa()
  await ustaw(x.ela,['kilometry'])
  await ustaw(x.ania,['rekordy'])
  await odmowa()
  await ustaw(x.ania,['kilometry'])
  await ok('porownanie',{z:'ela'},x.ania)
  await x.s.her(x.ela,{typ:'profil',nazwa:'Ela',widok:'prywatny',klucz:'p2'})
  await odmowa()
  await x.s.her(x.ela,{typ:'profil',nazwa:'Ela',widok:'publiczny',klucz:'p3'})
  await ok('porownanie',{z:'ela'},x.ania)
  await x.s.her(x.ela,{typ:'blok',id:'ania',klucz:'b1'})
  await odmowa()
  for(const [q,k] of [[{z:'ania'},403],[{z:'nikt'},403],[{z:1},400],[{x:1},400]])assert.equal(await x.st('porownanie',q,x.ania),k,JSON.stringify(q))
  for(const q of [{wersja:99,kategorie:[]},{wersja:0,kategorie:['tetno']},{wersja:0,kategorie:['rekordy','rekordy']}])assert.ok([400,409].includes(await x.st('ustawPorownania',q,x.ania)))
  for(const typ of ['porownanie','ustawPorownania'])assert.equal(await x.st(typ,{},await x.wejdz('piotr','trener')),403)
})

test('trener porównuje od dwóch do sześciu podopiecznych ze zgodą, a plan pokazuje tylko tam, gdzie wolno',async t=>{
  const x=await klub(t),{ok}=x.s
  let piotr=await x.wejdz('piotr','trener')
  await ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-22',typ:'Spokojny bieg',metry:10000,wersja:0},piotr)
  await ok('zapiszReczny',bieg('2026-12-22',10000,3100),x.ania)
  assert.deepEqual((await ok('porownajOsoby',{},piotr)).osoby.map(o=>o.id),['ania','ela'])
  const w=await ok('porownajOsoby',{osoby:['ania','ela']},piotr)
  assert.deepEqual(w.strony.map(s=>[s.nazwa,s.okresy[0].metry,s.plan[0]]),[['Konto ania',10000,{jednostek:1,wykonane:1,brakDanych:0}],['Konto ela',null,{jednostek:0,wykonane:0,brakDanych:0}]])
  for(const [osoby,k] of [[['ania'],400],[['ania','ania'],400],[['ania','tola'],403],[['ania','nikt'],403],['ania',400],[Array.from({length:7},(_,i)=>'o'+i),400]])assert.equal(await x.st('porownajOsoby',{osoby},piotr),k,JSON.stringify(osoby))
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan']})
  piotr=await x.wejdz('piotr','trener')
  assert.equal((await ok('porownajOsoby',{osoby:['ania','ela']},piotr)).strony[0].plan,null)
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
  piotr=await x.wejdz('piotr','trener')
  assert.deepEqual((await ok('porownajOsoby',{},piotr)).osoby.map(o=>o.id),['ela'])
  assert.equal(await x.st('porownajOsoby',{osoby:['ania','ela']},piotr),403)
  assert.deepEqual((await ok('porownajOsoby',{},await x.wejdz('tola','trener'))).osoby,[])
  // Sam plan bez treningów nie wystarcza do porównania.
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan'],tekst:'proba-zgody'})
  assert.deepEqual((await ok('porownajOsoby',{},await x.wejdz('piotr','trener'))).osoby.map(o=>o.id),['ela'])
  for(const [kto,rola] of [['ania','zawodnik'],['ewa','wlasciciel']])assert.equal(await x.st('porownajOsoby',{},await x.wejdz(kto,rola)),403)
})

test('okresy i sumy: granice tygodnia, brak biegów to nie zero kilometrów, bieg bez dystansu liczy się jako bieg',()=>{
  assert.deepEqual(okresy('2026-12-27').map(o=>[o.od,o.do]),[['2026-12-21','2026-12-27'],['2026-11-23','2026-12-20'],['2026-01-01','2026-12-27']])
  assert.equal(okresy('2026-12-28')[0].od,'2026-12-28')
  const o={od:'2026-12-21',do:'2026-12-27'}
  assert.deepEqual(podsumuj([],o),{biegi:0,metry:null,bezDystansu:0,najdluzszy:null})
  assert.deepEqual(podsumuj([{dzien:'2026-12-20',metry:9000},{dzien:'2026-12-21',metry:5000},{dzien:'2026-12-27',metry:null},{dzien:'2026-12-28',metry:7000}],o),{biegi:2,metry:5000,bezDystansu:1,najdluzszy:5000})
})

test('jedna prawda o kilometrach: tydzień, cel, panel trenera, raport, profil i porównanie podają tę samą liczbę',async t=>{
  const x=await klub(t),{ok}=x.s
  const dane=[['2026-12-21',5210,1600],['2026-12-22',10004,3100]]
  for(const [i,[d,m,c]] of dane.entries())await ok('zapiszReczny',{...bieg(d,m,c),wersja:i},x.ania)
  // Rower nigdy nie wchodzi do kilometrów biegowych.
  await ok('zapiszAktywnosc',{id:ID(9),wersja:0,dzien:'2026-12-22',rodzaj:'Rower',minuty:60,metry:30000},x.ania)
  await ok('zapiszReczny',{...bieg('2026-12-20',7000,2200),wersja:2},x.ania)
  await ok('celTygodnia',{metry:30000,wersja:0},x.ania)
  const piotr=await x.wejdz('piotr','trener'),RAZEM=15214
  const suma=l=>l.reduce((a,b)=>a+b,0)
  const moj=suma((await ok('wlasne',{tydzien:true},x.ania)).metry)
  const raport=await ok('raportOkresu',{rodzaj:'tydzien',dzien:'2026-12-23'},x.ania)
  const panel=(await ok('panelTrenera',{},piotr)).osoby.find(o=>o.id==='ania')
  const por=(await ok('porownajOsoby',{osoby:['ania','ela']},piotr)).strony[0]
  assert.deepEqual([moj,raport.okres.grupy.bieg.metry,panel.tydzien.grupy.bieg.metry,por.okresy[0].metry,(await ok('profilSportowy',{},x.ania)).rok.metry],[RAZEM,RAZEM,RAZEM,RAZEM,RAZEM+7000])
})
