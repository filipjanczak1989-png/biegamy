// Przebiegi z wynikiem policzonym na kartce, a nie przez silnik. Punkt porusza się po południku, więc droga to po prostu prędkość razy czas.
// Każdy wektor: zdarzenia i lista warunków. Warunek to nazwa, wartość oczekiwana i dopuszczalna różnica z uzasadnieniem.
const SESJA='00000000-0000-4000-8000-000000000001',R=6371008.8,NA_METR=180/Math.PI/R,UTC0=1798617600000
export function przebieg(plan=null){
  const l=[{v:1,sesja:SESJA,nr:1,t:0,typ:'start',utc:UTC0,wlasciciel:'konto-probne',uruchomienie:'u1',rodzaj:'Spokojny bieg',plan,aplikacja:'wektory'}]
  let t=0,m=0
  const dodaj=(typ,x={})=>{l.push({v:1,sesja:SESJA,nr:l.length+1,t,typ,...x});return p}
  const punkt=(m,x={})=>({lat:+(52+m*NA_METR).toFixed(9),lon:17,dokl:5,...x})
  const p={
    zdarzenia:l,
    // Co sekundę: takt i odczyt GPS.
    ruch(sekund,predkosc,{gps=true,szum=null,dokl=5}={}){for(let i=1;i<=sekund;i++){t+=1000;m+=predkosc;dodaj('takt');if(gps)dodaj('polozenie',punkt(m+(szum?szum(i):0),{dokl}))}return p},
    skok(o){return dodaj('polozenie',punkt(m+o))},
    pauza(){return dodaj('pauza')},wznow(){return dodaj('wznow')},okrazenie(){return dodaj('okrazenie')},
    przerwa(sekund,predkosc=0,powod='proces'){const od=t;t+=sekund*1000;m+=sekund*predkosc;return dodaj('przerwa',{od,do:t,powod,zegar:powod==='restart'?'utc':'monotoniczny'})},
    zakoncz(){dodaj('zakoncz',{utc:UTC0+t});return p},wycofaj(){dodaj('wycofaj',{utc:UTC0+t});return p}
  }
  return p
}
// Ostatni krok krótszy niż próg przesunięcia nie jest jeszcze policzony, a pierwszy odczyt GPS przychodzi po pierwszej sekundzie: razem do 10 m.
const OGON=10
const w=(nazwa,p,warunki)=>({nazwa,zdarzenia:p.zdarzenia,warunki})
const odcinki=(...odcinki)=>({id:'plan-1',wersja:3,odcinki})
export const WEKTORY=[
  w('N01 spacer 1000 s po 1,5 m/s',przebieg().ruch(1000,1.5).zakoncz(),[['metryZmierzone',1500,OGON],['metrySzacowane',0,0],['czasAktywnyMs',1000000,0],['czasRuchuMs','null-albo-liczba>0'],['stan','zakonczona']]),
  w('N02 godzina po 3 m/s: 10 800 m i dziesięć kilometrów',przebieg().ruch(3600,3).zakoncz(),[['metryZmierzone',10800,OGON],['tempoSrednie',333.3,1],['kilometry.length',10,0],['komunikat:kilometr',10,0],['kilometry.0.czasAktywnyMs',333333,3000]]),
  w('N03 60 s bez GPS w biegu: dystans szacowany osobno, dwa komunikaty',przebieg().ruch(600,3).ruch(60,3,{gps:false}).ruch(600,3).zakoncz(),[['metryRazem',3780,OGON],['metrySzacowane',183,6],['czasAktywnyMs',1260000,0],['komunikat:brak-sygnalu',1,0],['komunikat:sygnal-wrocil',1,0]]),
  w('N04 dziesięć minut stania z drżącym GPS nie nabija dystansu',przebieg().ruch(600,0,{szum:i=>2*Math.sin(i*1.7)+Math.sin(i*.31),dokl:8}).zakoncz(),[['metryZmierzone',0,30],['tempoChwilowe','brak-albo-ponad:1200']]),
  w('N05 skok GPS o 500 m jest pominięty',przebieg().ruch(300,3).skok(500).ruch(300,3).zakoncz(),[['metryRazem',1800,OGON]]),
  w('N06 marsz w czasie pauzy się nie liczy',przebieg().ruch(300,3).pauza().ruch(120,1.5).wznow().ruch(300,3).zakoncz(),[['metryRazem',1800,OGON],['czasAktywnyMs',600000,0],['czasCalkowityMs',720000,0],['komunikat:pauza',1,0],['komunikat:wznowienie',1,0]]),
  w('N07 zabity proces na 40 s: przerwa jawna, poza tempem',przebieg().ruch(300,3).przerwa(40,3).ruch(300,3).zakoncz(),[['metryRazem',1800,OGON],['czasAktywnyMs',600000,0],['czasCalkowityMs',640000,0],['przerwy.length',1,0],['przerwy.0.ms',40000,0],['tempoSrednie',333.3,3]]),
  w('N08 restart telefonu: przerwa z czasu ściennego',przebieg().ruch(60,3).przerwa(300,0,'restart').ruch(60,3).zakoncz(),[['czasAktywnyMs',120000,0],['przerwy.0.zegar','utc'],['metryRazem',360,OGON]]),
  w('N09 dwie minuty za szybko: najwyżej dwa ostrzeżenia',przebieg(odcinki({rodzaj:'bieg',sekundy:120,tempo:[330,360]})).ruch(120,4).zakoncz(),[['komunikat:za-szybko','1..2'],['komunikat:za-wolno',0,0]]),
  w('N10 za wolno, a potem w tempie',przebieg(odcinki({rodzaj:'bieg',metry:2000,tempo:[300,330]})).ruch(120,2).ruch(120,3.2).zakoncz(),[['komunikat:za-wolno','1..2'],['komunikat:w-tempie',1,0],['komunikat:za-szybko',0,0]]),
  w('N11 interwały 2 × (60 s i 30 s), plan się kończy, trening nie',przebieg(odcinki({rodzaj:'praca',sekundy:60},{rodzaj:'przerwa',sekundy:30},{rodzaj:'praca',sekundy:60},{rodzaj:'przerwa',sekundy:30})).ruch(200,3).zakoncz(),[['komunikat:odcinek',3,0],['komunikat:koniec-planu',1,0],['komunikat:koniec-odcinka-za',4,0],['odcinki.length',4,0],['odcinki.0.czasAktywnyMs',60000,0],['odcinki.1.czasAktywnyMs',30000,0],['metryRazem',600,OGON],['czasAktywnyMs',200000,0]]),
  w('N12 odcinki na metry: 400 m po 4 m/s trwa 100 s',przebieg(odcinki({rodzaj:'praca',metry:400},{rodzaj:'przerwa',metry:200})).ruch(200,4).zakoncz(),[['odcinki.0.czasAktywnyMs',100000,3000],['odcinki.0.metry',400,0],['odcinki.1.czasAktywnyMs',50000,2000],['odcinki.length',2,0]]),
  w('N13 odczyty o dokładności 60 m nie są pomiarem',przebieg().ruch(120,3,{dokl:60}).zakoncz(),[['metryRazem',0,0],['komunikat:brak-sygnalu',1,0],['sygnal','slaby'],['tempoSrednie',null]]),
  w('N14 okrążenie z ręki',przebieg().ruch(100,3).okrazenie().ruch(100,3).zakoncz(),[['okrazenia.length',1,0],['okrazenia.0.czasAktywnyMs',100000,0],['okrazenia.0.metry',300,OGON]]),
  w('N15 trwa, bez końca: stan do pokazania',przebieg().ruch(100,3),[['stan','trwa'],['tempoChwilowe',333.3,8]]),
  w('N16 wycofany trening nie ma liczb',przebieg().ruch(100,3).zakoncz().wycofaj(),[['stan','wycofana'],['metryRazem',null],['kilometry.length',0,0]])
]
