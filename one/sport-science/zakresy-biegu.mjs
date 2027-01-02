// Ten sam zakres tego samego biegu liczymy raz. Miary, odcinki i najszybsze fragmenty nadal liczy One (przebieg.mjs); tu jest tylko pamięć wyników i odcisk danych.
// Pamięć wisi na obiekcie przebiegu: nowy plik albo nowy odczyt to nowy obiekt, więc nie ma czego unieważniać ręcznie. Gdy obiekt zniknie, znika i pamięć.
import {miary as miaryOne,kilometry as kilometryOne,najlepsze as najlepszeOne} from '../przebieg.mjs'
const pamiec=new WeakMap
export const licznikZakresow={policzone:0,zPamieci:0}
const wpis=p=>{let w=pamiec.get(p);if(!w||w.probki!==p.probki||w.ile!==p.probki.length||w.przerwy!==p.przerwy){w={probki:p.probki,ile:p.probki.length,przerwy:p.przerwy,m:new Map};pamiec.set(p,w)}return w.m}
const raz=(p,k,f)=>{const m=wpis(p);if(m.has(k)){licznikZakresow.zPamieci++;return m.get(k)}licznikZakresow.policzone++;const v=f();m.set(k,v);return v}
export const miary=(p,od=0,ko=p.czas)=>raz(p,'m'+Math.max(0,od)+'|'+Math.min(p.czas,ko),()=>Object.freeze(miaryOne(p,od,ko)))
export const kilometry=(p,krok=1000)=>raz(p,'k'+krok,()=>kilometryOne(p,krok))
export const najlepsze=(p,l)=>raz(p,'n'+l.join(),()=>najlepszeOne(p,l))
// Pierwsza próbka nie wcześniejsza niż v. pole: 't' albo 'd'.
export const odProbki=(l,v,pole='t')=>{let a=0,b=l.length;while(a<b){const s=a+b>>1;if(l[s][pole]<v)a=s+1;else b=s}return a}
// Odcisk danych: zmienia się, gdy w pliku zmieni się choć jedna liczba, z której korzysta analiza. Współrzędnych nie czyta, więc nic o miejscu nie mówi.
// To znacznik wersji, a nie zabezpieczenie.
export function odciskDanych(p){
  return raz(p,'odcisk',()=>{let h=2166136261;const d=v=>{h=Math.imul(h^v,16777619)};for(const x of p.probki){d(x.t*100|0);d(x.d*100|0);d(x.tetno??-1);d((x.wys??-999)*10|0);d((x.kad??-1)*10|0);d(x.moc??-1);d(x.lat===undefined?0:1)}for(const x of p.przerwy){d(x.od*10|0);d(x.do*10|0)}for(const x of p.okrazenia??[]){d(x.od*10|0);d(x.do*10|0)}return (h>>>0).toString(16).padStart(8,'0')+'-'+p.probki.length})
}
