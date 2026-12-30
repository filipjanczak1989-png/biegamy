// Rozliczenie planu (RC XV). Dwie osobne miary: ile jednostek zrobiono i ile zaplanowanych metrów przebiegnięto. 5 km z planowanych 8 km to 62,5% dystansu
// i jedna wykonana jednostka: obie liczby są prawdziwe i żadna nie zastępuje drugiej.
// Czas planu ma trzy osobne części: odcinki, przerwy i cały trening. 3 × 1000 m z dwiema minutowymi przerwami to 120 s przerw, a nie 120 s treningu:
// czasu całości nie ma, dopóki odcinki są zadane w metrach bez tempa.
import {fakt,zaokr,WERSJA} from './dziennik.mjs'
import {grupaPlanu} from '../rodzaje.mjs'
import {ocenaWykonania} from './ocena.mjs'
export const KONTRAKT_PLANU='biegamy-rozliczenie-planu-v1'
const proc=(jest,mialo)=>jest!=null&&mialo>0?Math.round(1000*jest/mialo)/10:null
// Odcinki planu w postaci One (odcinki.mjs: rodzaj, metry albo sekundy, powtorzenia, przerwa w metrach truchtu, truchtSek albo postojSek, tempo, tempoDo).
export function czasyPlanu(odcinki){
  if(!Array.isArray(odcinki)||!odcinki.length)return null
  let metry=0,sekundy=0,naCzas=0,zCzasu=0,bezDystansu=0,naMetry=0,bezTempa=0,od=0,ko=0,przerwSek=0,przerwMetry=0,przerw=0,powtorzen=0
  for(const w of odcinki){
    const n=w.powtorzenia??1,pauza=w.truchtSek??w.postojSek??0
    powtorzen+=n
    if(w.sekundy){sekundy+=w.sekundy*n;od+=w.sekundy*n;ko+=w.sekundy*n;naCzas++;if(w.tempo&&(w.tempoDo??w.tempo)===w.tempo)zCzasu+=w.sekundy*n*1000/w.tempo;else bezDystansu++}
    else{metry+=w.metry*n;naMetry++;if(w.tempo){od+=w.metry*n*w.tempo/1000;ko+=w.metry*n*(w.tempoDo??w.tempo)/1000}else bezTempa++}
    if(n>1&&(pauza||w.przerwa)){przerw+=n-1;przerwSek+=pauza*(n-1);przerwMetry+=(w.przerwa??0)*(n-1)}
  }
  const znana=!naMetry&&!przerwMetry,zakres=!znana&&!bezTempa&&!przerwMetry
  // Sumy idą na wartościach dokładnych (do tysięcznej): 7 × 300 m po 3:07/km to 392,7 s, a nie 393 s. Zaokrągla dopiero zapis.
  // metryRazem: dystans wszystkich odcinków, gdy odcinki na czas mają jedno tempo; inaczej null, bo dystans zależy od biegu.
  const z3=x=>Math.round(x*1000)/1000
  return {odcinki:{powtorzen,metry:metry||null,metryRazem:bezDystansu?null:z3(metry+zCzasu)||null,sekundy:naMetry?null:sekundy,zTempa:naMetry&&!bezTempa?{od:z3(od),do:z3(ko)}:null,powod:naMetry?(bezTempa?'odcinki zadane w metrach bez tempa: ich czas zależy od biegu':'odcinki zadane w metrach: czas wynika z zadanego tempa'):null},
    przerwy:{ile:przerw,sekundy:przerwMetry?null:przerwSek,metry:przerwMetry||null,powod:przerwMetry?'przerwy zadane w metrach truchtu: ich czas zależy od biegu':null},
    calosc:{sekundy:znana?sekundy+przerwSek:null,zakres:zakres?{od:z3(od+przerwSek),do:z3(ko+przerwSek)}:null,
      powod:znana?null:zakres?'czas całego treningu to przedział z zadanego tempa plus przerwy':'czasu całego treningu nie da się podać: '+(przerwMetry?'przerwy są w metrach':'odcinki są w metrach bez tempa')}}
}
// Jedna jednostka planu po rozliczeniu przez One (wykonanie.mjs). Nic nie dopasowuje: czyta stan i wykonanie, które One już ustalił.
export function rozliczJednostke(j){
  const cz=czasyPlanu(j.odcinki),planM=j.cel?.metry??null,wyk=j.wykonanie??null,bieg=grupaPlanu(j.typ)==='bieg'
  // Czas zaplanowany wprost (minuty jednostki) jest czasem całości. Sekundy policzone z odcinków są sumą tego, co zadano w sekundach, i same całości nie znaczą.
  const calosc=j.minuty?{sekundy:j.minuty*60,zakres:null,powod:null}:cz?cz.calosc:{sekundy:j.odcinki?null:j.cel?.sekundy??null,zakres:null,powod:j.cel?.sekundy||j.odcinki?null:'jednostka nie ma zadanego czasu'}
  // Ocena z wartości dokładnych (ocena.mjs): klasa i zapis procentu, który jej nie przeczy. Pole dystans.procent zostaje zaokrąglone do 0,1 tylko do pokazania.
  const powt=j.odcinki?.reduce((n,o)=>n+((o.powtorzenia??1)>1?o.powtorzenia:0),0)||null,sek=calosc.sekundy
  const ocena=ocenaWykonania({plan:{...(powt&&wyk?.powtorzenia!==undefined?{powtorzenia:powt}:{}),...(planM?{metry:planM}:{}),...(sek?{sekundy:sek}:{})},wykonanie:wyk?{metry:wyk.metry,sekundy:wyk.sekundy,powtorzenia:wyk.powtorzenia}:null,stan:j.stan})
  return {id:j.id??null,data:j.data,typ:j.typ,bieg,stan:j.stan,ocena:{klasa:ocena.klasa,miara:ocena.miara,zapis:ocena.zapis,pelny:ocena.pelny??null},
    dystans:{plan:planM,wykonano:wyk?.metry??null,procent:proc(wyk?.metry,planM)},
    czas:{plan:{odcinki:cz?.odcinki??null,przerwy:cz?.przerwy??null,calosc},wykonano:{calkowity:wyk?.sekundy??null,ruch:wyk?.ruch??null},procentCalosci:calosc.sekundy?proc(wyk?.sekundy,calosc.sekundy):null}}
}
// Okres: realizacja jednostek i realizacja dystansu jako dwa osobne fakty. Dystans liczymy tylko z jednostek biegowych, które minęły i miały cel w metrach:
// niewykonana daje 0 m, wykonana bez zapisanego dystansu wypada z obu sum i jest policzona osobno.
export function rozliczenie(jednostki,od,koniec){
  const j=jednostki.filter(x=>x.data>=od&&x.data<=koniec&&x.stan!=='odpoczynek').map(rozliczJednostke),okres={od,do:koniec}
  const minelo=j.filter(x=>x.stan!=='zaplanowany'),wyk=minelo.filter(x=>x.stan==='wykonany'),nie=minelo.filter(x=>x.stan==='niewykonany'),brak=minelo.filter(x=>x.stan==='brak danych')
  const zCelem=minelo.filter(x=>x.bieg&&x.dystans.plan>0&&x.stan!=='brak danych'),bezPomiaru=zCelem.filter(x=>x.stan==='wykonany'&&x.dystans.wykonano===null),licz=zCelem.filter(x=>!bezPomiaru.includes(x))
  const plan=licz.reduce((s,x)=>s+x.dystans.plan,0),zrobione=licz.reduce((s,x)=>s+(x.stan==='wykonany'?x.dystans.wykonano:0),0),niepelne=wyk.filter(x=>x.dystans.plan>0&&x.dystans.wykonano!==null&&x.dystans.wykonano<x.dystans.plan)
  const powod=!j.length?'w okresie nie ma planu':!minelo.length?'żadna jednostka z okresu jeszcze nie minęła':null
  return {kontrakt:KONTRAKT_PLANU,zrodlo:WERSJA,okres,
    jednostki:{wszystkie:j.length,minelo:minelo.length,wykonane:wyk.length,wTymNiepelnyDystans:niepelne.length,niewykonane:nie.length,brakDanych:brak.length,przedNami:j.length-minelo.length,
      realizacja:fakt('realizacja jednostek',minelo.length?proc(wyk.length,minelo.length):null,'%',{zrodlo:'plan rozliczony przez One (wykonanie.mjs): jednostki wykonane ÷ jednostki, które minęły',okres,biegow:minelo.length,pokrycie:minelo.length?1-brak.length/minelo.length:null,powod})},
    dystans:{plan:licz.length?plan:null,wykonano:licz.length?zrobione:null,jednostek:licz.length,bezCeluWMetrach:minelo.filter(x=>x.bieg&&!(x.dystans.plan>0)).length,bezPomiaruDystansu:bezPomiaru.length,
      realizacja:fakt('realizacja dystansu',licz.length?proc(zrobione,plan):null,'%',{zrodlo:'metry wykonane ÷ metry zaplanowane w jednostkach biegowych, które minęły i miały cel w metrach',okres,biegow:licz.length,pokrycie:zCelem.length?licz.length/zCelem.length:null,powod:powod??'żadna miniona jednostka biegowa nie miała celu w metrach'})},
    wiersze:j}
}
