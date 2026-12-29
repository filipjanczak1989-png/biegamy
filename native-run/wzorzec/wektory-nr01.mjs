// NR-01. Wektory zgodności z wynikiem policzonym ręcznie, w tym samym kształcie co native-run/kontrakt/wektory.mjs (ocenia je ocen() ze sprawdz.mjs).
// Punkt porusza się po prostych odcinkach ze stałą prędkością, więc droga to prędkość razy czas. Pierwszy odczyt przychodzi razem ze startem.
// Uruchomienie dla dowolnego silnika: node native-run/wzorzec/sprawdz-nr01.mjs <polecenie silnika>
const SESJA='00000000-0000-4000-8000-0000000000b1',R=6371008.8,NA_METR=180/Math.PI/R,UTC0=1798617600000,LAT0=52,LON0=17
const punkt=(x,y,dokl=5)=>{const lat=LAT0+y*NA_METR;return {lat:+lat.toFixed(9),lon:+(LON0+x*NA_METR/Math.cos(lat*Math.PI/180)).toFixed(9),dokl}}
export function tor(plan=null){
  const l=[{v:1,sesja:SESJA,nr:1,t:0,typ:'start',utc:UTC0,wlasciciel:'konto-probne',uruchomienie:'u1',rodzaj:'Bieg',plan,aplikacja:'wektory-nr01'}]
  let t=0,x=0,y=0,przes=0
  const dodaj=(typ,p={})=>{l.push({v:1,sesja:SESJA,nr:l.length+1,t,typ,...p});return tor}
  const tor={
    zdarzenia:l,
    // Co `co` sekund odczyt, co sekundę takt. vx na wschód, vy na północ, m/s.
    ruch(sekund,vx,vy,{gps=true,dokl=5,co=1,dryf=null}={}){for(let i=1;i<=sekund;i++){t+=1000;x+=vx;y+=vy;dodaj('takt');if(gps&&i%co===0)dodaj('polozenie',punkt(x+przes,y+(dryf?dryf(i):0),dokl))}return tor},
    odczyt(){return dodaj('polozenie',punkt(x+przes,y))},
    przesun(metry){przes+=metry;return tor},
    // Biegacz biegnie dalej przez ms milisekund, bez zdarzenia.
    krok(ms,vx,vy){t+=ms;x+=vx*ms/1000;y+=vy*ms/1000;return tor},
    pauza(){return dodaj('pauza')},wznow(){return dodaj('wznow')},okrazenie(){return dodaj('okrazenie')},
    zakoncz(){return dodaj('zakoncz',{utc:UTC0+t})}
  }
  return tor.odczyt()
}
const w=(nazwa,p,warunki)=>({nazwa,zdarzenia:p.zdarzenia,warunki})
const plan=(...odcinki)=>({id:'plan-nr01',wersja:1,odcinki})
// Trening wzorcowy: rozgrzewka 2000 m po 2,5 m/s (800 s), 6 × 800 m po 4 m/s (200 s) z 400 m po 2 m/s (200 s), schłodzenie 1000 m po 2,5 m/s (400 s).
// Końce odcinków od startu: 800, 1000, 1200, …, 3000, 3400 s. Biegacz dobiega jeszcze 20 s za koniec planu.
const WZORCOWY=plan({rodzaj:'rozgrzewka',metry:2000},...Array.from({length:6},(_,i)=>[{rodzaj:'praca',metry:800,tempo:[244,256]},...(i<5?[{rodzaj:'przerwa',metry:400}]:[])]).flat(),{rodzaj:'schlodzenie',metry:1000})
const wzorcowy=()=>{const p=tor(WZORCOWY).ruch(800,0,2.5);for(let i=0;i<6;i++){p.ruch(200,0,4);if(i<5)p.ruch(200,0,2)};return p.ruch(420,0,2.5).zakoncz()}
const nawroty=()=>{const p=tor();for(let i=0;i<10;i++)p.ruch(51,0,i%2?-2:2);return p.zakoncz()}
export const WEKTORY_NR01=[
  w('NR01 trening wzorcowy 2 km + 6 × 800 m + 1 km: pięć przerw, końce odcinków co do sekundy',wzorcowy(),[['odcinki.length',13,0],...[800,1000,1200,1400,1600,1800,2000,2200,2400,2600,2800,3000,3400].map((s,i)=>['odcinki.'+i+'.odStartuMs',s*1000,500]),
    ['odcinki.1.metry',800,0],['odcinki.1.czasAktywnyMs',200000,500],['odcinki.2.rodzaj','przerwa'],['odcinki.10.rodzaj','przerwa'],['odcinki.11.rodzaj','praca'],['odcinki.12.rodzaj','schlodzenie'],
    ['komunikat:odcinek',12,0],['komunikat:koniec-planu',1,0],['komunikat:za-szybko',0,0],['komunikat:za-wolno',0,0],['metryRazem',9850,2],['czasAktywnyMs',3420000,0],['stan','zakonczona']]),
  // Odczyt co 4 s po 3 m/s: 400 m wypada w 133,33 s, między odczytami ze 132 s (396 m) i 136 s (408 m). Drugi odcinek kończy się na 600 m, czyli w 200 s.
  w('NR02 próg odcinka między odczytami: chwila przejścia z interpolacji',tor(plan({rodzaj:'praca',metry:400},{rodzaj:'przerwa',metry:200})).ruch(240,0,3,{co:4}).zakoncz(),[['odcinki.0.czasAktywnyMs',133333,400],['odcinki.1.czasAktywnyMs',66667,400],['odcinki.1.metry',200,0],['komunikat:koniec-planu',1,0]]),
  // Dziesięć prostych po 102 m, nawrót o 180° na odczycie. Prosta od kotwicy do odczytu po nawrocie jest krótsza od drogi o 4 m na każdym z dziewięciu nawrotów.
  w('NR03 nawroty o 180°: droga przez punkt zwrotny, nie po prostej',nawroty(),[['metryRazem',1020,3],['czasAktywnyMs',510000,0]]),
  // 300 m na północ i 300 m na wschód po 3 m/s, narożnik w 100. sekundzie.
  w('NR04 narożnik 90°',tor().ruch(100,0,3).ruch(100,3,0).zakoncz(),[['metryRazem',600,1.5]]),
  // Postój liczy się wstecz od ostatniego przesunięcia: 60 s bez ruchu, z dokładnością do sekund potrzebnych na potwierdzenie ruszenia.
  w('NR05 postój 60 s: czas ruchu bez postoju, tempo w ruchu bez zmian',tor().ruch(300,0,3).ruch(60,0,0).ruch(300,0,3).zakoncz(),[['metryRazem',1800,1],['czasAktywnyMs',660000,0],['czasRuchuMs',600000,4000],['tempoSrednie',366.7,.5]]),
  // Okrążenie wciśnięte w 100,5 s przy 3 m/s: 301,5 m.
  w('NR06 okrążenie wciśnięte między odczytami',tor().ruch(100,0,3).krok(500,0,3).okrazenie().krok(500,0,3).odczyt().ruch(99,0,3).zakoncz(),[['okrazenia.length',1,0],['okrazenia.0.czasAktywnyMs',100500,0],['okrazenia.0.metry',301.5,1],['metryRazem',600,1]]),
  // Odczyt z chwili pauzy należy do biegu, odczyt z chwili wznowienia zaczyna nowy ślad. 90 m marszu w pauzie nie wchodzi do wyniku.
  w('NR07 pauza i wznowienie w chwili odczytu',tor().ruch(100,0,3).pauza().ruch(60,0,1.5).wznow().ruch(100,0,3).zakoncz(),[['metryRazem',600,1],['czasAktywnyMs',200000,0],['czasCalkowityMs',260000,0]]),
  w('NR08 dwa odczyty z rzędu 300 m obok i powrót',tor().ruch(150,0,3).przesun(300).ruch(2,0,3).przesun(-300).ruch(148,0,3).zakoncz(),[['metryRazem',900,1],['metrySzacowane',0,0]]),
  // Trzy zgodne odczyty w nowym miejscu przenoszą ślad. Droga z tych 3 s (9 m) nie jest zmierzona i nie jest dopisana, 400 m przesunięcia też nie.
  w('NR09 odbiornik przeskakuje na stałe o 400 m',tor().ruch(300,0,3).przesun(400).ruch(300,0,3).zakoncz(),[['metryRazem',1791,2],['metrySzacowane',0,0],['czasAktywnyMs',600000,0]]),
  // 661 s bez odczytu to więcej niż 10 minut: prostej nie szacujemy. Zmierzone: 900 m przed luką i 897 m po niej.
  w('NR10 jedenaście minut bez sygnału: bez szacunku',tor().ruch(300,0,3).ruch(660,0,3,{gps:false}).ruch(300,0,3).zakoncz(),[['metryZmierzone',1797,1],['metrySzacowane',0,0],['czasAktywnyMs',1260000,0],['komunikat:brak-sygnalu',1,0],['komunikat:sygnal-wrocil',1,0]]),
  w('NR11 zryw na 8 s nie jest powodem do uwagi',tor(plan({rodzaj:'bieg',metry:5000,tempo:[320,350]})).ruch(100,0,3).ruch(8,0,4).ruch(100,0,3).zakoncz(),[['komunikat:za-szybko',0,0],['komunikat:za-wolno',0,0]]),
  w('NR12 postój na światłach z celem tempa: bez uwagi o wolnym tempie',tor(plan({rodzaj:'bieg',metry:5000,tempo:[320,350]})).ruch(120,0,3).ruch(40,0,0).ruch(120,0,3).zakoncz(),[['komunikat:za-wolno',0,0],['komunikat:za-szybko',0,0],['metryRazem',720,1]]),
  w('NR13 bieżnia mechaniczna: bez odczytów nie ma dystansu, tempa ani czasu ruchu',(()=>{const p=tor();p.zdarzenia.pop();return p.ruch(120,0,3,{gps:false}).zakoncz()})(),[['metryRazem',0,0],['czasRuchuMs',null],['tempoSrednie',null],['komunikat:brak-sygnalu',1,0],['czasAktywnyMs',120000,0]]),
  // Dziesięć minut stania, odbiornik wędruje powoli o ±5 m wokół miejsca postoju (okres ok. 4 minut), dokładność 10 m.
  // Największe oddalenie od środka odczytów to ok. 8 m, czyli mniej niż zgłaszana dokładność.
  w('NR14 powolny dryf na postoju nie jest ruchem',tor().ruch(600,0,0,{dokl:10,dryf:i=>5*Math.sin(i/40)}).zakoncz(),[['metryZmierzone',0,0],['czasAktywnyMs',600000,0]]),
  // Dziesięć minut za szybko o 80 s/km: dwie uwagi na odcinek i ani jednej więcej.
  w('NR15 dziesięć minut za szybko: dokładnie dwie uwagi',tor(plan({rodzaj:'bieg',metry:5000,tempo:[320,350]})).ruch(600,0,4).zakoncz(),[['komunikat:za-szybko',2,0]])
]
