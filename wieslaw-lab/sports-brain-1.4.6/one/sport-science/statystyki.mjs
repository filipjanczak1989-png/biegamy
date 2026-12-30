// Statystyki sportowe dowolnego okresu: dzień, tydzień, miesiąc, sezon, rok albo własny zakres dat. Sumy i tempa liczą funkcje One
// (rodzaje.mjs: pomiarTempa, forma.mjs: obciazenie, nauka.mjs: rozklad). Tempo okresu to suma czasów przez sumę dystansów, nigdy średnia temp.
import {rozliczenie} from './plan.mjs'
import {pomiarTempa,metryTreningu,czasTreningu,ruchTreningu,sekundyTreningu,grupaPlanu,czesciowo,zmierzonyRuch} from '../rodzaje.mjs'
import {obciazenie} from '../forma.mjs'
import {rozklad,zmianaProcent} from '../nauka.mjs'
import {granice as graniceOne} from '../nauka-okresow.mjs'
import {sezon} from '../rekordy.mjs'
import {fakt,srodowisko,biegowe,SRODOWISKA,pomiar,dodaj,dni,zaokr,powod} from './dziennik.mjs'

export const SKALE=['dzien','tydzien','miesiac','sezon','rok']
// Granice okresu zawierającego dzień d. Tydzień, miesiąc i rok daje One; dzień i sezon (od 1 listopada, jak w rekordach One) są tutaj.
export function granice(skala,d){
  if(skala==='dzien')return [d,d]
  if(skala==='sezon'){const r=+sezon(d).slice(0,4);return [r+'-11-01',(r+1)+'-10-31']}
  return graniceOne(skala,d)
}
export const etykieta=(skala,od)=>skala==='sezon'?'sezon '+sezon(od):skala==='rok'?od.slice(0,4):skala==='miesiac'?od.slice(0,7):od
const suma=(l,f)=>l.reduce((n,x)=>n+(f(x)??0),0)
// Średnia ważona czasem z zapisów, które mają pomiar; pokrycie to udział czasu biegów z pomiarem.
function wazona(biegi,pole){
  const z=biegi.filter(w=>pomiar(w,pole)!==null&&sekundyTreningu(w)!==null),t=suma(z,sekundyTreningu),wszystko=suma(biegi,sekundyTreningu)
  return {wartosc:t>0?suma(z,w=>pomiar(w,pole)*sekundyTreningu(w))/t:null,biegow:z.length,pokrycie:wszystko>0?t/wszystko:null}
}
// Podsumowanie okresu. wpisy: aktywny dziennik (dziennik.mjs: aktywne). jednostki: plan z rozliczeniem (wykonanie.mjs), opcjonalnie.
export function podsumowanie(wpisy,od,koniec,{jednostki=[]}={}){
  const okres={od,do:koniec},w=wpisy.filter(x=>x.dzien>=od&&x.dzien<=koniec),b=w.filter(biegowe),t=pomiarTempa(b),zr='dziennik One',F=(n,v,j,o={})=>fakt(n,v,j,{zrodlo:zr,okres,...o})
  const zDyst=b.filter(x=>metryTreningu(x)!==null),zCzasem=b.filter(x=>czasTreningu(x)!==null),zRuchem=b.filter(zmierzonyRuch)
  const tetno=wazona(b,'tetno'),kad=wazona(b,'kadencja'),zPodej=b.filter(x=>typeof x.pomiary?.podejscia==='number'),tMaks=b.map(x=>pomiar(x,'tetnoMaks')).filter(x=>x!==null)
  const brak=b.length?'żaden bieg w okresie nie ma tego pomiaru':'brak biegów w okresie'
  // Strefy: z czasu w strefach tętna, gdy zapis go niesie; obok zawsze rozkład według rodzaju treningu (One).
  const zeStref=b.filter(x=>Array.isArray(x.pomiary?.strefyTetna)),strefy=zeStref.length?[0,1,2,3,4].map(i=>suma(zeStref,x=>x.pomiary.strefyTetna[i])):null,r=rozklad(wpisy.filter(biegowe),od,koniec)
  const j=jednostki.filter(x=>x.data>=od&&x.data<=koniec&&x.stan!=='odpoczynek'),minelo=j.filter(x=>x.stan!=='zaplanowany'),wyk=j.filter(x=>x.stan==='wykonany'),ob=obciazenie(w,od,koniec)
  return {okres,dni:dni(od,koniec)+1,sumyTempa:{calosc:{metry:t.calkowite.metry,sekundy:t.calkowite.sekundy},ruch:{metry:t.wRuchu.metry,sekundy:t.wRuchu.sekundy}},
    treningow:w.length,biegow:b.length,dniAktywnych:new Set(w.map(x=>x.dzien)).size,
    dystans:F('dystans',b.length?t.calkowite.metry+suma(zDyst.filter(x=>czasTreningu(x)===null),metryTreningu):null,'m',{biegow:zDyst.length,pokrycie:b.length?zDyst.length/b.length:null,powod:'brak biegów w okresie'}),
    czasCalkowity:F('czas całkowity',zCzasem.length?suma(zCzasem,czasTreningu):null,'s',{biegow:zCzasem.length,pokrycie:b.length?zCzasem.length/b.length:null,powod:b.length?'biegi bez czasu':'brak biegów w okresie'}),
    czasRuchu:F('czas ruchu',zRuchem.length?suma(zRuchem,ruchTreningu):null,'s',{biegow:zRuchem.length,pokrycie:b.length?zRuchem.length/b.length:null,powod:b.length?'żaden bieg nie ma pomiaru czasu ruchu':'brak biegów w okresie'}),
    tempoCalkowite:F('tempo całkowite',t.calkowite.tempo,'s/km',{podstawa:'calosc',biegow:t.calkowite.biegow,pokrycie:b.length?t.calkowite.biegow/b.length:null,powod:b.length?'biegi bez dystansu albo czasu':'brak biegów w okresie'}),
    tempoWRuchu:F('tempo w ruchu',t.wRuchu.tempo,'s/km',{podstawa:'ruch',biegow:t.wRuchu.biegow,pokrycie:t.calkowite.biegow?t.wRuchu.biegow/t.calkowite.biegow:null,powod:b.length?'żaden bieg nie ma pomiaru czasu ruchu':'brak biegów w okresie'}),
    najdluzszy:F('najdłuższy bieg',zDyst.length?Math.max(...zDyst.map(metryTreningu)):null,'m',{biegow:zDyst.length,powod:'brak biegów z dystansem'}),
    podejscia:F('podejścia',zPodej.length?suma(zPodej,x=>x.pomiary.podejscia):null,'m',{biegow:zPodej.length,pokrycie:b.length?zPodej.length/b.length:null,powod:brak}),
    tetnoSrednie:F('tętno średnie',zaokr(tetno.wartosc),'ud./min',{biegow:tetno.biegow,pokrycie:tetno.pokrycie,powod:brak}),
    tetnoMaks:F('tętno najwyższe',tMaks.length?Math.max(...tMaks):null,'ud./min',{biegow:tMaks.length,pokrycie:b.length?tMaks.length/b.length:null,powod:brak}),
    kadencja:F('kadencja',zaokr(kad.wartosc),'kroków/min',{biegow:kad.biegow,pokrycie:kad.pokrycie,powod:brak}),
    obciazenie:F('obciążenie',w.length?ob.punkty:null,'pkt',{biegow:ob.treningi-ob.bezPunktow,pokrycie:ob.treningi?(ob.treningi-ob.bezPunktow)/ob.treningi:null,powod:'brak treningów w okresie'}),
    srodowiska:Object.fromEntries(SRODOWISKA.map(s=>{const x=w.filter(q=>srodowisko(q)===s);return [s,{ile:x.length,metry:suma(x,metryTreningu),sekundy:suma(x,sekundyTreningu)}]})),
    strefy:{tetno:strefy?{sekundy:strefy,biegow:zeStref.length,pokrycie:b.length?zaokr(zeStref.length/b.length,3):null}:{sekundy:null,powod:brak},
      rodzaj:r.stan==='policzone'?{sekundy:r.sekundy,procent:r.procent,biegow:r.biegow,bezRodzaju:r.bezRodzaju}:{sekundy:null,powod:powod(r)}},
    plan:j.length?{jednostek:j.length,minelo:minelo.length,wykonane:wyk.length,czesciowo:wyk.filter(czesciowo).length,niewykonane:j.filter(x=>x.stan==='niewykonany').length,zaplanowane:j.length-minelo.length,
      brakDanych:j.filter(x=>x.stan==='brak danych').length,realizacja:minelo.length?Math.round(wyk.length/minelo.length*100):null,
      metryPlanu:suma(minelo.filter(x=>grupaPlanu(x.typ)==='bieg'),x=>x.cel?.metry),metryWykonane:suma(wyk.filter(x=>grupaPlanu(x.typ)==='bieg'),x=>x.wykonanie?.metry),rozliczenie:rozliczenie(jednostki,od,koniec)}:null,
    wiarygodnosc:{bezDystansu:t.pominiete.bezDystansu,bezCzasu:t.pominiete.bezCzasu,bezPomiaruRuchu:t.bezPomiaruRuchu.biegow,odrzucone:t.odrzucone.ile,postoje:t.postoje.stan,
      zrodla:Object.fromEntries(['gps','sprzet','recznie'].map(z=>[z,b.filter(x=>x.zrodlo===z).length]))}}
}
// Kolejne okresy tej samej skali, od najstarszego. Okres sprzed pierwszego zapisu nie powstaje; okres bez treningu w środku ma zera i braki.
export function szereg(wpisy,{skala,dzis,ile=12,jednostki=[]}){
  const pierwszy=wpisy.map(w=>w.dzien).sort()[0],l=[]
  for(let d=dzis,i=0;i<ile&&pierwszy;i++){
    const [od,koniec]=granice(skala,d)
    if(koniec<pierwszy)break
    l.unshift({etykieta:etykieta(skala,od),trwa:koniec>=dzis,niepelny:od<pierwszy,...podsumowanie(wpisy,od,koniec,{jednostki})})
    d=dodaj(od,-1)
  }
  return l
}
// Porównanie dwóch okresów. Tempo ma jedną podstawę dla obu: ruch tylko wtedy, gdy oba okresy mają pełny pomiar ruchu, inaczej czas całkowity.
// Kierunek rozstrzyga dokładny iloczyn sum (jak w kontrakcie tempa One), nie zaokrąglone tempa.
const C=(x,m)=>BigInt(Math.round(x*m))
export function porownanie(a,b){
  const para=(k,jedn)=>{const x=a[k].wartosc,y=b[k].wartosc;return x===null||y===null?fakt('zmiana: '+a[k].nazwa,null,jedn,{zrodlo:'dziennik One',okres:a.okres,powod:'brak w okresie: '+[x===null?'pierwszym':null,y===null?'drugim':null].filter(Boolean).join(' i ')}):fakt('zmiana: '+a[k].nazwa,x-y,jedn,{zrodlo:'dziennik One',okres:a.okres,zmiana:{teraz:x,wczesniej:y,procent:zmianaProcent(x,y),okresWczesniej:b.okres}})}
  const pelny=o=>o.tempoWRuchu.wartosc!==null&&o.tempoWRuchu.kompletnosc.stan==='pełne',podstawa=pelny(a)&&pelny(b)?'ruch':'calosc',k=podstawa==='ruch'?'tempoWRuchu':'tempoCalkowite'
  let tempo
  if(a[k].wartosc===null||b[k].wartosc===null)tempo=fakt('zmiana tempa',null,'s/km',{zrodlo:'dziennik One',okres:a.okres,podstawa,powod:'brak tempa w jednym z okresów'})
  else{
    const A=a.sumyTempa[podstawa],B=b.sumyTempa[podstawa],x=C(A.sekundy,100)*C(B.metry,1000),y=C(B.sekundy,100)*C(A.metry,1000)
    tempo=fakt('zmiana tempa',a[k].wartosc-b[k].wartosc,'s/km',{zrodlo:'dziennik One',okres:a.okres,podstawa,biegow:a[k].liczbaBiegow,zmiana:{teraz:a[k].wartosc,wczesniej:b[k].wartosc,kierunek:x<y?'szybciej':x>y?'wolniej':'bez zmiany',widoczna:a[k].wartosc!==b[k].wartosc,okresWczesniej:b.okres}})
  }
  return {teraz:a.okres,wczesniej:b.okres,dystans:para('dystans','m'),czas:para('czasCalkowity','s'),obciazenie:para('obciazenie','pkt'),tempo,
    treningow:{teraz:a.treningow,wczesniej:b.treningow},biegow:{teraz:a.biegow,wczesniej:b.biegow},dniAktywnych:{teraz:a.dniAktywnych,wczesniej:b.dniAktywnych}}
}
// Okres i okres tej samej długości bezpośrednio przed nim; dla sezonu i roku: poprzedni sezon i rok.
export function wobecPoprzedniego(wpisy,od,koniec,opcje={}){
  const n=dni(od,koniec)+1
  return porownanie(podsumowanie(wpisy,od,koniec,opcje),podsumowanie(wpisy,dodaj(od,-n),dodaj(od,-1),opcje))
}
export function wobecPoprzedniegoSezonu(wpisy,dzis,opcje={}){
  const [od,koniec]=granice('sezon',dzis),[pod]=granice('sezon',dodaj(od,-1)),doDnia=dzis<koniec?dzis:koniec
  // Sezon w toku porównujemy z tą samą częścią poprzedniego sezonu, żeby niepełny sezon nie wyglądał na spadek.
  return porownanie(podsumowanie(wpisy,od,doDnia,opcje),podsumowanie(wpisy,pod,dodaj(pod,dni(od,doDnia)),opcje))
}
