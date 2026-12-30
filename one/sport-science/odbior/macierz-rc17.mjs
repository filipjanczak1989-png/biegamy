// Niezależna macierz przypadków granicznych (1.4.5, Every Number Matters). Oczekiwane liczby powstają tutaj, z definicji jednostek, bez importu modułów One
// i bez modułu jednostek: mila 1609,344 m, okrążenie 400 m, czas = metry × tempo / 1000, tempo = sekundy × 1000 / metry, zaokrąglenie raz, do sekundy.
// Każdy przypadek to rozmowa: lista [pytanie, oczekiwanie]. Oczekiwanie: {ma: [teksty, które muszą paść], nie: [teksty, których być nie może], pytanie: true gdy
// Wiesław ma dopytać zamiast liczyć}. Teksty w „ma” to gotowe zapisy liczb (np. „1:59”), a nie wyrażenia regularne dopasowane do odpowiedzi po fakcie.
const MILA=1609.344
const mmss=s=>{const x=Math.round(s),h=Math.floor(x/3600),m=Math.floor(x%3600/60),r=String(x%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+r:m+':'+r}
const czas=(metry,sKm)=>mmss(metry*sKm/1000),tempo=(metry,s)=>mmss(s*1000/metry),pl=(n,m=3)=>n.toLocaleString('pl-PL',{maximumFractionDigits:m})
const naMile=s=>s/1.609344,kmh=v=>3600/v,mph=v=>3600/(v*1.609344)
const P=(grupa,nazwa,...rozmowa)=>({grupa,nazwa,rozmowa})
export const MACIERZ=[
  // ── A. Tempo z dystansu i czasu ──
  P('A','10 km w 46:40 to 4:40/km',['10 km w 46:40 to jakie tempo?',{ma:[tempo(10000,2800)+'/km']}]),
  P('A','46:40 na 10 km, inna kolejność',['46:40 na 10 km, ile to min/km?',{ma:['4:40/km']}]),
  P('A','10 km w 46:40 i prędkość',['10 km w 46:40, ile to km/h?',{ma:[pl(36000/2800,1)+' km/h']}]),
  P('A','tempo z godzinami: półmaraton w 1:45:00',['półmaraton w 1:45:00 to jakie tempo?',{ma:[tempo(21097.5,6300)+'/km']}]),
  P('A','5 km w 25 minut',['5 km w 25 minut to jakie tempo?',{ma:['5:00/km']}]),
  P('A','400 m w 1:36',['jakie tempo, żeby zrobić 400 m w 1:36?',{ma:['4:00/km']}]),
  P('A','5 mil w 40:00: tempo na milę i na kilometr',['5 mil w 40:00 to jakie tempo?',{ma:['8:00/mil',tempo(5*MILA,2400)+'/km'],nie:['8:00/km']}]),
  P('A','4257 m w 21:17: tempo z dokładnego dystansu',['4257 m w 21:17 to jakie tempo?',{ma:[tempo(4257,1277)+'/km'],nie:['4,3 km']}]),
  // ── B. Czas odcinka: mile ──
  P('B','400 m przy 8:00/mi',['Ile zajmie 400 m przy 8:00/mi?',{ma:[czas(400,naMile(480))],nie:['3:12']}]),
  P('B','400 m przy 8:00 na milę',['400 m przy 8:00 na milę',{ma:['1:59'],nie:['3:12']}]),
  P('B','400 m przy 8 min/mi',['400 m w tempie 8 min/mi',{ma:['1:59'],nie:['3:12']}]),
  P('B','1 mila przy 8:00/mi',['1 mila przy 8:00 na milę to ile?',{ma:['8:00']}]),
  P('B','5 mil przy 5:00/km',['ile zajmie 5 mil w tempie 5:00/km?',{ma:[czas(5*MILA,300)]}]),
  P('B','mila i metry razem',['1 mila i 200 m przy 5:00/km',{ma:[czas(MILA+200,300)],nie:['1:00.']}]),
  // ── C. Przeliczenia mil, kilometrów i prędkości (bez danych osoby) ──
  P('C','5 mil to kilometry, bez ostatniego treningu',['ile kilometrów to 5 mil?',{ma:[pl(5*1.609344,3)+' km'],nie:['2026-','wczoraj','ostatni']}]),
  P('C','samo „5 mil to ile?”',['5 mil to ile?',{ma:['8,047 km'],nie:['2026-']}]),
  P('C','5 mil w kilometrach',['5 mil w kilometrach',{ma:['8,047 km'],nie:['2026-']}]),
  P('C','przelicz 5 mil na kilometry',['przelicz 5 mil na kilometry',{ma:['8,047 km'],nie:['2026-']}]),
  P('C','ile km ma 5 mil',['ile km ma 5 mil?',{ma:['8,047 km'],nie:['2026-']}]),
  P('C','5 mil po rozmowie o ostatnim treningu',['jak poszedł mój ostatni trening?',{}],['a 5 mil to ile kilometrów?',{ma:['8,047 km'],nie:['2026-']}]),
  P('C','10 km to mile',['10 km to ile mil?',{ma:[pl(10000/MILA,3)+' mil'],nie:['2026-']}]),
  P('C','12 km/h to tempo',['12 km/h to jakie tempo?',{ma:[mmss(kmh(12))+'/km']}]),
  P('C','5:00/km to prędkość',['5:00/km ile to km/h?',{ma:['12 km/h']}]),
  P('C','8:00/mi to tempo na kilometr',['8:00 na milę to ile na kilometr?',{ma:[mmss(naMile(480))+'/km']}]),
  P('C','5:00/km to tempo na milę',['5:00/km to ile na milę?',{ma:[mmss(300*1.609344)+'/mil']}]),
  P('C','7,5 mph to km/h',['7,5 mph ile to km/h?',{ma:[pl(7.5*1.609344,1)+' km/h']}]),
  P('C','10 mph to tempo',['10 mph to jakie tempo na kilometr?',{ma:[mmss(mph(10))+'/km']}]),
  // ── D. Okrążenia i bieżnia ──
  P('D','tempo na okrążenie',['2 km przy 1:36 na okrążenie',{ma:[czas(2000,96/0.4)]}]),
  P('D','okrążenie stadionu przy 4:30/km',['Ile trwa kółko na stadionie przy 4:30/km?',{ma:['1:48']}]),
  P('D','5 okrążeń po 200 m',['5 okrążeń po 200 m w tempie 4:00/km',{ma:['4:00.'],nie:['0:48']}]),
  P('D','okrążenie w 1:30 to tempo',['okrążenie 400 m w 1:30 to jakie tempo?',{ma:['3:45/km']}]),
  P('D','bieżnia z jednostką',['5 km na bieżni przy 12 km/h',{ma:['25:00']}]),
  P('D','bieżnia w milach',['3 mile na bieżni przy 6 mph',{ma:['30:00']}]),
  P('D','bieżnia bez jednostki',['bieżnia ustawiona na 12, ile zajmie 5 km?',{pytanie:true,nie:['25:00','15:32']}]),
  P('D','tempo na 100 m',['1500 m w tempie 0:30 na 100 m',{ma:['7:30']}]),
  // ── E. Nieprawidłowe sekundy ──
  P('E','czas 1:75',['400 m w 1:75 to jakie tempo?',{pytanie:true,nie:['5:38','/km to','4:23']}]),
  P('E','tempo 4:75 w pełnym pytaniu',['400 m przy 4:75/km',{pytanie:true,nie:['2:06','1:54']}]),
  P('E','tempo 4:75 w dopowiedzeniu',['Ile potrwa 800 m w tempie 4:30/km?',{ma:['3:36']}],['A w tempie 4:75?',{pytanie:true,nie:['5:15','4:12']}],['a 1200 m?',{ma:[czas(1200,270)]}]),
  P('E','czas 46:75 na 10 km',['10 km w 46:75 to jakie tempo?',{pytanie:true,nie:['4:4']}]),
  P('E','godziny z błędnymi minutami',['maraton w 3:75:00 to jakie tempo?',{pytanie:true,nie:['/km','6:03']}]),
  // ── F. Dokładność dystansu ──
  P('F','4257 m zostaje 4,257 km',['4257 m w tempie 5:00/km',{ma:['4,257 km',czas(4257,300)],nie:['4,3 km']}]),
  P('F','1,05 km',['1,05 km w tempie 5:00/km to ile?',{ma:['1,05 km','5:15'],nie:['1,1 km']}]),
  P('F','1,609 km',['1,609 km w tempie 5:00/km',{ma:['1,609 km','8:03'],nie:['1,6 km w']}]),
  P('F','półmaraton',['półmaraton w tempie 5:00/km to ile czasu?',{ma:['21,0975 km',czas(21097.5,300)]}]),
  P('F','maraton',['maraton w tempie 4:16/km',{ma:['42,195 km',czas(42195,256)]}]),
  P('F','4257 m to mile',['4257 m to ile mil?',{ma:[pl(4257/MILA,3)+' mil'],nie:['2026-']}]),
  // ── G. Sprostowania i jednostki mieszane ──
  P('G','sprostowanie dystansu',['ile potrwa 800 m w tempie 4:00/km?',{ma:['3:12']}],['nie, 600 metrów',{ma:['2:24']}],['pomyliłem się, tempo 5:00',{ma:['3:00']}]),
  P('G','sprostowanie jednostki tempa',['400 m przy 8:00/km',{ma:['3:12']}],['nie, 8:00 na milę',{ma:['1:59'],nie:['3:12']}]),
  P('G','sprostowanie dystansu na mile',['400 m przy 8:00 na milę',{ma:['1:59']}],['a 2 mile?',{ma:['16:00']}],['a 800 m?',{ma:[czas(800,naMile(480))]}]),
  P('G','kilometry z prędkością w milach',['5 km przy 7,5 mph',{ma:[mmss(5000/(7.5*MILA)*3600)]}]),
  P('G','mile z tempem na kilometr',['3 mile w tempie 5:30/km',{ma:[czas(3*MILA,330)]}]),
  P('G','po błędzie jednostki poprzedni odcinek zostaje',['800 m przy 4:30/km',{ma:['3:36']}],['a przy 8:00 na godzinę?',{pytanie:true,nie:['6:24']}],['a przy 5:00?',{ma:['4:00']}]),
  // ── H. Błędne jednostki ──
  P('H','jardy',['400 jardów przy 5:00/km',{pytanie:true,nie:['2:00']}]),
  P('H','czas na godzinę',['5 km przy 8:00 na godzinę',{pytanie:true,nie:['40:00']}]),
  P('H','prędkość nie do biegu',['10 km przy 40 km/h',{pytanie:true,nie:['15:00']}]),
  P('H','400 kilometrów zamiast metrów',['400 kilometrów w tempie 4:30/km',{pytanie:true}]),
  // ── T. To samo na koncie z dziennikiem: ostatni bieg 8 km w 45:00 (5:38/km, 2026-12-22) i rekord 10 km 46:40. Liczby z pytania nie mogą się z nimi mieszać. ──
  P('T','5 mil to kilometry, konto z ostatnim treningiem',['5 mil to ile kilometrów?',{ma:['8,047 km'],nie:['2026-12-22','45:00','5:38','8 km']}]),
  P('T','ile kilometrów to 5 mil, po pytaniu o ostatni trening',['Jak wyglądał ostatni trening?',{ma:['8 km','45:00']}],['a ile kilometrów to 5 mil?',{ma:['8,047 km'],nie:['2026-12-22','45:00','5:38']}]),
  P('T','5 mil w 40:00, konto z ostatnim treningiem',['5 mil w 40:00 to jakie tempo?',{ma:['4:58/km'],nie:['5:38','2026-12-22']}]),
  P('T','5 mil przy 5:00/km, konto z ostatnim treningiem',['ile zajmie 5 mil w tempie 5:00/km?',{ma:['40:14'],nie:['5:38','2026-12-22']}]),
  P('T','400 m przy 8:00/mi, konto z ostatnim treningiem',['400 m przy 8:00/mi',{ma:['1:59'],nie:['3:12','5:38']}]),
  P('T','10 km w 46:40, konto z rekordem 46:40',['10 km w 46:40 to jakie tempo?',{ma:['4:40/km']}]),
  P('T','pytanie o własny bieg w milach dalej czyta dziennik',['Ile mil miał mój ostatni bieg?',{ma:['4,97 mili','2026-12-22']}]),
  P('T','10 km słowami na koncie z rekordem 46:40',['10 km w 46 minut i 40 sekund to jakie tempo?',{ma:['4:40/km'],nie:['4:36']}]),
  P('T','po przeliczeniu ostatni trening dalej jest ostatnim treningiem',['5 mil to ile kilometrów?',{ma:['8,047 km']}],['Jak wyglądał ostatni trening?',{ma:['8 km','45:00','5:38/km']}]),
  P('T','tempo rekordu, a nie ostatniego biegu',['jakie tempo ma mój rekord na 10 km?',{ma:['4:40/km'],nie:['5:38']}]),
  P('T','tempo rekordu po pytaniu o rekordy',['Jakie mam rekordy życiowe?',{ma:['46:40']}],['jakie to tempo?',{ma:['4:40/km'],nie:['5:38']}]),
  // ── J. Janusz X: 10 km w 46 minut i 40 sekund w różnych zapisach i w rozmowie. Każdy zapis znaczy 2800 s, czyli 4:40/km; 4:36/km to 46:00. ──
  ...['10 km w 46:40 to jakie tempo?','10 km w 46 minut i 40 sekund to jakie tempo?','10 km w 46 minut 40 sekund, jakie to tempo?','10 km w 46 min 40 s to jakie tempo?','10 km w 46 min i 40 sek, ile to min/km?',
    '46 minut i 40 sekund na 10 km, jakie tempo?','10 km w 0:46:40 to jakie tempo?','dycha w 46 minut i 40 sekund to jakie tempo?','dycha w 46:40 to jakie tempo?','Jakie tempo na 10 km w 46 minut i 40 sekund?',
    'Przebiegłem 10 km w 46 minut i 40 sekund, jakie to tempo?','Mam 10 km w 46 minut i 40 sekund. Jakie to tempo?'].map(t=>P('J',t,[t,{ma:['4:40/km'],nie:['4:36']}])),
  P('J','po rozmowie o odcinku, zapis z dwukropkiem',['400 m przy 4:30/km',{ma:['1:48']}],['a 10 km w 46:40 to jakie tempo?',{ma:['4:40/km']}]),
  P('J','po rozmowie o odcinku, czas słowami',['400 m przy 4:30/km',{ma:['1:48']}],['a 10 km w 46 minut i 40 sekund to jakie tempo?',{ma:['4:40/km'],nie:['4:36']}]),
  P('J','po pytaniu odcinek z wątku zostaje',['400 m przy 4:30/km',{ma:['1:48']}],['a 10 km w 46 minut i 40 sekund to jakie tempo?',{ma:['4:40/km']}],['a przy 5:00?',{ma:['2:00']}]),
  P('J','pełne minuty to nadal 4:36/km',['10 km w 46 minut to jakie tempo?',{ma:['4:36/km']}]),
  P('J','46.40 jest niejednoznaczne',['10 km w 46.40 to jakie tempo?',{pytanie:true,nie:['4:36','4:38','4:40/km']}]),
  P('J','inne czasy słowami: półmaraton',['półmaraton w 1 godzinę 45 minut i 30 sekund to jakie tempo?',{ma:[tempo(21097.5,6330)+'/km'],nie:['4:59']}]),
  P('J','inne czasy słowami: 5 km',['5 km w 24 minuty i 5 sekund to jakie tempo?',{ma:[tempo(5000,1445)+'/km'],nie:['4:48']}]),
  // ── K. Sekundy i czas słowami, odbiór FINAL 1.4.5 (9ed3b0cb). Każda sekunda z pytania musi być w wyniku albo Wiesław ma dopytać. ──
  P('K','godzina i sekundy bez minut',['10 km w 1 godzinę i 30 sekund to jakie tempo?',{ma:[tempo(10000,3630)+'/km'],nie:['6:00/km']}]),
  P('K','godzina i 5 sekund',['10 km w 1 godzinę i 5 sekund to jakie tempo?',{ma:['1:00:05'],nie:['1:00:00']}]),
  P('K','sekundy bez słowa po minutach',['10 km w 46 minut 40 to jakie tempo?',{nie:['4:36','46:00']}]),
  P('K','jedna cyfra sekund',['10 km w 46 minut i 4 sekundy to jakie tempo?',{ma:['46:04',tempo(10000,2764)+'/km']}]),
  P('K','sekunda przed pełną minutą',['5 km w 19 minut 59 sekund to jakie tempo?',{ma:['19:59',tempo(5000,1199)+'/km']}]),
  P('K','1500 m w 5 minut 3 sekundy',['1500 m w 5 minut 3 sekundy to jakie tempo?',{ma:['5:03',tempo(1500,303)+'/km']}]),
  P('K','maraton z godzinami, minutami i sekundami',['maraton w 3 godziny 29 minut 59 sekund, jakie tempo?',{ma:['3:29:59',tempo(42195,12599)+'/km']}]),
  P('K','400 m w minutę i 30 sekund',['400 m w 1 minutę 30 sekund to jakie tempo?',{ma:[tempo(400,90)+'/km']}]),
  P('K','60 sekund słowami',['10 km w 59 minut 60 sekund to jakie tempo?',{pytanie:true,nie:['/km']}]),
  P('K','75 sekund słowami',['10 km w 46 minut i 75 sekund to jakie tempo?',{pytanie:true,nie:['/km']}]),
  P('K','same sekundy',['100 m w 12 sekund to jakie tempo?',{ma:[tempo(100,12)+'/km']}]),
  P('K','godzina bez liczby',['10 km w godzinę to jakie tempo?',{ma:['6:00/km']}]),
  P('K','dystans z czasu słowami i tempa',['ile metrów przebiegnę w 3 minuty 30 sekund po 4:00/km?',{ma:['875 m']}]),
  P('K','dopowiedzenie po czasie słowami',['10 km w 46 minut i 40 sekund to jakie tempo?',{ma:['4:40/km']}],['a w 45 minut?',{ma:['4:30/km']}]),
  P('K','liczebniki słowami',['10 kilometrów w czterdzieści sześć minut i czterdzieści sekund to jakie tempo?',{ma:['4:40/km'],nie:['4:36']}]),
  // ── S. Dotychczasowe kryteria Cloud III muszą zostać ──
  P('S','S01',['Przebiegnij 400 metrów w tempie 4:30/km',{ma:['1:48']}],['a przy 5:00?',{ma:['2:00']}],['a 800 metrów?',{ma:['4:00']}]),
  P('S','S02',['ile zajmie 400 m po 5:00/km?',{ma:['2:00']}],['0,4 km w tempie 4.30 to ile czasu?',{ma:['1:48']}],['ile mi zajmie kilometr po cztery trzydzieści?',{ma:['4:30']}]),
  P('S','S05',['przebiegnij 400 metrów',{pytanie:true}],['4:30',{ma:['1:48']}]),
  P('S','S06',['ile wyjdzie czterysta metrów po cztery trzydzieści',{ma:['1:48']}],['W ile przebiegnę 400 m w tempie 4:30/km?',{ma:['1:48']}])]
// Ocena jednej odpowiedzi. Pytanie zwrotne rozpoznajemy po znaku zapytania albo prośbie o podanie liczby; odpowiedź z wynikiem ma kończyć się liczbą, nie pytaniem.
export function ocen(odpowiedz,{ma=[],nie=[],pytanie=false}){
  const t=String(odpowiedz??''),brak=ma.filter(x=>!t.includes(x)),zakazane=nie.filter(x=>t.includes(x)),pyta=/\?|Podaj|Sprawdź liczbę/.test(t)
  return {ok:!brak.length&&!zakazane.length&&(!pytanie||pyta),brak,zakazane,...(pytanie&&!pyta?{niePyta:true}:{})}
}
