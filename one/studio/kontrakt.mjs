// Kontrakt integracyjny Studio OS, wersja 1. Jeden kształt dla Wiesława, Smart Mirror, bieżni, rowerów, tabletów, kamer, World, ekranów i robotów.
// Sterowników tu nie ma. Adapter po stronie urządzenia zna swój sprzęt, a z One rozmawia wyłącznie tym kontraktem.
//
//   urządzenie → One   {typ:'urzadzenie', q:{wersja:1, zeton, nr, zdarzenie, dane}}
//   One → urządzenie   {wersja:1, przyjeto, stan, polecenia:[{nr, typ, dane, wazneMs}]}
//
// stan: to, co urządzenie ma teraz pokazywać. Można go odczytać dowolnie wiele razy.
// logo: numer wersji logo, które urządzenie już ma. Obraz przychodzi tylko wtedy, gdy się zmienił.
// polecenia: jednorazowe i krótkotrwałe. Po upływie wazneMs urządzenie ich nie wykonuje. Stop idzie zawsze pierwszy.
import {wymagaj,pola,liczba,tekst,zListy} from './wspolne.mjs'

export const WERSJA=1
export const GESTY=['machanie','wskazanie','powitanie','gratulacje']
const TRENING=['obecnosc','start','wykonanie','usterka','raport'],MASZYNA=[...TRENING,'pomiar']
// Wielkości i jednostki, w których adapter podaje pomiary. Granice odrzucają uszkodzoną ramkę, a nie dobry wynik.
export const WIELKOSCI=Object.freeze({predkosc:['km/h',0,60],nachylenie:['%',-30,50],dystans:['m',0,300000],kadencja:['1/min',0,300],moc:['W',0,3000],opor:['',-100,1000],kroki:['',0,200000],powtorzenia:['',0,5000],ciezar:['kg',0,1000],kalorie:['kcal',0,10000]})
export const SRODOWISKO=Object.freeze({temperatura:['°C',-30,60],wilgotnosc:['%',0,100],co2:['ppm',0,10000],pm25:['µg/m³',0,2000],osoby:['',0,20000],energia:['kWh',0,1e9],oswietlenie:['%',0,100],wentylacja:['%',0,100],szafki:['',0,5000]})
const wartosci=(w,znane)=>{
  wymagaj(w&&Object.getPrototypeOf(w)===Object.prototype&&Object.keys(w).length>0)
  for(const [n,v] of Object.entries(w)){wymagaj(Object.hasOwn(znane,n),400,'Kontrakt nie zna wielkości: '+String(n).slice(0,20));wymagaj(Number.isFinite(v)&&v>=znane[n][1]&&v<=znane[n][2])}
}
export const ROLE=Object.freeze({
  recepcja:{nazwa:'Wiesław w recepcji',zdarzenia:['obecnosc','kod','identyfikator','wejscie','wyjscie','usterka'],polecenia:['stop','powitaj'],stanowisko:false},
  czytnik:{nazwa:'Czytnik przy wejściu',zdarzenia:['obecnosc','raport','kod','identyfikator','wejscie','wyjscie','usterka'],polecenia:['stop'],stanowisko:false},
  trener:{nazwa:'Wiesław prowadzący',zdarzenia:['obecnosc'],polecenia:['stop'],stanowisko:false},
  lustro:{nazwa:'Smart Mirror',zdarzenia:[...TRENING,'cwiczenie','sesja'],polecenia:['stop'],stanowisko:true},
  cardio:{nazwa:'Bieżnia albo rower',zdarzenia:MASZYNA,polecenia:['stop'],stanowisko:true},
  sila:{nazwa:'Maszyna siłowa',zdarzenia:[...MASZYNA,'sesja'],polecenia:['stop'],stanowisko:true},
  tablet:{nazwa:'Tablet przy stanowisku',zdarzenia:[...TRENING,'sesja'],polecenia:['stop'],stanowisko:true},
  kamera:{nazwa:'Kamera albo Kinect',zdarzenia:['obecnosc','zajetosc'],polecenia:['stop'],stanowisko:true},
  world:{nazwa:'BiegaMy World',zdarzenia:['obecnosc','postep'],polecenia:['stop'],stanowisko:false},
  ekran:{nazwa:'Ekran informacyjny',zdarzenia:['obecnosc'],polecenia:['stop'],stanowisko:false},
  czujnik:{nazwa:'Czujnik w sali',zdarzenia:['obecnosc','raport','srodowisko'],polecenia:['stop'],stanowisko:false},
  robot:{nazwa:'Robot',zdarzenia:['obecnosc'],polecenia:['stop','gest'],stanowisko:false}
})
// Ciszę dłuższą niż ta uznajemy za brak urządzenia.
export const CISZA_MS=15000,POLECENIE_MS=10000
const STANY=['gotowe','zajete','blad','serwis']
const DANE={
  obecnosc:d=>{pola(d,'stan','program logo');zListy(d.stan,STANY);if(d.program!==undefined)tekst(d.program,40);if(d.logo!==undefined)liczba(d.logo,0,1e9)},
  kod:d=>{pola(d,'kod');tekst(d.kod,20,8)},
  wejscie:d=>{pola(d,'odprawa','zajecia rezerwacja')},
  identyfikator:d=>{pola(d,'numer');tekst(d.numer,64,6)},
  wyjscie:d=>{pola(d,'numer');tekst(d.numer,64,6)},
  raport:d=>{
    pola(d,'adapter zdolnosci sygnal','blad jednostki')
    tekst(d.adapter,60);liczba(d.sygnal,0,100)
    wymagaj(Array.isArray(d.zdolnosci)&&d.zdolnosci.length<=20&&d.zdolnosci.every(z=>Object.hasOwn(WIELKOSCI,z)||Object.hasOwn(SRODOWISKO,z)))
    if(d.blad!==undefined&&d.blad!==null)tekst(d.blad,120)
    // Jednostki są częścią kontraktu. Adapter, który mierzy w milach, musi przeliczyć je u siebie.
    if(d.jednostki!==undefined)for(const [n,j] of Object.entries(d.jednostki))wymagaj((WIELKOSCI[n]??SRODOWISKO[n])?.[0]===j,400,'Inna jednostka niż w kontrakcie: '+String(n).slice(0,20))
  },
  pomiar:d=>{pola(d,'wartosci');wartosci(d.wartosci,WIELKOSCI)},
  srodowisko:d=>{pola(d,'wartosci');wartosci(d.wartosci,SRODOWISKO)},
  cwiczenie:d=>{pola(d,'powtorzen pewnosc','zakres');liczba(d.powtorzen,0,5000);liczba(d.pewnosc,0,100);if(d.zakres!==undefined)zListy(d.zakres,['pelny','niepelny','niepewny'])},
  // Krok treningu siłowego naciśnięty na ekranie: wybierz, gotowe, koniecSerii, zapisz, dalej, pauza, zakoncz… Szczegóły sprawdza lustro.mjs.
  sesja:d=>{wymagaj(typeof d.co==='string'&&/^[a-zA-Z]{3,20}$/.test(d.co)&&Object.keys(d).length<=7&&Object.values(d).every(v=>v===null||typeof v==='number'||typeof v==='string'&&v.length<=60))},
  start:d=>{pola(d,'trening')},
  wykonanie:d=>{pola(d,'trening krokow sekundy','metry powtorzen');liczba(d.krokow,0,60);liczba(d.sekundy,0,14400);if(d.metry!==undefined)liczba(d.metry,0,100000);if(d.powtorzen!==undefined)liczba(d.powtorzen,0,5000)},
  usterka:d=>{pola(d,'opis');tekst(d.opis,300,3)},
  zajetosc:d=>{pola(d,'zajete');wymagaj(typeof d.zajete==='boolean')},
  postep:d=>{pola(d,'miejsce metry');liczba(d.miejsce,1,500);liczba(d.metry,0,100000)}
}
// Nieznane pole odrzuca całe zdarzenie. Obraz, punkty ciała, tętno i nazwisko nie mają tu żadnego miejsca.
export function sprawdzZdarzenie(rola,zdarzenie,dane){
  wymagaj(Object.hasOwn(ROLE,rola),403)
  wymagaj(typeof zdarzenie==='string'&&Object.hasOwn(DANE,zdarzenie))
  wymagaj(ROLE[rola].zdarzenia.includes(zdarzenie),403,'Ta rola nie wysyła takich zdarzeń.')
  DANE[zdarzenie](dane)
  return dane
}
export function sprawdzPolecenie(rola,typ,dane){
  wymagaj(ROLE[rola]?.polecenia.includes(typ),409,'To urządzenie nie przyjmuje takiego polecenia.')
  if(typ==='gest'){pola(dane,'gest');zListy(dane.gest,GESTY)}
  else if(typ==='powitaj'){pola(dane,'tekst');tekst(dane.tekst,120)}
  else pola(dane)
  return dane
}
export const opis=()=>({wersja:WERSJA,role:Object.fromEntries(Object.entries(ROLE).map(([id,r])=>[id,{nazwa:r.nazwa,zdarzenia:[...r.zdarzenia],polecenia:[...r.polecenia],stanowisko:r.stanowisko}])),gesty:GESTY,wielkosci:Object.fromEntries(Object.entries({...WIELKOSCI,...SRODOWISKO}).map(([n,[j]])=>[n,j])),ciszaMs:CISZA_MS,polecenieMs:POLECENIE_MS,
  nigdy:['obraz','dzwiek','punkty ciala','tetno','masa i sklad ciala','ustawianie predkosci','ustawianie oporu','nazwisko klienta na urzadzeniu']})
