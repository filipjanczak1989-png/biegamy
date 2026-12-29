// Wektory NR-01 dla dowolnego silnika, tak samo jak native-run/kontrakt/sprawdz.mjs dla wektorów kontraktu.
// Użycie: node native-run/wzorzec/sprawdz-nr01.mjs <polecenie silnika> [argumenty]
import {spawnSync} from 'node:child_process'
import {ocen} from '../kontrakt/sprawdz.mjs'
import {wiersz} from '../kontrakt/zdarzenia.mjs'
import {WEKTORY_NR01} from './wektory-nr01.mjs'
const [polecenie,...arg]=process.argv.slice(2)
if(!polecenie){console.error('Podaj polecenie silnika.');process.exit(2)}
let zle=0
for(const w of WEKTORY_NR01){
  const r=spawnSync(polecenie,arg,{input:w.zdarzenia.map(wiersz).join(''),encoding:'utf8',maxBuffer:1<<26})
  let bledy
  try{bledy=r.status===0?ocen(w,JSON.parse(r.stdout)):['silnik zakończył się kodem '+r.status+': '+r.stderr.slice(0,300)]}catch{bledy=['odpowiedź nie jest JSON: '+r.stdout.slice(0,200)]}
  zle+=bledy.length>0
  console.log((bledy.length?'ŹLE ':'OK  ')+w.nazwa+bledy.map(b=>'\n      '+b).join(''))
}
console.log(WEKTORY_NR01.length-zle+'/'+WEKTORY_NR01.length)
process.exit(zle?1:0)
