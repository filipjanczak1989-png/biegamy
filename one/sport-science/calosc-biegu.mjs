// Jedno wejście do pełnej analizy: wpis z dziennika, przebieg z pliku, plan i wcześniejsze biegi. Ta sama droga w One, w demonstratorze i w próbach.
import {analizaBiegu} from './analiza-biegu.mjs'
import {planWChwili,planAWykonanie} from './plan-biegu.mjs'
import {historiaBiegu,odniesienie} from './historia-biegu.mjs'
import {srodowisko} from './srodowisko.mjs'
export const kluczBiegu=w=>w.dostawca+'/'+w.id
// znane(klucz): przebieg poprzedniego biegu, gdy jego plik jest na tym urządzeniu. Bez niego porównujemy tylko liczby z dziennika.
export function calaAnaliza({wpis,przebieg=null,dziennik=null,dziennikOd=null,wersjePlanu=[],wskazana=null,strefyTetna=null,skroty={},znane=null}){
  const klucz=kluczBiegu(wpis),bieg={...wpis,klucz,srodowisko:srodowisko(wpis)},w=planWChwili(wersjePlanu,wpis.utc,wskazana)
  const raport=analizaBiegu({bieg,przebieg,plan:w.plan,strefyTetna,historia:dziennik?odniesienie(bieg,dziennik):null})
  const moje=raport.tetno.stan==='policzone'&&raport.jakosc.tetno==='dobra'?{[klucz]:{tetno:raport.tetno.srednie}}:{}
  // Porównujemy z biegami tego samego rodzaju. Rodzaj bierzemy z planu albo słów osoby, a przypuszczenie tylko wtedy, gdy jest mocne.
  const ch=raport.charakter,tlo={...bieg,rodzaj:ch.rodzaj&&ch.pewnosc!=='niepewne'?ch.rodzaj:null},historia=dziennik?historiaBiegu(tlo,dziennik,{skroty:{...skroty,...moje},od:dziennikOd}):null
  return {raport,plan:planAWykonanie({r:raport,plan:w}),historia,poprzednik:historia?.poprzedni&&znane?poprzednikZ(historia.poprzedni.wpis,znane(historia.poprzedni.klucz)):null}
}
// Raport poprzedniego biegu z jego własnego pliku. Bez pliku nie ma raportu: dziennik nie zna kilometrów.
export function poprzednikZ(wpis,przebieg){
  if(!wpis||!przebieg)return null
  const klucz=kluczBiegu(wpis);return {klucz,raport:analizaBiegu({bieg:{...wpis,klucz,srodowisko:srodowisko(wpis)},przebieg})}
}
