// Every Second Counts, dogrywka: trwałe testy regresyjne ESC-19, ESC-20 i ESC-21.
import {analizaInterwalow} from '../interwaly.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dogrywka} from './dogrywka.mjs'
import {dziennik,podsumujImporty} from '../dziennik.mjs'
import {daneOTempie} from '../kontrakt-wieslawa.mjs'
import {wzorcowe,POSTOJE,trwanie} from './wieslaw-wzorce.mjs'
import {pomiarTempa} from '../rodzaje.mjs'
const w=dogrywka(),niezgodne=warstwa=>w.filter(x=>x.warstwa.startsWith(warstwa)&&!x.zgodne).map(x=>x.nr+' '+x.nazwa+' | '+x.miara+' | oczekiwane '+x.oczekiwane.slice(0,200)+' | wynik '+x.wynik.slice(0,200))
const wpis=(id,dzien,metry,czas,ruch)=>({id,utc:Date.parse(dzien+'T06:00:00Z'),strefa:'Europe/Warsaw',metry,czas,ruch})
test('ESC-19: wpis bez dystansu zostaje w historii i w czasie, a tempo liczy się z wpisów z dystansem',()=>{
  const a=dziennik().otworz('bm','demo'),port=a.port('gps','zegarek')
  assert.equal(port(wpis('pierwszy','2026-06-01',5000,1500,1500)),'zapisano')
  assert.equal(port(wpis('drugi','2026-06-02',0,600,600)),'zapisano')
  assert.deepEqual(a.raport('2026'),{metry:5000,czas:2100,ruch:2100,liczba:2,tempo:300,kmh:12,doSprawdzenia:0,wirtualne:0})
  assert.equal(a.wpisy().length,2)
  // Korekta dystansu do zera wyjmuje wpis z tempa, przywrócenie dystansu go zwraca.
  port(wpis('trzeci','2026-06-03',5000,1600,1600))
  assert.deepEqual((r=>[r.metry,r.czas,r.tempo,r.kmh])(a.raport('2026')),[10000,3700,310,3.6*10000/3100])
  a.zmien('zegarek','trzeci',1,'dystans',0)
  assert.deepEqual((r=>[r.metry,r.czas,r.ruch,r.liczba,r.tempo,r.kmh])(a.raport('2026')),[5000,3700,3700,3,300,12])
  a.zmien('zegarek','trzeci',2,'dystans',5000)
  assert.deepEqual((r=>[r.metry,r.tempo])(a.raport('2026')),[10000,310])
  // Usunięcie biegu z dystansem zostawia sam czas aktywności bez tempa.
  a.zmien('zegarek','trzeci',3,'wycofaj');a.zmien('zegarek','pierwszy',1,'wycofaj')
  assert.deepEqual(a.raport('2026'),{metry:0,czas:600,ruch:600,liczba:1,tempo:null,kmh:null,doSprawdzenia:0,wirtualne:0})
})
test('ESC-19: brak pomiaru ruchu wpisu z dystansem zabiera tempo, a wpisu bez dystansu nie',()=>{
  const z=(metry,czas,ruch)=>({metry,czas,ruch})
  assert.deepEqual((r=>[r.ruch,r.tempo,r.kmh])(podsumujImporty([z(5000,1500,1500),z(0,600,null)])),[null,300,12])
  assert.deepEqual((r=>[r.ruch,r.tempo,r.kmh])(podsumujImporty([z(5000,1500,null),z(0,600,600)])),[null,null,null])
  assert.deepEqual((r=>[r.metry,r.czas,r.ruch,r.tempo,r.kmh])(podsumujImporty([z(0,600,600),z(0,900,900)])),[0,1500,1500,null,null])
  assert.deepEqual(podsumujImporty([]),{metry:0,czas:0,ruch:null,liczba:0,tempo:null,kmh:null})
})
test('ESC-19: egzamin dogrywki zgodny z kalkulatorem (dziennik importów, pomiarTempa, tempoOkresu)',()=>assert.deepEqual(niezgodne('ESC-19'),[]))
const bieg=(dzien,metry,czas,ruch=null)=>({grupa:'bieg',rodzaj:'Spokojny',dzien,metry,czas,ruch}),DZIS='2026-12-23'
const miesiac=(teraz,wczesniej)=>daneOTempie({wpisy:[bieg('2026-12-20',...teraz),bieg('2026-11-10',...wczesniej)],dzis:DZIS}).miesiacDoMiesiaca.calkowite
test('ESC-20: równe tempo na różnych dystansach to „bez zmiany” w obu kierunkach',()=>{
  // 100,02 s na 333,4 m i 3000 s na 10 km to dokładnie 5:00/km. Iloczyn zmiennoprzecinkowy dawał 'wolniej'.
  assert.equal(100.02*10000<3000*333.4||100.02*10000>3000*333.4,true,'reprodukcja: iloczyny zmiennoprzecinkowe równych temp się różnią')
  assert.deepEqual(miesiac([333.4,100.02],[10000,3000]),{stan:'policzone',teraz:300,wczesniej:300,roznica:0,kierunek:'bez zmiany',widoczna:false,biegow:[1,1]})
  assert.equal(miesiac([10000,3000],[333.4,100.02]).kierunek,'bez zmiany')
  assert.equal(miesiac([12295.5,3688.65],[38192.2,11457.66]).kierunek,'bez zmiany')
})
test('ESC-20: różnica niewidoczna po formatowaniu zostaje różnicą, a pole widoczna to mówi',()=>{
  assert.deepEqual((x=>[x.teraz,x.wczesniej,x.kierunek,x.widoczna])(miesiac([10000,2996],[10000,3004])),[300,300,'szybciej',false])
  assert.deepEqual((x=>[x.kierunek,x.widoczna])(miesiac([10000,3004],[10000,2996])),['wolniej',false])
  assert.deepEqual((x=>[x.kierunek,x.widoczna])(miesiac([300000,90000.01],[300000,90000])),['wolniej',false])
  assert.deepEqual((x=>[x.kierunek,x.widoczna])(miesiac([10000,2990],[10000,3010])),['szybciej',true])
  assert.deepEqual(miesiac([10000,3000],[10000,null]),{stan:'brak danych',brakuje:['wczesniej']})
  const d=daneOTempie({wpisy:[bieg('2026-12-20',333.4,100.02),bieg('2026-11-10',10000,3000)],dzis:DZIS})
  assert.deepEqual(JSON.parse(JSON.stringify(d)),d)
})
test('ESC-20: wzorcowa odpowiedź nie ogłasza poprawy ani pogorszenia, gdy tempo się nie zmieniło albo różnicy nie widać',()=>{
  const zdanie=(teraz,wczesniej)=>wzorcowe(daneOTempie({wpisy:[bieg('2026-12-20',...teraz),bieg('2026-11-10',...wczesniej)],dzis:DZIS}))[4].odpowiedz
  assert.match(zdanie([333.4,100.02],[10000,3000]),/^Bez zmiany\. Tempo całkowite z ostatnich 30 dni: 5:00\/km teraz wobec 5:00\/km wcześniej/)
  assert.match(zdanie([10000,3004],[10000,2996]),/^Praktycznie bez zmiany: różnica jest mniejsza niż sekunda na kilometr\./)
  assert.match(zdanie([10000,2990],[10000,3010]),/^Tak\. /)
  assert.match(zdanie([10000,3010],[10000,2990]),/^Nie\. /)
})
test('ESC-20: egzamin dogrywki zgodny z kalkulatorem (162 porównania w obu kierunkach)',()=>assert.deepEqual(niezgodne('ESC-20'),[]))
const tydzien=l=>{const d=daneOTempie({wpisy:l,dzis:DZIS});return [d.okresy.ostatnie7dni.postoje,wzorcowe(d)[2].odpowiedz]}
test('ESC-21: pięć stanów wiedzy o postojach, każdy z własnym zdaniem',()=>{
  const A=bieg('2026-12-18',10000,3000,3000),B=bieg('2026-12-20',10000,3200,3000),C=bieg('2026-12-21',10000,3100,3000),bez=bieg('2026-12-22',10000,2900,null)
  assert.deepEqual(tydzien([A,{...A,dzien:'2026-12-19'}]),[{stan:'bez postojów',biegow:0,sekundy:0,wRuchu:6000,razem:6000,zPomiarem:2,bezPomiaru:0},'Biegłeś bez postojów.'])
  assert.deepEqual(tydzien([A,B,C]),[{stan:'postoje',biegow:2,sekundy:300,wRuchu:9000,razem:9300,zPomiarem:3,bezPomiaru:0},'Łącznie zatrzymałeś się na 5 minut.'])
  assert.deepEqual(tydzien([B,C,bez]),[{stan:'częściowy pomiar',biegow:2,sekundy:300,wRuchu:6000,razem:6300,zPomiarem:2,bezPomiaru:1},'Na 2 z 3 treningów zarejestrowano 5 minut postojów. Dla jednego brakuje pomiaru.'])
  assert.deepEqual(tydzien([bez,{...bez,dzien:'2026-12-19',ruch:0}]),[{stan:'brak pomiaru',biegow:0,sekundy:null,wRuchu:0,razem:0,zPomiarem:0,bezPomiaru:2},'Nie mam wystarczających danych, żeby policzyć czas postojów.'])
  assert.deepEqual(tydzien([]),[{stan:'brak biegów',biegow:0,sekundy:null,wRuchu:0,razem:0,zPomiarem:0,bezPomiaru:0},'W tym okresie nie ma biegów, więc nie ma czego liczyć.'])
})
test('ESC-21: brak pomiaru nigdy nie jest zerem postojów ani zdaniem o biegu bez postojów',()=>{
  const bez=bieg('2026-12-22',10000,2900,null),A=bieg('2026-12-18',10000,3000,3000)
  for(const l of [[bez],[{...bez,ruch:0}],[{...bez,ruch:3500}],[{...bez,ruch:'2900'}],[{grupa:'bieg',rodzaj:'Spokojny',dzien:'2026-12-22',metry:10000,czas:2900}],[]]){
    const p=pomiarTempa(l).postoje
    assert.equal(p.sekundy,null);assert.notEqual(p.stan,'bez postojów');assert.doesNotMatch(POSTOJE[p.stan](p),/bez postojów/)
  }
  // Częściowy pomiar bez postojów w zmierzonych biegach: zero dotyczy tylko zmierzonych, a zdanie mówi o braku pomiaru dla reszty.
  assert.deepEqual(tydzien([A,bez]),[{stan:'częściowy pomiar',biegow:0,sekundy:0,wRuchu:3000,razem:3000,zPomiarem:1,bezPomiaru:1},'Na 1 z 2 treningów nie zarejestrowano postojów. Dla jednego brakuje pomiaru.'])
  assert.deepEqual(daneOTempie({wpisy:[bez],dzis:DZIS}).roznicaOdZegarka.ostatnie7dni,[{kod:'biegi bez pomiaru czasu ruchu',biegow:1,metry:10000}])
  assert.deepEqual([1,59,60,61,300,3599,3600,3725,.4].map(trwanie),['1 sekundę','59 sekund','1 minutę','1 minutę 1 sekundę','5 minut','59 minut 59 sekund','1 godzinę','1 godzinę 2 minuty 5 sekund','mniej niż sekundę'])
})
test('ESC-21: egzamin dogrywki zgodny z kalkulatorem (kontrakt tempa i dane Wiesława)',()=>assert.deepEqual(niezgodne('ESC-21'),[]))
test('dogrywka: egzamin ma 352 sprawdzenia i żadne nie jest puste',()=>{assert.equal(w.length,352);assert.equal(w.filter(x=>x.oczekiwane===undefined||x.wynik===undefined).length,0)})
test('ESC-21: postój w biegu bez dystansu liczy się tak samo, więc „bez postojów” nie może paść',()=>{
  const A=bieg('2026-12-18',10000,3000,3000),bezDystansu=bieg('2026-12-20',null,2100,1800),bezNiczego=bieg('2026-12-21',null,1800,null)
  assert.deepEqual(tydzien([A,bezDystansu]),[{stan:'postoje',biegow:1,sekundy:300,wRuchu:4800,razem:5100,zPomiarem:2,bezPomiaru:0},'Łącznie zatrzymałeś się na 5 minut.'])
  assert.equal(tydzien([bezDystansu])[0].sekundy,300)
  assert.deepEqual([tydzien([A,bezNiczego])[0].stan,tydzien([A,bezNiczego])[0].bezPomiaru],['częściowy pomiar',1])
  // Tempo nadal liczy się tylko z biegów z dystansem.
  assert.deepEqual([pomiarTempa([A,bezDystansu]).calkowite.sekundy,pomiarTempa([A,bezDystansu]).wRuchu.sekundy],[3000,3000])
  assert.doesNotMatch(wzorcowe(daneOTempie({wpisy:[A,bezDystansu],dzis:DZIS})).map(x=>x.odpowiedz).join(' '),/bez postojów\./)
})
test('E-14: tempo całej serii ma tę samą podstawę co powtórzenia, także gdy ktoś stanął w środku odcinka',()=>{
  const p=(nr,czas,ruch)=>({nr,metry:1000,czas,ruch,tempo:ruch,tetno:null,przerwa:null}),w=analizaInterwalow({skad:'tempo',rozgrzewka:null,schlodzenie:null,powtorzenia:[p(1,240,240),p(2,300,240),p(3,240,240)]})
  assert.equal(w.tempo,240,'dawniej 260: jedna minuta postoju wchodziła tylko do serii')
})
