// Niezależna macierz odbiorowa 1.4.6 (The Sports Brain). Oczekiwane liczby powstają tutaj, z definicji, bez importu modułów One i bez modułów kalkulatora:
// tempo = sekundy × 1000 ÷ metry, czas = metry × tempo ÷ 1000, półmaraton 21 097,5 m, maraton 42 195 m, zaokrąglenie raz, na końcu, do sekundy;
// metr w górę liczony jak 10 m po płaskim (umowa One); wykonanie: częściowo do 70% włącznie, ponad plan od 130%, porównanie na liczbach całkowitych.
// Dwie części. ROZMOWY: lista [zdanie osoby, oczekiwanie] i wątek prowadzony między zdaniami. Oczekiwanie: {ma: [zapisy, które muszą paść], nie: [zapisy,
// których być nie może], pytanie: true gdy ma paść pytanie zamiast liczby, stan: stan portu tekstowego}. NARZEDZIA: wywołania z oczekiwanymi wartościami dokładnymi.
const POL=21097.5,MAR=42195
const mmss=s=>{const x=Math.round(s),h=Math.floor(x/3600),m=Math.floor(x%3600/60),r=String(x%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+r:m+':'+r}
const tempo=(metry,s)=>s*1000/metry,czas=(metry,sKm)=>metry*sKm/1000,pl=(n,m=1)=>n.toLocaleString('pl-PL',{maximumFractionDigits:m}),kmh=sKm=>pl(3600/sKm,1)+' km/h'
const R=(grupa,nazwa,...rozmowa)=>({grupa,nazwa,rozmowa})
export const ROZMOWY=[
  // ── A. Czas mówiony naturalnie: sekundy nie mogą zginąć ──
  R('A','godzina i sekundy bez minut (ESC-01)',['10 km w 1 godzinę i 30 sekund to jakie tempo?',{ma:[mmss(3630),mmss(tempo(10000,3630))+'/km'],nie:['6:00/km']}]),
  R('A','same sekundy',['100 m w 12 sekund to jakie tempo?',{ma:[mmss(tempo(100,12))+'/km']}]),
  R('A','„w godzinę”',['10 km w godzinę to jakie tempo?',{ma:[mmss(tempo(10000,3600))+'/km',kmh(360)]}]),
  R('A','„półtorej godziny”',['10 km w półtorej godziny to jakie tempo?',{ma:[mmss(tempo(10000,5400))+'/km']}]),
  R('A','liczebniki słowami',['10 kilometrów w czterdzieści sześć minut i czterdzieści sekund to jakie tempo?',{ma:[mmss(tempo(10000,2800))+'/km'],nie:['4:36/km']}]),
  R('A','liczebniki słowami, godziny',['maraton w trzy godziny dwadzieścia dziewięć minut pięćdziesiąt dziewięć sekund, jakie tempo?',{ma:[mmss(tempo(MAR,12599))+'/km']}]),
  R('A','tempo słowami',['dwa kilometry po pięć trzydzieści, ile to?',{ma:[mmss(czas(2000,330))]}]),
  R('A','dystans z czasu i tempa',['ile metrów przebiegnę w 3 minuty 30 sekund po 4:00/km?',{ma:[pl(210/240*1000,0)+' m']}]),
  R('A','„46 minut 40” bez słowa sekund (ESC-02)',['10 km w 46 minut 40 to jakie tempo?',{pytanie:true,nie:['4:36/km','4:40/km']}]),
  R('A','„46.40” bez jednostki',['10 km w 46.40 to jakie tempo?',{pytanie:true,nie:['/km,','4:38/km']}]),
  R('A','sekundy powyżej 59',['10 km w 46:75 to jakie tempo?',{pytanie:true,nie:['4:43/km','4:42/km']}]),
  // ── B. Dopowiedzenia do poprzedniego obliczenia ──
  R('B','inny czas na tym samym dystansie',['10 km w 46:36 to jakie tempo?',{ma:[mmss(tempo(10000,2796))+'/km']}],['a w 45 minut?',{ma:[mmss(tempo(10000,2700))+'/km','10 km']}]),
  R('B','inny dystans w tym samym tempie, z wartości dokładnej (XIX-02)',['10 km w 46:36 to jakie tempo?',{ma:['4:40/km']}],['a półmaraton w tym tempie?',{ma:[mmss(czas(POL,tempo(10000,2796)))],nie:[mmss(czas(POL,280))]}]),
  R('B','sam nowy dystans jest dwuznaczny',['10 km w 50 minut to jakie tempo?',{ma:['5:00/km']}],['a 5 km?',{pytanie:true,nie:['25:00.','10:00/km,']}],['w tym samym czasie',{ma:[mmss(tempo(5000,3000))+'/km']}]),
  R('B','to samo, odpowiedź „w tym samym tempie”',['10 km w 50 minut to jakie tempo?',{ma:['5:00/km']}],['a 5 km?',{pytanie:true}],['w tym samym tempie',{ma:[mmss(czas(5000,300))]}]),
  R('B','odcinek: zmiana dystansu, potem tempa, potem czasu',['5 km po 5:00 ile to?',{ma:[mmss(czas(5000,300))]}],['a 10 km?',{ma:[mmss(czas(10000,300))]}],['a przy 4:30?',{ma:[mmss(czas(10000,270))]}],['a w 44 minuty?',{ma:[mmss(tempo(10000,2640))+'/km']}]),
  R('B','zdanie spoza liczenia nie kasuje obliczenia',['10 km w 50 minut to jakie tempo?',{ma:['5:00/km']}],['Jaka jest stolica Francji?',{stan:'nie moje',tylkoPort:true}],['a w 45 minut?',{ma:['4:30/km']}]),
  R('B','dopowiedzenie bez poprzedniego obliczenia nie daje liczby',['a w 45 minut?',{nie:['/km'],stan:'nie moje',tylkoPort:true}]),
  // ── C. Odpowiedzi na pytania zwrotne ──
  R('C','potwierdzenie sekund',['10 km w 46 minut 40 to jakie tempo?',{pytanie:true}],['tak, sekundy',{ma:['46:40','4:40/km']}]),
  R('C','poprawiony zapis czasu',['10 km w 46.40 to jakie tempo?',{pytanie:true}],['46:40',{ma:['4:40/km']}]),
  R('C','brakujące tempo',['Ile zajmie 10 km?',{pytanie:true,nie:['50:00']}],['po 5:00',{ma:[mmss(czas(10000,300))]}]),
  R('C','poprawione tempo',['ile zajmie 5 km po 4:75?',{pytanie:true}],['4:45',{ma:[mmss(czas(5000,285))]}]),
  R('C','jednostka prędkości na bieżni',['bieżnia ustawiona na 12, jakie to tempo?',{pytanie:true,nie:['5:00/km']}],['kilometry na godzinę',{ma:[mmss(3600/12)+'/km']}]),
  R('C','ta sama bieżnia w milach',['bieżnia ustawiona na 12, jakie to tempo?',{pytanie:true}],['mile na godzinę',{ma:[mmss(3600/(12*1.609344))+'/km']}]),
  R('C','odpowiedź bez treści nie daje liczby',['10 km w 46 minut 40 to jakie tempo?',{pytanie:true}],['nie wiem 7',{nie:['4:36/km','4:40/km.','4:40/km,']}]),
  // ── D. Interwały: czas biegu, czas przerw i całość to trzy liczby; po ostatnim powtórzeniu nie ma przerwy ──
  R('D','6 × 800 m z przerwą 2 minuty',['6 razy 800 m po 3:20 z przerwą 2 minuty',{ma:[mmss(6*czas(800,200)),mmss(5*120),mmss(6*czas(800,200)+5*120)],nie:[mmss(6*czas(800,200)+6*120)]}]),
  R('D','zmiana tempa, potem liczby powtórzeń',['6 razy 800 m po 3:20 z przerwą 2 minuty',{ma:['26:00']}],['a po 3:30?',{ma:[mmss(6*czas(800,210)),mmss(6*czas(800,210)+5*120)]}],['a 8 razy?',{ma:[mmss(8*czas(800,210)),mmss(7*120),mmss(8*czas(800,210)+7*120)]}]),
  R('D','przerwa w sekundach',['3 razy 1 km po 4:00 z przerwą 90 sekund',{ma:[mmss(3*240),mmss(2*90),mmss(3*240+2*90)]}]),
  R('D','przerwa w metrach bez tempa truchtu',['10 x 400 m po 4:00 przerwa 200 m truchtu',{ma:[mmss(10*czas(400,240))],nie:['razem']}]),
  R('D','bez przerw',['5 x 1000 m po 4:10',{ma:[mmss(5*250)],nie:['razem']}]),
  // ── E. Dwa odcinki w jednym pytaniu (LICZ-02) ──
  R('E','dwa odcinki, dwa wyniki',['400 m po 4:30 i 800 m po 5:00',{ma:[mmss(czas(400,270)),mmss(czas(800,300)),mmss(czas(400,270)+czas(800,300))]}]),
  R('E','różne jednostki',['ile zajmie 400 m po 4:30/km i 1 mila po 8:00/mi?',{ma:[mmss(czas(400,270)),'8:00',mmss(czas(400,270)+480)]}]),
  // ── F. Wykonanie jednostki a realizacja dystansu ──
  R('F','5 km z planowanych 8 km',['Zrobiłem 5 km z planowanych 8 km, jak to się liczy?',{ma:[pl(100*5/8,1)+'%','3 km mniej','odbył','częściowo'],nie:['niewykonan','nie zrobi'],tylkoPort:true}]),
  R('F','7,5 km z 10 km',['przebiegłam 7,5 km z 10 km planu',{ma:['75%','odbył','niepełny'],nie:['częściowo'],tylkoPort:true}]),
  R('F','metr ponad próg',['5601 m z planowanych 8 km',{ma:['70,01%','odbył'],nie:['częściowo','70%,','70% '],tylkoPort:true}]),
  R('F','ponad plan',['13 km zamiast planowanych 10 km',{ma:['130%','3 km więcej','ponad plan'],tylkoPort:true}]),
  // ── G. Zdania, które nie są o liczeniu: port tekstowy nie odpowiada ──
  ...['Jaki mam plan na jutro?','Boli mnie kolano od 3 dni','Dodaj 5 km na jutro','Jaki mam rekord na 10 km?','Opowiedz mi coś o maratonie w Bostonie'].map(t=>R('G',t,[t,{stan:'nie moje',tylkoPort:true}]))]

const km=n=>({wartosc:n,jednostka:'km'}),m=n=>({wartosc:n,jednostka:'m'}),T=z=>({zapis:z,jednostka:'min/km'})
// liczby: {nazwa: wartość dokładna (z tolerancją 0,001) albo [wartość, zapis]}. brak: nazwy liczb, których ma nie być. ocena: klasa wykonania. wniosek: pola wniosku.
const N=(grupa,nazwa,kroki)=>({grupa,nazwa,kroki})
export const NARZEDZIA=[
  // ── H. Porównanie na wartościach dokładnych (XIX-02) ──
  N('H','dwa wyniki z tym samym zapisem tempa',[{funkcja:'porownaj',argumenty:{a:{dystans:km(10),czas:{zapis:'46:36'}},b:{dystans:km(10),czas:{zapis:'46:44'}}},stan:'policzone',wniosek:{szybszy:'a',rowne:false,rowneWZapisie:true},
    liczby:{'tempo: a':[tempo(10000,2796),'4:40/km'],'tempo: b':[tempo(10000,2804),'4:40/km'],'różnica tempa':[tempo(10000,2796)-tempo(10000,2804),'−0,8 s/km'],'różnica czasu':[-8,'−0:08']}}]),
  N('H','odwrócona kolejność daje odwrócony znak',[{funkcja:'porownaj',argumenty:{a:{dystans:km(10),czas:{zapis:'46:44'}},b:{dystans:km(10),czas:{zapis:'46:36'}}},stan:'policzone',wniosek:{szybszy:'b',rowne:false,rowneWZapisie:true},liczby:{'różnica tempa':[.8,'+0,8 s/km']}}]),
  N('H','wynik wobec tempa: naprawdę równe',[{funkcja:'porownaj',argumenty:{a:{dystans:km(10),czas:{zapis:'46:40'}},b:{tempo:T('4:40')}},stan:'policzone',wniosek:{szybszy:'równe',rowne:true,rowneWZapisie:true},liczby:{'różnica tempa':[0,'bez różnicy']},brak:['różnica względna','różnica czasu']}]),
  N('H','różne dystanse: tempo tak, czas nie',[{funkcja:'porownaj',argumenty:{a:{dystans:km(5),czas:{zapis:'23:10'}},b:{dystans:km(10),czas:{zapis:'46:40'}}},stan:'policzone',wniosek:{szybszy:'a',rowne:false,rowneWZapisie:false},liczby:{'różnica tempa':[tempo(5000,1390)-280,'−2 s/km']},brak:['różnica czasu']}]),
  N('H','różnica jednej sekundy na maratonie',[{funkcja:'porownaj',argumenty:{a:{dystans:{nazwa:'maraton'},czas:{zapis:'3:29:59'}},b:{dystans:{nazwa:'maraton'},czas:{zapis:'3:30:00'}}},stan:'policzone',wniosek:{szybszy:'a',rowne:false,rowneWZapisie:true},liczby:{'różnica czasu':[-1,'−0:01'],'różnica tempa':[tempo(MAR,12599)-tempo(MAR,12600),'−0,02 s/km']}}]),
  N('H','strona bez czasu to błąd wywołania',[{funkcja:'porownaj',argumenty:{a:{dystans:km(10)},b:{tempo:T('4:40')}},stan:'błąd wywołania'}]),
  // ── I. Przewyższenia ──
  N('I','10 km, 200 m w górę, 55 minut',[{funkcja:'przewyzszenia',argumenty:{dystans:km(10),wGoreM:200,wDolM:150,czas:{minuty:55}},stan:'policzone',
    liczby:{'przewyższenie na kilometr':[200/10,'20 m/km'],'średnie nachylenie':[100*200/10000,'2%'],'bilans wysokości':50,'dystans równoważny po płaskim':[10000+10*200,'12 km'],'tempo':[tempo(10000,3300),'5:30/km'],'tempo równoważne po płaskim':[tempo(12000,3300),'4:35/km'],'prędkość wznoszenia':200/3300*3600},
    zalozenie:['dystans równoważny po płaskim','tempo równoważne po płaskim']}]),
  N('I','trasa płaska',[{funkcja:'przewyzszenia',argumenty:{dystans:km(10),wGoreM:0},stan:'policzone',liczby:{'dystans równoważny po płaskim':10000,'średnie nachylenie':0},brak:['tempo','prędkość wznoszenia']}]),
  N('I','półmaraton górski bez czasu',[{funkcja:'przewyzszenia',argumenty:{dystans:{nazwa:'półmaraton'},wGoreM:850},stan:'policzone',liczby:{'przewyższenie na kilometr':850/21.0975,'dystans równoważny po płaskim':POL+8500},brak:['tempo']}]),
  N('I','nachylenie ponad 50% to pytanie',[{funkcja:'przewyzszenia',argumenty:{dystans:km(1),wGoreM:600},stan:'dopytaj',pytanie:'zakres przewyższenia'}]),
  N('I','ujemne metry w górę',[{funkcja:'przewyzszenia',argumenty:{dystans:km(10),wGoreM:-5},stan:'błąd wywołania'}]),
  // ── J. Ocena wykonania: jedna reguła dla metrów, czasu i powtórzeń ──
  ...[[8000,5000,'częściowo','62,5%'],[8000,5599,'częściowo','69,99%'],[8000,5600,'częściowo','70%'],[8000,5601,'wykonany','70,01%'],[10000,7500,'wykonany','75%'],[10000,9996,'wykonany','99,96%'],[8000,8000,'wykonany','100%'],[10000,12000,'wykonany','120%'],[10000,12999,'wykonany','129,99%'],[10000,13000,'ponad plan','130%'],[10000,15000,'ponad plan','150%']]
    .map(([p,w,klasa,zapis])=>N('J','metry: '+w+' z '+p,[{funkcja:'ocena_wykonania',argumenty:{plan:{dystans:m(p)},wykonanie:{dystans:m(w)}},stan:'policzone',ocena:{klasa:w*100<=70*p?'częściowo':w*100>=130*p?'ponad plan':'wykonany',odbylSie:true,pelny:w>=p},oczekiwanaKlasa:klasa,liczby:{realizacja:[100*w/p,zapis],'różnica':w-p}}])),
  ...[[2400,1680,'częściowo','70%'],[2400,1681,'wykonany','70,04%'],[3600,3600,'wykonany','100%'],[1800,2340,'ponad plan','130%'],[1800,2339,'wykonany','129,9%']]
    .map(([p,w,klasa,zapis])=>N('J','czas: '+w+' s z '+p+' s',[{funkcja:'ocena_wykonania',argumenty:{plan:{czas:{sekundy:p}},wykonanie:{czas:{sekundy:w}}},stan:'policzone',ocena:{klasa:w*100<=70*p?'częściowo':w*100>=130*p?'ponad plan':'wykonany',odbylSie:true,pelny:w>=p},oczekiwanaKlasa:klasa,liczby:{realizacja:[100*w/p,zapis]}}])),
  ...[[6,4,'częściowo','66,7%'],[6,5,'wykonany','83,3%'],[10,7,'częściowo','70%'],[10,8,'wykonany','80%'],[6,6,'wykonany','100%'],[6,8,'ponad plan','133,3%'],[10,13,'ponad plan','130%']]
    .map(([p,w,klasa,zapis])=>N('J','powtórzenia: '+w+' z '+p,[{funkcja:'ocena_wykonania',argumenty:{plan:{powtorzenia:p,dystans:m(p*1000)},wykonanie:{powtorzenia:w,dystans:m(w*1000)}},stan:'policzone',ocena:{klasa:w*100<=70*p?'częściowo':w*100>=130*p?'ponad plan':'wykonany',odbylSie:true,miara:'powtorzenia'},oczekiwanaKlasa:klasa,liczby:{realizacja:[100*w/p,zapis]}}])),
  N('J','trening był, ale bez pomiaru w mierze planu',[{funkcja:'ocena_wykonania',argumenty:{plan:{czas:{minuty:40}},wykonanie:{dystans:km(7)}},stan:'czesciowe',ocena:{klasa:'brak pomiaru',odbylSie:true},liczby:{wykonano:null}}]),
  N('J','plan bez celu',[{funkcja:'ocena_wykonania',argumenty:{plan:{},wykonanie:{dystans:km(5)}},stan:'brak danych',ocena:{klasa:'brak planu'}}]),
  N('J','bez dziennika osoby',[{funkcja:'ocena_wykonania',argumenty:{},stan:'brak danych'}]),
  // ── K. Dopowiedzenia przez narzędzie: wątek jest wartością ──
  N('K','inny czas',[{funkcja:'tempo',argumenty:{dystans:km(10),czas:{zapis:'46:36'}},stan:'policzone',liczby:{tempo:[279.6,'4:40/km']}},{dopowiedz:{zmiany:{czas:{minuty:45}}},stan:'policzone',funkcjaWyniku:'tempo',liczby:{tempo:[270,'4:30/km']}}]),
  N('K','półmaraton w tym tempie: wartość dokładna, nie zapis (XIX-02)',[{funkcja:'tempo',argumenty:{dystans:km(10),czas:{zapis:'46:36'}},stan:'policzone'},{dopowiedz:{funkcja:'czas',zmiany:{dystans:{nazwa:'półmaraton'}},odniesienia:{tempo:'tempo'}},stan:'policzone',funkcjaWyniku:'czas',liczby:{czas:[czas(POL,279.6),mmss(czas(POL,279.6))]}}]),
  N('K','porównanie z poprzednim wynikiem',[{funkcja:'tempo',argumenty:{dystans:km(10),czas:{zapis:'46:36'}},stan:'policzone'},{dopowiedz:{funkcja:'porownaj',zmiany:{b:{dystans:km(10),czas:{zapis:'46:44'}}},odniesienia:{'a.dystans':'argument:dystans','a.czas':'argument:czas'}},stan:'policzone',funkcjaWyniku:'porownaj',wniosek:{szybszy:'a'},liczby:{'różnica czasu':-8}}]),
  N('K','odpowiedź na brak pola',[{funkcja:'czas',argumenty:{dystans:km(10)},stan:'dopytaj',pole:'tempo'},{dopowiedz:{zmiany:{tempo:T('5:00')}},stan:'policzone',liczby:{czas:[3000,'50:00']}}]),
  N('K','odpowiedź na dwuznaczny zapis: obie propozycje',[{funkcja:'tempo',argumenty:{dystans:km(10),czas:{zapis:'46.40'}},stan:'dopytaj',pole:'czas',propozycje:2},{dopowiedz:{zmiany:{czas:{minuty:46,sekundy:40}}},stan:'policzone',liczby:{tempo:[280,'4:40/km']}}]),
  N('K','druga propozycja: 46,40 minuty',[{funkcja:'tempo',argumenty:{dystans:km(10),czas:{zapis:'46.40'}},stan:'dopytaj'},{dopowiedz:{zmiany:{czas:{minuty:46,sekundy:24}}},stan:'policzone',liczby:{tempo:[tempo(10000,46.4*60),'4:38/km']}}]),
  N('K','łańcuch trzech dopowiedzeń',[{funkcja:'czas',argumenty:{dystans:km(5),tempo:T('5:00')},stan:'policzone',liczby:{czas:1500}},{dopowiedz:{zmiany:{dystans:km(10)}},stan:'policzone',liczby:{czas:3000}},{dopowiedz:{zmiany:{tempo:T('4:30')}},stan:'policzone',liczby:{czas:2700}},{dopowiedz:{zmiany:{dystans:{nazwa:'maraton'}}},stan:'policzone',liczby:{czas:[czas(MAR,270),mmss(czas(MAR,270))]}}]),
  N('K','interwały: więcej powtórzeń',[{funkcja:'interwaly_plan',argumenty:{odcinki:[{powtorzenia:6,dystans:m(800),tempo:T('3:20'),przerwaCzas:{minuty:2}}]},stan:'policzone',liczby:{'czas odcinków':960,'czas przerw':600,'czas całego treningu':1560}},
    {dopowiedz:{zmiany:{odcinki:[{powtorzenia:8,dystans:m(800),tempo:T('3:20'),przerwaCzas:{minuty:2}}]}},stan:'policzone',liczby:{'czas odcinków':8*160,'czas przerw':7*120,'czas całego treningu':8*160+7*120}}]),
  N('K','bez wątku',[{dopowiedz:{zmiany:{czas:{minuty:45}}},stan:'dopytaj',pytanie:'brak wątku'}]),
  N('K','odniesienie do liczby, której nie było',[{funkcja:'tempo',argumenty:{dystans:km(10),czas:{zapis:'46:36'}},stan:'policzone'},{dopowiedz:{odniesienia:{tempo:'rekord'}},stan:'dopytaj',pytanie:'brak liczby w wątku'}])]

export function ocenRozmowe(odpowiedz,stan,{ma=[],nie=[],pytanie=false,stan:oczekiwanyStan=null}){
  const t=String(odpowiedz??''),brak=ma.filter(x=>!t.includes(x)),zakazane=nie.filter(x=>t.includes(x)),pyta=/\?|Podaj|Sprawdź/.test(t),zlyStan=oczekiwanyStan!==null&&stan!==null&&stan!==oczekiwanyStan
  return {ok:!brak.length&&!zakazane.length&&(!pytanie||pyta)&&!zlyStan,brak,zakazane,...(pytanie&&!pyta?{niePyta:true}:{}),...(zlyStan?{stan}:{})}
}
const blisko=(a,b)=>a===b||typeof a==='number'&&typeof b==='number'&&Math.abs(a-b)<=1e-3
export function ocenWynik(w,k){
  const bledy=[],l=n=>w.liczby?.find(x=>x.nazwa===n)
  if(w.stan!==k.stan)bledy.push('stan: '+w.stan+', miał być '+k.stan)
  if(k.funkcjaWyniku&&w.funkcja!==k.funkcjaWyniku)bledy.push('funkcja: '+w.funkcja)
  for(const [n,o] of Object.entries(k.liczby??{})){
    const [wartosc,zapis]=Array.isArray(o)?o:[o,undefined],x=l(n)
    if(!x){bledy.push('brak liczby „'+n+'”');continue}
    if(!blisko(x.wartosc,wartosc))bledy.push(n+': '+x.wartosc+', miało być '+wartosc)
    if(zapis!==undefined&&x.zapis!==zapis)bledy.push(n+': zapis „'+x.zapis+'”, miał być „'+zapis+'”')
    if(!x.jednostka||!x.podstawa&&x.wartosc!==null||!x.niepewnosc?.stan)bledy.push(n+': brak jednostki, podstawy albo niepewności')
  }
  for(const n of k.brak??[])if(l(n))bledy.push('liczba „'+n+'” nie powinna paść')
  for(const n of k.zalozenie??[])if(l(n)?.niepewnosc?.stan!=='założenie')bledy.push(n+': brak oznaczenia, że to założenie')
  for(const [p,v] of Object.entries(k.wniosek??{}))if(w.wniosek?.[p]!==v)bledy.push('wniosek.'+p+': '+w.wniosek?.[p])
  for(const [p,v] of Object.entries(k.ocena??{}))if(w.ocena?.[p]!==v)bledy.push('ocena.'+p+': '+w.ocena?.[p])
  if(k.oczekiwanaKlasa&&w.ocena?.klasa!==k.oczekiwanaKlasa)bledy.push('klasa: '+w.ocena?.klasa+', miała być '+k.oczekiwanaKlasa)
  if(k.pytanie&&w.pytanie?.co!==k.pytanie)bledy.push('pytanie: '+w.pytanie?.co)
  if(k.pole&&w.pytanie?.pole!==k.pole)bledy.push('pole pytania: '+w.pytanie?.pole)
  if(k.propozycje&&w.pytanie?.propozycje?.length!==k.propozycje)bledy.push('propozycje: '+w.pytanie?.propozycje?.length)
  if(k.stan!=='policzone'&&k.stan!=='czesciowe'&&(w.liczby??[]).some(x=>x.wartosc!==null))bledy.push('liczba mimo stanu '+k.stan)
  return bledy
}
