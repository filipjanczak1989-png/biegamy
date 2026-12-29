// Uruchomienie wzorca dla sprawdz.mjs: dziennik native-run-v1 ze standardowego wejścia, na wyjściu {stan, komunikaty, szczegoly}.
// Użycie: node native-run/kontrakt/sprawdz.mjs node native-run/wzorzec/odtworz.mjs
import {readFileSync} from 'node:fs'
import {odczytaj} from '../kontrakt/zdarzenia.mjs'
import {licz} from './silnik.mjs'
const d=odczytaj(readFileSync(0,'utf8'))
if(d.uszkodzony!==null){console.error('Dziennik uszkodzony w wierszu '+d.uszkodzony);process.exit(1)}
process.stdout.write(JSON.stringify(licz(d.zdarzenia))+'\n')
