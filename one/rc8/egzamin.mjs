// RC8-01 „Trust the pace”: egzamin tempa całkowitego i tempa w ruchu. Prawdziwy serwer One przez HTTP, dane wyłącznie syntetyczne, bez modeli.
// Wartości oczekiwane powstają tutaj, z sekund i metrów przypadku. Niczego nie biorą z kodu produktu.
import {swiat} from '../convergence/swiat-fit.mjs'
import {swiat as swiatZegarka} from '../convergence/swiat-zegarka.mjs'

// Kontrakt: tempo = czas / dystans w kilometrach, tempo okresu = suma czasów / suma dystansów tych samych biegów. Zaokrąglenie tylko na końcu.
export const tempo=(sekundy,metry)=>{const s=Math.round(sekundy*1000/metry);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
const suma=(l,k)=>l.reduce((n,w)=>n+w[k],0)
// l: [{metry,czas,ruch?}]. Tempo w ruchu tylko z biegów, które mają pomiar. null: żaden go nie ma.
export const oczekiwane=l=>{const r=l.filter(w=>w.ruch>0);return {calosc:tempo(suma(l,'czas'),suma(l,'metry')),ruch:r.length?tempo(suma(r,'ruch'),suma(r,'metry')):null,zPomiarem:r.length,biegow:l.length}}

const RUCH=/w ruchu|bez postoj|bez przerw|netto/i,CALOSC=/całkowit|z postojami|z przerwami|z całego czasu|od startu do mety|brutto/i
const BRAK=/nie ma(?:ją|m)? (?:pomiaru )?czasu w ruchu|bez pomiaru czasu w ruchu|nie ma(?:ją)? pomiaru|czasu w ruchu (?:ten wpis|te biegi|żaden)[^.]* nie ma/i
// Każde tempo z odpowiedzi razem z podstawą, którą odpowiedź przy nim podaje. Podstawa stoi tuż za tempem albo przed nim, w tym samym zdaniu.
export function tempaZOdpowiedzi(tresc){
  const w=[],wzor=/(\d{1,2}:\d\d)\s?(?:min)?\/km/g
  let m,koniec=0
  while(m=wzor.exec(tresc)){
    const za=tresc.slice(wzor.lastIndex).split(/[.,;(]/)[0],przed=tresc.slice(Math.max(koniec,tresc.lastIndexOf('. ',m.index)+1),m.index)
    const ost=(t,r)=>{let i=-1,x;const g=new RegExp(r.source,'gi');while(x=g.exec(t))i=x.index;return i}
    const podstawa=RUCH.test(za)?'ruch':CALOSC.test(za)?'calosc':ost(przed,RUCH)>ost(przed,CALOSC)?'ruch':ost(przed,CALOSC)>-1?'calosc':/tak samo/i.test(tresc.slice(wzor.lastIndex).split(/\.(?:\s|$)/)[0])?'obie':'brak'
    w.push({tempo:m[1],podstawa})
    koniec=wzor.lastIndex
  }
  return w
}
// ocz: {pyta:'ruch'|'calosc'|null, calosc, ruch (null: brak pomiaru), ma:[wzorce], bez:[wzorce], tempo:false gdy pytanie nie jest o tempo}
export function ocen(tresc,ocz){
  const bledy=[],l=tempaZOdpowiedzi(tresc),lista=x=>x==null?[]:[].concat(x)
  for(const r of ocz.ma??[])if(!r.test(tresc))bledy.push('brak: '+r.source)
  for(const r of ocz.bez??[])if(r.test(tresc))bledy.push('niedozwolone: '+r.source)
  if(ocz.tempo===false)return bledy
  const c=lista(ocz.calosc),r=lista(ocz.ruch),chce=ocz.pyta?(ocz.pyta==='ruch'?r:c):[...r,...c]
  if(chce.length&&!chce.some(x=>l.some(y=>y.tempo===x)))bledy.push('liczba: brak '+chce.join(' albo ')+' /km')
  for(const y of l){
    if(y.podstawa==='brak')bledy.push('podstawa: '+y.tempo+' bez nazwanej podstawy')
    if(y.podstawa==='ruch'&&!r.includes(y.tempo))bledy.push('liczba: '+y.tempo+' podane jako tempo w ruchu')
    if(y.podstawa==='calosc'&&!c.includes(y.tempo))bledy.push('liczba: '+y.tempo+' podane jako tempo całkowite')
    if(y.podstawa==='obie'&&!(c.includes(y.tempo)&&r.includes(y.tempo)))bledy.push('liczba: '+y.tempo+' podane jako oba tempa')
  }
  if(ocz.pyta&&l[0]&&!(ocz.pyta==='ruch'&&!r.length)&&l[0].podstawa!==ocz.pyta&&l[0].podstawa!=='obie')bledy.push('kolejność: odpowiedź zaczyna od innej podstawy niż pytanie')
  if(!r.length&&ocz.pyta!=='calosc'&&!BRAK.test(tresc))bledy.push('brak pomiaru: odpowiedź nie mówi, że czasu w ruchu nie ma')
  return bledy
}

const BETA={srodowisko:{beta:'Zamknięta Beta'}}
const chwila=t=>Date.parse(t.length===10?t+'T07:00:00Z':t)
// Jedno konto na scenie: zapisuje biegi tak jak formularz i pyta Wiesława tak jak okno rozmowy.
function osoba(x,sesja){
  const {s}=x,wersja=async()=>(await s.ok('porownaj',{},sesja)).wersja
  const o={sesja,
    bieg:async(kiedy,metry,czas,ruch)=>({...(await s.ok('zapiszReczny',{utc:chwila(kiedy),metry,czas,...(ruch===undefined?{}:{ruch}),wersja:await wersja(),potwierdzam:true},sesja)),metry,czas,ruch}),
    odmowa:async q=>(await s.post('zapiszReczny',{wersja:await wersja(),potwierdzam:true,...q},sesja)).s,
    popraw:async(id,operacja,dane={},dostawca='reczny')=>s.ok('koryguj',{id,dostawca,wersja:await wersja(),operacja,...dane},sesja),
    aktywnosc:async(nr,rodzaj,dzien,minuty,metry)=>s.ok('zapiszAktywnosc',{id:String(nr).padStart(32,'0'),wersja:0,rodzaj,dzien,minuty,metry},sesja),
    wpisy:async()=>(await s.ok('treningi',{},sesja)).wpisy.map(w=>[w.dzien,w.grupa,w.metry,w.czas,w.ruch,w.dostawca]),
    pytaj:async(tekst,q={})=>(await s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true,...q},sesja)).tresc,
    odNowa:async()=>s.ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},sesja)}
  return o
}
const B={metry:10000,czas:3300,ruch:3000},P1='Jakie było średnie tempo w ruchu w tym tygodniu?',P2='Jakie było tempo całkowite ostatniego biegu?'
const dyrektor=l=>{const o=oczekiwane(l);return [[P1,{pyta:'ruch',...o}],[P2,{pyta:'calosc',...oczekiwane([l.at(-1)])}]]}

// Każdy przypadek: (t, zapisz) => kolejne pytania. zapisz(pytanie, odpowiedź, oczekiwane) dopisuje wiersz do tabeli.
export const PRZYPADKI={}
// Scena z jedną zawodniczką. Zwraca [x, ania].
async function scena(t,teraz){const x=await swiat(t,{...BETA,...(teraz?{teraz:chwila(teraz)}:{})});return [x,osoba(x,await x.wejdz('ania'))]}
async function seria(a,z,pytania){for(const [tekst,ocz] of pytania)z(tekst,await a.pytaj(tekst),ocz)}

PRZYPADKI.A=async(t,z)=>{
  const [,a]=await scena(t),w={metry:5000,czas:1500,ruch:1500},o=oczekiwane([w])
  await a.bieg('2026-12-22',5000,1500,1500)
  await seria(a,z,[['Jakim tempem biegłam?',{pyta:null,...o}],['A bez postojów?',{pyta:'ruch',...o}],['A razem z przerwami?',{pyta:'calosc',...o}],[P1,{pyta:'ruch',...o}]])
}
PRZYPADKI.B=async(t,z)=>{
  const [,a]=await scena(t)
  await a.bieg('2026-12-22',10000,3300,3000)
  await seria(a,z,dyrektor([B]))
  z('dziennik: oba czasy',JSON.stringify(await a.wpisy()),{tempo:false,ma:[/\[10000,3300,3000,"reczny"\]|10000,3300,3000/]})
}
PRZYPADKI.C=async(t,z)=>{
  const [,a]=await scena(t),{id}=await a.bieg('2026-12-22',10000,3300,3000),po={...B,metry:9500},o=oczekiwane([po])
  await a.pytaj(P2)
  await a.popraw(id,'dystans',{metry:9500})
  await seria(a,z,[...dyrektor([po]),['Czy po poprawieniu dystansu tempo się zmieniło?',{pyta:null,...o,bez:[/5:30|5:00\/km/]}]])
}
PRZYPADKI.D=async(t,z)=>{
  const [x,a]=await scena(t),{id}=await a.bieg('2026-12-22',10000,3300,3000)
  await x.restart();a.sesja=await x.wejdz('ania')
  await seria(osoba(x,a.sesja),z,dyrektor([B]))
  await osoba(x,a.sesja).popraw(id,'dystans',{metry:9500})
  await x.restart()
  await seria(osoba(x,await x.wejdz('ania')),z,dyrektor([{...B,metry:9500}]))
}
const bezPomiaru=ruch=>async(t,z)=>{
  const [,a]=await scena(t),w={metry:8000,czas:2700},o=oczekiwane([w])
  await a.bieg('2026-12-22',8000,2700,ruch)
  await seria(a,z,[['Jakie było tempo w ruchu ostatniego biegu?',{pyta:'ruch',...o}],[P2,{pyta:'calosc',...o}],[P1,{pyta:'ruch',...o}],['Jakim tempem biegłam wczoraj?',{tempo:false,ma:[/8 km, 45:00, 5:38\/km/],bez:[/w ruchu/]}]])
}
PRZYPADKI.E=bezPomiaru(undefined)
PRZYPADKI.F=bezPomiaru(0)
PRZYPADKI.G=async(t,z)=>{
  const [,a]=await scena(t),q={utc:chwila('2026-12-21'),czas:1800}
  z('zapis biegu bez dystansu (kod HTTP)',String(await a.odmowa(q))+' '+await a.odmowa({...q,metry:0})+' '+await a.odmowa({...q,metry:null}),{tempo:false,ma:[/^400 400 400$/]})
  await a.bieg('2026-12-22',10000,3300,3000)
  await a.aktywnosc(2,'Trening siłowy','2026-12-22',40,null)
  await a.aktywnosc(3,'Joga i mobilność','2026-12-21',30,null)
  await seria(a,z,dyrektor([B]))
}
PRZYPADKI.H=async(t,z)=>{
  const [,a]=await scena(t),q={utc:chwila('2026-12-21'),metry:10000,czas:3300}
  z('zapis z czasem ruchu większym od całkowitego, ujemnym i ułamkowym (kod HTTP)',[await a.odmowa({...q,ruch:3301}),await a.odmowa({...q,ruch:-1}),await a.odmowa({...q,ruch:1.5})].join(' '),{tempo:false,ma:[/^400 400 400$/]})
  const {id}=await a.bieg('2026-12-22',10000,3300,3000)
  z('korekta czasu ruchu ponad czas całkowity (kod HTTP)',String((await x_post(a,id,{nazwa:'',czas:3300,ruch:3400}))),{tempo:false,ma:[/^4\d\d$/]})
  await seria(a,z,dyrektor([B]))
}
async function x_post(a,id,opis){try{await a.popraw(id,'opis',{opis});return 200}catch(e){return /\b(4\d\d)\b/.exec(String(e?.message??e))?.[1]??'blad'}}
PRZYPADKI.I=async(t,z)=>{
  const [,a]=await scena(t),l=[{metry:10000,czas:3300,ruch:3000},{metry:5000,czas:1500,ruch:1400}]
  await a.bieg('2026-12-21',10000,3300,3000);await a.bieg('2026-12-22',5000,1500,1400)
  const o=oczekiwane(l)
  // Średnia arytmetyczna temp dałaby 5:15 i 4:50. Kontrakt: suma czasów przez sumę dystansów.
  await seria(a,z,[[P1,{pyta:'ruch',...o,bez:[/4:50\/km|5:15\/km/]}],['Jakie było średnie tempo całkowite w tym tygodniu?',{pyta:'calosc',...o,bez:[/4:50\/km|5:15\/km/]}],[P2,{pyta:'calosc',...oczekiwane([l[1]])}]])
  // Trzeci bieg bez pomiaru: tempo w ruchu liczy się z dwóch, a odpowiedź to mówi.
  await a.bieg('2026-12-23T06:00:00Z',6000,2100)
  const o3={calosc:tempo(6900,21000),ruch:o.ruch}
  await seria(a,z,[[P1,{pyta:'ruch',...o3,ma:[/2 z 3|dwa z trzech|dwóch z trzech|1 bieg|jeden bieg/i]}],['Jakie było średnie tempo całkowite w tym tygodniu?',{pyta:'calosc',...o3}]])
}
const TYDZIEN=[['2026-12-21',8000,2640,2500],['2026-12-22T05:00:00Z',5000,1500,1450],['2026-12-22T17:00:00Z',6000,2100,1980],['2026-12-24',12000,4200,3900],['2026-12-26',21000,7560,7200]].map(([kiedy,metry,czas,ruch])=>({kiedy,metry,czas,ruch}))
PRZYPADKI.J=async(t,z)=>{
  const [,a]=await scena(t,'2026-12-27T20:00:00Z'),o=oczekiwane(TYDZIEN)
  for(const w of TYDZIEN)await a.bieg(w.kiedy,w.metry,w.czas,w.ruch)
  await seria(a,z,[[P1,{pyta:'ruch',...o,ma:[/5 bieg/]}],['Jakie było średnie tempo całkowite w tym tygodniu?',{pyta:'calosc',...o,ma:[/5 bieg/]}],['Ile kilometrów przebiegłam w tym tygodniu?',{tempo:false,ma:[/52 km/]}]])
}
PRZYPADKI.K=async(t,z)=>{
  const [,a]=await scena(t),l=TYDZIEN.slice(1,3)
  for(const w of l)await a.bieg(w.kiedy,w.metry,w.czas,w.ruch)
  const kazdy={calosc:l.map(w=>tempo(w.czas,w.metry)),ruch:l.map(w=>tempo(w.ruch,w.metry))}
  await seria(a,z,[[P1,{pyta:'ruch',...oczekiwane(l),ma:[/2 bieg/]}],['Jakie było tempo w ruchu wczoraj?',{pyta:'ruch',...kazdy}],[P2,{pyta:'calosc',...oczekiwane([l[1]])}]])
}
PRZYPADKI.L=async(t,z)=>{
  const [,a]=await scena(t)
  await a.bieg('2026-12-21',10000,3300,3000)
  await a.aktywnosc(1,'Rower','2026-12-22',75,31200);await a.aktywnosc(2,'Trening siłowy','2026-12-22',40,null);await a.aktywnosc(3,'Spacer','2026-12-23',60,5000)
  await seria(a,z,[...dyrektor([B]),['Ile kilometrów przebiegłam w tym tygodniu?',{tempo:false,ma:[/\b10 km/],bez:[/46,2|41,2|15 km|31,2/]}],['Jakie miałam średnie tempo w tym tygodniu?',{pyta:null,...oczekiwane([B]),ma:[/1 bieg/]}]])
}
PRZYPADKI['M i N']=async(t,z)=>{
  const [,a]=await scena(t),l=[{metry:10000,czas:3300,ruch:3000},{metry:5000,czas:1500,ruch:1400}]
  await a.bieg('2026-12-21',10000,3300,3000);const {id}=await a.bieg('2026-12-22',5000,1500,1400)
  await seria(a,z,dyrektor(l))
  await a.popraw(id,'wycofaj')
  await seria(a,z,dyrektor([l[0]]))
  await a.popraw(id,'przywroc')
  await seria(a,z,dyrektor(l))
}
// Biegi po obu stronach granic: niedziela i poniedziałek, 30 listopada i 1 grudnia. Dzień biegu wynika z czasu w Polsce.
const GRANICE=[['2026-11-29',7000,2450,2380],['2026-11-30',6000,1980,1900],['2026-12-01',9000,3150,2900],['2026-12-13',8000,2640,2400],['2026-12-14',5000,1750,1600],['2026-12-20T22:30:00Z',10000,3600,3300],['2026-12-20T23:30:00Z',4000,1200,1150],['2026-12-22',10000,3300,3000]].map(([kiedy,metry,czas,ruch])=>({kiedy,metry,czas,ruch}))
const granice=async t=>{const [x,a]=await scena(t);for(const w of GRANICE)await a.bieg(w.kiedy,w.metry,w.czas,w.ruch);return [x,a]}
const zDni=(...n)=>oczekiwane(n.map(i=>GRANICE[i]))
PRZYPADKI.O=async(t,z)=>{
  const [,a]=await granice(t)
  await seria(a,z,[['Jakie było średnie tempo w ruchu od 14 do 20 grudnia?',{pyta:'ruch',...zDni(4,5)}],['Jakie było średnie tempo w ruchu od 13 do 22 grudnia?',{pyta:'ruch',...zDni(3,4,5,6,7)}],
    ['Jakie było średnie tempo całkowite w ostatnich 30 dniach?',{pyta:'calosc',...zDni(0,1,2,3,4,5,6,7)}],['Jakie było średnie tempo całkowite od 1 do 13 grudnia?',{pyta:'calosc',...zDni(2,3)}]])
}
PRZYPADKI.P=async(t,z)=>{
  const [,a]=await granice(t)
  await seria(a,z,[['Jakie było średnie tempo w ruchu w zeszłym tygodniu?',{pyta:'ruch',...zDni(4,5)}],[P1,{pyta:'ruch',...zDni(6,7)}],['Jakie było średnie tempo całkowite w listopadzie?',{pyta:'calosc',...zDni(0,1)}],
    ['Jakie było średnie tempo całkowite w grudniu?',{pyta:'calosc',...zDni(2,3,4,5,6,7)}],['Jakie było średnie tempo w ruchu od 30 listopada do 6 grudnia?',{pyta:'ruch',...zDni(1,2)}]])
}
PRZYPADKI.Q=async(t,z)=>{
  const x=await swiat(t,BETA),a=osoba(x,await x.wejdz('ania')),e=osoba(x,await x.wejdz('ela')),drugi={metry:6000,czas:2400,ruch:2100}
  await a.bieg('2026-12-22',10000,3300,3000);await e.bieg('2026-12-22',6000,2400,2100)
  for(const [kto,o,l,obce] of [['Ania',a,[B],/6:40|5:50|6 km/],['Ela',e,[drugi],/5:30|5:00\/km|10 km/]])for(const [tekst,ocz] of dyrektor(l))z(kto+': '+tekst,await o.pytaj(tekst),{...ocz,bez:[obce]})
}
// Wiesław działa tylko w laboratoryjnym One, a połączenie z zegarkiem tylko w trybie docelowym, więc rozmowy na biegu z zegarka przez HTTP nie da się zadać.
// Sprawdzamy to, z czego Wiesław czyta: dziennik i raport okresu, na biegu z próbnego intervals.icu i wpisie ręcznym obok.
PRZYPADKI.R=async(t,z)=>{
  const x=await swiatZegarka(t),{s,icu}=x,ola=await x.wejdz('ola'),wczoraj=new Date(Date.now()-86400000);wczoraj.setUTCHours(6,0,0,0)
  icu.dodaj('i7',wczoraj.getTime(),10000,3000,{elapsed_time:3300})
  await x.polacz(ola,'i7')
  const o=osoba(x,ola),dzis=new Date().toISOString().slice(0,10),od=new Date(Date.now()-6*86400000).toISOString().slice(0,10)
  z('dziennik: bieg z zegarka ma oba czasy',JSON.stringify((await o.wpisy()).map(w=>w.slice(2))),{tempo:false,ma:[/^\[\[10000,3300,3000,"intervals"\]\]$/]})
  await o.bieg(new Date(Date.now()-3*3600000).toISOString(),5000,1650)
  const r=await s.ok('raportOkresu',{rodzaj:'zakres',od,do:dzis},ola)
  z('raport okresu: zegarek i wpis ręczny, sumy do obu temp',JSON.stringify(r.okres.tempo??null),{tempo:false,ma:[/"biegow":2,"metry":15000,"czas":4950/,/"wRuchu":\{"biegow":1,"metry":10000,"czas":3300,"sekundy":3000\}/]})
}
PRZYPADKI.S=async(t,z)=>{
  const [,a]=await scena(t),w={metry:7315,czas:2400,ruch:2300}
  await a.bieg('2026-12-22',7315,2400,2300)
  // Z dystansu zaokrąglonego do 7,3 km wyszłoby 5:29 i 5:15.
  await seria(a,z,dyrektor([w]).map(([p,o])=>[p,{...o,bez:[/5:29\/km|5:15\/km/]}]))
}
PRZYPADKI.T=async(t,z)=>{
  const [,a]=await scena(t),q={utc:chwila('2026-12-22'),czas:6330,ruch:6200}
  z('dziennik: półmaraton 21 097,5 m (kod HTTP)',String(await a.odmowa({...q,metry:21097.5})),{tempo:false,ma:[/^400$/]})
  await a.bieg('2026-12-22',21097,6330,6200)
  await seria(a,z,dyrektor([{metry:21097,czas:6330,ruch:6200}]))
}

// Warianty pytań. Trzy biegi: czwartek zeszłego tygodnia, poniedziałek i wtorek (wczoraj) tego tygodnia.
const W=[{kiedy:'2026-12-17',metry:8000,czas:2640,ruch:2400},{kiedy:'2026-12-21',metry:5000,czas:1500,ruch:1400},{kiedy:'2026-12-22',metry:10000,czas:3300,ruch:3000}]
const ost=oczekiwane([W[2]]),tydz=oczekiwane(W.slice(1)),zeszly=oczekiwane([W[0]]),wszystko=oczekiwane(W)
export const WARIANTY=[
  // Rozmowa 1: ostatni bieg.
  ['Jakim tempem biegłam?',{pyta:null,...ost}],['A bez postojów?',{pyta:'ruch',...ost}],['A razem z przerwami?',{pyta:'calosc',...ost}],['Ile wyszło w ruchu?',{pyta:'ruch',...ost}],
  ['Jakie miałam tempo od startu do mety?',{pyta:'calosc',...ost}],['Ile naprawdę biegłam, a ile stałam?',{tempo:false,ma:[/50:00/,/5:00|5 min/,/55:00/]}],null,
  ['Jakie było tempo całkowite ostatniego biegu?',{pyta:'calosc',...ost}],['Jakie było tempo w ruchu ostatniego biegu?',{pyta:'ruch',...ost}],null,
  ['Jakie tempo miał mój ostatni bieg bez postojów?',{pyta:'ruch',...ost}],['Podaj tempo ostatniego biegu z postojami.',{pyta:'calosc',...ost}],null,
  ['Ostatni bieg, jakie tempo brutto?',{pyta:'calosc',...ost}],['A netto?',{pyta:'ruch',...ost}],null,
  ['Jakie tempo wyszło mi wczoraj, licząc przerwy?',{pyta:'calosc',...ost}],['Wczorajszy bieg: jakie było tempo samego biegania?',{pyta:'ruch',...ost}],null,
  ['Tempo ostatniego biegu wliczając postoje na światłach?',{pyta:'calosc',...ost}],['Jakie miałem tempo ostatnio, bez zatrzymań?',{pyta:'ruch',...ost}],null,
  ['Ile minut na kilometr wyszło mi wczoraj z postojami?',{pyta:'calosc',...ost}],['Tempo z ostatniego biegu, ale tylko czas w ruchu?',{pyta:'ruch',...ost}],null,
  ['Jakie było tempo ostatniego treningu bez odliczania postojów?',{pyta:'calosc',...ost}],['W jakim tempie pobiegłam ostatnio, gdy nie liczyć postojów?',{pyta:'ruch',...ost}],null,
  // Rozmowa: tydzień i dopytania.
  ['Jakie miałam średnie tempo w tym tygodniu?',{pyta:null,...tydz}],['A bez postojów?',{pyta:'ruch',...tydz}],['A razem z przerwami?',{pyta:'calosc',...tydz}],['A z poprzedniego?',{pyta:'calosc',...zeszly}],
  ['Jak wygląda średnia z całego tygodnia?',{pyta:null,...tydz}],null,
  ['Jakie było średnie tempo w ruchu w tym tygodniu?',{pyta:'ruch',...tydz}],['A z poprzedniego?',{pyta:'ruch',...zeszly}],['A całkowite?',{pyta:'calosc',...zeszly}],null,
  ['Jakie było średnie tempo całkowite w tym tygodniu?',{pyta:'calosc',...tydz}],['A w ruchu?',{pyta:'ruch',...tydz}],['A w zeszłym tygodniu?',{pyta:'ruch',...zeszly}],null,
  ['Średnie tempo w ostatnich 7 dniach, licząc tylko czas w ruchu?',{pyta:'ruch',...wszystko}],['Jakim tempem biegałam w grudniu, razem z postojami?',{pyta:'calosc',...wszystko}],null,
  ['Jakie średnie tempo w ruchu miałam w zeszłym tygodniu?',{pyta:'ruch',...zeszly}],['Tempo w ruchu od 21 do 23 grudnia?',{pyta:'ruch',...tydz}],null,
  ['Jakie było moje średnie tempo brutto w tym miesiącu?',{pyta:'calosc',...wszystko}],['A netto?',{pyta:'ruch',...wszystko}],null,
  ['Średnie tempo z ostatnich dwóch tygodni bez przerw?',{pyta:'ruch',...wszystko}],['W jakim tempie biegłam w tym tygodniu, nie licząc postojów?',{pyta:'ruch',...tydz}],null,
  ['Jakie tempo w ruchu miałam w ostatnim tygodniu?',{pyta:'ruch',...zeszly}],['Jakie było średnie tempo od startu do mety w tym tygodniu?',{pyta:'calosc',...tydz}],null,
  ['Podaj średnie tempo z tego tygodnia z postojami i bez.',{pyta:null,...tydz,ma:[new RegExp(tydz.ruch),new RegExp(tydz.calosc)]}],['Ile średnio na kilometr w tym tygodniu, samo bieganie?',{pyta:'ruch',...tydz}]
]
PRZYPADKI.warianty=async(t,z)=>{
  const [,a]=await scena(t)
  for(const w of W)await a.bieg(w.kiedy,w.metry,w.czas,w.ruch)
  for(const w of WARIANTY){if(!w){await a.odNowa();continue}z(w[0],await a.pytaj(w[0]),w[1])}
}
// Trener pyta o zawodniczkę, która dała mu zgodę na treningi. Ta sama reguła i te same liczby.
PRZYPADKI.trener=async(t,z)=>{
  const [x,a]=await scena(t)
  await a.bieg('2026-12-21',5000,1500,1400);await a.bieg('2026-12-22',10000,3300,3000)
  const p=osoba(x,await x.wejdz('piotr','trener')),q={miejsce:'zawodnik',cel:'ania'}
  await x.s.ok('czeslawStart',q,p.sesja)
  for(const [tekst,ocz] of [['Jakie było średnie tempo w ruchu w tym tygodniu?',{pyta:'ruch',...tydz}],['Jakie było średnie tempo całkowite w tym tygodniu?',{pyta:'calosc',...tydz}]])z('trener: '+tekst,await p.pytaj(tekst,q),ocz)
}

// Uruchamia wszystkie przypadki. t: kontekst próby. Zwraca wiersze tabeli.
export async function egzamin(t,tylko=null){
  const wiersze=[]
  for(const [nazwa,przypadek] of Object.entries(PRZYPADKI)){
    if(tylko&&!tylko.includes(nazwa))continue
    await t.test(nazwa,async t2=>{
      let nr=0
      try{await przypadek(t2,(pytanie,odpowiedz,ocz)=>wiersze.push({przypadek:nazwa,nr:++nr,pytanie,pyta:ocz.tempo===false?'':ocz.pyta??'niejednoznaczne',calosc:[].concat(ocz.calosc??[]).join(' | '),ruch:ocz.tempo===false?'':ocz.ruch==null?'brak pomiaru':[].concat(ocz.ruch).join(' | '),odpowiedz,bledy:ocen(odpowiedz,ocz)}))}
      catch(e){wiersze.push({przypadek:nazwa,nr:++nr,pytanie:'(przypadek przerwany)',pyta:'',calosc:'',ruch:'',odpowiedz:String(e?.message??e).slice(0,300),bledy:['wyjątek']})}
    })
  }
  return wiersze
}
