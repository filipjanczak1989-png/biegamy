// Treningi odbiorcze dla map i analizy. Wszystkie zmyślone (trasy-probne.mjs), każdy przechodzi przez inne źródło: plik FIT, GPX, TCX,
// strumienie Intervals.icu albo dziennik native-run-v1. Te same scenariusze czyta demonstrator i testy.
import {doFit,doGpx,doTcx} from '../swiat-przebieg.mjs'
import {zPliku,zIntervals,zNativeRun} from './zrodla.mjs'
import {trasaProbna,KSZTALTY,doNativeRun,doIntervals} from './trasy-probne.mjs'

const v=tempo=>1000/tempo
const stok=(k,dol,gora)=>d=>{const u=d%(2*k.dlugosc);return dol+(gora-dol)*(u>k.dlugosc?2*k.dlugosc-u:u)/k.dlugosc}
const serp=KSZTALTY.serpentyny(),wah=KSZTALTY.wahadlo(10548.75,.4)
export const SCENARIUSZE=[
  {id:'spacer-2km',nazwa:'Spacer 2 km',zrodlo:'native',opis:'Marsz z telefonem w dłoni, jedna pętla.',swiat:()=>trasaProbna([{s:Math.round(2000/1.45),v:1.45}],{ksztalt:KSZTALTY.petla(2000),szumGps:1,tetno:false,kadencja:false,ziarno:11}),natywny:{rodzaj:'Marsz'}},
  {id:'spokojny-10km',nazwa:'Spokojny bieg 10 km',zrodlo:'fit',opis:'Bieg po osiedlu, zegarek z tętnem.',swiat:()=>trasaProbna([{s:Math.round(10000/v(350)),v:v(350)}],{ksztalt:KSZTALTY.miasto(),szumGps:.4,gora:d=>118+6*Math.sin(d/900),ziarno:12})},
  {id:'stadion-400',nazwa:'Stadion 400 m',zrodlo:'tcx',opis:'Dziesięć okrążeń bieżni, okrążenie co 400 m.',swiat:()=>trasaProbna(Array.from({length:10},()=>({s:108,v:400/108,lap:true})),{ksztalt:KSZTALTY.stadion(),szumGps:.3,szumTempa:0,ziarno:13})},
  {id:'6x800',nazwa:'Interwały 6 × 800 m',zrodlo:'intervals',opis:'Rozgrzewka, sześć powtórzeń z przerwą w truchcie, schłodzenie. Strumienie i kroki z Intervals.icu.',
    swiat:()=>trasaProbna([{s:600,v:v(345)},...Array.from({length:6},(_,i)=>[{s:176,v:800/176,praca:true},...(i<5?[{s:150,v:400/150}]:[])]).flat(),{s:480,v:v(360)}],{ksztalt:KSZTALTY.stadion(),szumGps:.3,szumTempa:.01,ziarno:14}),intervals:{interwaly:true}},
  {id:'polmaraton',nazwa:'Półmaraton',zrodlo:'gpx',opis:'Tam i z powrotem, plik GPX: dystans ze śladu.',swiat:()=>trasaProbna([{s:3166,v:10548.75/3166},{s:3120,v:10548.75/3120}],{ksztalt:wah,szumGps:.15,gora:d=>100+14*Math.sin(d/2400),dystansUrzadzenia:false,ziarno:15})},
  {id:'maraton',nazwa:'Maraton',zrodlo:'fit',opis:'Dwie duże pętle, dwa krótkie postoje przy punktach z wodą.',
    swiat:()=>trasaProbna([{s:5600,v:19000/5600},{s:25,postoj:true},{s:3700,v:12000/3700},{s:40,postoj:true},{s:3500,v:11195/3500}],{ksztalt:KSZTALTY.petla(21097.5),szumGps:.4,gora:d=>90+22*Math.sin(d/3300),ziarno:16})},
  {id:'gorska',nazwa:'Trasa górska',zrodlo:'tcx',opis:'Serpentyny w górę i tą samą drogą w dół, 620 m podejścia.',
    swiat:()=>trasaProbna([{s:Math.round(serp.dlugosc/1.9),v:1.9},{s:120,postoj:true},{s:Math.round(serp.dlugosc/3.3),v:3.3}],{ksztalt:serp,szumGps:.5,gora:stok(serp,640,1260),ziarno:17})},
  {id:'nawroty-petle',nazwa:'Nawroty i pętle',zrodlo:'native',opis:'Ósemka i krótkie wahadło: trasa wiele razy przechodzi przez to samo miejsce.',
    swiat:()=>trasaProbna([{s:1500,v:v(330)},{s:20,postoj:true},{s:900,v:v(320)}],{ksztalt:KSZTALTY.osemka(180),szumGps:1,tetno:false,kadencja:false,ziarno:18}),natywny:{okrazenia:true}},
  {id:'utrata-gps',nazwa:'Utrata GPS',zrodlo:'fit',opis:'Tunel: zegarek liczy dystans, ale przez pięć minut nie zna położenia. Potem dwie minuty bez żadnego zapisu.',
    swiat:()=>trasaProbna([{s:900,v:3},{s:300,v:3,bezGps:true},{s:600,v:3},{s:120,v:3,bezZapisu:true},{s:700,v:3}],{ksztalt:KSZTALTY.miasto(),szumGps:.4,ziarno:19})},
  {id:'postoje',nazwa:'Postoje',zrodlo:'tcx',opis:'Światła, zatrzymany stoper i sznurówka.',
    swiat:()=>trasaProbna([{s:700,v:3.1},{s:45,postoj:true},{s:800,v:3.1},{s:180,stop:true},{s:600,v:3.1},{s:30,postoj:true},{s:500,v:3.1}],{ksztalt:KSZTALTY.miasto(),szumGps:.3,ziarno:20})},
  {id:'bez-gps',nazwa:'Aktywność bez GPS',zrodlo:'fit',opis:'Bieżnia mechaniczna: jest dystans, tętno i kadencja, nie ma śladu.',swiat:()=>trasaProbna([{s:1800,v:2.9},{s:900,v:3.4}],{gps:false,wysokosc:false,ziarno:21})},
  {id:'dluga',nazwa:'Długa trasa, 100 km',zrodlo:'fit',opis:'Ponad 36 tysięcy próbek. Sprawdza płynność mapy.',swiat:()=>trasaProbna([{s:36000,v:100000/36000}],{ksztalt:KSZTALTY.petla(25000),szumGps:.4,gora:d=>300+180*Math.sin(d/7000)+40*Math.sin(d/900),ziarno:22})}
]
// Miejsce startu wszystkich tras próbnych służy za zmyślony „dom” w próbach prywatności.
export function zbuduj(id,{silnik}={}){
  const s=SCENARIUSZE.find(x=>x.id===id)
  if(!s)throw Error('Nie ma takiego scenariusza: '+id)
  const swiat=s.swiat()
  const p=s.zrodlo==='fit'?zPliku(doFit(swiat),s.id+'.fit'):s.zrodlo==='gpx'?zPliku(doGpx({...swiat,probki:swiat.probki.filter(x=>x.lat!==undefined)}),s.id+'.gpx'):s.zrodlo==='tcx'?zPliku(doTcx(swiat),s.id+'.tcx')
    :s.zrodlo==='intervals'?zIntervals(doIntervals(swiat,{nazwa:s.nazwa,...s.intervals})):zNativeRun(doNativeRun(swiat,s.natywny),{silnik,nazwa:s.nazwa})
  return {...s,swiat,przebieg:{...p,nazwa:s.nazwa}}
}
