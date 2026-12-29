// Tabela przypadków RC8-01 z zapisanych wyników egzaminu: node one/rc8/tabela.mjs. Czyta wyniki/before.json i wyniki/after.json, pisze przypadki.csv.
import {readFileSync,writeFileSync} from 'node:fs'
const czytaj=n=>JSON.parse(readFileSync(new URL('./wyniki/'+n+'.json',import.meta.url),'utf8')),przed=czytaj('before'),po=czytaj('after')
const pole=x=>'"'+String(x??'').replace(/\s+/g,' ').replaceAll('"','""')+'"',wynik=w=>!w?'brak wiersza':w.bledy.length?'NIEZGODNE: '+w.bledy.join('; '):'ZGODNE'
const wiersze=[['przypadek','nr','pytanie albo sprawdzenie','podstawa pytania','oczekiwane tempo całkowite','oczekiwane tempo w ruchu','odpowiedź BEFORE (d9f9d0c2)','wynik BEFORE','odpowiedź AFTER','wynik AFTER']]
for(const w of po){
  const b=przed.find(x=>x.przypadek===w.przypadek&&x.nr===w.nr)
  wiersze.push([w.przypadek,w.nr,w.pytanie,w.pyta,w.calosc,w.ruch,b?.odpowiedz,wynik(b),w.odpowiedz,wynik(w)])
}
writeFileSync(new URL('./przypadki.csv',import.meta.url),'\ufeff'+wiersze.map(w=>w.map(pole).join(',')).join('\n')+'\n')
const ile=l=>l.filter(w=>!w.bledy.length).length
console.log('BEFORE zgodnych '+ile(przed)+' z '+przed.length+', AFTER zgodnych '+ile(po)+' z '+po.length)
