// Port danych: jedyna droga, którą rozmowa dostaje dane sportowe. Czytnik jest związany z kontem przy tworzeniu
// i nie ma metody, która przyjmuje inne konto. W One ten port zastępują odczyty silnika (czeslaw/narzedzia.mjs).
// Poniżej wyłącznie dane SYNTETYCZNE. Konta „filip” i „kasia” to nazwy profili próbnych, nie dane prawdziwych osób.
import {przesun,dzienTygodnia,poniedzialek} from './czas.mjs'
import {los} from './tekst.mjs'

const PROFILE={
  filip:{zawody:[{nazwa:'Półmaraton Jesienny',data:'2026-10-04',metry:21097,czas:6490},{nazwa:'Bieg Niepodległości',data:'2026-11-11',metry:10000,czas:2935}],ziarno:11,tempo:318,dni:[1,3,5,6],dlugi:16000,zwykly:9000,start:{nazwa:'Półmaraton Wiosenny',data:'2027-03-21',metry:21097},
    rekordy:[{dystans:'5 km',metry:5000,czas:1385,data:'2026-09-12'},{dystans:'10 km',metry:10000,czas:2921,data:'2026-10-18'},{dystans:'półmaraton',metry:21097,czas:6412,data:'2026-04-05'}]},
  kasia:{zawody:[{nazwa:'Bieg Mikołajkowy',data:'2026-12-06',metry:5000,czas:1730}],ziarno:23,tempo:367,dni:[0,2,5],dlugi:11000,zwykly:6500,start:{nazwa:'Bieg Kobiet na 10 km',data:'2027-04-11',metry:10000},
    rekordy:[{dystans:'5 km',metry:5000,czas:1712,data:'2026-08-30'},{dystans:'10 km',metry:10000,czas:3588,data:'2026-11-08'}]}
}
const RODZAJE=['bieg spokojny','bieg spokojny','interwały','długie wybieganie']

export function zrodloSyntetyczne({dzis='2026-12-30',dniWstecz=75}={}){
  const konta=new Map()
  for(const [konto,p] of Object.entries(PROFILE)){
    const r=los(p.ziarno),treningi=[],plan=[]
    for(let i=dniWstecz;i>=0;i--){
      const d=przesun(dzis,-i),dz=dzienTygodnia(d),k=p.dni.indexOf(dz)
      if(k<0||r()<.08||i===0)continue
      const rodzaj=RODZAJE[Math.min(k,3)],dlugi=rodzaj==='długie wybieganie'
      const metry=Math.round((dlugi?p.dlugi:rodzaj==='interwały'?p.zwykly*.9:p.zwykly)*(.9+r()*.25)/100)*100
      const tempo=p.tempo*(rodzaj==='interwały'?.93:dlugi?1.04:1)*(.97+r()*.06),ruch=Math.round(metry/1000*tempo)
      treningi.push({id:konto[0]+d.replaceAll('-',''),data:d,grupa:'bieg',rodzaj,metry,czas:ruch+Math.round(r()*90),ruch})
    }
    const p0=poniedzialek(dzis)
    for(let i=0;i<14;i++){
      const d=przesun(p0,i),k=p.dni.indexOf(dzienTygodnia(d))
      if(k<0)continue
      const rodzaj=RODZAJE[Math.min(k,3)]
      plan.push({data:d,rodzaj,metry:rodzaj==='długie wybieganie'?p.dlugi:p.zwykly,
        opis:rodzaj==='interwały'?'6 × 800 m, przerwa 2 min w truchcie':rodzaj==='długie wybieganie'?'spokojnie, tempo rozmowy':'luźno, bez patrzenia na zegarek',
        tempo:rodzaj==='interwały'?[Math.round(p.tempo*.9),Math.round(p.tempo*.95)]:null})
    }
    konta.set(konto,{treningi,plan,rekordy:p.rekordy.map(x=>({...x})),starty:[{...p.start}],zawody:p.zawody.map(x=>({...x})),wersja:{dane:1,plan:1}})
  }
  const wez=k=>{const x=konta.get(k);if(!x)throw Error('Nieznane konto');return x}
  return {
    dzis,konta:()=>[...konta.keys()],
    wersja:k=>({...wez(k).wersja}),
    treningi:(k,{od,do:doDnia})=>wez(k).treningi.filter(t=>t.data>=od&&t.data<=doDnia).map(t=>({...t})),
    ostatni:k=>{const t=wez(k).treningi.at(-1);return t?{...t}:null},
    plan:(k,{od,do:doDnia})=>wez(k).plan.filter(t=>t.data>=od&&t.data<=doDnia).map(t=>({...t})),
    rekordy:k=>wez(k).rekordy.map(x=>({...x})),
    starty:k=>wez(k).starty.map(x=>({...x})),
    // Ukończone zawody z wynikiem, od najstarszych.
    zawody:k=>wez(k).zawody.map(x=>({...x})),
    // Zmiany danych w trakcie rozmowy (zegarek dosłał trening, trener zmienił plan). Każda podnosi wersję.
    dopiszTrening(k,t){const x=wez(k);x.treningi.push({grupa:'bieg',...t});x.treningi.sort((a,b)=>a.data<b.data?-1:1);x.wersja.dane++},
    zmienPlan(k,data,zmiana){const x=wez(k),i=x.plan.findIndex(j=>j.data===data);if(i<0)x.plan.push({data,...zmiana});else x.plan[i]={...x.plan[i],...zmiana};x.plan.sort((a,b)=>a.data<b.data?-1:1);x.wersja.plan++}
  }
}

const METODY=['wersja','treningi','ostatni','plan','rekordy','starty','zawody']
// Czytnik jednego konta. Nie da się go przepiąć na inne konto ani poprosić o cudze dane.
export function dostep(zrodlo,konto){
  if(typeof konto!=='string'||!konto)throw Error('Brak konta')
  const licznik={odczyty:0}
  return Object.freeze({konto,get dzis(){return zrodlo.dzis},licznik,
    ...Object.fromEntries(METODY.map(m=>[m,(arg)=>{licznik.odczyty++;return zrodlo[m](konto,arg)}]))})
}
