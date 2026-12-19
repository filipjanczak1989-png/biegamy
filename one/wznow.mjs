import {klub} from './klub.mjs'
import {bilety} from './bilety.mjs'
import {createInterface} from 'node:readline'
import {dane} from './dane.mjs'
import {seriaSQLite} from './seria-sqlite.mjs'
import {fileURLToPath} from 'node:url'
import {serwer} from './serwer.mjs'
import {archiwum} from './archiwum.mjs'
const plik=fileURLToPath(new URL('./proba-lokalna.sqlite',import.meta.url))
const zapis=archiwum(plik)
const serie=seriaSQLite(fileURLToPath(new URL('./serie-lokalne.sqlite',import.meta.url)))
const bramka=bilety()
const uslugi=klub(fileURLToPath(new URL('./klub-lokalny.sqlite',import.meta.url)))
const http=serwer(zapis,serie,dane,bramka,uslugi)
const terminal=createInterface({input:process.stdin,output:process.stdout})
const konta=dane.konta.map(k=>k.id)
console.log('Podaj nazwę konta próbnego, aby wydać kod na dwie minuty.')
console.log(konta.join(' · '))
terminal.on('line',tekst=>{
  const konto=tekst.trim()
  if(konta.includes(konto))console.log('Kod jednorazowy',bramka.wydaj(konto))
  else console.log('Wybierz konto z listy.')
})
terminal.once('close',()=>http.close())
http.once('close',serie.zamknij)
http.once('close',zapis.zamknij)
http.listen(8191,'127.0.0.1',()=>console.log('http://127.0.0.1:8191 • lokalny zapis decyzji i postępu serii'))
process.once('SIGINT',()=>http.close())
