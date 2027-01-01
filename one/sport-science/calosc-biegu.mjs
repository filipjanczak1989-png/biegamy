// Jedno wejście do pełnej analizy: wpis z dziennika, przebieg z pliku, plan i wcześniejsze biegi. Ta sama droga w One, w demonstratorze i w próbach.
import {analizaBiegu} from './analiza-biegu.mjs'
import {planWChwili,planAWykonanie} from './plan-biegu.mjs'
import {historiaBiegu,odniesienie} from './historia-biegu.mjs'
import {srodowisko} from './srodowisko.mjs'
export const kluczBiegu=w=>w.dostawca+'/'+w.id
export function calaAnaliza({wpis,przebieg=null,dziennik=null,dziennikOd=null,wersjePlanu=[],wskazana=null,strefyTetna=null,skroty={}}){
  const klucz=kluczBiegu(wpis),bieg={...wpis,klucz,srodowisko:srodowisko(wpis)},w=planWChwili(wersjePlanu,wpis.utc,wskazana)
  const raport=analizaBiegu({bieg,przebieg,plan:w.plan,strefyTetna,historia:dziennik?odniesienie(bieg,dziennik):null})
  const moje=raport.tetno.stan==='policzone'&&raport.jakosc.tetno==='dobra'?{[klucz]:{tetno:raport.tetno.srednie}}:{}
  // Porównujemy z biegami tego samego rodzaju. Rodzaj bierzemy z planu albo słów osoby, a przypuszczenie tylko wtedy, gdy jest mocne.
  const ch=raport.charakter,tlo={...bieg,rodzaj:ch.rodzaj&&ch.pewnosc!=='niepewne'?ch.rodzaj:null}
  return {raport,plan:planAWykonanie({r:raport,plan:w}),historia:dziennik?historiaBiegu(tlo,dziennik,{skroty:{...skroty,...moje},od:dziennikOd}):null}
}
