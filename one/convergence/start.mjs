// Wspólny start: jedna sesja dla One, Heritage i Genesis. Bez --demo pusty Genesis
// nie jest zasilany danymi próbnymi i serwer nie rusza.
import '../przygotuj.mjs'
import {DatabaseSync} from 'node:sqlite'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {genesis,SYSTEM} from '../genesis/genesis.mjs'
import {zOne,wykonaj} from '../genesis/migracja.mjs'
import {tozsamosc} from './tozsamosc.mjs'
import {przydzialProfili} from './profile.mjs'
import {wygaszanie} from './wygaszanie.mjs'
import {pakietyOrganizacji} from './pakiety.mjs'
import {dostawcaOperatora} from './wejscie.mjs'
import {sesje,dostawcaTestowy} from '../genesis/uwierzytelnienie.mjs'
import {dane} from '../dane.mjs'

if(!process.exitCode){
  const {serwer}=await import('../serwer.mjs')
  const {klub}=await import('../klub.mjs')
  const {bilety,nazwaKonta}=await import('../bilety.mjs')
  const {seriaSQLite}=await import('../seria-sqlite.mjs')
  const {archiwum}=await import('../archiwum.mjs')
  const {startLokalny,adres}=await import('../port.mjs')
  const demo=process.argv.includes('--demo')
  const katalog=fileURLToPath(new URL('./',import.meta.url))
  const g=genesis(join(katalog,'genesis-lokalne.sqlite'))
  if(!g.spis(SYSTEM).konta.length){
    if(!demo){
      g.zamknij()
      throw Error('Genesis jest pusty. Tryb demonstracyjny wymaga jawnego --demo.')
    }
    wykonaj(g,{...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true})
  }
  const bramka=bilety(),uslugi=klub(join(katalog,'klub-lokalny.sqlite'))
  const zapis=archiwum(join(katalog,'proba-lokalna.sqlite')),serie=seriaSQLite(join(katalog,'serie-lokalne.sqlite'))
  const heritage=new DatabaseSync(join(katalog,'heritage-lokalne.sqlite'))
  // Start lokalny jest laboratorium: dostawca testowy z sekretem w pamięci procesu i kod operatora.
  // Docelowy adapter istniejącego logowania BiegaMy wejdzie tu jako kolejny dostawca, bez laboratorium.
  const testowy=dostawcaTestowy()
  const http=serwer(zapis,serie,undefined,bramka,uslugi,null,heritage,tozsamosc(g,dane,{demo,numer:przydzialProfili(heritage),wygaszanie:wygaszanie(),
    pakiety:pakietyOrganizacji(heritage,dane.katalog),uwierzytelnienie:sesje(g,{dostawcy:[testowy,dostawcaOperatora(bramka)],laboratorium:true})}))
  const konta=g.spis(SYSTEM).konta
  const terminal=createInterface({input:process.stdin,output:process.stdout})
  console.log((demo?'TRYB DEMONSTRACYJNY · ':'')+'Podaj nazwę konta, aby wydać kod na dwie minuty.')
  console.log(konta.join(' · '))
  console.log('Nowa osoba: wpisz "nowy <nazwa>", aby wydać dowód rejestracji dla dostawcy testowego.')
  terminal.on('line',t=>{
    const [slowo,reszta]=t.trim().split(/\s+/)
    if(slowo==='nowy'&&nazwaKonta(reszta))return console.log('Dowód rejestracji (5 minut) '+testowy.wystaw('lab-'+nazwaKonta(reszta)))
    const konto=nazwaKonta(t)
    console.log(g.spis(SYSTEM).konta.includes(konto)?'Kod jednorazowy '+bramka.wydaj(konto):'Wybierz konto z listy.')
  })
  terminal.once('close',()=>http.close())
  http.once('close',()=>{heritage.close();serie.zamknij();zapis.zamknij();g.zamknij()})
  startLokalny(http,process.argv.includes('--port-8191')).once('listening',()=>console.log(adres(http)+' • wspólna sesja One, Heritage i Genesis'))
  process.once('SIGINT',()=>http.close())
}
