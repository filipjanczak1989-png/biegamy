// Egzamin RC XI Wicedyrektora zadany silnikowi w Kotlinie. Wejście i wyjście jak w native-run/wzorzec/egzamin-rc11.mjs, bez banku zadań w repozytorium.
// node native-run/zgodnosc/egzamin-rc11.mjs <wejście.json> <wyjście.json> <polecenie silnika> [argumenty]
import {readFileSync,writeFileSync} from 'node:fs'
import {przebiegNaZdarzenia} from '../wzorzec/egzamin-rc11.mjs'
import {zdarzenia as glos} from '../wzorzec/wieslaw.mjs'
import {kotlin} from './kotlin.mjs'
const [wejscie,wyjscie,...polecenie]=process.argv.slice(2)
if(!polecenie.length){console.error('Podaj plik wejściowy, wyjściowy i polecenie silnika.');process.exit(2)}
const l=JSON.parse(readFileSync(wejscie,'utf8')),zad=l.map(przebiegNaZdarzenia),w=kotlin(polecenie,zad.map(z=>z.zd)),wynik={}
l.forEach((x,i)=>{
  const s=w[i].stan,g=glos(w[i].szczegoly.komunikaty,{celZatwierdzony:!!x.target,sygnaly:zad[i].sygnaly}),ends=x.target?[]:s.odcinki.map(o=>o.tMs)
  if(!x.target&&x.plan.length&&ends.length===x.plan.length-1&&x.plan.reduce((n,a)=>n+a.m,0)-s.metryZmierzone-s.metrySzacowane<=1)ends.push(s.czasCalkowityMs)
  wynik[x.id]={meters:s.metryZmierzone,estimated:s.metrySzacowane,activeMs:s.czasAktywnyMs,gaps:w[i].szczegoly.luki.razem+s.przerwy.length,ends,
    cues:g.zdarzenia.filter(z=>z.zdarzenie==='powyzej-celu'||z.zdarzenie==='ponizej-celu').map(z=>[z.t,z.zdarzenie==='powyzej-celu'?'slowDown':'belowTarget'])}
})
writeFileSync(wyjscie,JSON.stringify(wynik,null,1)+'\n')
console.log(l.length+' przebiegów')
