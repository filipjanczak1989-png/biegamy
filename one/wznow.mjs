import {klub} from './klub.mjs'
import {bilety,nazwaKonta} from './bilety.mjs'
import {createInterface} from 'node:readline'
import {dane} from './dane.mjs'
import {seriaSQLite} from './seria-sqlite.mjs'
import {fileURLToPath} from 'node:url'
import {serwer} from './serwer.mjs'
import {archiwum} from './archiwum.mjs'
import {join,dirname,basename} from 'node:path'
import {tmpdir} from 'node:os'
// Tylko proces odbioru używa nowego katalogu. Zwykły start zachowuje dotychczasowe bazy.
const odbior=process.argv[2]==='--odbior-restart'
const katalog=odbior?process.cwd():fileURLToPath(new URL('./',import.meta.url))
if(odbior&&(dirname(katalog)!==tmpdir()||!/^one-restart-[a-zA-Z0-9]{6}$/.test(basename(katalog)))){
  throw Error('Odbiór wymaga osobnego katalogu próbnego.')
}
const plik=join(katalog,'proba-lokalna.sqlite')
const zapis=archiwum(plik)
const serie=seriaSQLite(join(katalog,'serie-lokalne.sqlite'))
const bramka=bilety()
const uslugi=klub(join(katalog,'klub-lokalny.sqlite'))
export const http=serwer(zapis,serie,dane,bramka,uslugi)
const terminal=createInterface({input:process.stdin,output:process.stdout})
const konta=dane.konta.map(k=>k.id)
console.log('Podaj nazwę konta próbnego, aby wydać kod na dwie minuty.')
console.log(konta.join(' · '))
terminal.on('line',tekst=>{
  const konto=nazwaKonta(tekst)
  if(konta.includes(konto))console.log('Kod jednorazowy',bramka.wydaj(konto))
  else console.log('Wybierz konto z listy.')
})
terminal.once('close',()=>http.close())
http.once('close',serie.zamknij)
http.once('close',zapis.zamknij)
http.once('error',blad=>{
  console.error(blad.code==='EADDRINUSE'?'Port 8191 jest zajęty. Zamknij poprzednią próbę i uruchom ponownie.':'Nie udało się uruchomić serwera.')
  terminal.close()
  process.exitCode=1
})
// Serwer próby restartu nie współdzieli portu z działającą wersją właściciela.
http.listen(odbior?0:8191,'127.0.0.1',()=>{
  console.log('http://127.0.0.1:'+http.address().port+' • lokalny zapis decyzji i postępu serii')
})
process.once('SIGINT',()=>http.close())
