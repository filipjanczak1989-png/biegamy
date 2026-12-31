// Odbiór okresów i podsumowań wobec niezależnego wzorca czasu (wzorzec-sb3-czas.py): 27 dwuletnich historii i 12 przypadków kalendarza.
// Liczby całkowite porównuje się dokładnie; sekundy z dziesiątymi z tolerancją 0,001. node one/sport-science/odbior/odbior-sb3-czas.mjs
import {readFileSync} from 'node:fs'
import {PROFILE_LAT,historia} from '../profile-lata.mjs'
import {PRZYPADKI_CZASU,przypadekCzasu} from '../przypadki-czasu.mjs'
import {rokKalendarzowy,sezonSportowy,tydzienISO,miesiac,ostatnie,tygodniWRoku,przestepny,chwilaZamkniecia,podsumowanieOkresu,poZamknieciu,najlepszeOkresu} from '../okresy.mjs'
import {przygotuj} from '../sezon.mjs'
import {dodaj} from '../dziennik.mjs'
const W=JSON.parse(readFileSync(new URL('./wzorzec-sb3-czas.json',import.meta.url),'utf8')),rowne=(a,b)=>a===b||(typeof a==='number'&&typeof b==='number'&&Math.abs(a-b)<=.001)
const splaszcz=(o,p='')=>Object.entries(o).flatMap(([k,v])=>v&&typeof v==='object'&&!Array.isArray(v)?splaszcz(v,p+k+'.'):[[p+k,v]])
export const osoby=()=>[...PROFILE_LAT.map(k=>historia(k)),...PRZYPADKI_CZASU.map(k=>przypadekCzasu(k))]
function okresZNazwy(n,dzis){const [r,...x]=n.split(' '),v=x.join(' ');return r==='rok'?rokKalendarzowy(+v):r==='sezon'?sezonSportowy(v.slice(0,4)+'-11-01'):r==='miesiac'?miesiac(v+'-01'):ostatnie(dzis,+v.split(' ')[1])}
export function przebiegCzasu(){
  const roznice=[];let liczby=0,przypadki=0
  const por=(id,jest,ocz)=>{przypadki++;const zle=[];for(const [k,v] of splaszcz(ocz)){liczby++;const j=k.split('.').reduce((o,c)=>o?.[c],jest);if(!rowne(j??null,v))zle.push(k+': '+JSON.stringify(j)+' zamiast '+JSON.stringify(v))}if(zle.length)roznice.push({id,zle})}
  for(const [d,o] of Object.entries(W.kalendarz.daty)){const t=tydzienISO(d),s=sezonSportowy(d),m=miesiac(d);por('kalendarz/'+d,{tydzien:[t.nazwa,t.od,t.do],sezon:[s.nazwa,s.od,s.do,s.dni],miesiac:[m.od,m.do],zamkniecie:chwilaZamkniecia(d)},
    {tydzien:o.tydzien.join('|'),sezon:o.sezon.join('|'),miesiac:o.miesiac.join('|'),zamkniecie:o.zamkniecie});const x=roznice.at(-1);if(x?.id==='kalendarz/'+d){const j={tydzien:[t.nazwa,t.od,t.do].join('|'),sezon:[s.nazwa,s.od,s.do,s.dni].join('|'),miesiac:[m.od,m.do].join('|'),zamkniecie:chwilaZamkniecia(d)};x.zle=Object.keys(j).filter(k=>j[k]!==({tydzien:o.tydzien.join('|'),sezon:o.sezon.join('|'),miesiac:o.miesiac.join('|'),zamkniecie:o.zamkniecie})[k]).map(k=>k+': '+j[k]);if(!x.zle.length)roznice.pop()}}
  for(const [r,o] of Object.entries(W.kalendarz.lata))por('rok/'+r,{dni:rokKalendarzowy(+r).dni,tygodni:tygodniWRoku(+r),przestepny:przestepny(+r)},{...o,przestepny:o.dni===366})
  for(const dane of osoby()){
    const o=W.osoby[dane.klucz];if(!o){roznice.push({id:dane.klucz,zle:['brak we wzorcu']});continue}
    for(const [n,ocz] of Object.entries(o.okresy)){const ok=okresZNazwy(n,dane.dzis),{okres,...p}=podsumowanieOkresu(dane,ok);por(dane.klucz+'/'+n,{...p,nazwa:okres.nazwa,od:okres.od,do:okres.do,dni:okres.dni},ocz)}
    const p=przygotuj(dane),tyg=o.tygodnie.map(([n,od])=>{const t=tydzienISO(od),b=p.biegi.filter(x=>x.dzien>=t.od&&x.dzien<=t.do);return [t.nazwa,t.od,b.length,b.reduce((s,x)=>s+(x.metry??0),0),b.reduce((s,x)=>s+(x.czas??0),0)]})
    const T=l=>Object.fromEntries(l.map(t=>[t[0],{od:t[1],biegi:t[2],metry:t[3],sekundy:t[4]}]));por(dane.klucz+'/tygodnie ISO',T(tyg),T(o.tygodnie))
    const rok=+dane.dzis.slice(0,4),sz=sezonSportowy(dane.dzis),m=miesiac(dane.dzis),Z={'poprzedni rok':rokKalendarzowy(rok-1),'poprzedni sezon':sezonSportowy(dodaj(sz.od,-1)),'poprzedni miesiac':miesiac(dodaj(m.od,-1))}
    for(const [n,ocz] of Object.entries(o.zamkniecie)){const z=poZamknieciu(dane,Z[n]);por(dane.klucz+'/zamknięcie/'+n,z.zamkniety?{zamkniety:true,chwila:z.chwila,wtedyMetry:z.wtedy.metry,wtedyBiegi:z.wtedy.biegi,roznicaMetry:z.roznicaMetry,roznicaBiegi:z.roznicaBiegi,roznicaSekundy:z.roznicaSekundy,poznychWpisow:z.poznychWpisow,korekt:z.korekt}:{zamkniety:false},ocz)}
    por(dane.klucz+'/najlepsze',{rok:najlepszeOkresu(dane,rokKalendarzowy(rok)),sezon:najlepszeOkresu(dane,sz),calosc:najlepszeOkresu(dane,null)},o.najlepsze)
    por(dane.klucz+'/dni',{dni:p.biegi.map(x=>x.dzien+'|'+(x.metry??'-')).sort().slice(-12).join(' ')},{dni:o.dni.map(x=>x[0]+'|'+(x[1]??'-')).join(' ')})
  }
  return {osob:osoby().length,przypadki,liczby,roznice}
}
if(import.meta.url==='file://'+process.argv[1]){
  const r=przebiegCzasu();for(const x of r.roznice.slice(0,30))console.log('✖ '+x.id+': '+x.zle.slice(0,4).join('; '))
  console.log('czas: '+r.osob+' dzienników, '+r.przypadki+' przypadków, '+r.liczby+' liczb, różnic '+r.roznice.length);process.exit(r.roznice.length?1:0)
}
