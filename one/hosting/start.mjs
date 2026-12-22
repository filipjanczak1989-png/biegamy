// Start usługi na serwerze. Konfiguracja leży poza kodem i nie zawiera tajemnic: adres wydawcy i klucz
// publiczny są publiczne, haseł ani kluczy serwisowych One nie potrzebuje.
import '../przygotuj.mjs'
import {readFileSync} from 'node:fs'
if(!process.exitCode){
  const plik=process.env.BIEGAMY_ONE_KONFIGURACJA
  if(!plik)throw Error('Brak BIEGAMY_ONE_KONFIGURACJA')
  const {gospodarz}=await import('./gospodarz.mjs')
  const usluga=await gospodarz(JSON.parse(readFileSync(plik,'utf8')))
  for(const s of ['SIGTERM','SIGINT'])process.once(s,()=>usluga.stop().then(()=>process.exit(0),()=>process.exit(1)))
}
