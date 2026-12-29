// Składa przypadki.csv z wyniki/before.json i wyniki/after.json. Długie obrazy są skracane do 300 znaków, pełne są w plikach JSON.
import {readFileSync,writeFileSync} from 'node:fs'
const czytaj=n=>JSON.parse(readFileSync(new URL('./wyniki/'+n+'.json',import.meta.url),'utf8')),b=czytaj('before'),a=czytaj('after')
const pole=x=>'"'+String(x).slice(0,300).replaceAll('"','""')+'"',klucz=w=>w.nr+'|'+w.miara,przed=new Map(b.map(w=>[klucz(w),w]))
const wiersze=a.map(w=>{const p=przed.get(klucz(w));return [w.nr,w.nazwa,w.warstwa,w.miara,w.oczekiwane,p?.wynik??'brak wiersza',p?.zgodne?'ZGODNE':'NIEZGODNE',w.wynik,w.zgodne?'ZGODNE':'NIEZGODNE'].map(pole).join(',')})
writeFileSync(new URL('./przypadki.csv',import.meta.url),'\ufeff'+['przypadek','nazwa','warstwa','miara','oczekiwane (wzorzec)','wynik BEFORE (40ea848b)','ocena BEFORE','wynik AFTER','ocena AFTER'].map(pole).join(',')+'\n'+wiersze.join('\n')+'\n')
console.log(wiersze.length)
