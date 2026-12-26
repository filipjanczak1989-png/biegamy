// Inteligencja sportowa Wiesława (Operation Wiesław Intelligence, etap 2). Dane wyłącznie syntetyczne, bez modeli.
// Dwie warstwy prób: reguły na podanych odczytach (każda gałąź, co do zdania) i prawdziwy serwer One z ośmioma tygodniami treningu,
// żeby listy pól w narzędziach zgadzały się z tym, co serwer naprawdę oddaje.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {zatwierdzenie} from './convergence/fit-probny.mjs'
import {odpowiedzSportowa,PROGI,ETYKIETY} from './czeslaw/sport.mjs'
import {ODCZYTY} from './czeslaw/narzedzia.mjs'
import {czeslaw} from './czeslaw/silnik.mjs'

const NR=n=>String(n).padStart(32,'0'),DZIS='2026-12-23'
const bieg=(dzien,metry,czas,rodzaj='Spokojny')=>({dzien,grupa:'bieg',rodzaj,metry,czas})
const tyg=(od,metry,o={})=>({od,do:od,trwa:false,punkty:metry/100,treningi:5,dni:5,metry,...o})
const FORMA={dzis:DZIS,forma:{stan:'policzona',brakow:0,dzis:{ctl:52,atl:58,tsb:-6},dawniej:[{dzien:'2026-12-16',ctl:50,atl:49,tsb:1}]},
  tygodnie:[tyg('2026-11-16',40000),tyg('2026-11-23',42000),tyg('2026-11-30',44000),tyg('2026-12-07',45000),tyg('2026-12-14',46000),tyg('2026-12-21',12000,{trwa:true,dni:2})],
  profil:{tygodni:4,biegow:20,metryTygodnia:44000,biegiTygodnia:4.5,dniTygodnia:5,najdluzszy:{dzien:'2026-12-13',metry:18000},tempoSpokojne:{biegow:9,tempo:335}},
  sygnaly:[],prognozy:[{dystans:'półmaraton',od:6178,do:6323,zrodlo:{dystans:'10 km',czas:2800,dzien:'2026-12-06'}}],wagi:{Spokojny:1.5,Interwały:4.5,Tempo:3.5,Długi:2.5}}
const TRENINGI={tydzienOd:'2026-12-21',bieg:{ile:2,metry:16000,czas:5600},treningi:[bieg('2026-12-22',8000,2760),bieg('2026-12-20',8000,2640),bieg('2026-12-18',8000,2600),bieg('2026-12-16',8000,2680)]}
const STARTY={dzis:DZIS,starty:[{nazwa:'Dycha Zimowa',dzien:'2027-01-03',metry:10000},{nazwa:'Półmaraton Wiosenny',dzien:'2027-03-14',metry:21097}]}
const okres=(a,b,o={})=>({rodzaj:'miesiac',trwa:true,poprzedniPelny:false,...o,
  okres:{od:'2026-12-01',do:DZIS,bieg:{ile:a.ile,metry:a.metry},plan:{jednostek:12,wykonane:10,niewykonane:1,brakDanych:1,przedNami:0},obciazenie:{punkty:a.punkty},najdluzszy:{dzien:'2026-12-13',metry:18000},ctl:52},
  poprzedni:{od:'2026-11-01',do:'2026-11-23',bieg:{ile:b.ile,metry:b.metry},plan:{jednostek:0,wykonane:0,niewykonane:0,brakDanych:0,przedNami:0},obciazenie:{punkty:b.punkty},najdluzszy:{dzien:'2026-11-15',metry:16000},ctl:47}})
const seria=(tempa,o={})=>({wpisy:tempa.map((tempo,i)=>({etap:2,raz:i+1,metry:1000,sekundy:tempo,tempo,kadencja:o.kadencja??null,moc:o.moc??null})),
  serie:[{etap:2,zapisano:tempa.length,zTempem:tempa.length,wCelu:o.wCelu??null,tempo:tempa.reduce((a,b)=>a+b,0)/tempa.length}],bilans:{}})
const PLAN={od:'2026-12-21',do:'2026-12-27',dzis:DZIS,jednostki:[{id:7,data:'2026-12-22',typ:'Interwały',metry:10000,stan:'wykonany'},{id:8,data:'2026-12-26',typ:'Długi bieg',metry:18000,stan:'zaplanowany'}]}
const REGEN=(sen,hrv,tetno)=>({dzis:DZIS,trendy:Object.fromEntries(Object.entries({sen,hrv,tetno}).map(([n,[a,b]])=>[n,{tydzien:{pomiarow:a==null?1:6,srednia:a},wczesniej:{pomiarow:b==null?3:20,srednia:b}}]))})
// daj: odczyty podane w próbie. Brak wpisu znaczy, że serwer odmówił. Zapisuje, o co reguła zapytała.
const swiatek=(dane,pytane=[])=>Object.assign(async(nazwa,arg=null)=>{pytane.push(arg===null?nazwa:nazwa+':'+arg);const v=dane[arg===null?nazwa:nazwa+':'+arg]??dane[nazwa];return v===undefined?null:structuredClone(v)},{dzis:DZIS})
const pytaj=async(tekst,dane,pytane)=>odpowiedzSportowa(tekst,swiatek(dane,pytane))
const czesc=(w,rodzaj)=>w.czesci.filter(c=>c.rodzaj===rodzaj).map(c=>c.tekst)
const PYTANIA=['Dlaczego dzisiejszy trening poszedł mi gorzej?','Czy robię postępy w porównaniu z poprzednim miesiącem?','Jak wygląda moja forma przed półmaratonem?','Które interwały wykonałem najlepiej?',
  'Czy ostatnio zwiększam kilometraż zbyt szybko?','Co powinienem omówić z trenerem?']
const WSZYSTKO={'ostatnie-treningi':TRENINGI,forma:FORMA,starty:STARTY,'okres:miesiac':okres({ile:19,metry:190000,punkty:1500},{ile:17,metry:160000,punkty:1250}),
  'okres:tydzien':okres({ile:2,metry:16000,punkty:120},{ile:2,metry:15000,punkty:110},{rodzaj:'tydzien'}),'plan-tygodnia':PLAN,odcinki:seria([205,206,207,209,212,216],{wCelu:4,kadencja:88,moc:300}),
  'odcinki-tetno':{wpisy:[150,152,155,157,160,163].map((tetno,i)=>({etap:2,raz:i+1,tetno}))},regeneracja:REGEN([400,450],[52,60],[55,48]),rekordy:{rekordy:[{dystans:'10 km',czas:2800,dzien:'2026-12-06'}]},
  zywienie:{dzis:DZIS,cel:2400,dni:[{data:'2026-12-22',kcal:2100,cel:2400,wpisy:4},{data:DZIS,kcal:1500,cel:2400,wpisy:2},{data:'2026-12-21',kcal:null,cel:2400,wpisy:0}]},rok:{rok:'2026',pierwszy:'2026-03-01',teraz:{biegow:150,metry:1500000},poprzednio:{biegow:120,metry:1200000}}}

test('teczka: buty, wyjazdy, plan startu i siła to te same liczby, które pokazują ekrany',async()=>{
  const dane={sprzet:{sprzet:[{rodzaj:'Buty',nazwa:'Treningowe',razem:712000,limit:700000,stan:'po limicie'},{rodzaj:'Rower',nazwa:'Szosa',razem:40000,stan:'bez limitu'}]},
    przerwy:{przerwy:[{rodzaj:'Obóz',od:'2027-01-05',do:'2027-01-09',nazwa:'Góry'},{rodzaj:'Wyjazd',od:'2026-12-01',do:'2026-12-03',nazwa:''}]},
    'plany-startow':{plany:[{nazwa:'Dycha Zimowa',dzien:'2027-01-03',metry:10000,cel:2400,priorytet:'A',strategia:'rowno',rozrzut:0,punkty:[],brakuje:['czapka']}]},
    silownia:{sesje:[{dzien:'2026-12-20',nazwa:'Nogi',cwiczenia:[{nazwa:'Przysiad',serie:[[5,100,null,2],[5,null,null,null]]}]}]}}
  const buty=await pytaj('Ile kilometrów mają moje buty?',dane)
  assert.deepEqual(czesc(buty,'fakt'),['Treningowe: 712 km z 700 km.'])
  assert.match(czesc(buty,'rekomendacja')[0],/przekroczony/)
  assert.deepEqual(czesc(await pytaj('Kiedy mam obóz?',dane),'fakt'),['Obóz „Góry”: 2027-01-05 do 2027-01-09, za 13 dni.'],'miniony wyjazd się nie liczy')
  const start=await pytaj('Jaki mam plan na zawody?',dane)
  assert.match(czesc(start,'fakt').join(' '),/za 11 dni.*cel 40:00.*Na 5 km plan pokazuje 20:00/)
  assert.deepEqual(czesc(start,'rekomendacja'),['Do spakowania zostało: czapka.'])
  const sila=await pytaj('Jak mi idzie na siłowni?',dane)
  assert.deepEqual(czesc(sila,'fakt'),['Ostatni trening siłowy: 2026-12-20, Nogi, 2 serie, łącznie 500 kg.','Przysiad: najcięższa seria 100 kg × 5 (2026-12-20).'])
  assert.match(czesc(sila,'uwaga')[0],/bez wpisanego ciężaru: 1/)
  assert.equal(await pytaj('Ile kilometrów mają moje buty?',{}),null,'odmowa serwera nie daje odpowiedzi')
  // Lista pól odczytu nie przepuszcza notatek ani logistyki.
  const p={id:'a',wersja:1,priorytet:'A',strategia:'rowno',rozrzut:0,punkty:[],wyposazenie:[{nazwa:'żel',mam:false}],logistyka:'hotel pod lasem',raport:null}
  assert.doesNotMatch(JSON.stringify(ODCZYTY['plany-startow'].wynik({wpisy:[p],starty:[{id:'a',nazwa:'X',dzien:'2027-01-03',metry:5000}]})),/hotel/)
})

test('dlaczego trening poszedł gorzej: fakty z dziennika, hipotezy tylko z danych, które istnieją, i żadnej diagnozy',async()=>{
  // Wolniejszy bieg, a w danych jest wszystko: sygnał zmęczenia, mocna jednostka dwa dni wcześniej, krótszy sen, niższe HRV, wyższe tętno.
  const mocny={...TRENINGI,treningi:[TRENINGI.treningi[0],bieg('2026-12-21',10000,2700,'Interwały'),...TRENINGI.treningi.slice(1)]}
  const zmeczona={...FORMA,sygnaly:[{rodzaj:'zmęczenie wyraźnie nad formą',tsb:-34,prog:-30},{rodzaj:'szybki wzrost kilometrów',metry:62000,srednia:44000}]}
  let w=await pytaj(PYTANIA[0],{'ostatnie-treningi':mocny,forma:zmeczona,regeneracja:REGEN([400,450],[52,60],[55,48])})
  assert.deepEqual(czesc(w,'fakt'),['Ostatni bieg: 2026-12-22, Spokojny, 8 km, tempo 5:45/km.','Poprzednie 3 biegi tego rodzaju: średnio 5:30/km. Ten był o 15 s/km wolniejszy.'])
  assert.deepEqual(czesc(w,'hipoteza'),['Zmęczenie jest wyraźnie nad formą (TSB -34 przy progu -30). To może tłumaczyć słabszy dzień.',
    'Kilometraż rośnie szybko: ostatnie 7 dni to 62 km przy średniej 44 km z czterech wcześniejszych tygodni. Po takim skoku nogi często są cięższe.',
    'Dzień lub dwa wcześniej (2026-12-21) był mocny trening: Interwały. Bieg mógł wypaść na niepełnej świeżości.',
    'Śpisz ostatnio krócej: średnio 6:40 z ostatnich 7 dni wobec 7:30 wcześniej.','HRV z ostatnich 7 dni (średnio 52) jest niższe niż wcześniej (60).','Tętno spoczynkowe z ostatnich 7 dni (średnio 55) jest wyższe niż wcześniej (48).'])
  assert.equal(w.zdrowie,true,'odpowiedź użyła snu i HRV')
  assert.match(czesc(w,'uwaga').join(' '),/Dzisiejszego biegu nie ma jeszcze w dzienniku.*a nie ocena zdrowia/)
  assert.equal(w.tresc.split('\n').map(l=>l.split(':')[0]).join(),'Fakty,Hipoteza,Rekomendacja,Uwaga')
  // Te same treningi, ale nic w danych nie odbiega: Wiesław mówi, że nie widzi przyczyny, zamiast ją wymyślać. Zdrowia nie użył.
  w=await pytaj(PYTANIA[0],{'ostatnie-treningi':TRENINGI,forma:FORMA,regeneracja:REGEN([445,450],[59,60],[49,48])})
  assert.deepEqual([czesc(w,'hipoteza'),w.zdrowie],[[],false])
  assert.match(czesc(w,'fakt').at(-1),/nie widzę przyczyny/)
  assert.match(czesc(w,'rekomendacja')[0],/to jeszcze nie trend/)
  // Progi hipotez co do jednostki: różnica o jeden mniejsza niż próg nie daje hipotezy.
  w=await pytaj(PYTANIA[0],{'ostatnie-treningi':TRENINGI,forma:FORMA,regeneracja:REGEN([450-PROGI.sen+1,450],[60*(1-PROGI.hrv),60],[48+PROGI.tetno-1,48])})
  assert.deepEqual(czesc(w,'hipoteza'),[])
  w=await pytaj(PYTANIA[0],{'ostatnie-treningi':TRENINGI,forma:FORMA,regeneracja:REGEN([450-PROGI.sen,450],[null,60],[48+PROGI.tetno,48])})
  assert.equal(czesc(w,'hipoteza').length,2)
  // Bez zgody na dane o regeneracji (serwer odmawia) odpowiedź powstaje bez nich. Bez formy także.
  w=await pytaj(PYTANIA[0],{'ostatnie-treningi':mocny})
  assert.deepEqual([czesc(w,'hipoteza'),w.zdrowie],[[],false])
  // Bieg szybszy niż zwykle: Wiesław nie udaje, że widzi słabszy trening.
  const szybki={...TRENINGI,treningi:[bieg('2026-12-23',8000,2560),...TRENINGI.treningi.slice(1)]}
  w=await pytaj('Dlaczego dziś poszło słabo?',{'ostatnie-treningi':szybki,forma:FORMA})
  assert.match(czesc(w,'fakt').join(' '),/o 10 s\/km szybszy\..*W tempie nie widać, żeby ten trening był słabszy/)
  assert.doesNotMatch(czesc(w,'uwaga').join(' '),/Dzisiejszego biegu nie ma/)
  // Za mało porównywalnych biegów, forma wstrzymana, pusty dziennik.
  w=await pytaj(PYTANIA[0],{'ostatnie-treningi':{...TRENINGI,treningi:[bieg('2026-12-22',8000,2760,null),bieg('2026-12-20',8000,2640)]},forma:{...FORMA,forma:{stan:'braki',brakow:3}}})
  assert.match(czesc(w,'fakt')[0],/bez oznaczonego rodzaju/)
  assert.match(czesc(w,'uwaga').join(' '),/mam 0, potrzebuję 2\)\. Oznaczaj rodzaj biegu w dzienniku\..*Forma jest wstrzymana, bo 3 wpisy nie mają rodzaju/)
  w=await pytaj(PYTANIA[0],{'ostatnie-treningi':{...TRENINGI,treningi:[]}})
  assert.deepEqual(w.czesci.map(c=>c.rodzaj),['fakt','rekomendacja'])
  assert.equal(await pytaj(PYTANIA[0],{}),null,'serwer nie oddał dziennika: reguła milczy')
})

test('postępy miesiąc do miesiąca: liczby obu okresów, rekord jako dowód, ostrożna hipoteza i uczciwa uwaga o trwającym miesiącu',async()=>{
  let w=await pytaj(PYTANIA[1],WSZYSTKO)
  assert.deepEqual(czesc(w,'fakt'),['Ten miesiąc (2026-12-01 do 2026-12-23): 19 biegów, 190 km, obciążenie 1500 pkt.','Poprzedni (2026-11-01 do 2026-11-23): 17 biegów, 160 km, obciążenie 1250 pkt.',
    'Zmiana kilometrów: +19%. Zmiana obciążenia: +20%.','Najdłuższy bieg: 18 km (2026-12-13), poprzednio 16 km.','Forma (CTL) na koniec okresu: 52 wobec 47.','Plan w tym miesiącu: 10 z 12 jednostek wykonanych, niewykonanych 1.',
    'Rekord z tego miesiąca: 10 km 46:40 (2026-12-06).'])
  assert.deepEqual(czesc(w,'hipoteza'),['Rekord to najmocniejszy dowód postępu, jaki mam: wynik, a nie objętość.','Trenujesz więcej niż miesiąc temu. To jeszcze nie znaczy, że biegasz szybciej: o tym powie start albo sprawdzian.'])
  assert.deepEqual(czesc(w,'uwaga'),['Miesiąc trwa, więc porównuję go z tą samą liczbą dni poprzedniego, a nie z całym.'])
  const z=(a,b,o)=>pytaj(PYTANIA[1],{'okres:miesiac':okres(a,b,o),rekordy:{rekordy:[{dystans:'10 km',czas:2800,dzien:'2026-11-06'}]}})
  // Próg „więcej” i „mniej” to 10% w obu miarach naraz. Rekord sprzed okresu nie jest rekordem z tego miesiąca.
  w=await z({ile:10,metry:109000,punkty:1100},{ile:10,metry:100000,punkty:1000})
  assert.deepEqual(czesc(w,'hipoteza'),['Objętość i obciążenie są zbliżone do poprzedniego miesiąca.'])
  assert.doesNotMatch(w.tresc,/Rekord/)
  w=await z({ile:8,metry:90000,punkty:900},{ile:10,metry:100000,punkty:1000},{trwa:false,poprzedniPelny:true})
  assert.deepEqual([czesc(w,'hipoteza'),czesc(w,'uwaga')],[['Trenujesz mniej niż miesiąc temu. Jeśli to nie był plan, warto sprawdzić dlaczego.'],[]])
  // Poprzedni miesiąc pusty: nie ma procentów ani hipotezy o zmianie.
  w=await z({ile:8,metry:90000,punkty:900},{ile:0,metry:0,punkty:0})
  assert.match(czesc(w,'fakt')[2],/Zmiana kilometrów: brak punktu odniesienia\. Zmiana obciążenia: brak punktu odniesienia\./)
  assert.deepEqual(czesc(w,'hipoteza'),[])
  // Miary się rozjechały: kilometry podobne, obciążenie wyraźnie większe. Granica 10% co do punktu.
  w=await z({ile:10,metry:105000,punkty:1500},{ile:10,metry:100000,punkty:1000})
  assert.match(czesc(w,'hipoteza')[0],/^Kilometry \(\+5%\) i obciążenie \(\+50%\) zmieniły się różnie\./)
  w=await z({ile:10,metry:105000,punkty:1240},{ile:10,metry:100000,punkty:1000})
  assert.match(czesc(w,'hipoteza')[0],/^Objętość i obciążenie są zbliżone/,'różnica 19 punktów procentowych to jeszcze nie rozjazd')
  w=await z({ile:10,metry:105000,punkty:1250},{ile:10,metry:100000,punkty:1000})
  assert.match(czesc(w,'hipoteza')[0],/zmieniły się różnie/)
  w=await z({ile:10,metry:110000,punkty:1100},{ile:10,metry:100000,punkty:1000})
  assert.match(czesc(w,'hipoteza')[0],/^Trenujesz więcej/)
  w=await z({ile:0,metry:0,punkty:0},{ile:0,metry:0,punkty:0})
  assert.deepEqual(czesc(w,'fakt'),['W tym miesiącu i w poprzednim nie ma biegów w dzienniku.'])
  assert.equal(await pytaj(PYTANIA[1],{}),null)
})

test('forma przed startem: start dobrany do pytania, stan formy z One, najdłuższy bieg, prognoza ze źródłem; wstrzymana forma jest nazwana',async()=>{
  let w=await pytaj(PYTANIA[2],WSZYSTKO)
  assert.deepEqual(czesc(w,'fakt'),['Start: Półmaraton Wiosenny, 2027-03-14, 21,1 km, za 81 dni.','Forma dziś: CTL 52, ATL 58, TSB -6. Tydzień temu: CTL 50, TSB 1.',
    'Ostatnie 4 pełne tygodnie: średnio 44 km w tygodniu, biegów w tygodniu: 4,5.','Najdłuższy bieg w tym czasie: 18 km (2026-12-13), czyli 85% dystansu startu.',
    'Prognoza One na półmaraton: 1:42:58 do 1:45:23, na podstawie wyniku 10 km 46:40 z 2026-12-06.'])
  assert.match(czesc(w,'hipoteza')[0],/^TSB jest ujemne \(-6\)/)
  assert.match(czesc(w,'rekomendacja')[0],/Prognoza to przedział, a nie obietnica/)
  // Bez nazwy dystansu w pytaniu: najbliższy start. Na 10 km prognozy nie ma i Wiesław to mówi.
  w=await pytaj('Jak wygląda moja forma przed startem?',WSZYSTKO)
  assert.match(czesc(w,'fakt')[0],/^Start: Dycha Zimowa, 2027-01-03, 10 km, za 11 dni\./)
  assert.match(czesc(w,'uwaga').join(' '),/One nie ma prognozy na ten dystans/)
  // TSB nieujemne, sygnał zmęczenia (wtedy bez własnej hipotezy o TSB), stany wstrzymanej formy, brak startu.
  const zForma=(forma,o={})=>pytaj('Jak moja forma?',{forma:{...FORMA,forma,...o},starty:{dzis:DZIS,starty:[]}})
  w=await zForma({stan:'policzona',dzis:{ctl:50,atl:45,tsb:5},dawniej:[]})
  assert.deepEqual(czesc(w,'hipoteza'),['TSB nie jest ujemne, czyli bieżące zmęczenie nie przewyższa wypracowanej formy.'])
  assert.match(czesc(w,'uwaga')[0],/Nie masz zapisanego startu przed sobą/)
  w=await zForma({stan:'policzona',dzis:{ctl:50,atl:50,tsb:0},dawniej:[]})
  assert.match(czesc(w,'hipoteza')[0],/^TSB nie jest ujemne/,'zero to nie minus')
  w=await zForma({stan:'policzona',dzis:{ctl:50,atl:85,tsb:-35},dawniej:[]},{sygnaly:[{rodzaj:'zmęczenie wyraźnie nad formą',tsb:-35,prog:-30}]})
  assert.deepEqual(czesc(w,'hipoteza'),['One zgłasza: zmęczenie wyraźnie nad formą (TSB -35 przy progu -30).'])
  for(const [forma,wzor] of [[{stan:'brak wpisów'},/nie ma wpisów/],[{stan:'za krótko',pelnaOd:'2027-01-10'},/od 2027-01-10: potrzebuje 42 dni/],[{stan:'cisza',ostatni:'2026-12-01'},/ostatni wpis w dzienniku jest z 2026-12-01/],[{stan:'braki',brakow:5},/5 wpisów nie ma rodzaju/]]){
    w=await zForma(forma)
    assert.match(czesc(w,'uwaga').join(' '),wzor)
    assert.doesNotMatch(w.tresc,/CTL|TSB/,'forma wstrzymana: żadnych liczb formy')
  }
  assert.equal(await pytaj(PYTANIA[2],{starty:STARTY}),null)
})

test('interwały: najlepsze powtórzenie, rozrzut i kierunek tempa; kadencja i moc z pliku, tętno tylko gdy serwer je oddał',async()=>{
  const pytane=[]
  let w=await pytaj(PYTANIA[3],WSZYSTKO,pytane)
  assert.deepEqual(czesc(w,'fakt'),['Trening Interwały z 2026-12-22: 6 powtórzeń, średnie tempo serii 3:29/km.','Najlepsze powtórzenie: nr 1, 3:25/km. Najwolniejsze: nr 6, 3:36/km. Pierwsze 3:25/km, ostatnie 3:36/km.',
    'W zadanym zakresie tempa: 4 z 6.','Kadencja na powtórzeniach: średnio 88.','Moc na powtórzeniach: średnio 300 W.','Tętno na powtórzeniach: od 150 na pierwszym do 163 na ostatnim.'])
  assert.deepEqual(czesc(w,'hipoteza'),['Tempo spadało w trakcie serii: ostatnie powtórzenie było o 11 s/km wolniejsze od pierwszego. Możliwe, że początek był za szybki.'])
  assert.equal(w.zdrowie,true)
  // Jednostka z przyszłości (sobota) nie jest pytana: tylko to, co już było.
  assert.deepEqual(pytane,['plan-tygodnia','odcinki:7','odcinki-tetno:7'])
  // Bez tętna (osoba nie pozwoliła One go przyjmować): ta sama analiza, bez zdania o tętnie i bez znacznika zdrowia.
  const {['odcinki-tetno']:_,...bezTetna}=WSZYSTKO
  w=await pytaj(PYTANIA[3],bezTetna)
  assert.deepEqual([w.zdrowie,/Tętno/.test(w.tresc)],[false,false])
  const z=(tempa,o)=>pytaj(PYTANIA[3],{'plan-tygodnia':PLAN,odcinki:seria(tempa,o)})
  w=await z([210,211,210,212,211],{wCelu:5})
  assert.deepEqual([czesc(w,'hipoteza'),czesc(w,'rekomendacja')],[['Tempo było równe: rozrzut między powtórzeniami to 0,9%.'],['Wszystko w zakresie i równo. Zapytaj trenera, czy zakres tempa nie jest już za łatwy.']])
  assert.match(czesc(w,'uwaga')[0],/Plik nie niesie kadencji ani mocy/)
  w=await z([220,216,212,208,204])
  assert.match(czesc(w,'hipoteza')[0],/^Koniec był szybszy niż początek: ostatnie powtórzenie o 16 s\/km szybsze/)
  w=await z([210,220,205,222,212])
  assert.match(czesc(w,'hipoteza')[0],/^Tempo falowało \(rozrzut 8,0%\)/)
  w=await z([210])
  assert.deepEqual(w.czesci.map(c=>c.rodzaj),['fakt','uwaga'])
  // Brak serii w planie tygodnia: fakt i rada, bez wymyślania.
  w=await pytaj(PYTANIA[3],{'plan-tygodnia':PLAN,odcinki:{wpisy:[],serie:[],bilans:{}}})
  assert.deepEqual(czesc(w,'fakt'),['W tym tygodniu nie widzę jednostki z planu, która ma zapisaną serię powtórzeń.'])
  assert.equal(await pytaj(PYTANIA[3],{}),null)
})

test('kilometraż: ocenę daje sygnał One, Wiesław pokazuje tygodnie i mówi, czy sygnał w ogóle mógł zadziałać',async()=>{
  let w=await pytaj(PYTANIA[4],WSZYSTKO)
  assert.deepEqual(czesc(w,'fakt'),['Kilometry w ostatnich tygodniach: 40 km, 42 km, 44 km, 45 km, 46 km. Bieżący tydzień: 12 km (trwa).','Ostatni zamknięty tydzień wobec poprzedniego: +2%.'])
  assert.deepEqual(czesc(w,'hipoteza'),['Sygnał szybkiego wzrostu w One jest cichy, więc w tych danych nie widzę zbyt szybkiego przyrostu.'])
  w=await pytaj(PYTANIA[4],{forma:{...FORMA,sygnaly:[{rodzaj:'szybki wzrost kilometrów',metry:62000,srednia:44000},{rodzaj:'zmęczenie wyraźnie nad formą',tsb:-33,prog:-30}]}})
  assert.match(czesc(w,'fakt').at(-1),/^One zgłasza szybki wzrost kilometrów: ostatnie 7 dni to 62 km przy średniej 44 km/)
  assert.equal(czesc(w,'hipoteza').length,2)
  assert.match(czesc(w,'rekomendacja')[0],/Omów z trenerem lżejszy tydzień/)
  // Za krótka historia: Wiesław nie mówi „jest dobrze”, tylko że sygnał nie mógł zadziałać.
  w=await pytaj(PYTANIA[4],{forma:{...FORMA,tygodnie:[tyg('2026-12-07',0,{dni:0}),tyg('2026-12-14',30000),tyg('2026-12-21',45000,{trwa:true})]}})
  assert.deepEqual(czesc(w,'hipoteza'),[])
  assert.match(czesc(w,'uwaga')[0],/potrzebuje czterech kolejnych tygodni z biegami\. Masz 1/)
  w=await pytaj(PYTANIA[4],{forma:{...FORMA,tygodnie:[tyg('2026-12-14',0,{dni:0})]}})
  assert.deepEqual(w.czesci,[{rodzaj:'fakt',tekst:'W ostatnich tygodniach nie ma w dzienniku biegów z dystansem.'}])
})

test('co omówić z trenerem: tematy z liczbami, a gdy danych nic nie niepokoi, Wiesław to mówi',async()=>{
  const glosna={...FORMA,forma:{stan:'braki',brakow:2},sygnaly:[{rodzaj:'nagła przerwa',ostatni:'2026-12-10'}]}
  let w=await pytaj(PYTANIA[5],{...WSZYSTKO,forma:glosna})
  assert.deepEqual(czesc(w,'fakt'),['Sygnał One: nagła przerwa (ostatni wpis w dzienniku jest z 2026-12-10).','Forma jest wstrzymana, bo 2 wpisy nie mają rodzaju, czasu albo rozliczenia w planie. Uzupełnij je w dzienniku.',
    'W tym tygodniu 1 jednostka z planu jest niewykonana.','1 jednostka z planu czeka na rozliczenie: wykonana czy nie.','Start Dycha Zimowa za 11 dni: warto ustalić ostatnie jednostki i tempo startowe.'])
  const cichy=okres({ile:2,metry:16000,punkty:120},{ile:2,metry:15000,punkty:110},{rodzaj:'tydzien'})
  cichy.okres.plan={jednostek:4,wykonane:4,niewykonane:0,brakDanych:0,przedNami:0}
  w=await pytaj(PYTANIA[5],{forma:FORMA,'okres:tydzien':cichy,starty:{dzis:DZIS,starty:[{nazwa:'Daleki',dzien:'2027-06-01',metry:10000}]}})
  assert.deepEqual(czesc(w,'fakt'),['Nie widzę w danych niczego pilnego: sygnały One są ciche, a plan tygodnia jest rozliczony.'])
  // Start dokładnie na granicy 21 dni jest tematem, dzień dalej już nie.
  for(const [dzien,jest] of [['2027-01-13',true],['2027-01-14',false]]){
    w=await pytaj(PYTANIA[5],{forma:FORMA,'okres:tydzien':cichy,starty:{dzis:DZIS,starty:[{nazwa:'Graniczny',dzien,metry:10000}]}})
    assert.equal(/Start Graniczny za/.test(w.tresc),jest,dzien)
  }
  assert.equal(await pytaj(PYTANIA[5],{}),null)
})

test('regeneracja i żywienie: bez zgody Wiesław mówi, że danych nie ma, i nie oznacza odpowiedzi jako zdrowotnej; ze zgodą podaje pomiary bez oceny',async()=>{
  let w=await pytaj('Jak spałem?',{})
  assert.deepEqual([w.czesci.map(c=>c.rodzaj),w.zdrowie],[['uwaga'],false])
  assert.match(w.tresc,/dopiero po Twojej osobnej zgodzie/)
  w=await pytaj('Jak moja regeneracja i HRV?',{regeneracja:REGEN([430,450],[null,60],[50,null])})
  assert.deepEqual(czesc(w,'fakt'),['Sen: średnio 7:10 z ostatnich 7 dni, wcześniej 7:30.','Tętno spoczynkowe: średnio 50 z ostatnich 7 dni. Wcześniejszych pomiarów jest za mało na porównanie.'])
  assert.deepEqual(czesc(w,'uwaga'),['HRV: za mało pomiarów z ostatnich 7 dni (mam 1, potrzebuję 4).','To zestawienie Twoich pomiarów, a nie ocena zdrowia.'])
  assert.equal(w.zdrowie,true)
  w=await pytaj('Jak spałem?',{regeneracja:{dzis:DZIS,trendy:Object.fromEntries(['sen','hrv','tetno'].map(n=>[n,{tydzien:{pomiarow:0,srednia:null},wczesniej:{pomiarow:0,srednia:null}}]))}})
  assert.deepEqual([w.zdrowie,czesc(w,'fakt')],[false,[]],'zero pomiarów to nie dane o zdrowiu')
  w=await pytaj('Co dziś jadłem?',{})
  assert.deepEqual([w.zdrowie,/dopiero po Twojej osobnej zgodzie/.test(w.tresc)],[false,true])
  w=await pytaj('Ile kalorii dziś zjadłem?',WSZYSTKO)
  assert.deepEqual(czesc(w,'fakt'),['Dziś zapisane: 1500 kcal przy celu 2400 kcal.','Dni z zapisami w ostatnim tygodniu: 2 z 3, średnio 1800 kcal w dniach z zapisem.'])
  assert.deepEqual(czesc(w,'uwaga'),['Dni bez zapisu nie liczę jako zera: po prostu ich nie znam.','Nie oceniam diety i nie układam jadłospisu. Od tego jest dietetyk.'])
  assert.equal(w.zdrowie,true)
})

test('każda odpowiedź: cztery rodzaje części w stałej kolejności, hipoteza zawsze z liczbą albo datą, żadnych słów diagnozy, a odmowa serwera nie daje zmyśleń',async()=>{
  const dodatkowe=['Jak z moją regularnością?','Jak wygląda realizacja planu w tym miesiącu?','Jak wygląda mój rok?','Jakie mam tempo?','Jak spałem?','Co jadłem?']
  const kolejnosc=Object.keys(ETYKIETY)
  for(const tekst of [...PYTANIA,...dodatkowe]){
    const w=await pytaj(tekst,WSZYSTKO)
    assert.ok(w&&w.czesci.length,tekst)
    assert.ok(w.czesci.every(c=>kolejnosc.includes(c.rodzaj)&&typeof c.tekst==='string'&&c.tekst.length>10),tekst)
    assert.deepEqual(w.czesci.map(c=>kolejnosc.indexOf(c.rodzaj)),w.czesci.map(c=>kolejnosc.indexOf(c.rodzaj)).sort((a,b)=>a-b),tekst+': kolejność części')
    assert.equal(w.tresc,kolejnosc.map(r=>[r,w.czesci.filter(c=>c.rodzaj===r)]).filter(([,l])=>l.length).map(([r,l])=>ETYKIETY[r]+': '+l.map(c=>c.tekst).join(' ')).join('\n'))
    // Żadnego rozpoznania, leczenia ani leków. Słowo „zdrowie” pada tylko w zastrzeżeniu, że to nie jest jego ocena.
    assert.doesNotMatch(w.tresc,/kontuzj|uraz|chorob|chory|diagnoz|lecz|\bleki?\b|lekarstw|zapaleni|przetrenowani|suplement|schudn|odchudz/i,tekst)
    // Odmowa wszystkiego: reguła milczy albo mówi wyłącznie o braku danych. Żadnej liczby z niczego.
    const pusto=await pytaj(tekst,{})
    assert.ok(pusto===null||pusto.czesci.every(c=>c.rodzaj==='uwaga')&&!/\d{2}/.test(pusto.tresc),tekst+': odpowiedź bez danych')
  }
  // Hipoteza bez liczby albo daty to opinia. Dopuszczone są tylko te, które wprost odwołują się do sygnału One albo do rekordu.
  for(const tekst of PYTANIA)for(const h of czesc(await pytaj(tekst,{...WSZYSTKO,forma:{...FORMA,sygnaly:[{rodzaj:'szybki wzrost kilometrów',metry:62000,srednia:44000}]}}),'hipoteza'))
    assert.match(h,/\d|Sygnał|Rekord|Taki skok objętości|Trenujesz|Objętość/,h)
  // Progi są częścią kontraktu: zmiana którejkolwiek liczby musi być świadoma.
  assert.deepEqual({...PROGI},{sen:30,hrv:.1,tetno:5,mocny:3.5,rowne:.03,spadek:.03,zmiana:.1,start:21})
  // Pytania spoza tej warstwy przechodzą dalej.
  for(const tekst of ['Co mam dziś w planie?','Kiedy mam start?','Jakie mam rekordy?','Opowiedz dowcip'])assert.equal(await pytaj(tekst,WSZYSTKO),null,tekst)
})

// Prawdziwy serwer: osiem tygodni biegów z ręki, start, rekord i jednostka interwałowa z pliku FIT.
async function sezon(t){
  const x=await swiat(t,{teraz:Date.parse('2026-10-01T10:00:00Z'),zakresy:['plan','treningi','odczucia','tetno'],srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  x.czas(utc('2026-12-23T17:00:00Z'))
  let ania=await x.wejdz('ania')
  const d=n=>new Date(Date.parse(DZIS)+n*86400000).toISOString().slice(0,10)
  let wersja=0
  for(let i=-62;i<=-1;i++){
    const dz=(i%7+7)%7
    if(dz===0)continue
    wersja=(await s.ok('zapiszReczny',{utc:utc(d(i)+'T07:00:00Z'),metry:dz===6?16000:8000,czas:dz===6?5600:i>-8?2640:2560,wersja,potwierdzam:true},ania)).wersja??wersja+1
  }
  for(let n=0;n<80;n++){
    const {forma}=await s.ok('analiza',{},ania)
    if(!forma.braki?.length)break
    for(const b of forma.braki)await s.ok('rodzajBiegu',{dostawca:b.dostawca,id:b.id,wersja:0,rodzaj:'Spokojny'},ania)
  }
  await s.ok('zapiszStart',{id:NR(1),wersja:0,nazwa:'Półmaraton Wiosenny',dzien:'2027-01-10',metry:21097,cel:null},ania)
  await s.ok('zapiszRekord',{dystans:'10 km',wersja:0,czas:2800,dzien:'2026-12-06'},ania)
  await s.her(ania,zatwierdzenie(await x.bieg('ania',ania,utc('2026-12-23T06:00:00Z')),'k1'))
  return {x,s,ania:await x.wejdz('ania')}
}

test('prawdziwy serwer: sześć pytań Dyrektora dostaje odpowiedź z danych One, a listy pól narzędzi zgadzają się z tym, co serwer oddaje',async t=>{
  const {x,s,ania}=await sezon(t)
  const pytaj=async(tekst,sesja=ania)=>s.ok('czeslaw',{tekst,miejsce:'ogolne'},sesja)
  const odp={}
  for(const tekst of PYTANIA){
    const w=odp[tekst]=await pytaj(tekst)
    assert.equal(w.zrodlo,'lokalna',tekst)
    if(process.env.POKAZ)console.log('ODP >> '+tekst+'\n'+w.tresc.split('\n').map(l=>'ODP    '+l).join('\n'))
    assert.ok(w.czesci.some(c=>c.rodzaj==='fakt'),tekst+': bez faktu')
    assert.equal(w.tresc.split('\n').length,new Set(w.czesci.map(c=>c.rodzaj)).size)
  }
  // Forma jest policzona przez One i Wiesław podaje jego liczby, nie własne.
  const a=await s.ok('analiza',{},ania)
  assert.equal(a.forma.stan,'policzona')
  const lp=n=>String(n).replace('.',',')
  assert.ok(odp[PYTANIA[2]].tresc.includes('Forma dziś: CTL '+lp(a.forma.dzis.ctl)+', ATL '+lp(a.forma.dzis.atl)+', TSB '+lp(a.forma.dzis.tsb)+'.'))
  assert.match(odp[PYTANIA[2]].tresc,/Start: Półmaraton Wiosenny, 2027-01-10, 21,1 km, za 18 dni\..*Prognoza One na półmaraton: 1:42:58 do 1:45:23, na podstawie wyniku 10 km 46:40 z 2026-12-06\./s)
  const o=await s.ok('raportOkresu',{rodzaj:'miesiac',dzien:DZIS},ania)
  assert.ok(odp[PYTANIA[1]].tresc.includes('obciążenie '+o.okres.obciazenie.punkty+' pkt')&&odp[PYTANIA[1]].tresc.includes('obciążenie '+o.poprzedni.obciazenie.punkty+' pkt'))
  assert.match(odp[PYTANIA[1]].tresc,/Rekord z tego miesiąca: 10 km 46:40 \(2026-12-06\)\./)
  assert.match(odp[PYTANIA[4]].tresc,/Kilometry w ostatnich tygodniach: 56 km, 56 km, 56 km, 56 km, 56 km\..*Sygnał szybkiego wzrostu w One jest cichy/s)
  // Ostatni bieg to dzisiejsze interwały z pliku. Nie ma wcześniejszych biegów tego rodzaju, więc Wiesław nie porównuje tempa i nie zgaduje przyczyny.
  assert.match(odp[PYTANIA[0]].tresc,/Ostatni bieg: 2026-12-23, Interwały, 12 km, tempo 4:43\/km\..*nie widzę przyczyny.*mam 0, potrzebuję 2\)\. To obserwacje/s)
  assert.doesNotMatch(odp[PYTANIA[0]].tresc,/Hipoteza|Dzisiejszego biegu nie ma/)
  // Kilometry prawie bez zmiany, obciążenie ponad dwa razy większe: Wiesław nie mówi „podobnie”, tylko nazywa rozjazd i możliwą przyczynę.
  assert.match(odp[PYTANIA[1]].tresc,/Zmiana kilometrów: \+7%\. Zmiana obciążenia: \+129%\..*zmieniły się różnie/s)
  // Interwały z pliku: seria, zakres tempa, kadencja i moc. Tętno jest, bo w tym świecie One je przyjmuje.
  const i=odp[PYTANIA[3]],p=await s.ok('pomiary',{plan:1},ania)
  assert.match(i.tresc,/Trening Interwały z 2026-12-23: 6 powtórzeń.*W zadanym zakresie tempa: 5 z 6\..*Kadencja na powtórzeniach.*Moc na powtórzeniach.*Tętno na powtórzeniach/s)
  assert.equal(p.serie[0].wCelu,5)
  assert.equal(i.zdrowie,true)
  // Pamięć: odpowiedź z tętnem nie została zapisana, pozostałe pięć tak. W bazie nie ma zdania o tętnie.
  const h=(await s.ok('czeslawHistoria',{},ania)).wpisy
  assert.deepEqual(h.filter(w=>w.kto==='czlowiek').map(w=>w.tekst),PYTANIA.filter(t=>t!==PYTANIA[3]))
  const db=new DatabaseSync(s.pliki.klub,{readOnly:true})
  try{assert.equal(db.prepare("SELECT count(*) n FROM czeslaw_rozmowy WHERE tekst LIKE '%Tętno na powt%' OR tekst LIKE '%Które interwały%'").get().n,0)}finally{db.close()}
  // Druga zawodniczka pyta o to samo i nie dostaje niczego z danych Ani. Trener nie ma tej warstwy wcale.
  const ela=await x.wejdz('ela')
  for(const tekst of PYTANIA)assert.doesNotMatch((await pytaj(tekst,ela)).tresc,/Półmaraton Wiosenny|56 km|46:40|Interwały z 2026-12-23|CTL \d/,tekst)
  const piotr=await x.wejdz('piotr','trener')
  for(const tekst of PYTANIA)assert.equal((await pytaj(tekst,piotr)).czesci,undefined,tekst)
  // Plan dnia: jednostka z planu ma pole „data”. Rdzeń silnika czytał „dzien” i zawsze odpowiadał, że treningu nie ma.
  // Interwały z pliku domknęły dzisiejszą jednostkę, więc Wiesław mówi, że plan jest zrobiony, a nie że dopiero czeka.
  assert.deepEqual(await pytaj('Co mam dziś w planie?'),{tresc:'Dziś plan jest już zrobiony: Interwały 12 km.',zrodlo:'lokalna'})
  // Sygnał „kilka ciężkich treningów” One liczy z odczuć. Odczyt formy go odcina, nawet gdy serwer go poda.
  assert.deepEqual(ODCZYTY.forma.wynik({...a,sygnaly:[{rodzaj:'kilka ciężkich treningów',ile:3,ocen:4},{rodzaj:'nagła przerwa',ostatni:'2026-12-01'}]}).sygnaly,[{rodzaj:'nagła przerwa',ostatni:'2026-12-01'}])
  // Odczyt odcinków: lista pól nie niesie tętna, a osobny odczyt zdrowotny niesie tylko tętno.
  assert.doesNotMatch(JSON.stringify(ODCZYTY['odcinki'].wynik(p)),/tetno/)
  assert.deepEqual(Object.keys(ODCZYTY['odcinki-tetno'].wynik(p).wpisy[0]).sort(),['etap','raz','tetno'])
  assert.match(JSON.stringify(p.wpisy),/"tetno":1\d\d/)
})

test('silnik: odczyty analizy na żądanie i najwyżej raz, tylko dla asystenta zawodnika; odpowiedź z danymi o zdrowiu nie trafia do pamięci',async()=>{
  const wolania=[],odp={kontekst:{konto:'ania',org:'bm',rola:'zawodnik'},tydzienPlanu:PLAN,pomiary:{wpisy:[205,206,212].map((tempo,i)=>({etap:2,raz:i+1,metry:1000,sekundy:tempo,tempo,tetno:150+i,kadencja:88,moc:null})),serie:[{etap:2,zapisano:3,zTempem:3,wCelu:null,tempo:207.7}],bilans:{}},
    regeneracja:{dzis:DZIS,trendy:{}}}
  let odmowa=[]
  const wykonaj=async(sesja,typ,q)=>{wolania.push(typ+(q?.plan?':'+q.plan:q?.rodzaj?':'+q.rodzaj+':'+q.dzien:''));return odmowa.includes(typ)||!odp[typ]?{s:403,j:null}:{s:200,j:structuredClone(odp[typ])}}
  const db=new DatabaseSync(':memory:'),cz=czeslaw({db,wykonaj,zegar:()=>Date.parse('2026-12-23T17:00:00Z')})
  const wBazie=()=>db.prepare('SELECT tekst FROM czeslaw_rozmowy ORDER BY nr').all().map(w=>w.tekst)
  let w=await cz.zapytaj('s',{osobowosc:'asystent',tekst:PYTANIA[3]})
  assert.equal(w.zdrowie,true)
  assert.deepEqual(wolania,['kontekst','tydzienPlanu','pomiary:7','pomiary:7'],'plan, odcinki i osobno tętno; żadnego odczytu z góry')
  assert.deepEqual(wBazie(),[],'rozmowa z tętnem nie jest zapisywana, także pytanie')
  // Serwer nie oddaje tętna (osoba nie pozwoliła One go przyjmować): odpowiedź bez tętna zostaje w pamięci.
  odp.pomiary.wpisy.forEach(x=>delete x.tetno)
  w=await cz.zapytaj('s',{osobowosc:'asystent',tekst:PYTANIA[3]})
  assert.deepEqual([w.zdrowie,wBazie().length,/Tętno/.test(w.tresc)],[undefined,2,false])
  // Dzień w pytaniu do serwera to dzień warszawski z zegara silnika, nie z żądania.
  wolania.length=0
  await cz.zapytaj('s',{osobowosc:'asystent',tekst:PYTANIA[1]})
  assert.deepEqual(wolania.filter(x=>x.startsWith('raportOkresu')),['raportOkresu:miesiac:2026-12-23'])
  // Podcast i trener nie mają odczytów analizy: to samo pytanie nie woła ani formy, ani odcinków, ani regeneracji.
  wolania.length=0
  await cz.zapytaj('s',{osobowosc:'podcast',tekst:PYTANIA[3]})
  odp.kontekst.rola='trener'
  const tr=await cz.zapytaj('s',{osobowosc:'trener',tekst:'Jak spałem i które interwały wykonałem najlepiej?'})
  assert.deepEqual([tr.czesci,/zgodzie|pomiar/.test(tr.tresc)],[undefined,false],'trener nie dostaje odpowiedzi z warstwy zawodnika')
  assert.ok(!wolania.some(x=>/pomiary|regeneracja|analiza|raportOkresu|zywienie/.test(x)),wolania.join())
})

// --- Etap 3: trener o jednym zawodniku i pamięć ogólna trenera -----------------------------------------------------------------

test('trener o zawodniku: te same fakty w trzeciej osobie, rady dla trenera zamiast rad dla zawodnika, bez snu, jedzenia i „omów z trenerem”',async()=>{
  const dla=(dane,pytane=[])=>Object.assign(swiatek(dane,pytane),{trener:true})
  const pytajT=(tekst,dane=WSZYSTKO,pytane)=>odpowiedzSportowa(tekst,dla(dane,pytane))
  // Forma: fakty identyczne jak u zawodniczki, hipoteza w trzeciej osobie, rada dla trenera.
  const [z,t]=[await pytaj(PYTANIA[2],WSZYSTKO),await pytajT('Jak wygląda jej forma przed półmaratonem?')]
  assert.deepEqual(czesc(t,'fakt'),czesc(z,'fakt'))
  assert.match(czesc(t,'hipoteza')[0],/^TSB jest ujemne \(-6\): zawodnik jest w trakcie obciążenia/)
  assert.deepEqual(czesc(t,'rekomendacja'),[],'81 dni do startu: za wcześnie na radę o ostatnich jednostkach')
  assert.deepEqual(czesc(await pytajT('Jak wygląda jej forma przed startem?'),'rekomendacja'),['Do startu 11 dni: czas ustalić ostatnie jednostki i tempo startowe.'])
  // Żadna odpowiedź dla trenera nie zwraca się do zawodnika i nie odsyła do trenera.
  const pytania=['Dlaczego ostatni trening poszedł gorzej?','Czy robi postępy w porównaniu z poprzednim miesiącem?','Jak wygląda forma?','Które interwały wykonała najlepiej?','Czy kilometraż rośnie zbyt szybko?',
    'Jak wygląda realizacja planu w tym tygodniu?','Jak z regularnością?','Jak wygląda rok?','Jakie ma tempo?','Co u niej słychać?']
  for(const tekst of pytania){
    const w=await pytajT(tekst)
    assert.ok(w&&w.czesci.some(c=>c.rodzaj==='fakt'),tekst)
    assert.equal(w.zdrowie,false,tekst)
    assert.doesNotMatch(w.tresc,/Twoj|Twoi|Tobą|Trenujesz|[Mm]asz |Zapisz|Zapytaj trenera|z trenerem|trenerowi|lekarz|Tętno|Śpisz|HRV|kcal/,tekst)
  }
  // Sen i jedzenie nie istnieją w rozmowie trenera: Wiesław mówi to wprost i niczego o nich nie czyta. „Co omówić z trenerem” daje kartę zawodnika.
  const pytane=[]
  for(const tekst of ['Jak ona śpi?','Co dziś jadła?','Co powinna omówić z trenerem?']){
    const w=await pytajT(tekst,WSZYSTKO,pytane)
    assert.match(w.tresc,/omówić/.test(tekst)?/Forma dziś: CTL 52/:/^O zdrowiu, jedzeniu i samopoczuciu zawodnika w rozmowie nie mówię\./,tekst)
    assert.doesNotMatch(w.tresc,/średnio 6:40|1500 kcal|Sygnał One/,tekst)
  }
  assert.ok(!pytane.some(n=>/regeneracja|zywienie|tetno/.test(n)),pytane.join())
  // Interwały u trenera: tętno nie jest nawet pytane.
  const i=await pytajT('Które interwały wykonał najlepiej?',{'plan-tygodnia':PLAN,odcinki:seria([220,216,212,208,204])})
  assert.match(czesc(i,'hipoteza')[0],/^Koniec był szybszy niż początek/)
  // Karta: forma, kilometraż i plan razem, każde zdanie raz, części w stałej kolejności.
  const k=await pytajT('Co u niej słychać?')
  assert.match(k.tresc,/^Fakty: .*Forma dziś: CTL 52.*Kilometry w ostatnich tygodniach: 40 km.*Plan w tym tygodniu/s)
  assert.equal(new Set(k.czesci.map(c=>c.tekst)).size,k.czesci.length)
  assert.equal(await pytajT('Co u niej słychać?',{}),null,'serwer nie oddał niczego')
})

test('silnik i serwer: trener pyta o swoją zawodniczkę przez odczyty z polem cel; bez zgody, bez relacji i dla cudzej osoby nie dostaje niczego; rozmowa nie jest zapisywana',async t=>{
  const {x,s,ania}=await sezon(t)
  const piotr=await x.wejdz('piotr','trener'),o=(tekst,sesja,cel='ania')=>s.post('czeslaw',{tekst,miejsce:'zawodnik',cel},sesja)
  const a=await s.ok('analiza',{cel:'ania'},piotr),lp=n=>String(n).replace('.',',')
  let w=(await o('Jak wygląda jej forma przed półmaratonem?',piotr)).j
  assert.equal(w.zrodlo,'lokalna')
  assert.ok(w.tresc.includes('Forma dziś: CTL '+lp(a.forma.dzis.ctl)+', ATL '+lp(a.forma.dzis.atl)+', TSB '+lp(a.forma.dzis.tsb)+'.'),'liczby z tego, co One pokazuje trenerowi')
  assert.match(w.tresc,/Start: Półmaraton Wiosenny, 2027-01-10.*zawodnik jest w trakcie obciążenia.*Rekomendacja: Do startu 18 dni/s)
  w=(await o('Które interwały wykonała najlepiej?',piotr)).j
  // Ania nie pokazała trenerowi pomiaru tego biegu, więc One nie oddaje mu powtórzeń. Wiesław mówi to samo co ekran trenera: serii nie widać.
  assert.deepEqual((await s.ok('pomiary',{cel:'ania',plan:1},piotr)).wpisy,[])
  assert.match(w.tresc,/nie widzę jednostki z planu, która ma zapisaną serię powtórzeń/)
  assert.doesNotMatch(w.tresc,/3:2\d\/km|powtórzeń, średnie|Tętno|Kadencja|Moc/,'powtórzenia Ani nie wychodzą do trenera bokiem')
  assert.notEqual(w.zdrowie,true)
  // Start rozmowy o zawodniku: bez odprawy, bez historii, bez pamięci. Kształt żądania jest ścisły.
  const st=await s.ok('czeslawStart',{miejsce:'zawodnik',cel:'ania'},piotr)
  assert.deepEqual([st.osobowosc,st.cel,st.pamiec,st.historia,st.odprawa],['trener','ania',false,[],null])
  for(const [typ,q,sesja] of [['czeslawStart',{miejsce:'zawodnik'},piotr],['czeslawStart',{miejsce:'panel',cel:'ania'},piotr],['czeslaw',{tekst:'Forma?',miejsce:'zawodnik'},piotr],['czeslaw',{tekst:'Forma?',miejsce:'panel',cel:'ania'},piotr],
    ['czeslaw',{tekst:'Forma?',miejsce:'zawodnik',cel:'../ania'},piotr],['czeslaw',{tekst:'Forma?',miejsce:'zawodnik',cel:['ania']},piotr],['czeslawStart',{miejsce:'zawodnik',cel:'ela'},ania],['czeslaw',{tekst:'Forma?',miejsce:'zawodnik',cel:'ela'},ania]])
    // Zły kształt celu zatrzymuje albo bramka tożsamości serwera (403), albo silnik (400). Ważne, że nic nie przechodzi.
    assert.ok([400,403].includes((await s.post(typ,q,sesja)).s),typ+' '+JSON.stringify(q))
  // Nic z rozmów o Ani nie zostało w bazie Wiesława ani w historii trenera.
  const wBazie=()=>{
    const db=new DatabaseSync(s.pliki.klub,{readOnly:true})
    try{return db.prepare("SELECT tekst FROM czeslaw_rozmowy WHERE osobowosc='trener'").all().map(r=>r.tekst)}finally{db.close()}
  }
  assert.deepEqual([wBazie(),(await s.ok('czeslawHistoria',{},piotr)).wpisy],[[],[]])
  // Trenerka bez relacji i trener pytający o nieistniejącą osobę: serwer odrzuca polecenie na bramce tożsamości, zanim Wiesław cokolwiek przeczyta.
  for(const r of [await o('Jak wygląda jej forma?',await x.wejdz('tola','trener')),await o('Jak wygląda jej forma?',piotr,'nieznana')]){
    assert.equal(r.s,403)
    assert.doesNotMatch(JSON.stringify(r.j),/CTL|Półmaraton|56 km/)
  }
  // Ania cofa trenerowi zgody: od następnego pytania Wiesław nie mówi o niej nic. W pamięci nie ma czego odcinać, bo nic nie zapisał.
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi']},'cofniecie-proba')
  const po=await o('Jak wygląda jej forma przed półmaratonem?',await x.wejdz('piotr','trener'))
  assert.equal(po.s,403,'po cofnięciu zgód serwer nie wpuszcza pytania o tę osobę')
  assert.doesNotMatch(JSON.stringify(po.j),/CTL \d|TSB -|56 km|Półmaraton Wiosenny|46:40|Prognoza/)
  assert.deepEqual(wBazie(),[])
})

test('pamięć ogólna trenera: zostaje tylko rozmowa, w której nie pada żaden zawodnik, także w pytaniu i w odmienionej formie',async()=>{
  const odp={kontekst:{konto:'piotr',org:'bm',rola:'trener'},panelTrenera:{dzis:DZIS,liczba:2,bezZgody:0,osoby:[{id:'k1',nazwa:'Ania Kowalska',sygnaly:[]},{id:'k2',nazwa:'Ela',sygnaly:[]}]},
    porannyBrief:{dzis:DZIS,osob:2,planDzis:[],planWczoraj:[],starty:[],uwaga:[]},rozmowy:{nowe:0,podopieczni:[]}}
  const wykonaj=async(sesja,typ)=>odp[typ]?{s:200,j:structuredClone(odp[typ])}:{s:403,j:null}
  const db=new DatabaseSync(':memory:'),cz=czeslaw({db,wykonaj}),pytaj=tekst=>cz.zapytaj('s',{osobowosc:'trener',tekst})
  const wBazie=()=>db.prepare('SELECT tekst FROM czeslaw_rozmowy ORDER BY nr').all().map(w=>w.tekst)
  // Odpowiedzi bez osób zostają.
  await pytaj('Kto czeka na odpowiedź?')
  await pytaj('Ilu mam podopiecznych?')
  assert.deepEqual(wBazie(),['Kto czeka na odpowiedź?','Nikt nie czeka na Twoją odpowiedź.','Ilu mam podopiecznych?','Masz w zespole 2 osoby.'])
  assert.deepEqual((await cz.historia('s',{osobowosc:'trener'})).map(w=>w.kto),['czlowiek','czeslaw','czlowiek','czeslaw'])
  // Odpowiedź z nazwą zawodnika, pytanie z imieniem w odmianie albo z nazwiskiem: nic nie zostaje.
  odp.porannyBrief.uwaga=[{id:'k2',nazwa:'Ela',sygnaly:[{rodzaj:'nagła przerwa'}]}]
  assert.match((await pytaj('Kto wymaga uwagi?')).tresc,/Ela \(nagła przerwa\)/)
  odp.porannyBrief.uwaga=[]
  for(const tekst of ['Co słychać u Ani?','Czy Kowalskiej coś dolega?','A co z Elą, kto dziś trenuje?'])await pytaj(tekst)
  assert.equal(wBazie().length,4,wBazie().slice(4).join(' | '))
  // Rozmowa o konkretnej osobie nie zostaje nigdy, nawet gdy odpowiedź jest odmową.
  // Serwer nie oddaje o tej osobie niczego. Wiesław mówi, że nie ma dostępu, i nie odpowiada z danych zespołu, choć pytanie brzmi jak zespołowe.
  odp.porannyBrief.uwaga=[{id:'k2',nazwa:'Ela',sygnaly:[{rodzaj:'nagła przerwa'}]}]
  for(const tekst of ['Jak forma?','Kto wymaga uwagi?','Kto czeka na odpowiedź?'])
    assert.deepEqual(await cz.zapytaj('s',{osobowosc:'trener',tekst,cel:'k1'}),{tresc:'Nie mam dziś dostępu do planu ani dziennika tego zawodnika.',zrodlo:'brak'},tekst)
  odp.porannyBrief.uwaga=[]
  assert.equal(wBazie().length,4)
  // Zawodnik nie może podać celu, a cel o złym kształcie jest odrzucany przed jakimkolwiek odczytem.
  odp.kontekst.rola='zawodnik'
  await assert.rejects(cz.zapytaj('s',{osobowosc:'asystent',tekst:'Jak forma?',cel:'k2'}),e=>e.kod===400&&e.powod==='zly-cel')
})

