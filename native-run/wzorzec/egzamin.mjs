// Uruchomienie egzaminu sportowego: node native-run/wzorzec/egzamin.mjs [--json plik] [--md plik]
import {writeFileSync} from 'node:fs'
import {SCENARIUSZE,uruchom} from './scenariusze.mjs'
const arg=process.argv.slice(2),plik=n=>arg.includes(n)?arg[arg.indexOf(n)+1]:null
const wyniki=SCENARIUSZE.map(s=>{try{return uruchom(s)}catch(e){return {id:s.id,grupa:s.grupa,opis:s.opis,ok:false,warunki:[{co:'wyjątek: '+e.message,ok:false}],liczby:{}}}})
for(const w of wyniki){
  console.log((w.ok?'OK  ':'ŹLE ')+w.id+' '+w.opis+(w.liczby.bladProc!=null?'  ['+w.liczby.bladProc+'%]':''))
  for(const x of w.warunki)if(!x.ok)console.log('      '+x.co+': jest '+JSON.stringify(x.jest)+(x.ma!==undefined?', ma być '+x.ma+' ± '+Math.round(x.tol*100)/100:''))
}
const zdane=wyniki.filter(w=>w.ok).length,warunkow=wyniki.reduce((n,w)=>n+w.warunki.length,0)
console.log(zdane+'/'+wyniki.length+' scenariuszy, '+wyniki.reduce((n,w)=>n+w.warunki.filter(x=>x.ok).length,0)+'/'+warunkow+' warunków')
if(plik('--json'))writeFileSync(plik('--json'),JSON.stringify(wyniki.map(({id,grupa,opis,ok,liczby,warunki})=>({id,grupa,opis,ok,...liczby,warunkow:warunki.length,niezdane:warunki.filter(x=>!x.ok).map(x=>x.co)})),null,1)+'\n')
if(plik('--md'))writeFileSync(plik('--md'),'| Nr | Scenariusz | Prawda m | Silnik m | Błąd % | Szacowane m | Postoje s (prawda) | Jakość | Wynik |\n|---|---|---:|---:|---:|---:|---:|---|---|\n'+
  wyniki.map(w=>`| ${w.id} | ${w.opis} | ${w.liczby.prawdaM??''} | ${w.liczby.metry??''} | ${w.liczby.bladProc??''} | ${w.liczby.szacowane??''} | ${w.liczby.postojeMs!=null?Math.round(w.liczby.postojeMs/1000)+' ('+Math.round(w.liczby.postojePrawdaMs/1000)+')':''} | ${w.liczby.jakosc??''} | ${w.ok?'zdany':'NIEZDANY'} |`).join('\n')+'\n')
process.exit(zdane===wyniki.length?0:1)
