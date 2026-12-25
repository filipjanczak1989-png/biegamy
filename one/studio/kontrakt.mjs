// Kontrakt integracyjny Studio OS, wersja 1. Jeden kształt dla Czesława, Smart Mirror, bieżni, rowerów, tabletów, kamer, World, ekranów i robotów.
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
const TRENING=['obecnosc','start','wykonanie','usterka']
export const ROLE=Object.freeze({
  recepcja:{nazwa:'Czesław w recepcji',zdarzenia:['obecnosc','kod','wejscie','usterka'],polecenia:['stop','powitaj'],stanowisko:false},
  trener:{nazwa:'Czesław prowadzący',zdarzenia:['obecnosc'],polecenia:['stop'],stanowisko:false},
  lustro:{nazwa:'Smart Mirror',zdarzenia:TRENING,polecenia:['stop'],stanowisko:true},
  cardio:{nazwa:'Bieżnia albo rower',zdarzenia:TRENING,polecenia:['stop'],stanowisko:true},
  tablet:{nazwa:'Tablet przy stanowisku',zdarzenia:TRENING,polecenia:['stop'],stanowisko:true},
  kamera:{nazwa:'Kamera albo Kinect',zdarzenia:['obecnosc','zajetosc'],polecenia:['stop'],stanowisko:true},
  world:{nazwa:'BiegaMy World',zdarzenia:['obecnosc','postep'],polecenia:['stop'],stanowisko:false},
  ekran:{nazwa:'Ekran informacyjny',zdarzenia:['obecnosc'],polecenia:['stop'],stanowisko:false},
  robot:{nazwa:'Robot',zdarzenia:['obecnosc'],polecenia:['stop','gest'],stanowisko:false}
})
// Ciszę dłuższą niż ta uznajemy za brak urządzenia.
export const CISZA_MS=15000,POLECENIE_MS=10000
const STANY=['gotowe','zajete','blad','serwis']
const DANE={
  obecnosc:d=>{pola(d,'stan','program logo');zListy(d.stan,STANY);if(d.program!==undefined)tekst(d.program,40);if(d.logo!==undefined)liczba(d.logo,0,1e9)},
  kod:d=>{pola(d,'kod');tekst(d.kod,20,8)},
  wejscie:d=>{pola(d,'odprawa','zajecia rezerwacja')},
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
export const opis=()=>({wersja:WERSJA,role:Object.fromEntries(Object.entries(ROLE).map(([id,r])=>[id,{nazwa:r.nazwa,zdarzenia:[...r.zdarzenia],polecenia:[...r.polecenia],stanowisko:r.stanowisko}])),gesty:GESTY,ciszaMs:CISZA_MS,polecenieMs:POLECENIE_MS,
  nigdy:['obraz','dzwiek','punkty ciala','tetno','ustawianie predkosci','ustawianie oporu','nazwisko klienta na urzadzeniu']})
