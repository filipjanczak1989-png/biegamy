// Obciążenie i regeneracja. Wszystkie wzory są w One: forma.mjs (punkty, forma 42 dni, zmęczenie 7 dni, monotonia, sygnały) i nauka-okresow.mjs
// (bloki, przerwy, tydzień wobec średniej, regularność). Ten plik je zestawia i każdej liczbie dopisuje źródło, okres i kompletność.
// Żadna liczba nie mówi o zdrowiu ani o ryzyku urazu. Opis wzorów i ich granic: METODY.md.
import {forma,obciazenie,sygnaly,trendPomiaru,HISTORIA} from '../forma.mjs'
import {okresy,podsumowanie as zTygodni} from '../nauka-okresow.mjs'
import {zmianaProcent} from '../nauka.mjs'
import {fakt,dodaj,zaokr} from './dziennik.mjs'
const POWODY={'brak wpisów':'dziennik jest pusty','cisza':'ostatni trening był ponad 14 dni temu','za krótko':'ciągła historia jest krótsza niż '+HISTORIA+' dni','braki':'część treningów z ostatnich '+HISTORIA+' dni nie ma rodzaju albo czasu'}
// regeneracja: [{dzien,sen,hrv,tetno}] wpisane przez zawodnika (tabela regeneracji One, tylko dla zawodnika). odczucia: [{dzien,feel}] (bad|mid|good).
export function obciazenieIRegeneracja({wpisy,jednostki=[],dzis,regeneracja=null,odczucia=null}){
  const f=forma(wpisy,jednostki,dzis),jest=f.stan==='policzona',zr='forma.mjs (One)',blok=f.od?{od:f.od,do:dzis}:null,brak=POWODY[f.stan]??f.stan
  const F=(n,v,j,o={})=>fakt(n,jest?v:null,j,{zrodlo:zr,okres:blok,powod:brak,...o})
  const t7=obciazenie(wpisy,dodaj(dzis,-6),dzis),t28=obciazenie(wpisy,dodaj(dzis,-34),dodaj(dzis,-7)),sr28=t28.punkty/4
  const tyg=okresy({wpisy,jednostki,dzis,skala:'tydzien',ile:26}),pelne=tyg.filter(t=>!t.trwa&&!t.niepelny),ost=pelne.at(-1),przed=pelne.at(-2),zt=zTygodni(tyg)
  const pomiary=regeneracja?Object.fromEntries([['sen','min'],['hrv','ms'],['tetno','ud./min']].map(([pole,j])=>{
    const t=trendPomiaru(regeneracja,pole,dzis)
    return [pole,{tydzien:fakt(pole+' (7 dni)',t.tydzien.srednia,j,{zrodlo:'pomiary regeneracji wpisane przez zawodnika',okres:{od:dodaj(dzis,-6),do:dzis},pokrycie:t.tydzien.pomiarow/7,powod:'mniej niż 4 pomiary w 7 dniach (jest '+t.tydzien.pomiarow+')'}),
      wczesniej:fakt(pole+' (28 dni wcześniej)',t.wczesniej.srednia,j,{zrodlo:'pomiary regeneracji wpisane przez zawodnika',okres:{od:dodaj(dzis,-34),do:dodaj(dzis,-7)},pokrycie:t.wczesniej.pomiarow/28,powod:'mniej niż 14 pomiarów w 28 dniach (jest '+t.wczesniej.pomiarow+')'})}]
  })):null
  const o14=odczucia?odczucia.filter(o=>o.feel&&o.dzien>=dodaj(dzis,-13)&&o.dzien<=dzis):null
  return {dzis,stanFormy:f.stan,
    krotkoterminowe:F('zmęczenie (7 dni)',f.dzis?.atl,'pkt/dzień'),
    dlugoterminowe:F('forma (42 dni)',f.dzis?.ctl,'pkt/dzień'),
    bilans:F('świeżość',f.dzis?.tsb,'pkt/dzień',{podstawa:jest?f.opis:null}),
    monotonia:F('monotonia (7 dni)',f.monotonia_7d,'średnia/odchylenie',{okres:{od:dodaj(dzis,-6),do:dzis}}),
    strain:F('obciążenie × monotonia (7 dni)',f.strain_7d,'pkt',{okres:{od:dodaj(dzis,-6),do:dzis}}),
    seria:jest?f.seria:[],
    tydzien:fakt('obciążenie z 7 dni',t7.treningi?t7.punkty:null,'pkt',{zrodlo:zr,okres:{od:dodaj(dzis,-6),do:dzis},biegow:t7.treningi,pokrycie:t7.treningi?(t7.treningi-t7.bezPunktow)/t7.treningi:null,powod:'brak treningów w 7 dniach'}),
    // Stosunek ostatnich 7 dni do średniej z czterech tygodni przed nimi. Opis zmiany objętości, nie próg bezpieczeństwa.
    wobecCzterechTygodni:fakt('7 dni wobec średniej 4 tygodni',sr28>0&&t7.treningi?zaokr(t7.punkty/sr28,2):null,'×',{zrodlo:zr,okres:{od:dodaj(dzis,-34),do:dzis},powod:sr28>0?'brak treningów w 7 dniach':'brak treningów w czterech wcześniejszych tygodniach',zmiana:{teraz:t7.punkty,wczesniej:zaokr(sr28)}}),
    objetosc:fakt('zmiana kilometrów tydzień do tygodnia',ost&&przed?zmianaProcent(ost.bieg.metry,przed.bieg.metry):null,'%',{zrodlo:'nauka-okresow.mjs (One)',okres:ost?{od:ost.od,do:ost.do}:null,powod:!ost||!przed?'mniej niż dwa pełne tygodnie':'poprzedni tydzień bez kilometrów',zmiana:ost&&przed?{teraz:ost.bieg.metry,wczesniej:przed.bieg.metry}:undefined}),
    tygodnie:tyg.map(t=>({od:t.od,do:t.do,trwa:t.trwa,niepelny:t.niepelny,metry:t.bieg.metry,biegow:t.bieg.ile,punkty:t.obciazenie.punkty,dni:t.obciazenie.dni})),
    bloki:zt.bloki,przerwy:zt.przerwy,wobecSredniej:zt.obciazenie,regularnosc:zt.regularnosc,
    regeneracja:pomiary??{stan:'brak danych',powod:'zawodnik nie wpisuje snu, HRV ani tętna spoczynkowego albo nie udostępnił ich temu widokowi'},
    odczucia:o14?{okres:{od:dodaj(dzis,-13),do:dzis},ocen:o14.length,ciezkich:o14.filter(o=>o.feel==='bad').length}:{stan:'brak danych',powod:'brak ocen samopoczucia'},
    sygnaly:sygnaly({wpisy,oceny:odczucia,forma:f,dzis})}
}
