// Profile sezonowe (Sports Brain III): 24 syntetycznych zawodników, każdy z pełnym sezonem 52 tygodni (2025-12-22 … 2026-12-20).
// Żadna liczba nie pochodzi od prawdziwej osoby; generator jest deterministyczny. Profile różnią się tym, co w sezonie się działo i co po nim zostało
// w danych: progresją, przerwami (zgłoszoną niedostępnością, zgłoszeniem w dzienniku odczuć albo ciszą bez powodu), temperaturą, terenem, startami,
// planem i jego autorem, zmianą trenera, wpisami dopisanymi po czasie (RC XV-03, XXIV), drugim urządzeniem i zapisami niewiarygodnymi.
// Pola spoza dziennika One: zapisano (chwila dopisania wpisu), pomiary.temperatura, niedostepnosci (bez przyczyny: jest prywatna), zgloszenia
// (dzień i rodzaj; zakres zgody „zdrowie”), sprzedZgody (bieg sprzed zgody dla obecnego trenera, RC XXIV-01).
import {dodaj,dni} from './dziennik.mjs'
export const DZIS_SEZONU='2026-12-20',START_SEZONU='2025-12-22'
const los=z=>{let s=z>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=(t+Math.imul(t^t>>>7,61|t))^t;return ((t^t>>>14)>>>0)/4294967296}}
const NAZWA_PLANU={Spokojny:'Spokojny bieg',Długi:'Długi bieg',Tempo:'Bieg ciągły'},WSP={Spokojny:1,Regeneracja:1.06,Długi:1.03,Tempo:.86,Interwały:.95,Rytmy:.97,Podbiegi:1.08,Progresja:.93}
const T3={0:['Spokojny',7],2:['Spokojny',8],5:['Długi',13]},T4={0:['Spokojny',8],2:['Tempo',9],4:['Spokojny',8],6:['Długi',16]},T5={0:['Spokojny',10],1:['Interwały',10],3:['Spokojny',10],4:['Tempo',10],6:['Długi',22]},T6={0:['Spokojny',10],1:['Interwały',12],2:['Regeneracja',7],3:['Spokojny',11],4:['Tempo',12],6:['Długi',24]}
const S=(d,m,c,nazwa,x={})=>[d,m,c,nazwa,x]
// wzrost: mnożnik objętości na tydzień; postep: zmiana tempa spokojnego w s/km na tydzień; szansa: wykonanie jednostki; przerwy: [od, do, rodzaj];
// opoznione: udział wpisów dopisanych po 2 dobach; przesuniecia: jednostka zrobiona dzień później; inne: wykonanie wyraźnie inne niż plan.
const P={
  bazaRowna:{nazwa:'Równy sezon bez startów',opis:'Cztery biegi w tygodniu przez cały rok, stała objętość, własny plan, bez zawodów.',uklad:T4,tempo:345,tetno:146,maks:184,plan:'zawodnik',starty:[]},
  progresja:{nazwa:'Stała progresja',opis:'Objętość rośnie o około 1% tygodniowo, tempo spokojne poprawia się przez cały sezon, dwa starty na 10 km.',uklad:T4,tempo:360,tetno:150,maks:186,plan:'trener',wzrost:1.01,postep:-.5,pogoda:true,
    starty:[S('2026-05-10',10000,3010,'Dycha wiosenna',{temp:12}),S('2026-10-25',10000,2850,'Dycha jesienna',{temp:11})]},
  maratonDwa:{nazwa:'Dwa maratony w sezonie',opis:'Maraton wiosenny i jesienny z dwoma pełnymi przygotowaniami; drugie z większą objętością i dłuższymi biegami.',uklad:T5,tempo:325,tetno:144,maks:181,plan:'trener',pogoda:true,bloki:[['2026-01-19','2026-04-18',1],['2026-06-29','2026-10-03',1.18]],
    starty:[S('2026-04-19',42195,12960,'Maraton wiosenny',{temp:9}),S('2026-10-04',42195,12540,'Maraton jesienny',{temp:10})]},
  upal:{nazwa:'Ten sam bieg w chłodzie i w upale',opis:'Dwa starty na 10 km na tej samej trasie: kwiecień przy 8°C i lipiec przy 27°C. Wynik lipcowy jest słabszy przy tym samym treningu.',uklad:T4,tempo:330,tetno:148,maks:185,plan:'zawodnik',pogoda:true,
    starty:[S('2026-04-12',10000,2700,'Dycha nad rzeką',{temp:8}),S('2026-07-19',10000,2790,'Dycha nad rzeką',{temp:27})]},
  trasa:{nazwa:'Płaska trasa i trasa z podbiegami',opis:'Dwa półmaratony: płaski w marcu i pagórkowaty (410 m podejść) w październiku. Czas październikowy jest gorszy, tempo po płaskim lepsze.',uklad:T5,tempo:320,tetno:145,maks:183,plan:'trener',pogoda:true,postep:-.3,
    starty:[S('2026-03-22',21097.5,6000,'Półmaraton płaski',{temp:7,podejscia:40}),S('2026-10-11',21097.5,6090,'Półmaraton pagórkowaty',{temp:9,podejscia:410})]},
  kontuzja:{nazwa:'Przerwa po zgłoszeniu',opis:'Regularny trening, w czerwcu zgłoszenie w dzienniku odczuć i sześć tygodni bez biegania przy planie, który biegł dalej; potem powrót od połowy objętości.',uklad:T4,tempo:340,tetno:147,maks:185,plan:'trener',przerwy:[['2026-06-08','2026-07-19','zgloszenie']],planWPrzerwie:true,poPrzerwie:.5,
    starty:[S('2026-05-17',10000,2760,'Dziesiątka majowa'),S('2026-11-15',10000,2805,'Dziesiątka listopadowa')]},
  urlop:{nazwa:'Zgłoszona niedostępność',opis:'Dwie zgłoszone przerwy (luty i sierpień), w których plan trenera biegł dalej. Poza nimi plan wykonywany prawie w całości.',uklad:T4,tempo:350,tetno:149,maks:187,plan:'trener',przerwy:[['2026-02-09','2026-02-22','niedostepnosc'],['2026-08-03','2026-08-16','niedostepnosc']],planWPrzerwie:true,starty:[S('2026-09-27',10000,2910,'Dycha wrześniowa')]},
  cisza:{nazwa:'Przerwy bez powodu w danych',opis:'Trzy okresy po 2–4 tygodnie bez żadnego wpisu i bez zgłoszenia. Plan własny biegł dalej.',uklad:T3,tempo:380,tetno:null,plan:'zawodnik',przerwy:[['2026-03-02','2026-03-22','cisza'],['2026-06-15','2026-07-12','cisza'],['2026-10-05','2026-10-18','cisza']],planWPrzerwie:true,starty:[]},
  poczatek:{nazwa:'Pierwszy sezon od zera',opis:'Od stycznia marszobiegi, od wiosny trzy biegi w tygodniu, pierwsze 5 km w czerwcu i 10 km w październiku.',uklad:{1:['Spokojny',3],3:['Spokojny',3.5],5:['Spokojny',4.5]},tempo:460,tetno:null,plan:'zawodnik',wzrost:1.017,postep:-1.2,
    starty:[S('2026-06-14',5000,2010,'Pierwsza piątka'),S('2026-10-18',10000,4020,'Pierwsza dycha')]},
  zmianaTrenera:{nazwa:'Zmiana trenera w lipcu',opis:'Do 30 czerwca plan trenera A, od 1 lipca trenera B. Biegi sprzed zgody dla trenera B są oznaczone; trzy z nich dopisano po zmianie.',uklad:T5,tempo:315,tetno:143,maks:182,plan:'trener',zmiana:'2026-07-01',opoznione:.04,
    starty:[S('2026-05-24',10000,2520,'Dycha majowa'),S('2026-11-08',10000,2475,'Dycha listopadowa')]},
  poCzasie:{nazwa:'Wpisy dopisywane po czasie',opis:'Co czwarty bieg wpisany dwa dni po treningu. Rozliczenie liczy się z daty biegu, nie z daty wpisu.',uklad:T4,tempo:355,tetno:null,reczne:true,plan:'trener',opoznione:.25,starty:[S('2026-09-13',5000,1560,'Piątka wrześniowa')]},
  inaczej:{nazwa:'Robi co innego niż plan',opis:'Plan trenera wykonywany często krócej albo dłużej niż zapisano; co ósma jednostka przeniesiona na następny dzień.',uklad:T4,tempo:335,tetno:146,maks:184,plan:'trener',inne:.3,przesuniecia:.12,starty:[S('2026-06-07',10000,2700,'Dycha czerwcowa')]},
  opuszcza:{nazwa:'Opuszcza co trzecią jednostkę',opis:'Plan trenera na pięć dni, wykonanie około 65%. Żadnych zgłoszeń ani niedostępności.',uklad:T5,tempo:330,tetno:145,maks:183,plan:'trener',szansa:.65,starty:[S('2026-10-04',21097.5,6600,'Półmaraton jesienny')]},
  gory:{nazwa:'Sezon górski',opis:'Trening w terenie około 60 m podejść na kilometr, dwa starty górskie na różnych trasach. Żadnego wyniku z płaskiej trasy.',uklad:T4,tempo:400,tetno:146,maks:182,plan:'zawodnik',podejscia:60,teren:'Góry',
    starty:[S('2026-06-20',24000,10200,'Bieg górski 24 km',{teren:'Góry',podejscia:1400}),S('2026-09-12',42000,21600,'Maraton górski',{teren:'Góry',podejscia:2300})]},
  stadion:{nazwa:'Sezon na stadionie',opis:'Starty na 1500 m i 3000 m od maja do września, powtórzenia na stadionie, zimą hala.',uklad:{0:['Spokojny',8],1:['Interwały',7],3:['Rytmy',6],4:['Spokojny',7],6:['Długi',12]},tempo:290,tetno:142,maks:192,plan:'trener',postep:-.2,
    starty:[S('2026-05-16',1500,252,'Mityng majowy 1500 m',{teren:'Stadion'}),S('2026-06-27',3000,548,'Mityng 3000 m',{teren:'Stadion'}),S('2026-07-25',1500,247.5,'Mityng lipcowy 1500 m',{teren:'Stadion'}),S('2026-09-05',3000,539,'Mityng wrześniowy 3000 m',{teren:'Stadion'})]},
  bieznia:{nazwa:'Zima na bieżni',opis:'Od grudnia do lutego wszystkie biegi na bieżni mechanicznej: bez GPS i bez przewyższeń. Od marca na zewnątrz.',uklad:T4,tempo:350,tetno:150,maks:188,plan:'zawodnik',bieznia:['2025-12-22','2026-02-28'],starty:[S('2026-09-20',10000,2880,'Dycha wrześniowa')]},
  bezZegarka:{nazwa:'Cały sezon bez zegarka',opis:'Wpisy ręczne: dystans do pół kilometra, czas do minuty, co szósty wpis bez dystansu. Bez czasu ruchu, tętna i przewyższeń.',uklad:T3,tempo:400,tetno:null,ruch:false,reczne:true,plan:'zawodnik',starty:[S('2026-05-31',5000,1800,'Bieg osiedlowy'),S('2026-09-13',5000,1740,'Bieg osiedlowy')]},
  dwaZegarki:{nazwa:'Zmiana zegarka i telefon obok',opis:'Do czerwca jeden zegarek, od lipca nowy; od września ten sam bieg zapisuje też telefon. Nowy zegarek mierzy dystans o 1,5% dłuższy.',uklad:T4,tempo:325,tetno:145,maks:184,plan:'zawodnik',nowyZegarek:'2026-07-01',drugie:'2026-09-01',starty:[S('2026-04-26',10000,2640,'Dycha kwietniowa'),S('2026-10-11',10000,2610,'Dycha październikowa')]},
  bledy:{nazwa:'Zegarek z błędami',opis:'W sezonie jest siedem zapisów niewiarygodnych: skok GPS, czas ruchu dłuższy od całkowitego, tętno 245, dwa nakładające się zapisy, zerowy dystans, 480 m podejść na kilometr.',uklad:T4,tempo:340,tetno:147,maks:185,plan:'zawodnik',
    bledy:[['2026-02-11','skok'],['2026-03-18','ruch'],['2026-04-22','tetno'],['2026-05-13','naklad'],['2026-06-17','zero'],['2026-08-19','podejscia'],['2026-09-16','skok']],starty:[S('2026-10-25',10000,2730,'Dycha październikowa')]},
  nieregularny:{nazwa:'Bardzo nieregularny sezon',opis:'Biega, kiedy może: średnio co trzeci zaplanowany dzień, z ciszą po kilka tygodni. Bez planu i startów.',uklad:T3,tempo:390,tetno:null,plan:null,szansa:.33,starty:[]},
  skok:{nazwa:'Gwałtowny wzrost objętości',opis:'Do sierpnia trzy biegi w tygodniu, od września pięć i dwukrotnie więcej kilometrów. Start w półmaratonie w listopadzie.',uklad:T3,tempo:350,tetno:150,maks:186,plan:'zawodnik',pozniej:['2026-08-31',T5],starty:[S('2026-11-22',21097.5,6480,'Półmaraton listopadowy')]},
  wieloboj:{nazwa:'Bieganie obok roweru',opis:'Trzy biegi i dwa treningi rowerowe w tygodniu; w dni roweru plan biegowy bywa opuszczany.',uklad:T4,tempo:345,tetno:142,maks:180,plan:'zawodnik',rower:[2,5],szansa:.8,starty:[S('2026-08-30',10000,2820,'Dycha sierpniowa')]},
  ultra:{nazwa:'Sezon ultra',opis:'Duża objętość, długie biegi do 40 km, start na 50 km w czerwcu i 80 km we wrześniu na różnych trasach.',uklad:{0:['Spokojny',12],1:['Tempo',12],3:['Spokojny',14],5:['Spokojny',12],6:['Długi',34]},tempo:345,tetno:140,maks:178,plan:'trener',podejscia:18,
    starty:[S('2026-06-06',50000,19800,'Ultra 50 km',{podejscia:900}),S('2026-09-19',80000,36000,'Ultra 80 km',{podejscia:2100})]},
  bezPlanu:{nazwa:'Bez planu, trzy starty na 5 km',opis:'Biega bez planu cztery razy w tygodniu; trzy starty na 5 km na tej samej płaskiej trasie przy podobnej pogodzie.',uklad:T4,tempo:330,tetno:148,maks:186,plan:null,postep:-.35,pogoda:true,
    starty:[S('2026-03-29',5000,1320,'Parkowa piątka',{temp:10}),S('2026-06-28',5000,1296,'Parkowa piątka',{temp:13}),S('2026-10-04',5000,1275,'Parkowa piątka',{temp:11})]}}
export const PROFILE_SEZONU=Object.keys(P)
export const opisSezonu=k=>({klucz:k,nazwa:P[k].nazwa,opis:P[k].opis})
const tempDnia=(d,r)=>Math.round((9+11*Math.sin(2*Math.PI*(dni('2026-01-01',d)-110)/365)+(r()-.5)*6)*10)/10
// ziarno: przesunięcie generatora; ten sam klucz z innym ziarnem daje innego zawodnika tego samego typu (badanie obciążenia dla 500 osób).
// Przypadki graniczne: ręcznie ułożone małe dzienniki, w których wartość stoi dokładnie na progu albo tuż obok niego.
const G=(d,metry,czas,x={})=>({dostawca:'biegamy',wersja:1,strefa:'Europe/Warsaw',zrodlo:'gps',utc:Date.parse(d+'T08:00:00Z')+(x.plus??0),dzien:d,metry,czas,ruch:x.ruch===undefined?czas:x.ruch,grupa:'bieg',rodzaj:x.rodzaj??'Spokojny',szczegoly:x.start?{zawody:true}:{},
  ...(x.nazwa?{nazwa:x.nazwa}:{}),zapisano:Date.parse(d+'T08:00:00Z')+(x.plus??0)+(x.pozniej??1800000),pomiary:{...(x.up!==undefined?{podejscia:x.up}:{}),...(x.temp!==undefined?{temperatura:x.temp}:{}),...(x.hr!==undefined?{tetno:x.hr}:{})},id:d+'-'+(x.plus??0)})
const J=(d,metry,typ='Spokojny bieg')=>({id:'j-'+d,data:d,typ,cel:{metry,sekundy:null},stan:'niewykonany',autor:'trener'})
const para=(a,b)=>[G('2026-04-12',10000,2700,{start:true,nazwa:'Dycha',...a}),G('2026-10-11',10000,2690,{start:true,nazwa:'Dycha',...b})]
const GRANICZNE={
  'granica-70':{opis:'Realizacja dokładnie 70% i 130% celu oraz o metr obok',zapisy:[G('2026-11-02',7000,2400),G('2026-11-03',7001,2400),G('2026-11-04',13000,4400),G('2026-11-05',12999,4400)],jednostki:['2026-11-02','2026-11-03','2026-11-04','2026-11-05'].map(d=>J(d,10000))},
  'granica-temp-5':{opis:'Dwa starty z różnicą temperatury dokładnie 5°C',zapisy:para({temp:10,up:60},{temp:15,up:60})},
  'granica-temp-51':{opis:'Dwa starty z różnicą temperatury 5,1°C',zapisy:para({temp:10,up:60},{temp:15.1,up:60})},
  'granica-podejscia-5':{opis:'Dwa starty z różnicą podejść dokładnie 5 m/km',zapisy:para({temp:10,up:60},{temp:10,up:110})},
  'granica-podejscia-51':{opis:'Dwa starty z różnicą podejść 5,1 m/km',zapisy:para({temp:10,up:60},{temp:10,up:111})},
  'granica-dystans':{opis:'Drugi start zmierzony dokładnie o 1% dłużej',zapisy:para({temp:10,up:60},{temp:10,up:60}).map((z,i)=>i?{...z,metry:10100}:z)},
  'granica-dystans-101':{opis:'Drugi start zmierzony o 1,01% dłużej',zapisy:para({temp:10,up:60},{temp:10,up:60}).map((z,i)=>i?{...z,metry:10101}:z)},
  'granica-tempo':{opis:'Tempo dokładnie na granicy zakresu i tuż za nią; sprint na 400 m i na 401 m',zapisy:[G('2026-11-02',1000,120),G('2026-11-03',1000,119.9),G('2026-11-04',400,36),G('2026-11-05',401,40),G('2026-11-06',1000,1200),G('2026-11-07',1000,1200.5),G('2026-11-08',8000,2800)]},
  'granica-naklad':{opis:'Drugi zapis zaczyna się dokładnie w chwili końca pierwszego, trzeci sekundę przed końcem drugiego',zapisy:[G('2026-11-02',5000,1800),G('2026-11-02',3000,1200,{plus:1800000}),G('2026-11-02',2000,800,{plus:2999000})]},
  'granica-opoznienie':{opis:'Wpis dopisany dokładnie po 48 godzinach i milisekundę wcześniej; czas ruchu dłuższy o sekundę i o 1,5 s',zapisy:[G('2026-11-02',8000,2800,{pozniej:172800000}),G('2026-11-03',8000,2800,{pozniej:172799999}),G('2026-11-04',8000,2800,{ruch:2801}),G('2026-11-05',8000,2800,{ruch:2801.5})],jednostki:['2026-11-02','2026-11-03','2026-11-04','2026-11-05'].map(d=>J(d,8000))},
  'granica-przesuniecie':{opis:'Jednostka niewykonana, a dzień później bieg 70% celu (nie liczy się) i w innym tygodniu 70,01% (liczy się); start trzy dni po jednostce',
    zapisy:[G('2026-11-03',7000,2500),G('2026-11-10',7001,2500),G('2026-11-19',10000,2700,{start:true})],jednostki:[J('2026-11-02',10000),J('2026-11-09',10000),J('2026-11-16',10000),J('2026-11-17',10000)]},
  'granica-tetno':{opis:'Tętno 30 i 230 zostaje, 29 i 231 jest pomijane; podejścia dokładnie 300 m/km zostają, 301 nie',zapisy:[G('2026-11-02',8000,2800,{hr:30}),G('2026-11-03',8000,2800,{hr:230}),G('2026-11-04',8000,2800,{hr:29}),G('2026-11-05',8000,2800,{hr:231}),G('2026-11-06',1000,600,{up:300}),G('2026-11-07',1000,600,{up:301})]},
  'granica-pusty':{opis:'Pusty dziennik i pusty plan',zapisy:[]}}
export const PRZYPADKI_GRANICZNE=Object.keys(GRANICZNE)
export function sezon(klucz,{dzis=DZIS_SEZONU,ziarno=0}={}){
  if(GRANICZNE[klucz])return {klucz,nazwa:klucz,opis:GRANICZNE[klucz].opis,dzis,maks:null,zapisy:GRANICZNE[klucz].zapisy,jednostki:GRANICZNE[klucz].jednostki??[],treningi:[],regeneracja:null,odczucia:null,niedostepnosci:[],zgloszenia:[]}
  const p=P[klucz],r=los(1000+PROFILE_SEZONU.indexOf(klucz)*97+ziarno*7919),zapisy=[],jednostki=[],niedostepnosci=[],zgloszenia=[],ile=dni(START_SEZONU,dzis),os=ziarno?1+(r()-.5)*.16:1
  let nr=0
  const chwila=(d,g)=>Date.parse(d+'T'+String(g).padStart(2,'0')+':00:00Z'),zapis=z=>{zapisy.push({dostawca:'biegamy',wersja:1,strefa:'Europe/Warsaw',...z,id:z.id??String(++nr)});return zapisy.at(-1)}
  for(const [a,b,rodzaj] of p.przerwy??[]){if(rodzaj==='niedostepnosc')niedostepnosci.push({od:a,do:b});if(rodzaj==='zgloszenie')zgloszenia.push({dzien:a,rodzaj:'ból'})}
  let przeniesiona=null
  for(let i=0;i<=ile+6;i++){
    const d=dodaj(START_SEZONU,i),dt=(new Date(d+'T12:00:00Z').getUTCDay()+6)%7,tydz=Math.floor(i/7),start=p.starty.find(s=>s[0]===d),przyszly=d>dzis,temp=tempDnia(d,r)
    const wPrzerwie=p.przerwy?.some(([a,b])=>d>=a&&d<=b),po=p.przerwy?.filter(([,b])=>d>b).at(-1),autor=p.plan==='trener'&&p.zmiana?(d<p.zmiana?'trener':'trener'):p.plan
    const zegarek=p.nowyZegarek&&d>=p.nowyZegarek?1.015:1,naBiezni=p.bieznia&&d>=p.bieznia[0]&&d<=p.bieznia[1],dopisz=u=>p.opoznione&&r()<p.opoznione?{zapisano:u+2*86400000+3600000}:{zapisano:u+1800000}
    const wspolne=u=>({...dopisz(u),...(p.zmiana&&d<p.zmiana?{sprzedZgody:true}:{})})
    if(start&&!przyszly){
      const [,m,c,nazwa,s]=start,naStadionie=s.teren==='Stadion',u=chwila(d,10),czas=ziarno?Math.round(c*os*10)/10:c
      zapis({zrodlo:p.reczne?'recznie':'gps',utc:u,dzien:d,metry:naStadionie||p.reczne?m:Math.round(m*1.004*zegarek),czas,ruch:p.ruch===false?null:czas,grupa:'bieg',rodzaj:'Start',nazwa,szczegoly:{zawody:true,...(s.teren?{teren:s.teren}:{})},...wspolne(u),
        ...(p.tetno||s.podejscia!==undefined||s.temp!==undefined?{pomiary:{...(p.tetno?{tetno:Math.round(p.maks*.93),tetnoMaks:p.maks-2}:{}),...(s.podejscia!==undefined?{podejscia:s.podejscia}:naStadionie?{podejscia:0}:p.tetno&&!p.reczne?{podejscia:Math.round(m/1000*6)}:{}),...(s.temp!==undefined?{temperatura:s.temp}:{})}}:{})})
      if(p.plan)jednostki.push({id:'j-'+klucz+'-'+d,data:d,typ:'Start',cel:{metry:Math.round(m),sekundy:null},stan:'wykonany',autor,...(p.zmiana?{trener:d<p.zmiana?'A':'B'}:{})})
      continue
    }
    if(p.rower?.includes(dt)&&!przyszly&&!wPrzerwie&&r()<.85)zapis({zrodlo:'gps',utc:chwila(d,7),dzien:d,metry:Math.round(28000+r()*14000),czas:Math.round(4200+r()*1800),ruch:null,grupa:'inne',rodzaj:'Rower',szczegoly:{},zapisano:chwila(d,9)})
    const uklad=p.pozniej&&d>=p.pozniej[0]?p.pozniej[1]:p.uklad,u=uklad[dt]
    if(przeniesiona&&!u&&!przyszly&&!wPrzerwie){const [rodzaj,metryPlan]=przeniesiona;przeniesiona=null;bieg(rodzaj,metryPlan,null)}
    else if(!u)przeniesiona=null
    if(!u||(wPrzerwie&&!p.planWPrzerwie))continue
    const [rodzaj,km]=u,doStartu=p.starty.map(s=>dni(d,s[0])).filter(x=>x>0&&x<=14).sort((a,b)=>a-b)[0],blok=p.bloki?.find(([a,b])=>d>=a&&d<=b)
    const skala=(tydz%4===3?.8:1)*(p.wzrost?Math.min(2.2,p.wzrost**tydz):1)*(po&&p.poPrzerwie?Math.min(1,p.poPrzerwie+dni(po[1],d)/7*.06):1)*(doStartu?(doStartu<=7?.55:.8):1)*(p.bloki?(blok?blok[2]*Math.min(1.25,.75+dni(blok[0],d)/7*.05):.7):1)*os
    const metryPlan=Math.max(1000,Math.round(km*skala*10)*100),idJ='j-'+klucz+'-'+d
    if(p.plan)jednostki.push({id:idJ,data:d,typ:NAZWA_PLANU[rodzaj]??rodzaj,cel:{metry:metryPlan,sekundy:null},stan:przyszly?'zaplanowany':'niewykonany',autor,...(p.zmiana?{trener:d<p.zmiana?'A':'B'}:{})})
    if(przyszly||wPrzerwie)continue
    if(r()>(p.szansa??.93))continue
    if(p.przesuniecia&&r()<p.przesuniecia&&!uklad[(dt+1)%7]){przeniesiona=[rodzaj,metryPlan];continue}
    bieg(rodzaj,metryPlan,p.plan?jednostki.at(-1):null)
    function bieg(rodzaj,metryPlan,j){
      const inne=p.inne&&r()<p.inne?(r()<.5?.55+r()*.12:1.32+r()*.2):1,tempo=(p.tempo+(p.postep??0)*tydz)*os*(WSP[rodzaj]??1)*(p.pogoda&&temp>18?1+(temp-18)*.008:1)
      const surowe=Math.round(metryPlan*inne*(.96+r()*.08)*zegarek),bezDystansu=p.reczne&&p.ruch===false&&zapisy.length%6===5,metry=p.reczne?Math.max(500,Math.round(surowe/500)*500):surowe
      const ruch=Math.round(metry*tempo/1000/zegarek*(1+(r()-.5)*.04)),postoj=r()<.3?Math.round(20+r()*160):0,czas=p.reczne?Math.max(60,Math.round((ruch+postoj)/60)*60):ruch+postoj,u=chwila(d,dt>=5?9:17)
      const tetno=p.tetno?Math.round(p.tetno*({Tempo:1.14,Interwały:1.1,Rytmy:1.06,Podbiegi:1.08,Długi:1.02,Regeneracja:.95}[rodzaj]??1)+(p.pogoda&&temp>18?(temp-18)*.6:0)+(r()-.5)*4):null
      const z=zapis({zrodlo:p.reczne?'recznie':naBiezni?'bieznia':'gps',utc:u,dzien:d,metry:bezDystansu?null:metry,czas,ruch:p.ruch===false||p.reczne?null:ruch,grupa:'bieg',rodzaj,szczegoly:{...(naBiezni?{teren:'Bieżnia mechaniczna'}:p.teren?{teren:p.teren}:{})},...wspolne(u),
        ...(tetno||p.podejscia||p.pogoda?{pomiary:{...(tetno?{tetno,tetnoMaks:Math.round(tetno*1.09)}:{}),...(naBiezni||p.reczne?{}:{podejscia:Math.round(metry/1000*(p.podejscia??5)*(.8+r()*.4))}),...(p.pogoda&&!naBiezni?{temperatura:temp}:{})}}:{})})
      const blad=p.bledy?.find(b=>b[0]===d)?.[1]
      if(blad==='skok')z.metry=metry*3
      if(blad==='ruch')z.ruch=czas+240
      if(blad==='tetno')z.pomiary.tetno=245
      if(blad==='zero'){z.metry=0;z.ruch=0}
      if(blad==='podejscia')z.pomiary.podejscia=Math.round(metry/1000*480)
      if(blad==='naklad')zapis({...z,id:undefined,utc:u+600000,metry:Math.round(metry*.4),czas:Math.round(czas*.4),ruch:Math.round(ruch*.4)})
      if(j)j.stan='wykonany'
      if(p.drugie&&d>=p.drugie)zapisy.push({...z,dostawca:'telefon',id:'t-'+z.id,utc:u+15000,metry:Math.round(metry*1.006),czas:czas+5,ruch:ruch+3,pomiary:undefined,...(zapisy.filter(x=>x.dostawca==='telefon').length%2?{duplikatOd:'biegamy/'+z.id}:{})})
    }
  }
  return {klucz,nazwa:p.nazwa,opis:p.opis,dzis,maks:p.maks??null,zapisy,jednostki,treningi:[],regeneracja:null,odczucia:null,niedostepnosci,zgloszenia,...(p.zmiana?{zmianaTrenera:{dzien:p.zmiana,poprzedni:'A',obecny:'B'}}:{})}
}
