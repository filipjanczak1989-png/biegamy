// Warsztat trenera (RC XIV): przeliczanie celów, ocena odcinków, porównania, grupa, progi indywidualne i stan danych. Oczekiwane liczby policzone ręcznie.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {grupa,zawodnik,DZIS} from './dane-probne.mjs'
import {dodaj} from './dziennik.mjs'
import {progiZawodnika,celDlaZawodnika,treningDlaGrupy,rozwin,ocenaOdcinkow,stanDanych,progiMonitorowania,porownanieZawodnikow,zestawienieGrupy,wierszZawodnika,KONTRAKT_TRENERA} from './trener.mjs'
import {przyklady} from './przyklady/generuj.mjs'
const P={tempoProgowe:{wartosc:240,jednostka:'s/km',zrodlo:'test',dzien:'2026-12-01'},tetnoMaks:{wartosc:190,jednostka:'ud./min',zrodlo:'test',dzien:null},tetnoProgowe:{wartosc:null,powod:'nie podano: tętno progowe'},ftp:{wartosc:null,powod:'nie podano: FTP (moc progowa)'}}
const liczby=x=>x&&typeof x==='object'?Object.values(x).flatMap(liczby):typeof x==='number'?[x]:[]

test('cele: strefy tempa, tętna i procent mocy przeliczone z progów zawodnika',()=>{
  // Tempo progowe 4:00/km: strefa 4 to 99–106%, czyli 238–254 s/km. Strefa 1 nie ma granicy szybszej, strefa 5 wolniejszej.
  assert.deepEqual((({od,do:d,jednostka})=>({od,d,jednostka}))(celDlaZawodnika({rodzaj:'tempo',strefa:4},P)),{od:238,d:254,jednostka:'s/km'})
  assert.deepEqual((({od,do:d})=>[od,d])(celDlaZawodnika({rodzaj:'tempo',strefa:1},P)),[310,null])
  assert.deepEqual((({od,do:d})=>[od,d])(celDlaZawodnika({rodzaj:'tempo',strefa:5},P)),[null,238])
  assert.deepEqual((({od,do:d})=>[od,d])(celDlaZawodnika({rodzaj:'tempo',procent:{od:100,do:103}},P)),[240,247])
  // Tętno maksymalne 190: strefa 3 to 70–80%, czyli 133–152.
  assert.deepEqual((({od,do:d})=>[od,d])(celDlaZawodnika({rodzaj:'tetno',strefa:3},P)),[133,152])
  assert.deepEqual((({od,do:d})=>[od,d])(celDlaZawodnika({rodzaj:'moc',procent:{od:95,do:105}},{...P,ftp:{wartosc:250,zrodlo:'test'}})),[238,263])
  assert.equal(celDlaZawodnika({rodzaj:'tempo',strefa:4},P).zCzego.zrodlo,'test')
})
test('cele: brak progu to brak celu z nazwanym powodem, nigdy wartość domyślna',()=>{
  const c=celDlaZawodnika({rodzaj:'moc',procent:{od:95,do:105}},P)
  assert.deepEqual([c.stan,c.brakuje,c.od],['brak progu','FTP',undefined])
  assert.equal(celDlaZawodnika({rodzaj:'tetno',procent:{od:95,do:100},wzgledem:'progowe'},P).brakuje,'tętno progowe')
  assert.equal(celDlaZawodnika({rodzaj:'moc',strefa:3},{...P,ftp:{wartosc:250}}).stan,'nieznany cel')
  assert.equal(celDlaZawodnika(null,P).stan,'bez celu')
  // Tętno maksymalne poza zakresem i najwyższe tętno z treningu nie stają się progiem.
  const z=zawodnik('marek'),bez=progiZawodnika({zapisy:z.zapisy,profil:{tetnoMaks:{wartosc:300}},dzis:DZIS})
  assert.equal(bez.tetnoMaks.wartosc,null)
  assert.equal(progiZawodnika({zapisy:z.zapisy,dzis:DZIS}).tetnoMaks.wartosc,null)
  assert.equal(progiZawodnika({zapisy:z.zapisy,dzis:DZIS}).tempoProgowe.wartosc,235)
  assert.equal(progiZawodnika({zapisy:[],dzis:DZIS}).tempoProgowe.wartosc,null)
  assert.equal(progiZawodnika({zapisy:[],profil:{tempoProgowe:{wartosc:300,zrodlo:'test terenowy trenera'}},dzis:DZIS}).tempoProgowe.zrodlo,'test terenowy trenera')
})
const SZABLON={nazwa:'6 × 1000 m w strefie 4',kroki:[{rodzaj:'rozgrzewka',sekundy:900,cel:{rodzaj:'tetno',strefa:2}},{rodzaj:'praca',powtorzen:6,metry:1000,cel:{rodzaj:'tempo',strefa:4},zamiennie:[{rodzaj:'tetno',strefa:4}],przerwa:{sekundy:120}},{rodzaj:'schlodzenie',sekundy:600}]}
test('jeden trening dla wielu zawodników: cele osobne, braki policzone, zamiennik tylko zadeklarowany przez trenera',()=>{
  const z=[{id:'a',progi:P},{id:'b',progi:{...P,tempoProgowe:{wartosc:300,zrodlo:'t'}}},{id:'c',progi:{...P,tempoProgowe:{wartosc:null,powod:'brak wyniku'}}},{id:'d',progi:{...P,tempoProgowe:{wartosc:null,powod:'brak wyniku'},tetnoMaks:{wartosc:null,powod:'nie podano'}}}]
  const t=treningDlaGrupy(SZABLON,z)
  assert.deepEqual([t.zawodnikow,t.gotowych,t.zZamiennikiem,t.niepelnych],[4,2,1,1])
  assert.deepEqual(t.zawodnicy.map(w=>w.kroki[1].cel.od),[238,297,152,undefined])
  assert.equal(t.zawodnicy[2].kroki[1].cel.rodzaj,'tetno')
  assert.deepEqual(t.zawodnicy[2].kroki[1].cel.zamiast,{rodzaj:'tempo',brakuje:'tempo progowe'})
  assert.deepEqual(t.zawodnicy[3].brakuje.sort((a,b)=>a.localeCompare(b,'pl')),['tempo progowe','tętno maksymalne'])
  assert.deepEqual(t.brakujaceProgi['tempo progowe'],['d'])
  // Bez listy zamienników brak progu zostaje brakiem.
  const bez=treningDlaGrupy({kroki:[{rodzaj:'praca',metry:1000,cel:{rodzaj:'tempo',strefa:4}}]},[z[2]])
  assert.equal(bez.zawodnicy[0].stan,'niepełny')
})
const plan=()=>rozwin(treningDlaGrupy(SZABLON,[{id:'a',progi:P}]).zawodnicy[0].kroki)
const wyk=(n=6,t=246)=>[{rodzaj:'rozgrzewka',metry:2400,czas:900,tetno:120},...Array.from({length:n},(_,i)=>[{rodzaj:'praca',metry:1000,czas:t,tetno:170},...(i<n-1?[{rodzaj:'przerwa',metry:250,czas:120}]:[])]).flat(),{rodzaj:'schlodzenie',metry:1500,czas:600}]
test('ocena odcinków: trening zgodny z planem',()=>{
  const p=plan(),o=ocenaOdcinkow(p,wyk())
  assert.equal(p.length,13)
  assert.deepEqual([o.podsumowanie.krokow,o.podsumowanie.zgodne,o.podsumowanie.pominiete,o.podsumowanie.stan],[13,13,0,'oceniony'])
  assert.equal(o.podsumowanie.zgodnosc.wartosc,100)
  assert.deepEqual(o.podsumowanie.powtorzenia,{plan:6,wykonane:6})
})
test('ocena odcinków: za szybko, skrócone, pominięte, dodatkowe i trening niedokończony',()=>{
  const w=wyk(4);w[1]={...w[1],czas:225};w[3]={...w[3],metry:700,czas:172};w.splice(5,0,{rodzaj:'inne',metry:100,czas:60})
  const o=ocenaOdcinkow(plan(),w),praca=o.odcinki.filter(x=>x.rodzaj==='praca')
  assert.equal(praca[0].stan,'poza celem')
  assert.deepEqual([praca[0].cel.kierunek,praca[0].cel.odchylenie],['za szybko',-13])
  assert.deepEqual([praca[1].stan,praca[1].dlugosc],['skrócony',-30])
  assert.deepEqual(praca.slice(4).map(x=>x.stan),['pominięty','pominięty'])
  assert.equal(o.odcinki.filter(x=>x.stan==='poza planem').length,1)
  assert.deepEqual(o.podsumowanie.powtorzenia,{plan:6,wykonane:4})
  assert.equal(o.podsumowanie.stan,'niedokończony')
  assert.equal(o.podsumowanie.pominiete,4)
  // 13 kroków: 7 zgodnych (rozgrzewka, 2 powtórzenia, 3 przerwy, schłodzenie), 1 poza celem, 1 skrócony, 4 pominięte: 7 z 13 to 54%.
  assert.equal(o.podsumowanie.zgodnosc.wartosc,54)
})
test('ocena odcinków: niepełny GPS nie daje oceny dystansu ani tempa, a brak tętna jest nazwany',()=>{
  const w=wyk();w[1]={...w[1],pokrycieGps:.4,metry:620};w[0]={...w[0],tetno:undefined}
  const o=ocenaOdcinkow(plan(),w),x=o.odcinki[1]
  assert.equal(x.stan,'bez oceny')
  assert.deepEqual([x.dlugosc,x.cel.odchylenie,x.wykonano.tempo],[null,null,null])
  assert.match(x.uwagi[0],/niepełny GPS: ślad pokrywa 40%/)
  assert.equal(o.odcinki[0].stan,'częściowo oceniony')
  assert.match(o.odcinki[0].uwagi[0],/brak pomiaru: tętno/)
  assert.equal(o.podsumowanie.niepelnyGps,1)
  assert.equal(o.podsumowanie.stan,'oceniony częściowo')
  // Krok bez oceny nie zmienia zgodności: 11 zgodnych z 11 ocenionych, pokrycie 11/13.
  assert.equal(o.podsumowanie.zgodnosc.wartosc,100)
  assert.equal(o.podsumowanie.zgodnosc.kompletnosc.stan,'częściowe')
  assert.equal(ocenaOdcinkow(plan(),[]).podsumowanie.stan,'niewykonany')
  assert.equal(ocenaOdcinkow(plan(),[]).podsumowanie.zgodnosc.wartosc,0)
})
test('stan danych: brak aktywności, brak pomiarów i nieaktualna synchronizacja to trzy różne rzeczy',()=>{
  const z=zawodnik('marek'),swieza={dostawca:'intervals',ostatnia:DZIS+'T06:00:00Z'}
  assert.equal(stanDanych({zapisy:z.zapisy,synchronizacja:swieza,dzis:DZIS}).wniosek,'dane kompletne')
  // Te same wpisy oglądane 12 dni później: synchronizacja działa, treningów nie ma.
  const pozniej=dodaj(DZIS,12),a=stanDanych({zapisy:z.zapisy,synchronizacja:{dostawca:'intervals',ostatnia:pozniej+'T06:00:00Z'},dzis:pozniej})
  assert.deepEqual([a.wniosek,a.aktywnosc.stan,a.aktywnosc.dni,a.synchronizacja.stan],['brak aktywności','brak aktywności',12,'aktualna'])
  // Synchronizacja stanęła w dniu ostatniego wpisu: nie wiadomo, czy osoba trenuje.
  const b=stanDanych({zapisy:z.zapisy,synchronizacja:swieza,dzis:pozniej})
  assert.deepEqual([b.wniosek,b.aktywnosc.stan,b.synchronizacja.stan],['nieaktualna synchronizacja','nie wiadomo','nieaktualna'])
  assert.match(b.wyjasnienie,/nie wiadomo, czy osoba trenuje/)
  // Stara synchronizacja, ale osoba dopisała trening ręcznie po niej: aktywność jest znana.
  const reczny=[...z.zapisy,{dostawca:'biegamy',id:'r1',wersja:1,zrodlo:'recznie',dzien:dodaj(DZIS,10),utc:Date.parse(dodaj(DZIS,10)+'T12:00:00Z'),metry:8000,czas:2600,ruch:null,grupa:'bieg',rodzaj:'Spokojny'}]
  assert.equal(stanDanych({zapisy:reczny,synchronizacja:swieza,dzis:pozniej}).aktywnosc.stan,'aktywny')
  const p=stanDanych({zapisy:zawodnik('piotr').zapisy,dzis:DZIS})
  assert.deepEqual([p.wniosek,p.synchronizacja.stan],['brak pomiarów','brak źródła'])
  assert.ok(p.pomiary.brakuje.includes('tetno')&&p.pomiary.pokrycie.tetno===0)
  assert.equal(stanDanych({zapisy:[],synchronizacja:{dostawca:'intervals',ostatnia:null},dzis:DZIS}).wniosek,'nieaktualna synchronizacja')
  assert.equal(stanDanych({zapisy:[],dzis:DZIS}).wniosek,'brak aktywności')
})
test('progi indywidualne: zakres z własnej historii, źródło każdego sygnału, odmowa przy krótkiej historii',()=>{
  const z=zawodnik('marek'),m=progiMonitorowania({zapisy:z.zapisy,jednostki:z.jednostki,dzis:DZIS})
  assert.equal(m.stan,'policzone')
  assert.equal(m.zrodloProgow.tygodni,12)
  assert.ok(m.progi.obciazenie.dolny<m.progi.obciazenie.mediana&&m.progi.obciazenie.mediana<=m.progi.obciazenie.gorny)
  // Ten sam tydzień u dwóch osób: dla jednej zwykły, dla drugiej ponad zakres. Dokładamy Oli tydzień Marka.
  const ola=zawodnik('ola'),tydzien=z.zapisy.filter(x=>x.dzien>='2026-12-07'&&x.dzien<='2026-12-13').map(x=>({...x,id:'m'+x.id}))
  const o=progiMonitorowania({zapisy:[...ola.zapisy,...tydzien],dzis:DZIS}),s=o.sygnaly.find(x=>x.kod==='obciążenie tygodnia powyżej własnego zakresu')
  assert.ok(s&&s.rodzajProgu==='indywidualny'&&s.wartosc>s.prog&&s.zrodlo.wartosci.length===12&&s.zrodlo.metoda&&s.zrodlo.okres.od)
  assert.ok(!m.sygnaly.some(x=>x.kod==='obciążenie tygodnia powyżej własnego zakresu'))
  // Trener zaostrza górny próg o 20%: ustawienie widać w źródle.
  const ostry=progiMonitorowania({zapisy:z.zapisy,jednostki:z.jednostki,dzis:DZIS,ustawienia:{gorny:.8}})
  assert.ok(Math.abs(ostry.progi.obciazenie.gorny-m.progi.obciazenie.gorny*.8)<=.1)
  assert.deepEqual(ostry.zrodloProgow.ustawieniaTrenera,{gorny:.8})
  const krotko=progiMonitorowania({zapisy:ola.zapisy.filter(x=>x.dzien>='2026-11-09'),dzis:DZIS})
  assert.deepEqual([krotko.stan,krotko.progi,krotko.trzeba],['za mało danych',null,8])
  assert.ok(!JSON.stringify(m).toLowerCase().match(/kontuzj|uraz|chorob|przetrenow/))
})
test('porównanie 2–4 zawodników: te same okna, braki nazwane, odmowa poza zakresem',()=>{
  const g=grupa(5),p=porownanieZawodnikow(g.slice(0,4),DZIS)
  assert.equal(p.stan,'gotowe')
  assert.equal(p.zawodnicy.length,4)
  for(const m of p.miary){assert.equal(m.wartosci.length,4);assert.equal(m.brakuje.length,m.wartosci.filter(v=>v===null).length)}
  assert.deepEqual(p.miary.find(m=>m.pole==='forma').brakuje,['z003'])
  assert.ok(p.uwagi.some(u=>u.includes('nie jest rankingiem')))
  assert.equal(porownanieZawodnikow(g.slice(0,1),DZIS).stan,'zła liczba zawodników')
  assert.equal(porownanieZawodnikow(g,DZIS).stan,'zła liczba zawodników')
  const d=new Set(p.zawodnicy.map(x=>x.dystans.okres.od+x.dystans.okres.do));assert.equal(d.size,1)
})
test('zestawienie grupy 5, 15, 50 i 100 osób: stany sumują się do liczby osób, mediany tylko z osób z liczbą',()=>{
  for(const n of [5,15,50,100]){
    const z=zestawienieGrupy(grupa(n),DZIS)
    assert.equal(z.osob,n)
    assert.equal(Object.values(z.stany).reduce((a,b)=>a+b,0),n)
    assert.equal(z.wiersze.length,n)
    assert.ok(z.mediany.forma.osob<=n&&liczby(z).every(Number.isFinite))
    if(n>=15){assert.ok(z.stany['brak aktywności']>=1&&z.stany['nieaktualna synchronizacja']>=1&&z.stany['brak pomiarów']>=1);assert.equal(z.wiersze[0].stanDanych,'nieaktualna synchronizacja')}
  }
  const w=wierszZawodnika({...grupa(15)[6],dzis:DZIS})
  assert.deepEqual([w.stanDanych,w.dniOdTreningu>7],['brak aktywności',true])
})
test('przykłady dla Astry II i Cloud III są aktualne i mają kontrakt',()=>{
  const p=przyklady()
  for(const [nazwa,tresc] of Object.entries(p)){
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(import.meta.dirname,'przyklady',nazwa),'utf8')),JSON.parse(JSON.stringify(tresc)),nazwa)
    assert.ok(JSON.stringify(tresc).includes(KONTRAKT_TRENERA)||nazwa.startsWith('wieslaw'),nazwa)
  }
  assert.ok(Object.keys(p).length>=10)
})
