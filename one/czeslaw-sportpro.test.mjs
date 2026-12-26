// Sport Intelligence Pro (Wiesław Next, etap 9): analiza jednego treningu, kilkunastu tygodni i regeneracji na tle obciążenia.
// Dane wyłącznie syntetyczne, bez modeli. Próby na podanych odczytach pilnują liczb i słów; próba na prawdziwym serwerze pilnuje,
// że analiza idzie przez te same zgody co każde inne pytanie.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {zatwierdzenie} from './convergence/fit-probny.mjs'
import {czeslaw} from './czeslaw/silnik.mjs'
import {PROGI_PRO} from './czeslaw/sport-pro.mjs'
import {ETYKIETY} from './czeslaw/sport.mjs'
import {sprawdzOdpowiedz} from './czeslaw/kontrakty.mjs'

const DZIS='2026-12-23',TERAZ=Date.parse('2026-12-23T10:00:00Z')
const jednostka=(id,data,typ,metry,sekundy,inne={})=>({id,wersja:1,data,typ,metry,stan:'wykonany',autor:'trener',wykonanie:{metry,sekundy},...inne})
const tydzien=(od,jednostki)=>({od,do:od,dzis:DZIS,typy:[],wersje:{},jednostki})
const ciagly=(tempa,tetna=[])=>({wpisy:tempa.map((tempo,i)=>({etap:1,raz:i+1,metry:1000,sekundy:tempo,tempo,...(tetna[i]?{tetno:tetna[i]}:{})})),serie:[],bilans:{ile:0,zgodne:0,przerwy:0},ocena:null})
const interwaly=(tempa,tetna=[],{przerwa=120,wCelu=tempa.length}={})=>({wpisy:[{etap:1,raz:1,metry:3000,sekundy:900,tempo:300},
  ...tempa.flatMap((tempo,i)=>[{etap:2,raz:i+1,metry:1000,sekundy:tempo,tempo,...(tetna[i]?{tetno:tetna[i]}:{})},...(i<tempa.length-1?[{etap:-2,raz:i+1,metry:200,sekundy:przerwa,tempo:przerwa*5}]:[])]),
  {etap:3,raz:1,metry:2000,sekundy:650,tempo:325}],serie:[{etap:2,zapisano:tempa.length,zTempem:tempa.length,wCelu,tempo:tempa.reduce((a,b)=>a+b)/tempa.length}],
  bilans:{ile:tempa.length+2,zgodne:wCelu+2,przerwy:przerwa*(tempa.length-1)},ocena:null})
// Tygodnie od najstarszego. Punkty One to tutaj trzy na kilometr, żeby obciążenie zmieniało się razem z objętością.
const tygodnie=km=>km.map((k,i)=>{
  const od=new Date(Date.parse('2026-12-21T12:00:00Z')-7*86400000*(km.length-i)).toISOString().slice(0,10)
  return {od,do:new Date(Date.parse(od+'T12:00:00Z')+6*86400000).toISOString().slice(0,10),trwa:false,punkty:k*3,treningi:k?4:0,dni:k?4:0,metry:k*1000}
})
const analiza=(km,inne={})=>({dzis:DZIS,forma:{stan:'za krótko',pelnaOd:'2027-02-01'},tygodnie:[...tygodnie(km),{od:'2026-12-21',do:'2026-12-27',trwa:true,punkty:10,treningi:1,dni:1,metry:8000}],
  profil:{tygodni:km.length},rekordy:[],sygnaly:[],prognozy:[],wagi:{},...inne})
// [średnia z 7 dni, wcześniejsza średnia, ile pomiarów w tygodniu, gdy średniej nie ma]
const pomiaryZdrowia=(sen,hrv,tetno)=>({dzis:DZIS,trendy:Object.fromEntries([['sen',sen],['hrv',hrv],['tetno',tetno]].map(([n,[teraz,wczesniej,ile=7]])=>
  [n,{tydzien:{pomiarow:teraz==null?ile:7,srednia:teraz},wczesniej:{pomiarow:wczesniej==null?0:20,srednia:wczesniej}}]))})
function silnik({plany={},pomiary={},analiza=null,starty=null,regeneracja=null,rola='zawodnik'}={}){
  const kto={konto:rola==='trener'?'piotr':'ania',org:'bm',rola},wolania=[]
  const wykonaj=async(s,typ,q)=>{
    wolania.push(typ+(q?.plan?'#'+q.plan:'')+(q?.cel?':'+q.cel:''))
    const j=typ==='kontekst'?kto:typ==='tydzienPlanu'?plany[q?.od??'']:typ==='pomiary'?pomiary[q.plan]:typ==='analiza'?analiza:typ==='mojeStarty'?starty:typ==='regeneracja'?regeneracja:null
    return j?{s:200,j:structuredClone(j)}:{s:403,j:null}
  }
  const cz=czeslaw({db:new DatabaseSync(':memory:'),wykonaj,zegar:()=>TERAZ})
  return {wolania,cz,pytaj:(tekst,cel)=>cz.zapytaj('s',{osobowosc:rola==='trener'?'trener':'asystent',tekst,...(cel?{cel}:{})})}
}
const czesc=(w,rodzaj)=>w.czesci.filter(c=>c.rodzaj===rodzaj).map(c=>c.tekst)
const kolejnosc=w=>[...new Set(w.czesci.map(c=>c.rodzaj))]
const PLANY={'':tydzien('2026-12-21',[jednostka(7,'2026-12-22','Bieg ciągły',10000,3150)]),'2026-12-16':tydzien('2026-12-14',[jednostka(6,'2026-12-15','Bieg ciągły',10000,3200)])}
const ROSNACE=[300,302,305,308,312,316,320,325,330,332],TETNO_ROSNACE=[140,142,144,146,148,151,154,157,159,160]
// Słowa, których analiza sportowa nie ma prawa użyć: nazwy chorób i urazów oraz pewność co do przyczyny.
const DIAGNOZA=/kontuzj|uraz|zapaleni|przetrenowani|anemi|infekcj|arytmi|chorob|choruje|masz .{0,20}(zespol|syndrom)|to przez|dlatego ze|przyczyna jest|powodem jest|na pewno|z pewnoscia/i

test('pięć części w stałej kolejności: fakty, możliwe wyjaśnienia, czego brakuje, rekomendacje, granice interpretacji',async()=>{
  assert.deepEqual(Object.keys(ETYKIETY),['fakt','hipoteza','brak','rekomendacja','uwaga','granica'])
  assert.deepEqual([ETYKIETY.brak,ETYKIETY.granica],['Czego brakuje','Granice interpretacji'])
  const w=await silnik({plany:PLANY,pomiary:{7:ciagly(ROSNACE,TETNO_ROSNACE)}}).pytaj('Przeanalizuj wczorajszy trening')
  assert.deepEqual(kolejnosc(w),['fakt','hipoteza','brak','rekomendacja','granica'])
  assert.match(w.tresc,/^Fakty: .*\nHipoteza: .*\nCzego brakuje: .*\nRekomendacja: .*\nGranice interpretacji: /s)
  assert.deepEqual(sprawdzOdpowiedz(w),[],'koperta odpowiedzi przyjmuje nowe rodzaje części')
  // Każda analiza Pro ma granice interpretacji, a hipoteza nigdy nie stoi bez nich.
  for(const [dane,pytanie] of [[{analiza:analiza([28,30,32,30,34,38,36,40,42,46,50,55])},'Pokaż analizę długoterminową'],
    [{analiza:analiza([30,30,30,30,30,30,30,30,30,30,30,42]),regeneracja:pomiaryZdrowia([410,450],[50,60],[54,48])},'Czy regeneracja nadąża za obciążeniem?']]){
    const o=await silnik(dane).pytaj(pytanie)
    assert.ok(czesc(o,'granica').length>=2&&czesc(o,'fakt').length>=3,pytanie)
    assert.deepEqual(kolejnosc(o),Object.keys(ETYKIETY).filter(r=>o.czesci.some(c=>c.rodzaj===r)),pytanie)
    assert.deepEqual(sprawdzOdpowiedz(o),[],pytanie)
  }
})

test('jeden trening, bieg ciągły: założenia, rozrzut tempa, połowy, dryf tętna, odczucie, podobny trening wcześniej',async()=>{
  // Wolniejsza końcówka: tempo spada, tętno rośnie. Wiesław nie przypisuje tętna zmęczeniu, bo zmieniało się też tempo.
  const a=await silnik({plany:PLANY,pomiary:{7:ciagly(ROSNACE,TETNO_ROSNACE)}}).pytaj('Przeanalizuj wczorajszy trening')
  assert.deepEqual(czesc(a,'fakt'),['Trening Bieg ciągły z 2026-12-22: plan 10 km, wykonane 10 km (100%) w 52:30.','Rozrzut tempa między okrążeniami: 3,5% (od 5:00/km do 5:32/km).',
    'Pierwsza połowa biegu: 5:05/km, druga: 5:25/km.','Tętno: pierwsza połowa średnio 144, druga 156 (+8,5%).','Poprzedni trening tego rodzaju (2026-12-15): 10 km, całość średnio 5:20/km. Teraz 5:15/km, o 5 s/km szybciej.'])
  assert.deepEqual(czesc(a,'hipoteza'),['Druga połowa była wolniejsza o 6,3%. Możliwe, że początek był za szybki albo zmęczenie narosło pod koniec. Z samego tempa tego nie rozstrzygnę.',
    'Tętno rosło, ale tempo też się zmieniało, więc nie da się oddzielić jednego od drugiego.'])
  assert.deepEqual(czesc(a,'brak'),['Nie mam Twojego odczucia po tym treningu. Liczby mówią, co się stało, a odczucie, ile to kosztowało.','One nie ma z tego treningu danych wysokości, więc nie rozdzielę podbiegów i zbiegów.'])
  assert.equal(a.zdrowie,true)
  // Równy bieg z rosnącym tętnem: dryf przy równym tempie, trzy możliwe wyjaśnienia i żadnego rozstrzygnięcia. Odczucie z dziennika.
  const rowny={...ciagly([315,315,316,314,315,315,316,314,315,315],[140,141,142,144,146,148,150,152,153,154]),ocena:{feel:'bad',comment:'KOMENTARZ-ZAWODNICZKI'}}
  const b=await silnik({plany:PLANY,pomiary:{7:rowny}}).pytaj('Zrób analizę ostatniego biegu')
  assert.ok(czesc(b,'fakt').includes('Rozrzut tempa między okrążeniami: 0,2% (od 5:14/km do 5:16/km). To równy bieg.'))
  assert.ok(czesc(b,'fakt').includes('Twoje odczucie po treningu: ciężko.'))
  assert.deepEqual(czesc(b,'hipoteza'),['Tętno rosło przy równym tempie. Możliwe wyjaśnienia to narastające zmęczenie, upał albo za mało płynów. Dane nie mówią, które z nich.'])
  assert.doesNotMatch(b.tresc,/KOMENTARZ/,'słów zawodniczki z dziennika Wiesław nie powtarza')
  // Szybsza końcówka i bieg bez tętna: hipoteza o zapasie, brak tętna nazwany wprost, odpowiedź nie jest zdrowotna.
  const c=await silnik({plany:PLANY,pomiary:{7:ciagly([330,328,325,322,318,314,310,306,303,300])}}).pytaj('Przeanalizuj ostatni trening')
  assert.deepEqual(czesc(c,'hipoteza'),['Druga połowa była szybsza o 5,5%. Tak wygląda bieg z zapasem na początku.'])
  assert.ok(czesc(c,'brak').includes('Za mało okrążeń z tętnem, żeby porównać połowy biegu (mam 0, potrzebuję 4).'))
  assert.equal(c.zdrowie,undefined)
  assert.ok(!czesc(c,'granica').some(t=>/ocena zdrowia/.test(t)))
  // Trzy okrążenia z tętnem to za mało na porównanie połów: brak nazwany z liczbą, bez znacznika zdrowia.
  const trzy=await silnik({plany:PLANY,pomiary:{7:ciagly(ROSNACE,[140,142,144])}}).pytaj('Przeanalizuj ostatni trening')
  assert.ok(czesc(trzy,'brak').includes('Za mało okrążeń z tętnem, żeby porównać połowy biegu (mam 3, potrzebuję 4).'))
  assert.ok(!czesc(trzy,'fakt').some(t=>/^Tętno/.test(t)))
  assert.equal(trzy.zdrowie,undefined)
  // Progi są jawne: tuż pod progiem połów hipotezy nie ma.
  assert.deepEqual([PROGI_PRO.rowno,PROGI_PRO.polowy,PROGI_PRO.dryf],[.03,.02,.05])
  const d=await silnik({plany:PLANY,pomiary:{7:ciagly([300,300,300,300,300,305,305,305,305,305])}}).pytaj('Przeanalizuj ostatni trening')
  assert.deepEqual(czesc(d,'hipoteza'),[],'1,7% różnicy między połowami to jeszcze nie hipoteza')
  // Bez wcześniejszego treningu tego rodzaju: brak nazwany, zamiast porównania z czymkolwiek.
  const e=await silnik({plany:{'':PLANY['']},pomiary:{7:ciagly(ROSNACE)}}).pytaj('Przeanalizuj ostatni trening')
  assert.ok(czesc(e,'brak').includes('W ostatnich pięciu tygodniach nie ma wcześniejszego wykonanego treningu tego rodzaju, więc nie mam z czym porównać.'))
  assert.ok(!czesc(e,'fakt').some(t=>/Poprzedni trening/.test(t)))
  // Wcześniejszy trening innego rodzaju nie jest „podobnym”: interwałów nie zestawia się z biegiem ciągłym.
  const inny=await silnik({plany:{'':PLANY[''],'2026-12-16':tydzien('2026-12-14',[jednostka(6,'2026-12-15','Interwały',12000,3398)])},pomiary:{7:ciagly(ROSNACE)}}).pytaj('Przeanalizuj ostatni trening')
  assert.ok(!czesc(inny,'fakt').some(t=>/Poprzedni trening/.test(t)))
  // Samo odczucie, bez tętna, też jest daną o zdrowiu: odpowiedź dostaje znacznik i nie trafi do pamięci.
  const odczucie=await silnik({plany:{'':PLANY['']},pomiary:{7:{...ciagly(ROSNACE),ocena:{feel:'great',comment:''}}}}).pytaj('Przeanalizuj ostatni trening')
  assert.ok(czesc(odczucie,'fakt').includes('Twoje odczucie po treningu: świetnie.'))
  assert.equal(odczucie.zdrowie,true)
  for(const w of [a,b,c,d,e,inny,odczucie])assert.doesNotMatch(w.tresc,DIAGNOZA)
})

test('jeden trening, interwały: powtórzenia w zakresie, rozkład czasu, przerwy; brak danych i dzień z rozmowy',async()=>{
  const plany={'':tydzien('2026-12-21',[jednostka(7,'2026-12-22','Interwały',12000,3398)])}
  const w=await silnik({plany,pomiary:{7:interwaly([205,206,207,208,210,212],[150,152,154,156,158,160],{wCelu:5})}}).pytaj('Rozbierz mi ostatni trening')
  assert.deepEqual(czesc(w,'fakt'),['Trening Interwały z 2026-12-22: plan 12 km, wykonane 12 km (100%) w 56:38.','Główna część: 6 powtórzeń, średnio 3:28/km, w zadanym zakresie tempa 5 z 6.',
    'Rozrzut tempa między powtórzeniami: 1,1% (od 3:25/km do 3:32/km). To równa seria.','Pierwsza połowa powtórzeń: 3:26/km, druga: 3:30/km.',
    'Rozkład czasu: praca 21 min (37%), przerwy 10 min (18%), rozgrzewka i schłodzenie 26 min (46%).','Przerwy między powtórzeniami: 5, średnio 120 s.','Tętno: pierwsza połowa średnio 152, druga 158 (+3,9%).'])
  assert.deepEqual(czesc(w,'hipoteza'),[],'1,9% między połowami serii i 3,9% tętna są pod progami')
  assert.ok(czesc(w,'rekomendacja').includes('Na kolejnej takiej jednostce pilnuj zakresu tempa od pierwszego powtórzenia.'))
  // Wszystkie powtórzenia w zakresie: bez tej rady.
  const dobra=await silnik({plany,pomiary:{7:interwaly([205,206,207,208,209,210])}}).pytaj('Rozbierz mi ostatni trening')
  assert.ok(!czesc(dobra,'rekomendacja').some(t=>/pilnuj zakresu/.test(t)))
  // Nic do analizy: fakt, brak i rada, bez zmyślonych liczb.
  const pusto=await silnik({plany:{'':tydzien('2026-12-21',[])}}).pytaj('Przeanalizuj ostatni trening')
  assert.deepEqual(pusto.czesci,[{rodzaj:'fakt',tekst:'W ostatnich pięciu tygodniach nie widzę wykonanej jednostki z planu, która ma zapisane okrążenia.'},
    {rodzaj:'brak',tekst:'Do analizy potrzebuję treningu z pliku z zegarka albo okrążeń wpisanych przy jednostce z planu.'},{rodzaj:'rekomendacja',tekst:'Wczytaj plik z zegarka do jednostki z planu. Wtedy rozbiorę trening na części.'}])
  // Jednostka zaplanowana, ale niewykonana, nie jest analizowana, nawet gdy ma okrążenia z planu.
  const plan=await silnik({plany:{'':tydzien('2026-12-21',[{...jednostka(7,'2026-12-22','Interwały',12000,3398),stan:'plan'}])},pomiary:{7:interwaly([205,206])}}).pytaj('Przeanalizuj ostatni trening')
  assert.match(plan.tresc,/nie widzę wykonanej jednostki/)
  // Dzień z pytania: wczorajszy trening to trening z wczoraj, nie ostatni w ogóle. Najwyżej osiem odczytów okrążeń.
  const s=silnik({plany:{'':tydzien('2026-12-21',[jednostka(8,'2026-12-23','Spokojny bieg',6000,2100),jednostka(7,'2026-12-22','Interwały',12000,3398)])},pomiary:{7:interwaly([205,206,207,208]),8:ciagly([350,350,350,350,350,350])}})
  assert.match((await s.pytaj('Przeanalizuj wczorajszy trening')).tresc,/^Fakty: Trening Interwały z 2026-12-22/)
  assert.match((await s.pytaj('Przeanalizuj dzisiejszy trening')).tresc,/^Fakty: Trening Spokojny bieg z 2026-12-23/)
  const duzo=silnik({plany:Object.fromEntries(['','2026-12-16','2026-12-09','2026-12-02','2026-11-25'].map((od,t)=>[od,tydzien(od,[1,2,3].map(n=>jednostka(t*10+n,'2026-12-0'+n,'Spokojny bieg',5000,1700)))]))})
  await duzo.pytaj('Przeanalizuj ostatni trening')
  assert.equal(duzo.wolania.filter(x=>x.startsWith('pomiary')).length,8)
})

test('trener o zawodniku: ta sama analiza w trzeciej osobie, bez tętna, bez odczucia i bez rad dla zawodnika',async()=>{
  const s=silnik({rola:'trener',plany:PLANY,pomiary:{7:{...ciagly(ROSNACE,TETNO_ROSNACE),ocena:{feel:'bad',comment:'x'}}}})
  const w=await s.pytaj('Przeanalizuj jej ostatni trening','ania')
  assert.deepEqual(kolejnosc(w),['fakt','hipoteza','brak','rekomendacja','granica'])
  assert.ok(czesc(w,'fakt').includes('Pierwsza połowa biegu: 5:05/km, druga: 5:25/km.'))
  assert.doesNotMatch(w.tresc,/Tętno:|144|156|odczucie po treningu|ciężko|Twoj|trenerem/)
  assert.deepEqual(czesc(w,'brak')[0],'Tętno i odczucie zawodnika nie są częścią tej rozmowy. Zobaczysz je na jego ekranie treningu, jeśli dał Ci taki zakres.')
  assert.deepEqual(czesc(w,'rekomendacja'),['Decyzja o korekcie następnej jednostki należy do Ciebie. Mogę przygotować propozycję zmiany do zatwierdzenia.'])
  assert.equal(w.zdrowie,undefined)
  // Okrążenia czytane raz, z polem cel. Odczyt z tętnem nie jest w ogóle wołany.
  assert.deepEqual(s.wolania.filter(x=>x.startsWith('pomiary')),['pomiary#7:ania'])
  assert.ok(s.wolania.every(x=>x==='kontekst'||x.endsWith(':ania')))
  // Regeneracja na tle obciążenia to sprawa zawodnika: trener nie dostaje tej analizy ani żadnej liczby z pomiarów.
  const r=await silnik({rola:'trener',analiza:analiza([30,30,30,30,30,30]),regeneracja:pomiaryZdrowia([410,450],[50,60],[54,48])}).pytaj('Czy regeneracja nadąża za obciążeniem?','ania')
  assert.doesNotMatch(r.tresc,/HRV|Sen:|Tętno spoczynkowe|6:50|\b54\b/)
  // Analiza długoterminowa dla trenera: liczby te same, rada dla trenera.
  const d=await silnik({rola:'trener',analiza:analiza([28,30,32,30,34,38,36,40,42,46,50,55])}).pytaj('Pokaż jej analizę długoterminową','ania')
  assert.ok(czesc(d,'fakt')[0].startsWith('Objętość w kolejnych okresach po cztery tygodnie'))
  assert.deepEqual(czesc(d,'rekomendacja'),['Mogę zestawić to z realizacją planu albo przygotować propozycję kolejnego tygodnia do Twojej oceny.'])
})

test('kilkanaście tygodni: objętość, regularność, obciążenie, forma, blok budowania, start, historia rekordów',async()=>{
  const starty={dzis:DZIS,starty:[{nazwa:'Dycha Zimowa',dzien:'2027-01-03',metry:10000},{nazwa:'Stary Bieg',dzien:'2026-10-01',metry:5000}]}
  const dane=analiza([28,30,32,30,34,38,36,40,42,46,50,55],{forma:{stan:'ok',dzis:{ctl:42.5,atl:55.1,tsb:-12.6},dawniej:[{dzien:'2026-11-25',ctl:36.2,atl:40,tsb:-3.8}]},
    rekordy:[{dystans:'10 km',wyniki:[{czas:2890,dzien:'2026-11-08'},{czas:2950,dzien:'2026-12-01'},{czas:2970,dzien:'2026-06-01'}]},{dystans:'5 km',wyniki:[{czas:1380,dzien:'2026-05-01'}]}]})
  const w=await silnik({analiza:dane,starty}).pytaj('Pokaż analizę długoterminową')
  assert.deepEqual(czesc(w,'fakt'),['Objętość w kolejnych okresach po cztery tygodnie (średnio na tydzień): 30,0 km, 37,0 km, 48,3 km. Ostatni okres kończy się 2026-12-20.',
    'Ostatnie cztery tygodnie wobec czterech wcześniejszych: +30% kilometrów.','Obciążenie tygodnia (punkty One): średnio 145, wcześniej 111 (+30%).',
    'Regularność: 12 z 12 pełnych tygodni z treningiem, średnio 4,0 dnia treningowego w takim tygodniu.','Forma według One: CTL 42,5, ATL 55,1, TSB -12,6. 2026-11-25 było: CTL 36,2, TSB -3,8.',
    'Blok budowania: 6 tygodni z rzędu (36, 40, 42, 46, 50, 55 km).','Najbliższy start: Dycha Zimowa, 2027-01-03, 10 km. Zostało 11 dni.',
    // Rekord na tle wcześniejszego wyniku: 2026-12-01 jest późniejszy od rekordu, więc poprzednim najlepszym jest wynik z czerwca.
    'Rekord 10 km: 48:10 (2026-11-08). Poprzedni najlepszy wynik: 49:30 (2026-06-01), poprawa o 1:20.'])
  assert.deepEqual(czesc(w,'hipoteza'),['Do startu mniej niż dwa tygodnie, a objętość nadal rośnie. Zwykle w tym czasie się ją zmniejsza; czy tak ma być, wie trener.'])
  assert.ok(czesc(w,'granica').includes('Wzrost kilometrów i zmiana formy występują obok siebie. Z tych danych nie wynika, że jedno powoduje drugie.'))
  // Szybki przyrost: średnio ponad 10% na tydzień daje hipotezę o ryzyku, bez twierdzenia, że coś się stało.
  const szybko=await silnik({analiza:analiza([20,20,20,20,20,20,20,20,20,26,33,42])}).pytaj('Jaki jest trend z ostatnich tygodni?')
  assert.ok(czesc(szybko,'fakt').includes('Blok budowania: 4 tygodnie z rzędu (20, 26, 33, 42 km).'))
  assert.deepEqual(czesc(szybko,'hipoteza'),['Kilometry rosły średnio o 28% na tydzień. Przy takim tempie przyrostu łatwo o przeciążenie; dane nie mówią, czy do niego doszło.'])
  assert.ok(czesc(szybko,'brak').includes('Nie ma zapisanego startu, więc nie odniosę tych tygodni do przygotowań.'))
  assert.ok(czesc(szybko,'brak').includes('One policzy formę od 2027-02-01: potrzebuje 42 dni ciągłego treningu.'))
  // Ten sam rosnący blok, ale start dopiero za sześć tygodni: rosnąca objętość nie jest wtedy niczym dziwnym.
  const daleko=await silnik({analiza:dane,starty:{dzis:DZIS,starty:[{nazwa:'Maraton Wiosenny',dzien:'2027-02-07',metry:42195}]}}).pytaj('Pokaż analizę długoterminową')
  assert.ok(czesc(daleko,'fakt').includes('Najbliższy start: Maraton Wiosenny, 2027-02-07, 42,2 km. Zostało 46 dni.'))
  assert.deepEqual(czesc(daleko,'hipoteza'),[])
  // Równe tygodnie: bez bloku i bez hipotez.
  const rowno=await silnik({analiza:analiza([30,31,30,31,30,31,30,31,30,31,30,31])}).pytaj('Pokaż analizę długoterminową')
  assert.ok(!czesc(rowno,'fakt').some(t=>/Blok budowania|Schodzenie/.test(t)))
  assert.deepEqual(czesc(rowno,'hipoteza'),[])
  // Za mało danych: uczciwie, z liczbą tygodni.
  assert.deepEqual((await silnik({analiza:analiza([0,0,10])}).pytaj('Jaki jest trend?')).czesci,[{rodzaj:'fakt',tekst:'W dzienniku jest za mało pełnych tygodni z treningami, żeby mówić o trendzie.'},
    {rodzaj:'brak',tekst:'Potrzebuję co najmniej czterech pełnych tygodni. Mam 1.'}])
  for(const o of [w,szybko,rowno])assert.doesNotMatch(o.tresc,DIAGNOZA)
})

test('przerwa i powrót: Wiesław widzi puste tygodnie, zestawia powrót z tym, co było przed, i nie ocenia zdrowia',async()=>{
  const w=await silnik({analiza:analiza([40,42,44,41,0,0,0,38,40,36,30,28])}).pytaj('Jak mi idzie trening po przerwie?')
  assert.ok(czesc(w,'fakt').includes('Regularność: 9 z 12 pełnych tygodni z treningiem, średnio 4,0 dnia treningowego w takim tygodniu.'))
  assert.ok(czesc(w,'fakt').includes('Przerwa: 3 tygodnie bez treningu, do 2026-11-15. Po powrocie: 38, 40, 36, 30, 28 km w kolejnych tygodniach, a przed przerwą średnio 41,8 km.'))
  assert.deepEqual(czesc(w,'hipoteza'),['Pierwszy tydzień po przerwie miał prawie tyle kilometrów, co tygodnie przed nią. Powrót od razu na dawną objętość bywa za szybki; to obserwacja z liczb, nie ocena zdrowia.'])
  // Ostrożny powrót: fakt o przerwie jest, hipotezy nie ma. Jeden pusty tydzień to nie przerwa.
  const ostroznie=await silnik({analiza:analiza([40,42,44,41,0,0,15,20,25,30,34,38])}).pytaj('Jak mi idzie trening po przerwie?')
  assert.ok(czesc(ostroznie,'fakt').some(t=>/^Przerwa: 2 tygodnie bez treningu/.test(t)))
  assert.ok(!czesc(ostroznie,'hipoteza').some(t=>/po przerwie/.test(t)))
  const urlop=await silnik({analiza:analiza([40,42,44,41,40,0,38,40,41,42,40,41])}).pytaj('Jak mi idzie trening po przerwie?')
  assert.ok(!czesc(urlop,'fakt').some(t=>/^Przerwa/.test(t)))
  assert.doesNotMatch(w.tresc+ostroznie.tresc,DIAGNOZA)
})

test('regeneracja na tle obciążenia: własne wcześniejsze pomiary jako punkt odniesienia, współwystępowanie bez przyczyny, brak zgody i brak pomiarów nazwane',async()=>{
  // Gorsze pomiary przy większym obciążeniu: jedna hipoteza, która mówi „w tym samym czasie”, a nie „przez”.
  const a=await silnik({analiza:analiza([30,30,30,30,30,30,30,30,30,30,30,42]),regeneracja:pomiaryZdrowia([410,450],[50,60],[54,48])}).pytaj('Czy regeneracja nadąża za obciążeniem?')
  assert.deepEqual(czesc(a,'fakt'),['Sen: średnio 6:50 z ostatnich 7 dni, Twoja wcześniejsza średnia to 7:30.','HRV: średnio 50 z ostatnich 7 dni, Twoja wcześniejsza średnia to 60.',
    'Tętno spoczynkowe: średnio 54 z ostatnich 7 dni, Twoja wcześniejsza średnia to 48.','Obciążenie ostatniego pełnego tygodnia (do 2026-12-20): 126 punktów One, Twoja średnia z wcześniejszych tygodni to 90 (+40%).'])
  assert.deepEqual(czesc(a,'hipoteza'),['Obciążenie wzrosło, a jednocześnie widzę: niższe HRV, wyższe tętno spoczynkowe, krótszy sen. To się zdarzyło w tym samym czasie. '
    +'Dane nie mówią, że jedno wynika z drugiego: na te pomiary wpływa też praca, stres, podróż i pora pomiaru.'])
  assert.ok(czesc(a,'rekomendacja')[0].startsWith('Powiedz o tym trenerowi przed następną mocną jednostką.'))
  assert.ok(czesc(a,'granica').includes('Porównuję Cię z Twoimi wcześniejszymi pomiarami, nie z normami. Siedem dni to krótki okres i jedna zarwana noc potrafi zmienić średnią.'))
  assert.equal(a.zdrowie,true)
  // Gorsze pomiary bez wzrostu obciążenia: Wiesław nie wiąże ich z treningiem.
  const b=await silnik({analiza:analiza([30,30,30,30,30,30,30,30,30,30,30,31]),regeneracja:pomiaryZdrowia([410,450],[50,60],[49,48])}).pytaj('Czy dobrze się regeneruję?')
  assert.deepEqual(czesc(b,'hipoteza'),['Wobec Twoich wcześniejszych pomiarów widzę: niższe HRV, krótszy sen. Obciążenie treningowe nie wzrosło wyraźnie, więc przyczyny trzeba szukać także poza treningiem.'])
  // Pomiary w normie własnej: spokojna hipoteza i rada, żeby mierzyć dalej. Progi liczone od własnej średniej.
  const c=await silnik({analiza:analiza([30,30,30,30,30,30,30,30,30,30,30,45]),regeneracja:pomiaryZdrowia([425,450],[55,60],[52,48])}).pytaj('Czy regeneracja nadąża za obciążeniem?')
  assert.deepEqual(czesc(c,'hipoteza'),['Pomiary są blisko Twoich wcześniejszych średnich. W liczbach nie widać sygnału, że regeneracja nie nadąża za treningiem.'],'25 minut snu, 8% HRV i 4 uderzenia są pod progami')
  assert.deepEqual([PROGI_PRO.sen,PROGI_PRO.hrv,PROGI_PRO.tetno,PROGI_PRO.obciazenie],[30,.1,5,.15])
  // Za mało pomiarów i brak własnej historii: braki nazwane, bez porównania z normą.
  const d=await silnik({analiza:analiza([30,30,30,30]),regeneracja:pomiaryZdrowia([null,450,2],[61,null],[48,48])}).pytaj('Czy regeneracja nadąża za obciążeniem?')
  assert.deepEqual(czesc(d,'brak').slice(0,2),['Sen: za mało pomiarów z ostatnich 7 dni (mam 2, potrzebuję 4).','HRV: nie mam Twoich wcześniejszych pomiarów, więc nie wiem, czy to dla Ciebie dużo, czy mało.'])
  assert.ok(czesc(d,'fakt').includes('HRV: średnio 61 z ostatnich 7 dni.'))
  // Bez zgody na dane o zdrowiu: serwer odmawia odczytu, Wiesław mówi, czego nie ma, i niczego nie zgaduje. To nie jest odpowiedź zdrowotna.
  const e=await silnik({analiza:analiza([30,30,30,30,30,30])}).pytaj('Czy dobrze się regeneruję?')
  assert.deepEqual(e.czesci,[{rodzaj:'brak',tekst:'Nie mam danych o śnie, HRV ani tętnie spoczynkowym. One przyjmuje je dopiero po Twojej osobnej zgodzie na ten rodzaj danych.'},
    {rodzaj:'granica',tekst:'Bez tych pomiarów mogę mówić tylko o obciążeniu, nie o regeneracji.'}])
  assert.equal(e.zdrowie,undefined)
  for(const o of [a,b,c,d])assert.doesNotMatch(o.tresc,DIAGNOZA)
})

test('kierowanie pytań: wyraźna prośba o analizę trafia do analiz Pro, a dotychczasowe pytania zostają przy swoich regułach',async()=>{
  const s=silnik({plany:PLANY,pomiary:{7:ciagly(ROSNACE)},analiza:analiza([28,30,32,30,34,38,36,40,42,46,50,55]),regeneracja:pomiaryZdrowia([450,450],[60,60],[48,48])})
  const pierwszy=async p=>(await s.pytaj(p)).czesci?.[0]?.tekst??''
  for(const p of ['Przeanalizuj wczorajszy trening','Zrób analizę ostatniego biegu','Rozbierz mi ostatni trening','Jaki miałem split?','Czy pobiegłem równo?','Analiza treningu'])assert.match(await pierwszy(p),/^Trening Bieg ciągły z 2026-12-22: plan 10 km/,p)
  for(const p of ['Pokaż analizę długoterminową','Jaki jest trend z ostatnich tygodni?','Jak wyglądają moje bloki treningowe?','Jak mi idzie trening?','Pokaż ostatnie trzy miesiące'])assert.match(await pierwszy(p),/^Objętość w kolejnych okresach po cztery tygodnie/,p)
  for(const p of ['Czy regeneracja nadąża za obciążeniem?','Czy dobrze się regeneruję?','Jak obciążenie ma się do regeneracji?'])assert.match(await pierwszy(p),/^Sen: średnio 7:30 z ostatnich 7 dni, Twoja wcześniejsza średnia/,p)
  // Stare pytania nie zmieniły adresata.
  assert.match(await pierwszy('Jak spałem?'),/^Sen: średnio 7:30 z ostatnich 7 dni, wcześniej 7:30\.$/)
  assert.doesNotMatch(await pierwszy('Czy robię postępy w porównaniu z poprzednim miesiącem?'),/^Objętość w kolejnych okresach/)
  assert.doesNotMatch(await pierwszy('Czy zwiększam kilometraż zbyt szybko?'),/^Objętość w kolejnych okresach/)
  assert.doesNotMatch(await pierwszy('Które interwały wykonałem najlepiej?'),/plan 10 km, wykonane/)
})

test('prawdziwy serwer: analiza treningu idzie przez te same zgody co każde pytanie; tętno widzi tylko zawodniczka, a odpowiedź z tętnem nie zostaje w pamięci',async t=>{
  const x=await swiat(t,{zakresy:['plan','treningi','odczucia','tetno'],srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  let ania=await x.wejdz('ania')
  await s.her(ania,zatwierdzenie(await x.bieg('ania',ania,utc('2026-12-22T06:00:00Z'),{wersja:0,plan:1}),'k1'))
  ania=await x.wejdz('ania')
  const w=await s.ok('czeslaw',{tekst:'Przeanalizuj wczorajszy trening',miejsce:'trening'},ania)
  assert.deepEqual([...new Set(w.czesci.map(c=>c.rodzaj))],['fakt','brak','rekomendacja','granica'])
  assert.deepEqual(w.czesci.filter(c=>c.rodzaj==='fakt').map(c=>c.tekst),['Trening Interwały z 2026-12-22: plan 12 km, wykonane 12 km (100%) w 56:38.','Główna część: 6 powtórzeń, średnio 3:28/km, w zadanym zakresie tempa 5 z 6.',
    'Rozrzut tempa między powtórzeniami: 1,1% (od 3:25/km do 3:32/km). To równa seria.','Pierwsza połowa powtórzeń: 3:26/km, druga: 3:30/km.',
    'Rozkład czasu: praca 21 min (37%), przerwy 10 min (18%), rozgrzewka i schłodzenie 26 min (46%).','Przerwy między powtórzeniami: 5, średnio 120 s.','Tętno: pierwsza połowa średnio 152, druga 158 (+3,9%).'])
  assert.equal(w.zdrowie,true)
  assert.deepEqual(sprawdzOdpowiedz(w),[])
  assert.deepEqual((await s.ok('czeslawHistoria',{},ania)).wpisy,[],'analiza z tętnem nie trafia do historii rozmów')
  // Lustro: odpowiedź z danymi o zdrowiu nie wychodzi na wspólną powierzchnię.
  const lustro=await s.ok('czeslaw',{tekst:'Przeanalizuj wczorajszy trening',miejsce:'trening',powierzchnia:'lustro'},ania)
  assert.doesNotMatch(JSON.stringify(lustro),/Tętno: pierwsza|152|158/)
  // Analiza długoterminowa na pustym dzienniku: uczciwe „za mało”, nie zmyślony trend.
  assert.match((await s.ok('czeslaw',{tekst:'Pokaż analizę długoterminową',miejsce:'ogolne'},ania)).tresc,/^Fakty: W dzienniku jest za mało pełnych tygodni z treningami/)
  // Trener z zakresem treningów: analiza bez tętna. Po cofnięciu zakresu nie dostaje niczego.
  const piotr=await x.wejdz('piotr','trener'),oAni={miejsce:'zawodnik',cel:'ania'}
  const tr=await s.ok('czeslaw',{tekst:'Przeanalizuj jej wczorajszy trening',...oAni},piotr)
  assert.doesNotMatch(JSON.stringify(tr),/Tętno: pierwsza|152|158|"zdrowie":true/)
  // Okrążeń Ania trenerowi nie pokazała, więc Wiesław mówi „nie widzę”, a nie zgaduje z planu.
  assert.match(tr.tresc,/^Fakty: Interwały z 2026-12-22: 12 km, 56:38, 4:43\/km\. Plan: 12 km, czyli zrobione zgodnie z nim\./)
  assert.match(tr.tresc,/Okrążeń tego treningu nie widzę\./)
  assert.doesNotMatch(tr.tresc,/3:2\d|3:3\d|powtórzeń,|Twoj/)
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi']},'cofniecie-proba')
  const po=await s.post('czeslaw',{tekst:'Przeanalizuj jej wczorajszy trening',...oAni},await x.wejdz('piotr','trener'))
  assert.equal(po.s,403,'po cofnięciu zgód serwer nie wpuszcza pytania o tę osobę')
  assert.doesNotMatch(JSON.stringify(po.j),/3:28|56:38|Interwały z 2026-12-22/)
})
