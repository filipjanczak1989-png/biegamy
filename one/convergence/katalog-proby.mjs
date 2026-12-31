// Katalog na jedną próbę, sprzątany po całym pliku testów. Haki t.after idą w kolejności dodania, więc katalog założony przed serwerem znikał pierwszy.
// Windows odmawia wtedy usunięcia otwartej bazy, reszta haków nie rusza i serwer próby żyje bez końca.
import {after} from 'node:test'
import {mkdtempSync,readdirSync,readlinkSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const katalogi=[]
// Na Linuksie otwarty plik daje się usunąć, więc sami sprawdzamy, czy ktoś go jeszcze trzyma. Dzięki temu błąd z Windows widać także tutaj.
const otwarte=()=>process.platform!=='linux'?[]:readdirSync('/proc/self/fd').flatMap(n=>{try{return [readlinkSync('/proc/self/fd/'+n)]}catch{return []}}).filter(p=>katalogi.some(k=>p.startsWith(k+'/')))
after(()=>{
  const o=otwarte()
  for(const k of katalogi)rmSync(k,{recursive:true,force:true,maxRetries:10,retryDelay:100})
  if(o.length)throw Error('Próba zostawiła otwarte pliki: '+[...new Set(o)].join(', '))
})
export function katalogProby(nazwa){const k=mkdtempSync(join(tmpdir(),nazwa));katalogi.push(k);return k}
