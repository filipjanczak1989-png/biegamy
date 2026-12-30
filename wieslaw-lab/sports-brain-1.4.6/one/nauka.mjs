import {FORMA_EFFORT_FACTORS as WAGI} from '../supabase/functions/_shared/reguly-treningow.mjs'
import {rodzajWagi,DYSTANSE,GORNY,SWIEZY} from './forma.mjs'
import riegel from '../js/riegel.js'
import {suma,d1,malo,MINIMUM} from './nauka-biegu.mjs'
import {sekundyTreningu} from './rodzaje.mjs'
export * from './nauka-biegu.mjs'

// Wskaźniki wspólne dla profilu, Coach Pro i Wiesława. Same obliczenia: bez bazy, zegara i tekstów dla ludzi.
// Każdy wynik ma `stan`. „policzone” niesie liczbę, każdy inny mówi, czego brakuje i ile trzeba. Metodologia: dokumenty/SPORT-SCIENCE.md.
const dni=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000)
// Tempo progowe jako tempo, które osoba utrzymałaby przez godzinę: przeliczone wzorem Riegela z najświeższych wyników, w przedziale dwóch wykładników.
export function progowe(wyniki,dzis){
  const l=wyniki.filter(w=>Object.hasOwn(DYSTANSE,w.dystans)&&w.czas>0&&w.dzien&&w.dzien<=dzis&&dni(w.dzien,dzis)<=SWIEZY)
  if(!l.length)return malo(0,1,'wyniku na 5 km, 10 km, w półmaratonie albo maratonie z ostatnich '+SWIEZY+' dni')
  const z=l.map(w=>({...w,od:Math.abs(Math.log(w.czas/3600))})).sort((a,b)=>a.od-b.od||a.czas-b.czas)[0],m=DYSTANSE[z.dystans]
  const t=[riegel.WYKLADNIK,GORNY].map(k=>3600000/(m*(3600/z.czas)**(1/k))).sort((a,b)=>a-b)
  return {stan:'policzone',od:Math.round(t[0]),do:Math.round(t[1]),tempo:Math.round((t[0]+t[1])/2),zrodlo:{dystans:z.dystans,czas:z.czas,dzien:z.dzien,skad:z.skad}}
}
// Pięć stref tempa jako procent tempa progowego (układ Friela, strefy 5a–5c razem). Większy procent to wolniej.
export const STREFY=[[1,129,null],[2,114,129],[3,106,114],[4,99,106],[5,null,99]]
export const strefy=prog=>prog>0?STREFY.map(([strefa,od,ko])=>({strefa,szybciej:od===null?null:Math.round(prog*od/100),wolniej:ko===null?null:Math.round(prog*ko/100)})):null

// Udział czasu biegania według rodzaju treningu, a nie tętna: lekko (waga do 2,5), średnio (3–3,5), mocno (od 4,5).
export function rozklad(wpisy,od,koniec){
  const l=wpisy.filter(w=>w.grupa==='bieg'&&w.dzien>=od&&w.dzien<=koniec),z=l.map(w=>({s:sekundyTreningu(w),k:rodzajWagi(w.rodzaj)})),znane=z.filter(x=>x.k&&x.s>0)
  if(znane.length<MINIMUM.rozkladBiegow)return malo(znane.length,MINIMUM.rozkladBiegow,'biegów z rodzajem i czasem')
  const s={lekko:0,srednio:0,mocno:0}
  for(const x of znane)s[WAGI[x.k]>=4.5?'mocno':WAGI[x.k]>=3?'srednio':'lekko']+=x.s
  const razem=suma(Object.values(s))
  return {stan:'policzone',biegow:znane.length,bezRodzaju:l.length-znane.length,sekundy:s,procent:Object.fromEntries(Object.entries(s).map(([n,x])=>[n,Math.round(x/razem*100)]))}
}
// Regularność na pełnych tygodniach: ile z nich miało trening i najdłuższa przerwa między treningami.
export function regularnosc(tygodnie,wpisy){
  const pierwszy=wpisy.map(w=>w.dzien).sort()[0],l=tygodnie.filter(t=>!t.trwa&&pierwszy&&t.do>=pierwszy)
  if(!l.length)return malo(0,1,'pełnego tygodnia z dziennikiem')
  const d=[...new Set(wpisy.map(w=>w.dzien))].filter(x=>x>=l[0].od&&x<=l.at(-1).do).sort()
  return {stan:'policzone',tygodni:l.length,aktywnych:l.filter(t=>t.treningi>0).length,dniTygodnia:d1(d.length/l.length),przerwa:d.length>1?Math.max(...d.slice(1).map((x,i)=>dni(d[i],x)-1)):null}
}
export function wskazniki({wpisy,tygodnie,wyniki,dzis}){
  const p=progowe(wyniki,dzis),od=new Date(Date.parse(dzis)-27*86400000).toISOString().slice(0,10)
  return {progowe:p,strefy:p.stan==='policzone'?strefy(p.tempo):null,rozklad:{od,do:dzis,...rozklad(wpisy,od,dzis)},regularnosc:regularnosc(tygodnie,wpisy)}
}
