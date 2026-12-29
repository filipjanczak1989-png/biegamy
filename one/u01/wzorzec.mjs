// U-01: niezależny wzorzec i macierz przypadków. Niczego nie bierze z kodu produktu: wagi, progi i rachunek są przepisane tutaj z dokumentów.
// Kontrakt (rodzaje.mjs „tempoBiegu”, integralnosc-sportowa „zero to brak pomiaru”): czas ruchu liczy się tylko wtedy, gdy jest liczbą większą od zera
// i nie przekracza czasu całkowitego. Brak pola, null, zero i pomiar nieprawidłowy znaczą to samo: pomiaru nie ma, biegowi zostaje czas całkowity.
export const WAGA={Spokojny:1.5,'Długi':2.5,Tempo:3.5,'Interwały':4.5,Rower:1}
const KLASA={Spokojny:'lekko','Długi':'lekko',Tempo:'srednio','Interwały':'mocno'}
const suma=(l,f)=>l.reduce((n,w)=>n+(f(w)??0),0)
export const maPomiar=w=>typeof w.ruch==='number'&&Number.isFinite(w.ruch)&&w.ruch>0&&!(w.czas>0&&w.ruch>w.czas)
export const sekundy=w=>maPomiar(w)?w.ruch:w.czas
export const punkty=w=>WAGA[w.rodzaj]===undefined||!(sekundy(w)>0)?null:Math.round(sekundy(w)/60*WAGA[w.rodzaj])
export const tempoSpokojne=l=>{
  // Decyzja integratora z 29.12.2026: bez mieszania podstaw. Trzy zmierzone biegi: ruch z nich. Mniej: czas całkowity ze wszystkich.
  const s=l.filter(w=>w.grupa==='bieg'&&w.rodzaj==='Spokojny'&&w.metry>0),z=s.filter(maPomiar),podstawa=z.length>=3?'ruch':'calosc',x=podstawa==='ruch'?z:s.filter(w=>w.czas>0),f=podstawa==='ruch'?(w=>w.ruch):(w=>w.czas)
  return x.length>=3?{biegow:x.length,tempo:Math.round(suma(x,f)/suma(x,w=>w.metry)*1000),podstawa}:null
}
export const obciazenie=l=>{const p=l.map(punkty);return {punkty:suma(p,x=>x),treningi:l.length,bezPunktow:p.filter(x=>x===null).length,dni:new Set(l.map(w=>w.dzien)).size}}
export const czasBiegow=l=>suma(l.filter(w=>w.grupa==='bieg'),sekundy)
// Podsumowanie dziennika: tempo w ruchu wolno podać tylko wtedy, gdy każdy bieg ma pomiar. Inaczej dystans biegu bez pomiaru wszedłby do mianownika bez swojego czasu.
export const raport=l=>{
  const metry=suma(l,w=>w.metry),ruch=l.length&&l.every(maPomiar)?suma(l,w=>w.ruch):null
  return {metry,czas:suma(l,w=>w.czas),ruch,liczba:l.length,tempo:metry&&ruch?1000*ruch/metry:null,kmh:metry&&ruch?3.6*metry/ruch:null}
}
export const rozklad=l=>{
  const z=l.filter(w=>w.grupa==='bieg'&&KLASA[w.rodzaj]&&sekundy(w)>0),s={lekko:0,srednio:0,mocno:0}
  if(z.length<8)return null
  for(const w of z)s[KLASA[w.rodzaj]]+=sekundy(w)
  return {biegow:z.length,sekundy:s}
}

export const DZIS='2026-12-23'
const bieg=(dzien,x={})=>({grupa:'bieg',rodzaj:'Spokojny',dzien,metry:10000,czas:3000,ruch:3000,dostawca:'reczny',id:dzien+'/'+(x.nr??0),...x})
const bez=(w,...pola)=>{const k={...w};for(const p of pola)delete k[p];return k}
// Warianty czasu ruchu jednego biegu: 10 km w 55:00 z postojami. r: co stoi w polu. zrodlo: skąd taka wartość bierze się w One.
export const WARIANTY=[
  ['brak pola',w=>bez(w,'ruch')],['null',w=>({...w,ruch:null})],['zero',w=>({...w,ruch:0})],['minus zero',w=>({...w,ruch:-0})],
  ['równy całkowitemu',w=>({...w,ruch:w.czas})],['z postojami',w=>({...w,ruch:3000})],['większy od całkowitego',w=>({...w,ruch:w.czas+300})],
  ['ujemny',w=>({...w,ruch:-5})],['NaN',w=>({...w,ruch:NaN})],['nieskończony',w=>({...w,ruch:Infinity})],['tekst „0”',w=>({...w,ruch:'0'})],['tekst „3000”',w=>({...w,ruch:'3000'})]]
const X=dzien=>bieg(dzien,{czas:3300})
// Układy: gdzie wariant stoi wśród zwykłych biegów. Wszystkie w pełnych tygodniach przed 23 grudnia 2026.
export const UKLADY=[
  ['jeden wśród dwóch zwykłych, ten sam tydzień',f=>[bieg('2026-12-07'),bieg('2026-12-09'),f(X('2026-12-11'))]],
  ['trzy takie same biegi w tygodniu',f=>['2026-12-07','2026-12-09','2026-12-11'].map(d=>f(X(d)))],
  ['trzy tygodnie listopada, wariant w pierwszym',f=>[f(X('2026-11-02')),bieg('2026-11-10'),bieg('2026-11-17')]],
  ['trzy biegi jednego dnia',f=>[bieg('2026-12-08',{nr:1}),bieg('2026-12-08',{nr:2}),f(X('2026-12-08'))]]]
// Przypadki szczególne z ręcznie policzonym wynikiem (reka), żeby wzorzec też miał świadka.
export const SZCZEGOLNE=[
  ['dyrektorski: 3 × 10 km, dwa po 50:00 w ruchu, trzeci 50:00 całkowity i zero ruchu',[bieg('2026-12-07'),bieg('2026-12-09'),bieg('2026-12-11',{ruch:0})],{tempo:300,punkty:[75,75,75]}],
  ['postoje i zero: 55:00/50:00, 55:00/50:00, 55:00/0',[X('2026-12-07'),X('2026-12-09'),X('2026-12-11')].map((w,i)=>i===2?{...w,ruch:0}:w),{tempo:330,punkty:[75,75,83]}],
  ['precyzja: 7315 m, 9999 m, 10 001 m; 40:01/38:20, 55:07/0, 51:13/brak',[bieg('2026-12-07',{metry:7315,czas:2401,ruch:2300}),bieg('2026-12-09',{metry:9999,czas:3307,ruch:0}),bez(bieg('2026-12-11',{metry:10001,czas:3073}),'ruch')],{tempo:321,punkty:[58,83,77]}],
  ['zaokrąglenie dopiero na końcu: 3 × 3333 m po 16:40 (zero ruchu w jednym)',[bieg('2026-12-07',{metry:3333,czas:1000,ruch:1000}),bieg('2026-12-09',{metry:3333,czas:1000,ruch:0}),bieg('2026-12-11',{metry:3334,czas:1001,ruch:1001})],{tempo:300,punkty:[25,25,25]}],
  ['zerowy dystans z zerem ruchu obok trzech zwykłych',[bieg('2026-12-07'),bieg('2026-12-08'),bieg('2026-12-09'),bieg('2026-12-11',{metry:0,czas:1800,ruch:0})],{tempo:300,punkty:[75,75,75,45]}],
  ['bieg bez dystansu (null) z zerem ruchu',[bieg('2026-12-07'),bieg('2026-12-08'),bieg('2026-12-09'),bieg('2026-12-11',{metry:null,czas:1800,ruch:0})],{tempo:300,punkty:[75,75,75,45]}],
  ['brak obu czasów: bieg z dystansem nie wchodzi do tempa',[bieg('2026-12-07'),bieg('2026-12-08'),bieg('2026-12-09'),bieg('2026-12-11',{czas:0,ruch:0})],{tempo:300,punkty:[75,75,75,null]}],
  ['tylko dwa biegi z czasem i trzeci bez czasu: za mało na tempo',[bieg('2026-12-07'),bieg('2026-12-09'),bieg('2026-12-11',{czas:0,ruch:0})],{tempo:null,punkty:[75,75,null]}],
  ['interwały z zerem ruchu wśród spokojnych',[bieg('2026-12-07'),bieg('2026-12-08'),bieg('2026-12-09'),bieg('2026-12-10',{rodzaj:'Interwały',metry:8000,czas:2400,ruch:0})],{tempo:300,punkty:[75,75,75,180]}],
  ['rower z zerem ruchu nie wchodzi do tempa biegu',[bieg('2026-12-07'),bieg('2026-12-08'),bieg('2026-12-09'),{...bieg('2026-12-10',{rodzaj:'Rower',metry:30000,czas:3600,ruch:0}),grupa:'rower'}],{tempo:300,punkty:[75,75,75,60]}],
  ['bieg bez rodzaju z zerem ruchu: brak punktów z powodu rodzaju, nie czasu',[bieg('2026-12-07'),bieg('2026-12-08'),bieg('2026-12-09'),bieg('2026-12-10',{rodzaj:null,ruch:0})],{tempo:300,punkty:[75,75,75,null]}],
  ['granica tygodnia: niedziela z zerem ruchu, poniedziałek zwykły',[bieg('2026-12-13',{ruch:0}),bieg('2026-12-14'),bieg('2026-12-15'),bieg('2026-12-16')],{tempo:300,punkty:[75,75,75,75]}],
  ['granica miesiąca: 30 listopada z zerem ruchu, 1 grudnia zwykły',[bieg('2026-11-30',{ruch:0}),bieg('2026-12-01'),bieg('2026-12-02'),bieg('2026-12-03')],{tempo:300,punkty:[75,75,75,75]}],
  ['wszystkie biegi z zerem ruchu i różnym tempem',[bieg('2026-12-07',{metry:5000,czas:1500,ruch:0}),bieg('2026-12-09',{metry:10000,czas:3600,ruch:0}),bieg('2026-12-11',{metry:15000,czas:4500,ruch:0})],{tempo:320,punkty:[38,90,113]}]]
// Źródła: wpis w takiej postaci, w jakiej dane źródło trafia do dziennika One (pole dostawca i znaczenie czasu ruchu).
export const ZRODLA=[
  ['ręczny zapis z zerem w polu „w ruchu”',{dostawca:'reczny',ruch:0}],['ręczny zapis bez czasu ruchu',{dostawca:'reczny',ruch:null}],
  ['zegarek (Intervals) z czasem ruchu',{dostawca:'intervals',ruch:3000}],['zegarek (Intervals) bez czasu ruchu',{dostawca:'intervals',ruch:null}],
  ['plik FIT z czasem stopera',{dostawca:'fit',ruch:3000}],['plik FIT, okrążenia z zerowym stoperem',{dostawca:'fit',ruch:0}],
  ['plik TCX (bez czasu ruchu)',{dostawca:'tcx',ruch:null}],['plik GPX (bez czasu ruchu)',{dostawca:'gpx',ruch:null}],
  ['zrzut ekranu (OCR) z odczytanym zerem',{dostawca:'reczny',zrodloImportu:'ocr',ruch:0}],['telefon z zerem ruchu',{dostawca:'telefon',ruch:0}],
  ['dawna aplikacja / Strava po migracji (ruch równy całkowitemu)',{dostawca:'dawny',ruch:3300}],['inna aktywność z dziennika aktywności',{dostawca:'aktywnosc',ruch:null}]]
// Każdy przypadek: {nr, nazwa, wpisy, reka?}. Numery są stałe, żeby tabela BEFORE i AFTER miała te same wiersze.
export function macierz(){
  const l=[]
  for(const [u,uklad] of UKLADY)for(const [n,f] of WARIANTY)l.push({nazwa:'czas ruchu: '+n+' · '+u,wpisy:uklad(f)})
  for(const [nazwa,wpisy,reka] of SZCZEGOLNE)l.push({nazwa,wpisy,reka})
  for(const [nazwa,x] of ZRODLA)l.push({nazwa:'źródło: '+nazwa,wpisy:[bieg('2026-12-07'),bieg('2026-12-09'),{...X('2026-12-11'),...x}]})
  return l.map((p,i)=>({nr:'P'+String(i+1).padStart(2,'0'),...p}))
}
