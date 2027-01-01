// Wspólny start: jedna sesja dla One, Heritage i Genesis. Bez --demo pusty Genesis
// nie jest zasilany danymi próbnymi i serwer nie rusza.
// Z --beta ekrany są takie, jakie zobaczy tester: bez próbnych biegów i bez słów o danych testowych. Konta, dane i logowanie zostają laboratoryjne.
import '../przygotuj.mjs'
import {randomBytes} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {genesis,SYSTEM} from '../genesis/genesis.mjs'
import {zOne,wykonaj} from '../genesis/migracja.mjs'
import {BRAMKA_FIT,decyzjaImportu} from '../genesis/most-fit.mjs'
import {tozsamosc} from './tozsamosc.mjs'
import {przydzialProfili} from './profile.mjs'
import {wygaszanie} from './wygaszanie.mjs'
import {pakietyOrganizacji} from './pakiety.mjs'
import {dostawcaOperatora} from './wejscie.mjs'
import {sesje,dostawcaTestowy} from '../genesis/uwierzytelnienie.mjs'
import {dostawcaBiegaMy,pobieranieKluczy,zrodloKluczy} from '../genesis/dostawca-biegamy.mjs'
import {daneOsobowe} from './dane-osobowe.mjs'
import {odlozOdwolanie,zegarekIntervals} from './intervals.mjs'
import {biegZTelefonu} from './bieg-z-telefonu.mjs'
import {intervalsProbny,treningiProbne} from './intervals-probny.mjs'
import {kontaLokalne,totp,wydawcaProbny} from './wydawca-probny.mjs'
import {dane} from '../dane.mjs'

if(!process.exitCode){
  const {serwer}=await import('../serwer.mjs')
  const {diagnostyka,wydanieLaboratorium}=await import('../diagnostyka.mjs')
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
    // Jawna decyzja operatora przy zakładaniu danych próbnych. Tylko trzy organizacje syntetyczne z listy bramki One.
    for(const {id} of dane.organizacje)g.dopusc(SYSTEM,{org:id,bramka:BRAMKA_FIT,tryb:'syntetyczny',powod:'organizacja próbna One'})
  }
  const pliki={klub:join(katalog,'klub-lokalny.sqlite'),proba:join(katalog,'proba-lokalna.sqlite'),serie:join(katalog,'serie-lokalne.sqlite'),heritage:join(katalog,'heritage-lokalne.sqlite')}
  // Z --zegarek działa próbny intervals.icu na tym komputerze, ze zmyślonymi treningami. Adres powrotu musi być stały.
  let zegarek=null,icu=null,straznik=null
  if(process.argv.includes('--zegarek')){
    if(!process.argv.includes('--port-8191'))throw Error('Próba zegarka wymaga też --port-8191.')
    icu=intervalsProbny()
    await icu.start()
    treningiProbne(icu)
    zegarek={klient:icu.klient,sekret:icu.sekret,powrot:'http://127.0.0.1:8191/zegarek',klucz:randomBytes(32),adresy:icu.adresy()}
  }
  const bramka=bilety(),uslugi=klub(pliki.klub,{dopuszczona:k=>decyzjaImportu(g,k).ok,biegZTelefonu:biegZTelefonu({laczenie:false}),...(zegarek?{zegarek:h=>straznik=zegarekIntervals(zegarek,{laboratorium:true})(h)}:{})})
  const zapis=archiwum(pliki.proba),serie=seriaSQLite(pliki.serie)
  const heritage=new DatabaseSync(pliki.heritage,{timeout:5000})
  // Start lokalny jest laboratorium: dostawca testowy z sekretem w pamięci procesu i kod operatora.
  // Z --konta działa też logowanie e-mailem i hasłem, takie jak w BiegaMy.run, u próbnego wydawcy na tym komputerze.
  const testowy=dostawcaTestowy(),dostawcy=[testowy,dostawcaOperatora(bramka)]
  let wydawca=null
  const osoby=process.argv.includes('--konta')?kontaLokalne(join(katalog,'konta-lokalne.json')):[]
  if(osoby.length){
    wydawca=wydawcaProbny(osoby,{dozwolone:o=>/^http:\/\/127\.0\.0\.1:\d+$/.test(o)})
    const adresWydawcy=await wydawca.start(),zrodlo=zrodloKluczy({pobierz:pobieranieKluczy(adresWydawcy,{laboratorium:true})})
    await zrodlo.odswiez()
    dostawcy.unshift(dostawcaBiegaMy({wydawca:adresWydawcy,zrodlo,laboratorium:true,kluczPubliczny:wydawca.kluczPubliczny}))
  }
  const http=serwer(zapis,serie,undefined,bramka,uslugi,null,heritage,tozsamosc(g,dane,{demo,beta:process.argv.includes('--beta')?'Laboratorium':null,numer:przydzialProfili(heritage),wygaszanie:wygaszanie(),osobowe:daneOsobowe(g,{pliki,przedUsunieciem:k=>zegarek&&odlozOdwolanie(pliki.klub,zegarek.klucz,k)}),
    pakiety:pakietyOrganizacji(heritage,dane.katalog),uwierzytelnienie:sesje(g,{dostawcy,laboratorium:true})}),null,{wieslaw:process.argv.includes('--wieslaw'),diagnostyka:diagnostyka({katalog:join(katalog,'diagnostyka-lokalna'),wydanie:wydanieLaboratorium()})})
  const konta=g.spis(SYSTEM).konta
  const terminal=createInterface({input:process.stdin,output:process.stdout})
  console.log((demo?'TRYB DEMONSTRACYJNY · ':'')+'Podaj nazwę konta, aby wydać kod na dwie minuty.')
  console.log(konta.join(' · '))
  console.log('Nowa osoba: wpisz "nowy <nazwa>", aby wydać dowód rejestracji dla dostawcy testowego.')
  console.log('Bramka FIT: "dopusc <organizacja> <powód>" albo "cofnij <organizacja> <powód>". Bez tej decyzji organizacja nie zatwierdzi biegów z pliku.')
  if(osoby.length){
    console.log('Konta BiegaMy.run do próby (strona /genesis):')
    for(const o of osoby)console.log('  '+o.email+'  hasło: '+o.haslo+(o.totp?'  drugi składnik: wpisz tutaj "kod '+o.email+'"':''))
  }
  terminal.on('line',t=>{
    const [slowo,reszta,...powod]=t.trim().split(/\s+/)
    if(slowo==='kod'&&osoby.length){
      const o=osoby.find(x=>x.email===reszta&&x.totp)
      return console.log(o?'Kod z aplikacji (30 sekund) '+totp(o.totp,Date.now()):'Podaj e-mail konta z drugim składnikiem.')
    }
    if(['dopusc','cofnij'].includes(slowo)&&reszta){
      const q={org:reszta,bramka:BRAMKA_FIT,powod:powod.join(' ')}
      try{
        if(slowo==='dopusc')g.dopusc(SYSTEM,{...q,tryb:'syntetyczny'})
        else g.cofnijDopuszczenie(SYSTEM,q)
        console.log('Zapisano decyzję o bramce FIT dla '+reszta+'.')
      }catch(e){console.log('Odmowa: '+e.message)}
      return
    }
    if(slowo==='nowy'&&nazwaKonta(reszta))return console.log('Dowód rejestracji (5 minut) '+testowy.wystaw('lab-'+nazwaKonta(reszta)))
    const konto=nazwaKonta(t)
    console.log(g.spis(SYSTEM).konta.includes(konto)?'Kod jednorazowy '+bramka.wydaj(konto):'Wybierz konto z listy.')
  })
  const tura=straznik&&setInterval(()=>void straznik.tura(),60000)
  const koniec=async()=>{clearInterval(tura);await straznik?.zatrzymaj();http.close()}
  terminal.once('close',koniec)
  http.once('close',()=>{heritage.close();serie.zamknij();zapis.zamknij();g.zamknij();void wydawca?.zamknij();void icu?.zamknij()})
  startLokalny(http,process.argv.includes('--port-8191')).once('listening',()=>console.log(adres(http)+' • wspólna sesja One, Heritage i Genesis'))
  process.once('SIGINT',koniec)
}
