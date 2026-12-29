// Egzamin sportowy NR-01 zadany silnikowi w Kotlinie. Te same scenariusze, prawda i progi co we wzorcu; liczy wyłącznie Kotlin.
// node native-run/zgodnosc/egzamin.mjs <polecenie silnika> [argumenty]
import {SCENARIUSZE,przygotuj,uruchom} from '../wzorzec/scenariusze.mjs'
import {kotlin,wV1} from './kotlin.mjs'
const polecenie=process.argv.slice(2)
if(!polecenie.length){console.error('Podaj polecenie silnika.');process.exit(2)}
const l=SCENARIUSZE.map(s=>[s,przygotuj(s).zd]),sa=l.filter(([,zd])=>wV1(zd)),poza=l.filter(([,zd])=>!wV1(zd)),w=kotlin(polecenie,sa.map(x=>x[1]))
let ok=0,warunkow=0,spelnionych=0
sa.forEach(([s],i)=>{
  const o=uruchom(s,()=>w[i]);ok+=o.ok;warunkow+=o.warunki.length;spelnionych+=o.warunki.filter(x=>x.ok).length
  if(!o.ok)console.log('ŹLE '+o.id+' '+o.opis+o.warunki.filter(x=>!x.ok).map(x=>'\n      '+x.co+': jest '+JSON.stringify(x.jest)+', ma być '+x.ma+' ± '+x.tol).join(''))
})
console.log(ok+'/'+sa.length+' scenariuszy, '+spelnionych+'/'+warunkow+' warunków. Poza dziennikiem v1 (czujnik albo powtórna dostawa numeru), więc niezadane: '+poza.map(([s])=>s.id).join(', '))
process.exit(ok===sa.length?0:1)
