// Forma sportowa: trend wydolności, tempo wobec tętna, dryf, ekonomia, tempo progowe i prognozy. Wzory są w One i w regułach wspólnych:
// forma.mjs (prognozy 5 km–maraton), nauka.mjs (tempo progowe, strefy, dryf, ekonomia), reguly-treningow.mjs (trend efektywności tlenowej).
// Nowe są tylko: prognozy 1 km i 3 km (te same wykładniki, opisane niżej) i długość kroku z kadencji. Każde wyliczenie umie odmówić.
import riegel from '../../js/riegel.js'
import {prognozy as prognozyOne,DYSTANSE as CZTERY,GORNY,SWIEZY,SIEGA} from '../forma.mjs'
import {progowe,strefy,dryf,ekonomia} from '../nauka.mjs'
import {okresy,trend} from '../nauka-okresow.mjs'
import {zPlanu,metryTreningu,sekundyTreningu,czasTreningu} from '../rodzaje.mjs'
import {naDystansie} from '../rekordy.mjs'
import {trendEfPct} from '../../supabase/functions/_shared/reguly-treningow.mjs'
import {fakt,srodowisko,biegowe,pomiar,dodaj,dni,zaokr,powod} from './dziennik.mjs'

// Wyniki, z których wolno prognozować: cały bieg na dystansie (pełny do +2%), z zawodów albo z treningu. Bieżnia, World i start treningowy (luzno) odpadają.
export const KOTWICE={'1 km':1000,'1500 m':1500,'mila':1609.344,'3 km':3000,...CZTERY}
export const CELE={'1 km':1000,'3 km':3000,...CZTERY}
export function wyniki(wpisy){
  return wpisy.filter(w=>biegowe(w)&&['bieg','zawody','stadion'].includes(srodowisko(w))&&!w.szczegoly?.luzno&&metryTreningu(w)!==null&&czasTreningu(w)!==null).flatMap(w=>{
    const d=Object.entries(KOTWICE).find(([,m])=>naDystansie(w.metry,m))
    return d?[{dystans:d[0],czas:w.czas,dzien:w.dzien,skad:srodowisko(w)==='zawody'?'zawody':'dziennik',metry:w.metry,id:w.dostawca+'/'+w.id,podejsciaNaKm:typeof w.pomiary?.podejscia==='number'?w.pomiary.podejscia*1000/w.metry:null}]:[]
  })
}
// Daleka ekstrapolacja: stara aplikacja BiegaMy rozszerzała przedział wykładnika do 1,15, gdy dystanse różnią się co najmniej trzykrotnie.
// Tu ten sam przedział obowiązuje już powyżej zasięgu One (2,2×), a powyżej 5× prognozy nie ma.
export const DALEKI=1.15,NAJDALEJ=5
function krotkie(l,dzis,nazwa){
  const m=CELE[nazwa],baza=l.filter(w=>w.dystans!==nazwa)
  const z=baza.map(w=>({...w,razy:Math.max(KOTWICE[w.dystans]/m,m/KOTWICE[w.dystans])})).filter(w=>w.razy<=NAJDALEJ).sort((a,b)=>a.razy-b.razy||a.czas-b.czas)[0]
  if(!z)return {dystans:nazwa,od:null}
  const t=przedzial(z.czas,m/KOTWICE[z.dystans],z.razy)
  return {dystans:nazwa,od:t[0],do:t[1],razy:z.razy,zrodlo:{dystans:z.dystans,czas:z.czas,dzien:z.dzien,skad:z.skad}}
}
const przedzial=(czas,k,razy)=>[riegel.WYKLADNIK,razy<=SIEGA?GORNY:DALEKI].map(w=>Math.round(czas*k**w)).sort((a,b)=>a-b)
// Prognoza z jednego wyniku podanego wprost (kalkulator Wiesława). Te same wykładniki i te same granice co wyżej: na 5 km, 10 km, półmaraton i maraton
// One prognozuje tylko z dystansu do 2,2 raza innego; na pozostałe dystanse przedział rozszerza się powyżej 2,2 raza, a powyżej 5 razy prognozy nie ma.
export function prognozaZWyniku({metry,czas},cel){
  const razy=Math.max(metry/cel,cel/metry),glowny=Object.values(CZTERY).some(m=>naDystansie(cel,m)),granica=glowny?SIEGA:NAJDALEJ
  if(!(razy>1))return {od:null,powod:'wynik jest z tego samego dystansu: to wynik, nie prognoza'}
  if(razy>granica)return {od:null,razy,powod:'wynik jest z dystansu ponad '+granica.toLocaleString('pl-PL')+' razy innego'}
  const t=przedzial(czas,cel/metry,razy)
  return {od:t[0],do:t[1],razy,daleko:razy>SIEGA,wykladniki:[riegel.WYKLADNIK,razy<=SIEGA?GORNY:DALEKI]}
}
// Do prognozy staje tylko najszybszy świeży wynik z każdego dystansu, osobno z zawodów i z treningu. Najpierw liczymy z zawodów; trening jest źródłem
// dopiero wtedy, gdy żaden start nie sięga dystansu. Prognoza z treningu wolniejsza niż świeży wynik osoby na tym dystansie nie jest prognozą: odmawiamy.
// Sam wzór i wybór najbliższego dystansu zostają w One (forma.mjs: prognozy); tu jest tylko lista wyników, które do niego trafiają.
export const najlepsze=(l,dzis)=>Object.values(Object.groupBy(l.filter(w=>w.dzien<=dzis&&dni(w.dzien,dzis)<=SWIEZY),w=>w.dystans)).map(x=>x.sort((a,b)=>a.czas-b.czas)[0])
// Wzór Riegela opisuje płaską trasę. Wynik z trasy górskiej (od 30 m podejść na kilometr, czyli średnio 3%) nie jest podstawą prognozy; wynik z trasy
// pofałdowanej (od 10 m na kilometr) zostaje, ale prognoza niesie ograniczenie. Oba progi są umową modułu, nie wynikiem badań (WIARYGODNOSC.md).
export const TEREN=Object.freeze({gorski:30,pofaldowany:10})
export function prognozy(wpisy,dzis){
  const wszystkie=wyniki(wpisy),l=wszystkie.filter(w=>!(w.podejsciaNaKm>=TEREN.gorski)),gorskich=wszystkie.length-l.length,zrodla=[najlepsze(l.filter(w=>w.skad==='zawody'),dzis),najlepsze(l.filter(w=>w.skad!=='zawody'),dzis)]
  const licz=(nazwa,baza)=>Object.hasOwn(CZTERY,nazwa)?prognozyOne(baza.filter(w=>Object.hasOwn(CZTERY,w.dystans)),dzis).find(p=>p.dystans===nazwa):krotkie(baza,dzis,nazwa)
  return Object.keys(CELE).map(nazwa=>{
    const wlasny=najlepsze(l.filter(w=>w.dystans===nazwa),dzis)[0]??null
    let p=licz(nazwa,zrodla[0]),odmowa=null
    if(p.od===null){p=licz(nazwa,zrodla[1]);if(p.od!==null&&wlasny&&wlasny.czas<p.od){odmowa='jedyny wynik źródłowy pochodzi z treningu i daje czas wolniejszy niż świeży wynik na tym dystansie';p={dystans:nazwa,od:null}}}
    const daleko=p.razy>SIEGA,z=p.zrodlo,zr=z?l.find(w=>w.dystans===z.dystans&&w.czas===z.czas&&w.dzien===z.dzien):null
    return {dystans:nazwa,metry:CELE[nazwa],
      prognoza:fakt('prognoza: '+nazwa,p.od===null?null:Math.round((p.od+p.do)/2),'s',{zrodlo:p.od===null?null:'wzór Riegela z wyniku: '+z.dystans+' '+z.czas+' s ('+z.skad+', '+z.dzien+')',okres:p.od===null?null:{od:z.dzien,do:dzis},biegow:p.od===null?0:1,
        zakres:p.od===null?undefined:{od:p.od,do:p.do},podstawa:p.od===null?null:daleko?'daleka ekstrapolacja':'bliski dystans',
        powod:odmowa??'brak wyniku z ostatnich '+SWIEZY+' dni na dystansie do '+(Object.hasOwn(CZTERY,nazwa)?SIEGA:NAJDALEJ).toLocaleString('pl-PL')+' razy krótszym albo dłuższym'+(gorskich?'; wyniki z tras górskich (od '+TEREN.gorski+' m podejść na kilometr) nie są podstawą prognozy na płaską trasę':'')}),
      wynik:wlasny,
      ograniczenia:p.od===null?[]:['prognoza zakłada trening dopasowany do dystansu, płaską trasę i dobrą pogodę',...(daleko?['wynik źródłowy jest z dystansu ponad '+SIEGA.toLocaleString('pl-PL')+' razy innego: przedział jest szeroki']:[]),...(dni(z.dzien,dzis)>90?['wynik źródłowy ma ponad 90 dni']:[]),...(z.skad!=='zawody'?['wynik źródłowy pochodzi z treningu, nie z zawodów']:[]),...(zr?.podejsciaNaKm>=TEREN.pofaldowany?['wynik źródłowy jest z trasy z podejściami ('+Math.round(zr.podejsciaNaKm)+' m na kilometr): na płaskiej trasie wynik byłby inny']:[])]}
  })
}
// One wybiera do progu wynik trwający najbliżej godziny. Gdy na liście stoi spokojny trening na 10 km obok startu na 10 km, wygrywa trening i próg wychodzi
// w tempie rozbiegania. Dlatego do One idą najpierw wyniki z zawodów, a z treningu dopiero wtedy, gdy startów nie ma (zgłoszone integratorowi: INTEGRACJA.md).
export function prog(wpisy,dzis){
  const l=wyniki(wpisy).filter(w=>Object.hasOwn(CZTERY,w.dystans)),zaw=najlepsze(l.filter(w=>w.skad==='zawody'),dzis),p=progowe(zaw.length?zaw:najlepsze(l,dzis),dzis),jest=p.stan==='policzone'
  return {tempo:fakt('tempo progowe',jest?p.tempo:null,'s/km',{zrodlo:jest?'tempo na godzinę biegu, wzór Riegela z wyniku: '+p.zrodlo.dystans+' '+p.zrodlo.czas+' s ('+p.zrodlo.skad+', '+p.zrodlo.dzien+')':null,okres:jest?{od:p.zrodlo.dzien,do:dzis}:null,biegow:jest?1:0,zakres:jest?{od:p.od,do:p.do}:undefined,powod:powod(p)}),strefy:jest?strefy(p.tempo):null,ograniczenia:jest&&p.zrodlo.skad!=='zawody'?['wynik źródłowy pochodzi z treningu, nie z zawodów: próg może być zaniżony']:[]}
}
// Efektywność tlenowa jednego spokojnego biegu: prędkość na uderzenie serca, wzór starej aplikacji (m/s ÷ tętno × 1000). Granice jak tam:
// tętno 80–200, tempo 150–720 s/km. Trend liczy wspólna funkcja trendEfPct: procent na 90 dni, od 5 punktów.
const SPOKOJNE=new Set(['Spokojny','Regeneracja','Długi'])
export function efektywnosc(wpisy,od,koniec){
  return wpisy.filter(w=>biegowe(w)&&srodowisko(w)!=='bieżnia'&&w.dzien>=od&&w.dzien<=koniec&&SPOKOJNE.has(zPlanu(w.rodzaj))).flatMap(w=>{
    const m=metryTreningu(w),s=sekundyTreningu(w),h=pomiar(w,'tetno'),tempo=m&&s?s*1000/m:null
    return tempo&&h&&h>=80&&h<=200&&tempo>=150&&tempo<=720?[{dzien:w.dzien,tempo:Math.round(tempo),tetno:h,ef:zaokr(1000/tempo/h*1000,2),id:w.dostawca+'/'+w.id}]:[]
  })
}
const PIEC=5
export function trendWydolnosci(wpisy,dzis,ileDni=90){
  const od=dodaj(dzis,1-ileDni),okres={od,do:dzis},p=efektywnosc(wpisy,od,dzis),wszystkie=wpisy.filter(w=>biegowe(w)&&w.dzien>=od&&w.dzien<=dzis&&SPOKOJNE.has(zPlanu(w.rodzaj))).length
  const t=trendEfPct(p.map(x=>({x:dni(od,x.dzien),y:x.ef}))),mies=okresy({wpisy:wpisy.filter(biegowe),dzis,skala:'miesiac',ile:6}),tt=trend(mies.filter(m=>!m.trwa&&!m.niepelny).map(m=>m.tempoSpokojne?.tempo??null))
  return {punkty:p,
    efektywnosc:fakt('trend efektywności tlenowej',t,'% na 90 dni',{zrodlo:'spokojne biegi z tętnem: prędkość ÷ tętno, regresja liniowa (reguly-treningow.mjs)',okres,biegow:p.length,pokrycie:wszystkie?p.length/wszystkie:null,powod:'za mało danych: jest '+p.length+', trzeba '+PIEC+' (spokojnych biegów z tętnem w '+ileDni+' dniach)'}),
    // Bez tętna zostaje samo tempo spokojnych biegów miesiąc po miesiącu, na jednej podstawie pomiaru (One).
    tempoSpokojnych:{miesiace:mies.map(m=>({od:m.od,do:m.do,trwa:m.trwa,niepelny:m.niepelny,tempo:m.tempoSpokojne?.tempo??null,biegow:m.tempoSpokojne?.biegow??0,podstawa:m.tempoSpokojne?.podstawa??null})),
      trend:fakt('zmiana tempa spokojnych biegów',tt.stan==='policzone'?zaokr(tt.naOkres,1):null,'s/km na miesiąc',{zrodlo:'nauka-okresow.mjs (One): prosta najmniejszych kwadratów przez pełne miesiące',okres:mies.length?{od:mies[0].od,do:mies.at(-1).do}:null,biegow:tt.okresow??null,powod:'za mało danych: jest '+(tt.jest??0)+', trzeba '+(tt.trzeba??4)+' (pełnych miesięcy z co najmniej 3 spokojnymi biegami)'})}}
}
// Tempo wobec tętna w dwóch oknach: to samo tętno przy szybszym tempie to sygnał poprawy. Porównanie tylko wtedy, gdy oba okna mają dość biegów.
export function tempoDoTetna(wpisy,dzis,okno=42){
  const o=(a,z)=>{const od=dodaj(dzis,a),ko=dodaj(dzis,z),p=efektywnosc(wpisy,od,ko),n=p.length;return {od,do:ko,biegow:n,tempo:n?Math.round(p.reduce((s,x)=>s+x.tempo,0)/n):null,tetno:n?Math.round(p.reduce((s,x)=>s+x.tetno,0)/n):null,ef:n?zaokr(p.reduce((s,x)=>s+x.ef,0)/n,2):null}}
  const teraz=o(1-okno,0),wcz=o(1-2*okno,-okno),dosc=teraz.biegow>=3&&wcz.biegow>=3
  return {teraz,wczesniej:wcz,zmiana:fakt('zmiana efektywności tlenowej',dosc?zaokr((teraz.ef-wcz.ef)/wcz.ef*100,1):null,'%',{zrodlo:'średnia efektywność spokojnych biegów z tętnem w dwóch oknach po '+okno+' dni',okres:{od:wcz.od,do:teraz.do},biegow:teraz.biegow+wcz.biegow,powod:'za mało danych: w oknach jest '+teraz.biegow+' i '+wcz.biegow+' spokojnych biegów z tętnem, trzeba po 3',zmiana:dosc?{teraz:teraz.ef,wczesniej:wcz.ef}:undefined})}
}
// Dryf tętna i ekonomia jednego biegu ciągłego z jego okrążeń ({metry,sekundy,tetno}); długość kroku z kadencji, gdy jest.
export function biegCiagly(w){
  const lapy=w.pomiary?.okrazenia??null,okres={od:w.dzien,do:w.dzien},zr='okrążenia zapisu '+w.dostawca+'/'+w.id,d=lapy?dryf(lapy):null,e=lapy?ekonomia(lapy):null,m=metryTreningu(w),s=sekundyTreningu(w),k=pomiar(w,'kadencja')
  return {dryf:fakt('dryf tętna',d?.stan==='policzone'?d.dryf:null,'%',{zrodlo:zr,okres,biegow:1,powod:lapy?powod(d):'zapis nie ma okrążeń z tętnem'}),
    ekonomia:fakt('metry na uderzenie serca',e?.stan==='policzone'?e.metryNaUderzenie:null,'m/ud.',{zrodlo:zr,okres,biegow:1,powod:lapy?powod(e):'zapis nie ma okrążeń z tętnem'}),
    krok:fakt('długość kroku',m&&s&&k?zaokr(m/(k*s/60),2):null,'m',{zrodlo:'dystans ÷ (kadencja × czas ruchu)',okres,biegow:1,powod:'zapis nie ma kadencji'})}
}
