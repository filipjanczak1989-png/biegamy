// Porównuje silnik z wektorami. Silnik to dowolny program: dostaje na wejściu dziennik, oddaje JSON {stan, komunikaty:[kod]}.
// Użycie: node native-run/kontrakt/sprawdz.mjs <polecenie> [argumenty]      np. … java -jar silnik.jar odtworz
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {WEKTORY} from './wektory.mjs'
import {wiersz} from './zdarzenia.mjs'

const siegnij=(o,sciezka)=>sciezka.split('.').reduce((x,k)=>x?.[k],o)
export function ocen({warunki},wynik){
  const s=wynik.stan,z=[]
  for(const [pole,oczekiwane,tolerancja] of warunki){
    const jest=pole.startsWith('komunikat:')?wynik.komunikaty.filter(k=>k===pole.slice(10)).length:pole==='metryRazem'?s.metryZmierzone===null?null:s.metryZmierzone+s.metrySzacowane:siegnij(s,pole)
    const zakres=typeof oczekiwane==='string'&&/^(\d+)\.\.(\d+)$/.exec(oczekiwane),ponad=typeof oczekiwane==='string'&&/^brak-albo-ponad:(\d+)$/.exec(oczekiwane)
    const ok=zakres?jest>=+zakres[1]&&jest<=+zakres[2]:ponad?jest===null||jest>+ponad[1]:oczekiwane==='null-albo-liczba>0'?jest===null||jest>0:tolerancja===undefined?jest===oczekiwane:typeof jest==='number'&&Math.abs(jest-oczekiwane)<=tolerancja
    if(!ok)z.push(pole+': jest '+JSON.stringify(jest)+', ma być '+JSON.stringify(oczekiwane)+(tolerancja?' ± '+tolerancja:''))
  }
  return z
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const [polecenie,...arg]=process.argv.slice(2)
  if(!polecenie){console.error('Podaj polecenie silnika.');process.exit(2)}
  let zle=0
  for(const w of WEKTORY){
    const r=spawnSync(polecenie,arg,{input:w.zdarzenia.map(wiersz).join(''),encoding:'utf8',maxBuffer:1<<26})
    let bledy
    try{bledy=r.status===0?ocen(w,JSON.parse(r.stdout)):['silnik zakończył się kodem '+r.status+': '+r.stderr.slice(0,300)]}catch(e){bledy=['odpowiedź nie jest JSON: '+r.stdout.slice(0,200)]}
    zle+=bledy.length>0
    console.log((bledy.length?'ŹLE ':'OK  ')+w.nazwa+bledy.map(b=>'\n      '+b).join(''))
  }
  console.log(WEKTORY.length-zle+'/'+WEKTORY.length)
  process.exit(zle?1:0)
}
