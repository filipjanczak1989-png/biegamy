// Trasa Dyrektora: usterki znalezione przy przejściu całego One jak zwykły człowiek, od trenera po Miasto Dobra. Każda próba najpierw nie przechodziła.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {swiat,utc,wyjasnijWszystko} from './convergence/swiat-fit.mjs'
import {odpowiedzLokalna} from './czeslaw/lokalne.mjs'
import {ODCZYTY} from './czeslaw/narzedzia.mjs'

const BETA={srodowisko:{beta:'Zamknięta Beta'}}

test('udostępniony trening pokazuje czas biegu, a nie znacznik chwili',async t=>{
  const x=await swiat(t,BETA),ania=await x.wejdz('ania')
  await x.s.her(ania,{typ:'profil',nazwa:'Ania',widok:'publiczny',klucz:'p'})
  await x.s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:9110,czas:2312,wersja:0,potwierdzam:true},ania)
  await x.s.ok('zapiszReczny',{utc:utc('2026-12-20T07:00:00Z'),metry:21000,czas:5405,wersja:1,potwierdzam:true},ania)
  const {biegi,wersja}=await x.sport(ania)
  for(const [metry,tresc] of [[9110,'Trening · 9,11 km · 38:32'],[21000,'Trening · 21 km · 1:30:05']]){
    const w=await x.s.her(ania,{typ:'udostepnij',id:biegi.find(b=>b.metry===metry).id,wersja,widok:'znajomi',pola:'dystans-czas',klucz:'u'+metry,zgoda:true})
    assert.equal(w.wpisy[0].tresc,tresc)
  }
})

const RYTMY=[{rodzaj:'Rozgrzewka',metry:3000,powtorzenia:1,przerwa:0,tempo:null},{rodzaj:'Interwał',metry:200,powtorzenia:10,przerwa:200,tempo:215,tempoDo:225},{rodzaj:'Schłodzenie',metry:1700,powtorzenia:1,przerwa:0,tempo:null}]
// Środa 23 grudnia 2026. Dziś rytmy z uwagą trenera, jutro spokojny bieg, w niedzielę długi z jednym zadanym tempem.
async function tydzien(t){
  const x=await swiat(t,BETA),{s}=x,piotr=await x.wejdz('piotr','trener')
  let wersja=0
  for(const q of [{data:'2026-12-23',typ:'Rytmy',metry:8500,odcinki:RYTMY,opis:'Szybko, ale luźno. Barki w dół.'},{data:'2026-12-24',typ:'Spokojny bieg',metry:7000},
    {data:'2026-12-27',typ:'Długi bieg',metry:18000,odcinki:[{rodzaj:'Bieg',metry:18000,powtorzenia:1,przerwa:0,tempo:320,tempoDo:335}]}])await s.ok('zlecBieg',{cel:'ania',id:null,wersja:wersja++,...q},piotr)
  const ania=await x.wejdz('ania')
  return {x,s,ania,piotr,pytaj:(tekst,q={},sesja=ania)=>s.ok('czeslaw',{tekst,miejsce:'ogolne',...q},sesja)}
}

test('Wiesław opowiada trening jak trener na stadionie: odcinki, tempo, jutro i dzień tygodnia, a słowa trenera podaje osobno',async t=>{
  const {pytaj,s,ania}=await tydzien(t)
  assert.deepEqual(await pytaj('Co mam dziś w planie?'),{tresc:'Dziś w planie: Rytmy 8,5 km. Najpierw 3 km rozgrzewki, potem 10 × 200 m po 3:35 do 3:45/km (między nimi 200 m truchtu), na koniec 1,7 km schłodzenia. Jutro: Spokojny bieg 7 km.',
    zrodlo:'lokalna',notatka:{od:'trener',tekst:'Szybko, ale luźno. Barki w dół.'}})
  for(const p of ['Jaki mam trening?','W jakim tempie mam biec?'])assert.match((await pytaj(p)).tresc,/10 × 200 m po 3:35 do 3:45\/km/,p)
  assert.equal((await pytaj('A jutro?')).tresc,'Jutro w planie: Spokojny bieg 7 km.')
  assert.equal((await pytaj('Co mam w niedzielę?')).tresc,'W niedzielę w planie: Długi bieg 18 km. Tempo: 5:20 do 5:35/km.')
  assert.equal((await pytaj('Co mam w piątek?')).tresc,'W piątek nie masz treningu w planie.')
  assert.equal((await pytaj('A w przyszły wtorek?')).tresc,'We wtorek 2026-12-29 nie masz treningu w planie.')
  // Zwykłe pytania o studio, start i dystans wirtualny mają odpowiedź, a nie „tego nie wiem”.
  assert.equal((await pytaj('Kiedy mam zajęcia w studiu?')).tresc,'W tym tygodniu nie masz już zapisów ani rezerwacji w studiu. Grafik i wolne stanowiska są w Moim studiu.')
  assert.ok((await pytaj('Chcę pobiec nad Jeziorem Świetlik')).world?.metry>0,'propozycja dla World')
  const ciezko=await pytaj('Czy to nie za ciężki trening?')
  assert.match(ciezko.tresc,/Dziś w planie: Rytmy 8,5 km\./)
  assert.ok(ciezko.czesci.some(c=>c.rodzaj==='rekomendacja'))
  // Słowa trenera nie zostają w pamięci rozmowy, choć sama odpowiedź tak.
  const h=JSON.stringify((await s.ok('czeslawHistoria',{},ania)).wpisy)
  assert.match(h,/Rytmy 8,5 km/)
  assert.doesNotMatch(h,/Barki/)
})

test('Wiesław zna też następny tydzień: jutro w niedzielę, poniedziałek w piątek, cały plan i weekend',async t=>{
  const {x,s,piotr,pytaj}=await tydzien(t)
  let wersja=3
  for(const q of [{data:'2026-12-28',typ:'Spokojny bieg',metry:8000,opis:'Luźno.'},{data:'2026-12-30',typ:'Interwały',metry:9000}])await s.ok('zlecBieg',{cel:'ania',id:null,wersja:wersja++,...q},piotr)
  // Dzień tygodnia to najbliższy taki dzień. O tym, co było, Wiesław mówi dopiero, gdy ktoś pyta o przeszłość.
  assert.deepEqual(await pytaj('Co mam w poniedziałek?'),{tresc:'W poniedziałek 2026-12-28 w planie: Spokojny bieg 8 km.',zrodlo:'lokalna',notatka:{od:'trener',tekst:'Luźno.'}})
  assert.equal((await pytaj('Co miałam w poniedziałek?')).tresc,'W poniedziałek nie masz treningu w planie.')
  assert.equal((await pytaj('Co mam w środę?')).tresc.split('.')[0],'W środę w planie: Rytmy 8,5 km')
  assert.equal((await pytaj('A w następną środę?')).tresc,'W środę 2026-12-30 w planie: Interwały 9 km.')
  assert.equal((await pytaj('Jaki mam plan na przyszły tydzień?')).tresc,'Plan od 2026-12-28 do 2027-01-03:\nponiedziałek: Spokojny bieg 8 km\nśroda: Interwały 9 km\nRazem 17 km.')
  assert.equal((await pytaj('Co mam w tym tygodniu?')).tresc,'Do 2026-12-27 w planie:\nśroda: Rytmy 8,5 km\nczwartek: Spokojny bieg 7 km\nniedziela: Długi bieg 18 km\nRazem 33,5 km.')
  assert.equal((await pytaj('Co mam w weekend?')).tresc,'W weekend w planie:\nniedziela: Długi bieg 18 km\nRazem 18 km.')
  assert.equal((await pytaj('A w następny weekend?')).tresc,'W weekend nie masz już nic w planie.')
  // Pytanie o to, co już zrobione, nadal liczy kilometry z dziennika.
  assert.match((await pytaj('Ile treningów zrobiłam w tym tygodniu?')).tresc,/^W tygodniu od 2026-12-21 nie masz jeszcze biegu/)
  // „Jak mi idzie?” to coś więcej niż licznik: co jest, co przed nią i na ile to wyjdzie wobec celu.
  assert.match((await pytaj('Jak mi idzie w tym tygodniu?')).tresc,/^W tym tygodniu nie ma jeszcze biegu w dzienniku\. Cel: 30 km\. Przed Tobą: dziś Rytmy 8,5 km, jutro Spokojny bieg 7 km, 2026-12-27 Długi bieg 18 km\. Razem wyjdzie 33,5 km, czyli cel zrobiony\.$/)
  // Niedziela: „jutro” leży już w następnym tygodniu.
  x.czas(utc('2026-12-27T09:00:00Z'))
  const ania=await x.wejdz('ania')
  assert.match((await pytaj('Co mam dziś w planie?',{},ania)).tresc,/^Dziś w planie: Długi bieg 18 km\..* Jutro: Spokojny bieg 8 km\.$/)
  assert.equal((await pytaj('A jutro?',{},ania)).tresc,'Jutro w planie: Spokojny bieg 8 km.')
})

test('trener pyta o jednego zawodnika tak zwyczajnie jak o siebie i dostaje prostą odpowiedź w trzeciej osobie',async t=>{
  const {s,ania,piotr}=await tydzien(t),z=async tekst=>s.ok('czeslaw',{tekst,miejsce:'zawodnik',cel:'ania'},piotr)
  await s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:10000,czas:2620,wersja:0,potwierdzam:true},ania)
  for(const [p,odp] of [['Co ma dziś w planie?',/^Dziś w planie: Rytmy 8,5 km\..* Jutro: Spokojny bieg 7 km\.$/],['Co ma jutro?',/^Jutro w planie: Spokojny bieg 7 km\.$/],['Co ma w piątek?',/^W piątek nie ma treningu w planie\.$/],
    ['Co ma w tym tygodniu?',/^Do 2026-12-27 w planie:\nśroda: Rytmy 8,5 km\n/],['Kiedy ma długi bieg?',/^W niedzielę 2026-12-27: Długi bieg 18 km\./],['Kiedy ma rytmy?',/^Dziś: Rytmy 8,5 km\./],['Kiedy ma start?',/^Zawodnik nie ma zapisanego startu przed sobą\.$/],
    ['Jakie ma rekordy?',/^Rekordy zawodnika: 10 km 43:40\.$/],['Jak poszło wczoraj?',/^Bieg z 2026-12-22: 10 km, 43:40, 4:22\/km\. Nie ma go w planie\.$/],['Ile przebiegła w tym tygodniu?',/^W tygodniu od 2026-12-21 zawodnik ma 1 bieg, razem 10 km\.$/]]){
    const w=await z(p)
    assert.match(w.tresc,odp,p)
    assert.doesNotMatch(w.tresc,/\b(masz|Masz|Twoje|Twój|Ci)\b/,p)
    assert.deepEqual([w.zrodlo,w.notatka],['lokalna',undefined],p)
  }
  // Pytanie ogólne nadal dostaje kartę, a podziękowanie nie jest pytaniem o zawodnika.
  assert.match((await z('Co u niej?')).tresc,/Kilometry w ostatnich tygodniach/)
  assert.doesNotMatch((await z('Dziękuję')).tresc,/Kilometry|planie/)
  assert.deepEqual((await s.ok('czeslawHistoria',{},piotr)).wpisy,[],'rozmowa o jednej osobie nie zostaje nigdzie')
})

test('właściciel i recepcja pytają o grafik: dzień z datami, wolne miejsca i najbliższe zajęcia, bez wzorów cyklu i bez minionych terminów',()=>{
  const zajecia=(data,nazwa,ile,o={})=>({nazwa,godzina:'18:30',miejsce:'a',limit:6,lista:Array(ile).fill('KLIENT-X'),...(data?{data,dzis:'2026-12-25'}:{}),...o})
  const grafik=ODCZYTY.grafik.wynik({zajecia:[zajecia(null,'Siła dla biegaczy',0),zajecia('2026-12-23','Siła dla biegaczy',5,{archiwalny:true}),zajecia('2026-12-30','Siła dla biegaczy',6),zajecia('2026-12-25','Wspólna trasa',2),zajecia('2026-12-28','Interwały',1)]})
  assert.doesNotMatch(JSON.stringify(grafik),/KLIENT-X/)
  const z=t=>odpowiedzLokalna('recepcjonista',t,{grafik})?.tresc
  assert.equal(z('Jakie są dziś zajęcia?'),'Dziś w grafiku:\n18:30 Wspólna trasa, zapisanych 2 z 6')
  assert.equal(z('Ile jest wolnych miejsc na zajęciach?'),'Dziś w grafiku:\n18:30 Wspólna trasa, wolnych miejsc 4 z 6')
  assert.equal(z('Co mamy w poniedziałek?'),'W poniedziałek 2026-12-28 w grafiku:\n18:30 Interwały, zapisanych 1 z 6')
  assert.equal(z('Zajęcia jutro?'),'Jutro nie ma zajęć w grafiku. Najbliższe: 2026-12-28, 18:30 Interwały, zapisanych 1 z 6.')
  assert.equal(z('Kiedy jest siła dla biegaczy?'),'Najbliższe takie zajęcia: 2026-12-30, 18:30 Siła dla biegaczy, komplet.')
  assert.equal(z('Co mamy 30 grudnia?'),'2026-12-30 w grafiku:\n18:30 Siła dla biegaczy, komplet')
  for(const t of ['Kto dziś pracuje?','Komu kończy się karnet?','Ile mamy klientów?'])assert.equal(z(t),undefined,t)
})

test('reguły rozmowy czyta też World w przeglądarce, więc ten plik nie sięga po inne moduły',()=>{
  assert.doesNotMatch(readFileSync(new URL('czeslaw/lokalne.mjs',import.meta.url),'utf8'),/^\s*import\b|\bimport\(/m)
})

test('zmiana w następnym tygodniu: Wiesław nie mówi, że dzień jest wolny, dopóki tego nie sprawdzi',async t=>{
  const {s,piotr,pytaj}=await tydzien(t),fakty=w=>w.czesci.filter(c=>c.rodzaj==='fakt').map(c=>c.tekst).slice(1)
  await s.ok('zlecBieg',{cel:'ania',id:null,wersja:3,data:'2026-12-28',typ:'Interwały',metry:9000},piotr)
  const dodaj=await pytaj('Dodaj spokojny bieg 5 km w poniedziałek')
  assert.deepEqual(fakty(dodaj),['W dniu 2026-12-28 masz już w planie: Interwały 9 km.','Plan następnego tygodnia urośnie z 9 km do 14 km.'])
  assert.deepEqual(fakty(await pytaj('Przesuń jutrzejszy trening na poniedziałek')),['W dniu 2026-12-28 masz już w planie: Interwały 9 km.'])
  assert.deepEqual(fakty(await pytaj('Przesuń poniedziałkowy trening na wtorek')),['Dzień 2026-12-29 jest w planie wolny.'])
  // Długi bieg w niedzielę i interwały w poniedziałek to dwa mocne dni z rzędu, choć leżą w dwóch tygodniach.
  assert.match((await pytaj('Dodaj rytmy 6 km w niedzielę')).tresc,/Dzień obok jest mocna jednostka: Interwały \(2026-12-28\)/)
  // O dniu za dwa tygodnie Wiesław nie wie i mówi to wprost. To samo słyszy trener o swoim zawodniku.
  const dalej=await pytaj('Dodaj spokojny bieg 5 km 2027-01-12')
  assert.deepEqual([fakty(dalej),/Dzień 2027-01-12 jest poza tygodniem, który widzę/.test(dalej.tresc)],[[],true])
  const trener=await s.ok('czeslaw',{tekst:'Zleć spokojny bieg 5 km w poniedziałek',miejsce:'zawodnik',cel:'ania'},piotr)
  assert.deepEqual(fakty(trener),['W dniu 2026-12-28 zawodnik ma już w planie: Interwały 9 km.','Plan następnego tygodnia urośnie z 9 km do 14 km.'])
})

test('zwykłe pytania biegacza: kiedy taki trening, kiedy wolne, co w podanym dniu, ile w miesiącu i czy dam radę',async t=>{
  const {x,s,ania,pytaj}=await tydzien(t),tresc=async(p,...r)=>(await pytaj(p,...r)).tresc
  assert.equal(await tresc('Kiedy mam długi bieg?'),'W niedzielę 2026-12-27: Długi bieg 18 km. Tempo: 5:20 do 5:35/km.')
  assert.equal(await tresc('Kiedy następne interwały?'),'Do 2027-01-03 nie widzę w planie: Interwały.')
  assert.equal(await tresc('Kiedy mam wolne?'),'Najbliższy dzień bez treningu: piątek, 2026-12-25.')
  assert.equal(await tresc('Kiedy mam następny trening?'),'Dziś: Rytmy 8,5 km. Najpierw 3 km rozgrzewki, potem 10 × 200 m po 3:35 do 3:45/km (między nimi 200 m truchtu), na koniec 1,7 km schłodzenia.')
  assert.equal(await tresc('Co mam 27 grudnia?'),'2026-12-27 w planie: Długi bieg 18 km. Tempo: 5:20 do 5:35/km.')
  assert.equal(await tresc('A 15 stycznia?'),'Widzę plan od 2026-12-21 do 2027-01-03. O 2027-01-15 powie Ci kalendarz w Planie i wykonaniu.')
  const zespol=await pytaj('Kto dziś trenuje?')
  assert.deepEqual([zespol.tresc,zespol.zrodlo],['Widzę tu tylko Twoje treningi. O zespole rozmawiam z trenerem.','brak'])
  // Miesiąc to miesiąc, a poprzedni tydzień to poprzedni tydzień. Oba pytania dostawały wcześniej kilometry bieżącego tygodnia.
  for(const [wersja,dzien,metry] of [[0,'2026-12-05',9000],[1,'2026-12-16',7000]])await s.ok('zapiszReczny',{utc:utc(dzien+'T07:00:00Z'),metry,czas:metry/1000*300,wersja,potwierdzam:true},ania)
  assert.match(await tresc('Ile przebiegłam w tym miesiącu?'),/^Od 2026-12-01 do dziś: 2 biegi, 16 km\./)
  assert.equal(await tresc('Ile przebiegłam w zeszłym tygodniu?'),'Zeszły tydzień, od 14 do 20 grudnia: 7 km, 1 bieg.')
  assert.equal(await tresc('Kiedy był ostatni długi bieg?'),'W ostatnich 2 wpisach dziennika nie widzę długiego biegu.')
  const w=(await s.ok('treningi',{},ania)).wpisy.find(w=>w.dzien==='2026-12-05')
  await s.ok('rodzajBiegu',{dostawca:w.dostawca,id:w.id,rodzaj:'Długi',wersja:w.rewizja},ania)
  assert.match(await tresc('Kiedy był ostatni długi bieg?'),/^Ostatnio 2026-12-05: długi bieg, 9 km, 45:00/)
  // Czy dam radę: odpowiedź dotyczy dystansu i czasu z pytania, a nie dzisiejszego planu.
  await s.ok('zapiszRekord',{dystans:'5 km',czas:1185,dzien:'2026-11-22',wersja:0},ania)
  const h=async p=>(await pytaj(p)).czesci.filter(c=>c.rodzaj==='hipoteza').map(c=>c.tekst)
  for(const [p,odp] of [['Dam radę pobiec dychę w 36 minut?',/^36:00 to o 5:11 szybciej niż najlepszy koniec prognozy/],['Czy pobiegnę 10 km w 41:30?',/^41:30 mieści się w prognozie/],['Złamię 45 minut na dychę?',/^45:00 jest wolniej niż cała prognoza/],
    ['Czy przebiegnę 5 km poniżej 19 minut?',/^19:00 to o 0:45 szybciej niż ten wynik/]])assert.match((await h(p)).at(-1),odp,p)
  assert.match(await tresc('Czy przebiegnę maraton poniżej 3:30?'),/Nie masz zapisanego startu na tym dystansie.*One nie ma prognozy na ten dystans/)
  assert.match(await tresc('Dam radę dziś pobiec?'),/Dziś w planie: Rytmy 8,5 km/)
  assert.match(await tresc('Ile przebiegłam w grudniu?'),/^Od 2026-12-01 do dziś: 2 biegi, 16 km\./)
  assert.equal(await tresc('Ile przebiegłam w maju?'),'W maju 2026 nie masz biegów w dzienniku.')
  assert.equal(await tresc('Ile przebiegłam we wrześniu?'),'We wrześniu 2026 nie masz biegów w dzienniku.')
  // Pytanie o dzień dostaje dzień, a pytanie o rzecz spoza planu nie dostaje opisu dzisiejszego treningu.
  assert.equal(await tresc('Ile kilometrów jutro?'),'Jutro w planie: Spokojny bieg 7 km.')
  assert.match(await tresc('Ile przebiegłam wczoraj?'),/^Wczoraj nie masz wpisu w dzienniku\. Ostatni jest z 2026-12-16/)
  assert.equal(await tresc('Kiedy biegnę maraton?'),'Nie masz przed sobą zapisanego startu na tym dystansie.')
  for(const [p,odp] of [['Co to jest TSB?',/^TSB, czyli świeżość/],['Co to jest Miasto Dobra?',/^Miasto Dobra to wspólna ulica/],['Co to jest Arena?',/^Arena to wspólny bieg na 800 m/],['Co to jest Zygzak?',/^Tego nie wiem/],
    ['Napisz do trenera',/„Wiadomości”/],['Wesołych Świąt!',/^Wesołych Świąt!/],['Szczęśliwego Nowego Roku!',/^Szczęśliwego Nowego Roku!/]]){
    const w=await pytaj(p)
    assert.match(w.tresc,odp,p)
    assert.equal(w.zrodlo,'brak',p+': to nie są dane osoby')
  }
  assert.match(await tresc('Usuń dzisiejszy trening'),/^Fakty: To trening od trenera: .*Zmienić go może tylko trener\./)
  // Trener pyta o zespół. O czym Wiesław nie wie, o tym mówi, zamiast odpowiadać na inne pytanie.
  x.czas(utc('2026-12-24T09:00:00Z'))
  const tr=await x.wejdz('piotr','trener'),z=p=>tresc(p,{miejsce:'panel'},tr)
  assert.equal(await z('Kto dziś trenuje?'),'Dziś trenuje 1 osoba: Konto ania (Spokojny bieg).')
  assert.match(await z('Kto jutro trenuje?'),/^Dla całego zespołu widzę wczoraj i dziś\./)
  assert.equal(await z('Jak wczoraj poszło?'),'Wczoraj z planu wykonane 0 z 1. Bez rozliczenia: Konto ania (Rytmy).')
  assert.equal(await z('Ilu mam zawodników?'),'Masz w zespole 2 osoby.')
  assert.equal(await z('Kto dziś odpoczywa?'),'Bez treningu w planie na dziś: Konto ela.')
  assert.match(await z('Co słychać w zespole?'),/^Uwagi wymaga 1 osoba: Konto ela/)
  assert.match(await z('Kto jest zmęczony?'),/^One nie zgłasza dziś u nikogo zmęczenia/)
  assert.match(await z('Kto jest najlepszy?'),/^Tego nie ma w danych/,'panel trenera podpowiada tylko przy pytaniach ogólnych')
  assert.equal(await z('Kto nie ma planu?'),'Bez planu na najbliższy tydzień: Konto ela.')
  assert.match(await z('Kto przyjdzie dziś na zajęcia?'),/^Grafiku zajęć stąd nie widzę\./)
})

test('słowa trenera widzi tylko okno w One: lustro, World i Wiesław Next dostają odpowiedź bez nich',async t=>{
  const {pytaj}=await tydzien(t)
  assert.equal((await pytaj('Co mam dziś w planie?')).notatka.od,'trener')
  for(const powierzchnia of ['next','world','lustro','robot']){
    const w=await pytaj('Co mam dziś w planie?',{powierzchnia})
    assert.match(w.tresc,/Rytmy 8,5 km/,powierzchnia)
    assert.doesNotMatch(JSON.stringify(w),/Barki|notatka/,powierzchnia)
  }
})

test('ból i nagłe objawy: Wiesław nie ocenia, odsyła do ludzi, niczego nie zapisuje i nie przygotowuje zmian w planie',async t=>{
  const {pytaj,s,ania,piotr}=await tydzien(t)
  for(const tekst of ['Boli mnie kolano, co robić?','Mam kontuzję, przesuń dzisiejszy trening na sobotę','Czy z bólem łydki mogę dziś biec?']){
    const w=await pytaj(tekst)
    assert.deepEqual([w.zrodlo,w.zdrowie,w.propozycja],['brak',true,undefined],tekst)
    assert.match(w.tresc,/[Pp]rzerwij.*lekarzowi lub fizjoterapeucie.*112.*Nie oceniam bólu/s,tekst)
  }
  for(const tekst of ['Mam ból w klatce piersiowej','Czuję duszność po biegu','Prawie zemdlałam na treningu','Nie mogę złapać oddechu']){
    const w=await pytaj(tekst)
    assert.match(w.czesci[0].tekst,/Przerwij trening i zadzwoń pod 112/,tekst)
    assert.doesNotMatch(w.tresc,/Rytmy|w planie/,tekst)
  }
  assert.match((await pytaj('Zawodnika boli kolano',{},piotr)).tresc,/skieruj ją do lekarza/)
  assert.deepEqual((await s.ok('czeslawHistoria',{},ania)).wpisy,[],'rozmowa o bólu nie zostaje w pamięci')
  assert.deepEqual((await s.ok('czeslawPropozycje',{},ania)).propozycje,[])
  // Słowa podobne do bólu nie uruchamiają ostrzeżenia. Sprawę po objawach z numerem 112 najpierw zamyka człowiek.
  await wyjasnijWszystko(s,ania)
  for(const tekst of ['Jaki jest mój rekord na Bolt Run?','Ile kilometrów w tym tygodniu?'])assert.notEqual((await pytaj(tekst)).zdrowie,true,tekst)
})

test('zwykła rozmowa: powitanie, podziękowanie, kim jesteś i po co ten trening; o niewiadomej Wiesław nadal mówi „nie wiem”',async t=>{
  const {pytaj,piotr}=await tydzien(t)
  for(const tekst of ['Cześć!','Dzień dobry, Wiesławie','Kim jesteś?','Dziękuję','Opowiedz dowcip'])assert.doesNotMatch((await pytaj(tekst)).tresc,/nie wiem/i,tekst)
  // Powitanie z pytaniem o trening to pytanie o trening.
  assert.match((await pytaj('Cześć, co mam dziś?')).tresc,/^Dziś w planie: Rytmy/)
  const poCo=await pytaj('Po co mi ten trening?')
  assert.match(poCo.tresc,/^Rytmy to krótkie, szybkie odcinki/)
  assert.equal(poCo.zrodlo,'brak','ogólna zasada nie udaje odpowiedzi z danych')
  assert.match((await pytaj('Co to są interwały?')).tresc,/^Interwały to mocne odcinki/)
  assert.match((await pytaj('Jaki kolor skarpet wybrać?')).tresc,/^Tego nie wiem/)
  assert.match((await pytaj('Cześć Wiesławie, jaką muzykę puścić gościom na urodzinach mamy?')).tresc,/^Tego nie wiem/,'powitanie nie zasłania pytania')
  // Trener pyta o osobę po imieniu i dostaje odpowiedź o niej, z jej danych.
  const oAni=await pytaj('Co u Ania?',{},piotr)
  assert.equal(oAni.osoba,'Konto ania')
  assert.match(oAni.tresc,/Plan w tym miesiącu/)
})
