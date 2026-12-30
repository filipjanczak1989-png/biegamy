// Odbiór analizy sezonu wobec niezależnego wzorca (wzorzec-sb3.py): każda liczba każdego narzędzia dla każdego z 24 profili.
// node one/sport-science/odbior/odbior-sb3.mjs
import {readFileSync} from 'node:fs'
import {krok,nowyRejestr} from '../rozmowa.mjs'
import {sezon} from '../profile-sezon.mjs'
const W=JSON.parse(readFileSync(new URL('./wzorzec-sb3.json',import.meta.url),'utf8')).profile,TOL=.002
export function przebiegSezonu(){
  const roznice=[];let przypadki=0,liczby=0
  for(const [klucz,o] of Object.entries(W)){
    const dane=sezon(klucz),ok=o._okresy
    for(const [nazwa,ocz] of Object.entries(o)){
      if(nazwa==='_okresy')continue
      przypadki++
      const trener=nazwa.startsWith('trener:'),[n,wariant]=nazwa.replace('trener:','').split('+')
      const arg=wariant==='okresy'?{a:{od:ok.a[0],do:ok.a[1]},b:{od:ok.b[0],do:ok.b[1]}}:wariant==='wykonane'?{wariant:'wykonane'}:wariant==='czestosc'?{wariant:'czestosc',biegowNaTydzien:5}:{}
      const w=krok(nowyRejestr(),n,arg,{dane,odbiorca:trener?'trener':'wlasciciel',zgody:wariant==='zdrowie'?{zdrowie:true}:null}).wynik,zle=[],id=klucz+'/'+nazwa
      if(ocz===null){if(['policzone','czesciowe'].includes(w.stan))zle.push('stan '+w.stan+', a wzorzec nie ma wyniku');if(zle.length)roznice.push({id,zle});continue}
      if(!['policzone','czesciowe'].includes(w.stan)){roznice.push({id,zle:['stan '+w.stan+': '+(w.pytanie?.opis??'')]});continue}
      for(const [k,v] of Object.entries(ocz)){
        if(k==='_werdykt'){if(w.werdykt!==v)zle.push('werdykt „'+w.werdykt+'” zamiast „'+v+'”');continue}
        if(k==='_roznice'||k==='_nieznane'){const j=k==='_roznice'?w.roznice:w.nieznane;if(JSON.stringify(j)!==JSON.stringify(v))zle.push(k+': '+j+' zamiast '+v);continue}
        if(k==='_pelne'){if((w.stan==='policzone')!==v&&!w.liczby.some(l=>l.wartosc===null))zle.push('pełność przygotowań: stan '+w.stan+', wzorzec '+v);continue}
        liczby++
        const l=w.liczby.find(x=>x.nazwa===k)
        if(!l)zle.push(k+': brak liczby')
        else if(v===null?l.wartosc!==null:!(typeof l.wartosc==='number'&&Math.abs(l.wartosc-v)<=TOL))zle.push(k+': '+l.wartosc+' zamiast '+v)
      }
      const obce=w.liczby.filter(l=>!(l.nazwa in ocz)).map(l=>l.nazwa);if(obce.length)zle.push('liczby spoza wzorca: '+obce.join(', '))
      if(zle.length)roznice.push({id,zle})
    }
  }
  return {profile:Object.keys(W).length,przypadki,liczby,roznice}
}
if(import.meta.url==='file://'+process.argv[1]){
  const r=przebiegSezonu();for(const x of r.roznice)console.log('✖ '+x.id+': '+x.zle.slice(0,4).join('; '))
  console.log('sezon: '+r.profile+' profile, '+r.przypadki+' przypadków, '+r.liczby+' liczb, różnic '+r.roznice.length);process.exit(r.roznice.length?1:0)
}
