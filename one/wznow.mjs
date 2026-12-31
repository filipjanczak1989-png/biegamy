import {DatabaseSync} from 'node:sqlite'
import {laboratoriumFit} from './dane.mjs'
import {startLokalny,adres} from './port.mjs'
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
const uslugi=klub(join(katalog,'klub-lokalny.sqlite'),laboratoriumFit)
const bazaHeritage=new DatabaseSync(join(katalog,'heritage-lokalne.sqlite'))
export const http=serwer(zapis,serie,dane,bramka,uslugi,null,bazaHeritage,null,null,{wieslaw:process.env.BM_WIESLAW==='1'})
http.once('close',()=>bazaHeritage.close())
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
http.once('error',()=>{
  console.error('Nie udało się uruchomić serwera.')
  terminal.close()
  process.exitCode=1
})
startLokalny(http,process.argv[2]==='--port-8191').once('listening',()=>{
  console.log(adres(http)+' • lokalny zapis decyzji i postępu serii')
})
process.once('SIGINT',()=>http.close())
