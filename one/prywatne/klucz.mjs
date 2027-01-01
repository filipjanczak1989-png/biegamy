// Klucz podpisu kopii tego komputera. Leży obok danych, a nie w nich, więc podmieniona kopia się nie podpisze. Kopia na drugim nośniku ma go osobno (nosnik.mjs).
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'
export const plikKlucza=dom=>join(dom,'kopie.klucz')
export function kluczKopii(dom){
  try{writeFileSync(plikKlucza(dom),randomBytes(32).toString('hex'),{flag:'wx',mode:0o600})}catch(e){if(e.code!=='EEXIST')throw e}
  const k=readFileSync(plikKlucza(dom),'utf8').trim()
  if(!/^[0-9a-f]{64}$/.test(k))throw Error('Uszkodzony klucz kopii.')
  return k
}
