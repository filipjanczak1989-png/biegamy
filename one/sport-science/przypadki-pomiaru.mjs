// Końcowe przypadki kontraktowe drogi pomiaru: dla Klaudiusza I (bramka) i Astry III (telefon i zegarek). Same dane, bez wzorów.
// Pomiar: [droga, start z przesunięciem strefy, metry, sekundy, {strefa, ruch, id, odp}]. odp to odpowiedź osoby, gdy One zapyta: osobny | duplikat | nowy.
// Oczekiwane: pytan, wpisow, metry i ewentualnie dni, czas, ruch. bez03: wynik na silniku bez łatki 03; tylko tam, gdzie łatka coś zmienia.
// Drogi: telefon, zegarek (Intervals), fit i gpx (plik), reczny, dawne (przejście z BiegaMy.run).
const W='Europe/Warsaw',para=(a,b,m=10000,s=3300,dm=60,ds=10)=>[['zegarek',a,m,s],['telefon',b,m+dm,s+ds,{odp:'duplikat'}]]
export const PRZYPADKI=Object.freeze([
  // Jeden wysiłek z dwóch dróg
  {id:'P01',opis:'zegarek i telefon ruszyły razem',grupa:'jeden wysiłek',kroki:para('2026-07-01T17:00+02:00','2026-07-01T17:00:20+02:00'),oczekiwane:{pytan:1,wpisow:1,metry:10000}},
  {id:'P02',opis:'osoba bierze nowy pomiar: wpis zostaje, dystans się zmienia',grupa:'jeden wysiłek',kroki:[['telefon','2026-07-01T17:00+02:00',10060,3310],['zegarek','2026-07-01T17:00:20+02:00',10000,3300,{odp:'nowy'}]],oczekiwane:{pytan:1,wpisow:1,metry:10000}},
  {id:'P03',opis:'zegarek i plik FIT z tego samego biegu',grupa:'jeden wysiłek',kroki:[['zegarek','2026-07-01T17:00+02:00',12000,3398],['fit','2026-07-01T17:00+02:00',12000,3398,{odp:'duplikat'}]],oczekiwane:{pytan:1,wpisow:1,metry:12000}},
  {id:'P04',opis:'wpis z ręki pół godziny obok zapisu zegarka',grupa:'jeden wysiłek',kroki:[['zegarek','2026-07-01T17:00+02:00',10000,3300],['reczny','2026-07-01T18:10+02:00',10000,3300,{odp:'duplikat'}]],oczekiwane:{pytan:1,wpisow:1,metry:10000}},
  {id:'P05',opis:'wpis z BiegaMy.run znany tylko z daty',grupa:'jeden wysiłek',kroki:[['dawne','2026-07-01T12:00+02:00',10000,3300],['zegarek','2026-07-01T19:00+02:00',10040,3310,{odp:'duplikat'}]],oczekiwane:{pytan:1,wpisow:1,metry:10000}},
  {id:'P06',opis:'dwa prawdziwe biegi, rano i wieczorem, ten sam dystans',grupa:'dwa treningi',kroki:[['zegarek','2026-07-01T07:00+02:00',8000,2600],['zegarek','2026-07-01T18:00+02:00',8000,2600]],oczekiwane:{pytan:0,wpisow:2,metry:16000}},
  {id:'P07',opis:'telefon nagrał dwa równe biegi, dokładnie dwie godziny po sobie',grupa:'dwa treningi',kroki:[['telefon','2026-07-01T07:00+02:00',5000,1500],['telefon','2026-07-01T09:00+02:00',5000,1500]],oczekiwane:{pytan:0,wpisow:2,metry:10000}},
  // Zegar i strefy
  {id:'Z01',opis:'drugi zapis dokładnie godzinę później: zegar bez zmiany czasu',grupa:'zegar',kroki:para('2026-10-25T09:00+01:00','2026-10-25T10:00:30+01:00'),oczekiwane:{pytan:1,wpisow:1,metry:10000},bez03:{pytan:0,wpisow:2,metry:20060}},
  {id:'Z02',opis:'ta sama para, ale osoba odpowiada: to był drugi trening',grupa:'zegar',kroki:[['zegarek','2026-10-25T09:00+01:00',10000,3300],['telefon','2026-10-25T10:00:30+01:00',10060,3310,{odp:'osobny'}]],oczekiwane:{pytan:1,wpisow:2,metry:20060},bez03:{pytan:0,wpisow:2,metry:20060}},
  {id:'Z03',opis:'podwójna godzina 02:10 w nocy zmiany czasu (XXXIX-01)',grupa:'zegar',kroki:para('2026-10-25T02:10+02:00','2026-10-25T02:10+01:00',12000,3398,0,0),oczekiwane:{pytan:1,wpisow:1,metry:12000},bez03:{pytan:0,wpisow:2,metry:24000}},
  {id:'Z04',opis:'bieg przez wiosenną zmianę czasu: trwa tyle, ile trwał',grupa:'zegar',kroki:[['zegarek','2026-03-29T01:30+01:00',12000,4200]],oczekiwane:{pytan:0,wpisow:1,metry:12000,czas:4200,dni:['2026-03-29']}},
  {id:'Z05',opis:'przesunięcie o 1 godzinę i 2 minuty jeszcze pyta',grupa:'zegar',kroki:para('2026-07-01T07:00+02:00','2026-07-01T08:02+02:00'),oczekiwane:{pytan:1,wpisow:1,metry:10000},bez03:{pytan:0,wpisow:2,metry:20060}},
  {id:'Z06',opis:'przesunięcie o 1 godzinę i 2 minuty 1 sekundę już nie',grupa:'zegar',kroki:para('2026-07-01T07:00+02:00','2026-07-01T08:02:01+02:00'),oczekiwane:{pytan:0,wpisow:2,metry:20060}},
  {id:'Z07',opis:'zegarek w Tokio został przy polskiej godzinie (różnica 7 godzin)',grupa:'zegar',kroki:[['telefon','2026-07-01T07:00+09:00',10000,3300,{strefa:'Asia/Tokyo'}],['zegarek','2026-07-01T07:00:20+02:00',10040,3310,{odp:'duplikat'}]],oczekiwane:{pytan:0,wpisow:2,metry:20040},z04:{pytan:1,wpisow:1,metry:10000}},
  {id:'Z08',opis:'bieg w Nowym Jorku 31 grudnia wieczorem: w dzienniku stary rok',grupa:'zegar',kroki:[['zegarek','2026-12-31T20:00-05:00',10000,3300,{strefa:'America/New_York'}]],oczekiwane:{pytan:0,wpisow:1,metry:10000,dni:['2026-12-31']}},
  // Północ, ultra, wiele dni
  {id:'N01',opis:'start 23:40, meta po północy: liczy się dzień startu',grupa:'północ',kroki:[['zegarek','2026-07-01T23:40+02:00',10000,3300]],oczekiwane:{pytan:0,wpisow:1,metry:10000,dni:['2026-07-01']}},
  {id:'N02',opis:'telefon i zegarek po dwóch stronach północy',grupa:'północ',kroki:para('2026-07-01T23:59:50+02:00','2026-07-02T00:00:10+02:00'),oczekiwane:{pytan:1,wpisow:1,metry:10000,dni:['2026-07-01']}},
  {id:'N03',opis:'ultra 30 godzin: jeden wpis, dzień startu, pełny czas',grupa:'północ',kroki:[['zegarek','2026-07-03T18:00+02:00',160000,108000,{ruch:97000}]],oczekiwane:{pytan:0,wpisow:1,metry:160000,czas:108000,ruch:97000,dni:['2026-07-03']}},
  {id:'N04',opis:'to samo ultra z telefonu, który padł w połowie',grupa:'północ',kroki:[['zegarek','2026-07-03T18:00+02:00',160000,108000,{ruch:97000}],['telefon','2026-07-03T18:01+02:00',70000,43000,{odp:'duplikat'}]],oczekiwane:{pytan:1,wpisow:1,metry:160000}},
  // Czas, pauzy, okrążenia
  {id:'C01',opis:'pauza 10 minut: czas całkowity i czas ruchu osobno',grupa:'czas',kroki:[['zegarek','2026-07-01T17:00+02:00',10000,3900,{ruch:3300}]],oczekiwane:{pytan:0,wpisow:1,metry:10000,czas:3900,ruch:3300}},
  {id:'C02',opis:'brak czasu ruchu to brak pomiaru, a nie zero',grupa:'czas',kroki:[['telefon','2026-07-01T17:00+02:00',10000,3300]],oczekiwane:{pytan:0,wpisow:1,metry:10000,czas:3300,ruch:null}},
  {id:'C03',opis:'plik FIT z przerwą między okrążeniami: czas całkowity ją liczy',grupa:'czas',kroki:[['fit','2026-07-01T17:00+02:00',12000,3398,{zmiana:'przerwa'}]],oczekiwane:{pytan:0,wpisow:1,metry:12000,czas:3998}},
  {id:'C04',opis:'plik FIT z jednym okrążeniem na cały bieg',grupa:'czas',kroki:[['fit','2026-07-01T17:00+02:00',12000,3398,{zmiana:'bez okrążeń'}]],oczekiwane:{pytan:0,wpisow:1,metry:12000,czas:3398}},
  {id:'C05',opis:'nierówne odcinki GPX i sekunda przerwy: suma bez zmian',grupa:'czas',kroki:[['gpx','2026-07-01T17:00+02:00',9999,3001,{odcinki:[[1,3],[3000,9990],[0,0],[0,6]]}]],oczekiwane:{pytan:0,wpisow:1,metry:9999,czas:3001}},
  // Powtórzenia, poprawki, kopia
  {id:'R01',opis:'ten sam zapis zegarka przysłany pięć razy',grupa:'powtórka',kroki:[1,2,3,4,5].map(()=>['zegarek','2026-07-01T17:00+02:00',10000,3300,{id:'g1'}]),oczekiwane:{pytan:0,wpisow:1,metry:10000}},
  {id:'R02',opis:'poprawka człowieka wygrywa z późniejszą zmianą u źródła',grupa:'poprawka',kroki:[['zegarek','2026-07-01T17:00+02:00',10000,3300,{id:'g1'}],['popraw','dystans',9500],['zegarek','2026-07-01T17:00+02:00',10100,3300,{id:'g1'}]],oczekiwane:{pytan:0,wpisow:1,metry:9500}},
  {id:'R03',opis:'ukryty bieg nie wraca przy kolejnej synchronizacji',grupa:'poprawka',kroki:[['zegarek','2026-07-01T17:00+02:00',10000,3300,{id:'g1'}],['popraw','wycofaj'],['zegarek','2026-07-01T17:00+02:00',10000,3300,{id:'g1'}]],oczekiwane:{pytan:0,wpisow:0,metry:0}},
  {id:'R04',opis:'zmiana u źródła bez poprawki człowieka wchodzi jako kolejna wersja',grupa:'poprawka',kroki:[['zegarek','2026-07-01T17:00+02:00',10000,3300,{id:'g1'}],['zegarek','2026-07-01T17:00+02:00',10100,3310,{id:'g1'}]],oczekiwane:{pytan:0,wpisow:1,metry:10100}},
  {id:'K01',opis:'kopia bazy odtworzona, zegarek przysyła wszystko od nowa',grupa:'kopia',kroki:[['zegarek','2026-07-01T17:00+02:00',10000,3300,{id:'g1'}],['kopia'],['zegarek','2026-07-03T17:00+02:00',8000,2600,{id:'g2'}],['odtwórz'],['zegarek','2026-07-01T17:00+02:00',10000,3300,{id:'g1'}],['zegarek','2026-07-03T17:00+02:00',8000,2600,{id:'g2'}]],oczekiwane:{pytan:0,wpisow:2,metry:18000}},
  {id:'K02',opis:'nowy telefon po utracie starego: ten sam bieg pod nowym numerem',grupa:'kopia',kroki:[['telefon','2026-07-01T17:00+02:00',10000,3300,{id:'t1'}],['telefon','2026-07-01T17:00+02:00',10000,3300,{id:'nowy1',odp:'duplikat'}]],oczekiwane:{pytan:1,wpisow:1,metry:10000}},
  {id:'K03',opis:'odpowiedź „osobny” z czasu po kopii ginie razem z kopią, więc One pyta jeszcze raz i niczego nie łączy samo',grupa:'kopia',kroki:[['zegarek','2026-07-01T17:00+02:00',10000,3300,{id:'g1'}],['kopia'],['telefon','2026-07-01T17:30+02:00',10000,3300,{id:'t1',odp:'osobny'}],['odtwórz'],['telefon','2026-07-01T17:30+02:00',10000,3300,{id:'t1',odp:'osobny'}]],oczekiwane:{pytan:2,wpisow:2,metry:20000}},
])
export const STREFA_DOMYSLNA=W
