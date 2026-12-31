// Odbiór narzędzi wieloletnich wobec niezależnego wzorca (wzorzec-sb3-lata.py). Liczby porównuje się z tolerancją 0,0005 (narzędzia podają wartości
// zaokrąglone do trzech miejsc), etykiety dosłownie. Hipotezy porównuje się jako zbiór: wzorzec mówi, które powinny paść. node one/sport-science/odbior/odbior-sb3-lata.mjs
import {readFileSync} from 'node:fs'
import {KOD_LAT} from '../lata.mjs'
import {KOD_SEZONU} from '../sezon.mjs'
import {osoby} from './odbior-sb3-czas.mjs'
const W=JSON.parse(readFileSync(new URL('./wzorzec-sb3-lata.json',import.meta.url),'utf8')).osoby,rowne=(a,b)=>a===b||(typeof a==='number'&&typeof b==='number'&&Math.abs(a-b)<=.00051)
const HIP={cieplej:/cieplej/,'podejść':/więcej podejść/,'dystans na tydzień':/dystans na tydzień wzrósł/,'dłuższe':/biegi są dłuższe/,'bieżni':/udział biegów na bieżni/,'urządzenie':/urządzenie albo źródło/,przerwa:/przerwa w bieganiu/,'tętno':/tętno biegów spokojnych jest niższe/}
const ARG=n=>{const [f,...r]=n.split(' ');return f==='sezon_gdyby'?[f,r[1]==='20'?{wariant:'skrocenie',procent:20}:{wariant:'skrocenie',doMetrow:12000}]:f==='lata_wolniej'?[f,{dni:+r[0]}]:r.length?[f,{skala:r[0]}]:[f,{}]}
export function przebiegLat(){
  const roznice=[];let liczby=0,przypadki=0
  for(const dane of osoby())for(const [n,ocz] of Object.entries(W[dane.klucz]??{})){
    przypadki++;const [f,a]=ARG(n),w=(KOD_LAT[f]??KOD_SEZONU[f])(a,{dane}),zle=[],ma=['policzone','czesciowe'].includes(w.stan)
    if(ocz===null){if(ma)zle.push('moduł policzył, wzorzec mówi: brak danych')}
    else if(!ma)zle.push('moduł: '+w.stan+' ('+(w.pytanie?.opis??'')+'), wzorzec ma liczby')
    else{
      for(const [k,v] of Object.entries(ocz)){liczby++
        if(k==='_werdykt'){if(w.werdykt!==v)zle.push('werdykt: '+w.werdykt+' zamiast '+v)}
        else if(k==='_start'){if(w.wejscie.start!==v)zle.push('start: '+w.wejscie.start+' zamiast '+v)}
        else if(k==='_hipotezy'){const jest=Object.entries(HIP).filter(([,r])=>(w.hipotezy??[]).some(h=>r.test(h))).map(([x])=>x).sort().join(),ma=[...v].sort().join();if(jest!==ma)zle.push('hipotezy: ['+jest+'] zamiast ['+ma+']');if((w.hipotezy??[]).length!==v.length)zle.push('liczba hipotez: '+w.hipotezy.length+' zamiast '+v.length)}
        else if(k==='_miesiacPlanu'||k==='_miesiacNajslabszy'){const t=w.twierdzenia.map(x=>x.tresc).join(' | ');if(!t.includes((k==='_miesiacPlanu'?'największy niedobór wobec planu: ':'miesiąc o najmniejszym dystansie: ')+v))zle.push(k+': brak '+v)}
        else{const l=w.liczby.find(x=>x.nazwa===k);if(!l)zle.push('brak liczby „'+k+'”');else if(!rowne(l.wartosc,v))zle.push(k+': '+l.wartosc+' zamiast '+v)}}
      for(const l of w.liczby)if(!(l.nazwa in ocz)&&!/^(teraz|wcześniej): najlepszy start|^start:|na tej trasie|poprzedni najlepszy|najlepszy wcześniejszy start|ostatnie 90 dni|rok wcześniej: tempo|: najlepszy start|najdłuższa przerwa$/.test(l.nazwa))zle.push('liczba spoza wzorca: „'+l.nazwa+'”')
    }
    if(zle.length)roznice.push({id:dane.klucz+'/'+n,zle})
  }
  return {przypadki,liczby,roznice}
}
if(import.meta.url==='file://'+process.argv[1]){
  const r=przebiegLat();for(const x of r.roznice.slice(0,25))console.log('✖ '+x.id+': '+x.zle.slice(0,4).join('; '))
  console.log('lata: '+r.przypadki+' przypadków, '+r.liczby+' liczb, różnic '+r.roznice.length);process.exit(r.roznice.length?1:0)
}
