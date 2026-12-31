// Zgodność podsumowań (Sports Brain III, etap I): te same dane liczone różnymi drogami muszą dać ten sam metr i tę samą sekundę.
// Porównuje okresy.mjs z mechanizmami One (okres.mjs: granice i raport planu; rekordy.mjs: sezon i zestaw rekordów) oraz z wcześniejszymi
// podsumowaniami modułu (statystyki.mjs, sezon.mjs). Każda rozbieżność jest wypisana z wartościami. node one/sport-science/odbior/zgodnosc-sb3.mjs
import {granice as graniceOne,raport as raportOne} from '../../okres.mjs'
import {sezon as sezonOne,zestaw} from '../../rekordy.mjs'
import {aktywne,dodaj,dni} from '../dziennik.mjs'
import {podsumowanie} from '../statystyki.mjs'
import {przygotuj,tabelaTygodni} from '../sezon.mjs'
import {rokKalendarzowy,sezonSportowy,tydzienISO,miesiac,ostatnie,podsumowanieOkresu,najlepszeOkresu,DYSTANSE_REKORDOW} from '../okresy.mjs'
import {osoby} from './odbior-sb3-czas.mjs'
const zakres=(od,dok)=>({rodzaj:'zakres',nazwa:od+' – '+dok,od,do:dok,dni:dni(od,dok)+1}),R=x=>Math.round(x*1000)/1000
export function zgodnosc(){
  const roznice=[];let sprawdzen=0;const spr=(co,a,b,opis)=>{sprawdzen++;if(!(a===b||(typeof a==='number'&&typeof b==='number'&&Math.abs(a-b)<=.001)))roznice.push({co,a,b,opis})}
  for(let d='2023-12-20';d<='2027-01-10';d=dodaj(d,1)){
    const t=tydzienISO(d),m=miesiac(d),r=rokKalendarzowy(+d.slice(0,4));spr('granice tygodnia '+d,[t.od,t.do].join(),graniceOne(d,'tydzien').join(),'okresy.mjs wobec okres.mjs One');spr('granice miesiąca '+d,[m.od,m.do].join(),graniceOne(d,'miesiac').join(),'okresy.mjs wobec okres.mjs One')
    spr('granice roku '+d,[r.od,r.do].join(),graniceOne(d,'rok').join(),'okresy.mjs wobec okres.mjs One');spr('nazwa sezonu '+d,sezonSportowy(d).nazwa,sezonOne(d),'okresy.mjs wobec rekordy.mjs One')
  }
  for(const dane of osoby()){
    const k=dane.klucz,p=przygotuj(dane),S=o=>podsumowanieOkresu(dane,o),pierwszy=p.pierwszy??dane.dzis,wpisy=aktywne(dane.zapisy).wpisy.filter(w=>w.dzien<=dane.dzis)
    for(let rok=+pierwszy.slice(0,4);rok<=+dane.dzis.slice(0,4);rok++){
      const r=rokKalendarzowy(rok),caly=S(r);let mies={metry:0,sekundy:0,biegi:0},tyg={metry:0,sekundy:0,biegi:0}
      for(let d=r.od;d<=r.do;d=dodaj(miesiac(d).do,1)){const x=S(miesiac(d));for(const f in mies)mies[f]+=x[f]}
      for(let t=tydzienISO(r.od);t.od<=r.do;t=tydzienISO(dodaj(t.do,1))){const x=S(zakres(t.od<r.od?r.od:t.od,t.do>r.do?r.do:t.do));for(const f in tyg)tyg[f]+=x[f]}
      for(const f of ['metry','sekundy','biegi']){spr(k+': rok '+rok+' = suma miesięcy ('+f+')',R(caly[f]),R(mies[f]),'podział roku');spr(k+': rok '+rok+' = suma tygodni ISO przyciętych do roku ('+f+')',R(caly[f]),R(tyg[f]),'podział roku')}
      const st=podsumowanie(wpisy,r.od,r.do);spr(k+': rok '+rok+' dystans wszystkich aktywnych biegów',caly.wszystkieAktywne.metry,st.dystans.wartosc??0,'okresy.mjs wobec statystyki.mjs');spr(k+': rok '+rok+' czas wszystkich aktywnych biegów',R(caly.wszystkieAktywne.sekundy),R(st.czasCalkowity.wartosc??0),'okresy.mjs wobec statystyki.mjs')
      const wiersze=dane.jednostki.filter(j=>j.data>=r.od&&j.data<=r.do&&j.data<=dane.dzis&&j.typ!=='Start'&&j.cel?.metry>0).map((j,i)=>({id:i+1,data:j.data,plan:j.cel.metry,wykonanie:null}))
      if(wiersze.length){const ro=raportOne(wiersze,r.od,'rok');spr(k+': rok '+rok+' metry planu',caly.plan.metry,ro.planMetry,'okresy.mjs wobec raportu okresu One');spr(k+': rok '+rok+' liczba jednostek planu',caly.plan.jednostki,ro.liczba,'okresy.mjs wobec raportu okresu One')}
    }
    let s365=0;for(let d=dodaj(dane.dzis,-364);d<=dane.dzis;d=dodaj(d,1))s365+=p.biegi.filter(b=>b.dzien===d).reduce((s,b)=>s+(b.metry??0),0)
    spr(k+': ostatnie 365 dni = suma dni',S(ostatnie(dane.dzis,365)).metry,s365,'podział okresu')
    spr(k+': ostatnie 28 dni + poprzednie 62 = ostatnie 90',S(ostatnie(dane.dzis,28)).metry+S(zakres(dodaj(dane.dzis,-89),dodaj(dane.dzis,-28))).metry,S(ostatnie(dane.dzis,90)).metry,'podział okresu')
    const od=tydzienISO(dodaj(dane.dzis,-357)).od,tab=tabelaTygodni(p,od,dane.dzis);for(const w of tab){const t=tydzienISO(w.od);spr(k+': tydzień analizy sezonu '+w.od+' jest tygodniem ISO',w.od+'|'+w.do,t.od+'|'+t.do,'sezon.mjs wobec okresy.mjs');spr(k+': tydzień '+t.nazwa+' dystans',w.metry,S(zakres(t.od,t.do>dane.dzis?dane.dzis:t.do)).metry,'sezon.mjs wobec okresy.mjs')}
    // Rekordy One: wynik to cały bieg; czas w setnych sekundy. Klasa zawody albo trening, jak w rekordy.mjs.
    const wyniki=p.biegi.filter(b=>b.metry&&b.czas&&!b.bieznia&&!b.luzno).map(b=>({metry:b.metry,setne:Math.round(b.czas*100),dzien:b.dzien,zrodlo:b.start?'zawody':'trening'})),z=zestaw(wyniki,dane.dzis),rok=rokKalendarzowy(+dane.dzis.slice(0,4)),sz=sezonSportowy(dane.dzis)
    for(const [nazwa,m] of Object.entries(DYSTANSE_REKORDOW))for(const klasa of ['zawody','trening'])for(const [okres,pole,o] of [['życiowy','zyciowy',null],['rok','rok',rok],['sezon','sezon',sz]]){
      const one=z.find(x=>x.metry===m)?.klasy[klasa]?.[pole]??null,moj=najlepszeOkresu(dane,o)[nazwa][klasa]
      spr(k+': rekord '+nazwa+' '+klasa+' '+okres,moj?moj.dzien+' '+Math.round(moj.czas*100):null,one?one.dzien+' '+one.setne:null,'okresy.mjs wobec rekordy.mjs One')
    }
  }
  return {sprawdzen,roznice}
}
if(import.meta.url==='file://'+process.argv[1]){
  const r=zgodnosc(),grupy={};for(const x of r.roznice)(grupy[x.opis]??=[]).push(x)
  for(const [g,l] of Object.entries(grupy)){console.log('✖ '+g+': '+l.length);for(const x of l.slice(0,6))console.log('    '+x.co+': '+JSON.stringify(x.a)+' ≠ '+JSON.stringify(x.b))}
  console.log('zgodność: '+r.sprawdzen+' sprawdzeń, różnic '+r.roznice.length);process.exit(r.roznice.length?1:0)
}
