import {execFile} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {fileURLToPath} from 'node:url'
import {serwer} from '../serwer.mjs'
import {klub} from '../klub.mjs'
import {archiwum} from '../archiwum.mjs'
import {seriaSQLite} from '../seria-sqlite.mjs'
import {dane} from '../dane.mjs'
import {genesis,SYSTEM} from '../genesis/genesis.mjs'
import {wymagaj} from '../genesis/zdarzenia.mjs'
import {sesje} from '../genesis/uwierzytelnienie.mjs'
import {dostawcaBiegaMy,pobieranieKluczy,pytanieWydawcy,zrodloKluczy} from '../genesis/dostawca-biegamy.mjs'
import {tozsamosc} from '../convergence/tozsamosc.mjs'
import {przydzialProfili} from '../convergence/profile.mjs'
import {wygaszanie} from '../convergence/wygaszanie.mjs'
import {pakietyOrganizacji} from '../convergence/pakiety.mjs'
import {daneOsobowe} from '../convergence/dane-osobowe.mjs'
import {odlozOdwolanie,zegarekIntervals} from '../convergence/intervals.mjs'
import {czytajRejestr,plikiW,posprzataj,przedStartem,spisKopii,sprawdzKopie,zapiszRejestr,zrobKopie} from './kopie.mjs'
import {stanLustra} from './lustro.mjs'
import {kluczKopii as odczytajKlucz} from './usuniecia.mjs'
import {nadzor} from './nadzor.mjs'

// Gospodarz One poza laboratorium: tryb docelowy, bez person próbnych, kodów operatora i dostawcy testowego.
//   proba  wyłącznie wydawca na tym komputerze
//   test   pusty projekt testowy BiegaMy One z osobami syntetycznymi. Projektu produkcyjnego nie przyjmie.
//   beta   zamknięty w kodzie, nie w konfiguracji: jego otwarcie wymaga osobnej zgody dyrektora i osobnego commita
export const BETA_DOZWOLONA=false
export const PRODUKCJA='afqojgkaveykxbltxzwm'
const H=3600000
export async function gospodarz({tryb,katalog,kopie,lustro=null,kluczKopii=null,port=0,zdrowie=0,logowanie,zegarek=null,commit='nieznany',coKopia=6*H,progi,zegar=Date.now,pisz=x=>console.log(JSON.stringify(x))}){
  wymagaj(['proba','test','beta'].includes(tryb),503,'Nieznany tryb')
  wymagaj(tryb!=='beta'||BETA_DOZWOLONA,503,'Tryb beta czeka na zgodę dyrektora')
  const laboratorium=tryb==='proba',log=(co,dodatek={})=>pisz({czas:new Date(zegar()).toISOString(),co,...dodatek})
  wymagaj(tryb!=='test'||!String(logowanie?.wydawca).toLowerCase().includes(PRODUKCJA),503,'Środowisko testowe nie łączy się z produkcyjnym projektem BiegaMy.run')
  wymagaj(laboratorium||kluczKopii&&lustro,503,'Poza laboratorium potrzebny jest klucz kopii i druga lokalizacja ze świadkiem usunięć')
  const kluczK=kluczKopii===null?null:odczytajKlucz(kluczKopii)
  mkdirSync(katalog,{recursive:true,mode:0o700})
  const pliki=plikiW(katalog)
  // Prawdziwość żetonu potwierdza wydawca (domyślnie) albo lokalnie klucz publiczny. Jedno i drugie sprawdzamy przed
  // otwarciem portu. Bez tego nikt by się nie zalogował, a błąd byłby niewidoczny.
  const {wydawca,klucz=null,sprawdzanie='wydawca',zmianaHasla=null}=logowanie
  wymagaj(['wydawca','klucz'].includes(sprawdzanie),503,'Nieznany sposób sprawdzania logowania')
  const pytaj=sprawdzanie==='wydawca'?pytanieWydawcy(wydawca,{kluczPubliczny:klucz,laboratorium,zegar}):null
  const zrodlo=pytaj?null:zrodloKluczy({pobierz:pobieranieKluczy(wydawca,{laboratorium}),zegar,zglos:powod=>log('klucze-niedostepne',{powod})})
  wymagaj(pytaj?await pytaj.zdrowie():await zrodlo.odswiez(),503,pytaj?'Logowanie nie odpowiada':'Brak kluczy logowania')
  const ponowione=przedStartem({katalog,kopie,klucz:kluczK,zegar})
  if(ponowione)log('usuniecia-ponowione',{ile:ponowione})
  const g=genesis(pliki.genesis,{zegar})
  const stan={ostatnia:null,wynik:'brak',nieoczyszczone:0}
  let trwa=Promise.resolve(),zamykam=false
  // Czyszczenie kopii działa w osobnym procesie: przebudowa wielu plików nie zatrzymuje użytkowników.
  function oczysc(){
    stan.nieoczyszczone++
    trwa=trwa.then(()=>new Promise(gotowe=>execFile(process.execPath,['--no-warnings',fileURLToPath(new URL('polecenie.mjs',import.meta.url)),'oczysc',kopie],{timeout:H,env:{...process.env,BIEGAMY_ONE_KLUCZ_KOPII:kluczK?.toString('hex')??''}},(e,wyjscie)=>{
      let w=null
      try{w=JSON.parse(wyjscie)}catch{}
      if(!e&&w&&!w.bledy.length)stan.nieoczyszczone--
      log('kopie-oczyszczone',{oczyszczone:w?.oczyszczone??0,bledy:w?.bledy.length??1})
      gotowe()
    })))
    return trwa
  }
  let straznik=null
  const rejestruj=()=>zapiszRejestr(kopie,g.usuniecia(SYSTEM),{zegar,klucz:kluczK})
  // Token zegarka przechodzi do odwołań, zanim znikną dane osoby. Działa też dla usunięć zleconych przy wyłączonym serwerze.
  const osobowe=daneOsobowe(g,{pliki,zegar,zglos:powod=>log('czyszczenie-wstrzymane',{powod}),przedUsunieciem:konto=>zegarek&&odlozOdwolanie(pliki.klub,zegarek.klucz,konto,zegar()),poUsunieciu(){
    log('konto-usuniete')
    rejestruj()
    if(spisKopii(kopie).length)void oczysc()
  }})
  const heritage=new DatabaseSync(pliki.heritage)
  const zapis=archiwum(pliki.proba),serie=seriaSQLite(pliki.serie)
  const wspolna=tozsamosc(g,dane,{demo:false,numer:przydzialProfili(heritage),wygaszanie:wygaszanie(),osobowe,
    pakiety:pakietyOrganizacji(heritage,dane.katalog),uwierzytelnienie:sesje(g,{zegar,dostawcy:[dostawcaBiegaMy({wydawca,zrodlo,pytaj,zegar,laboratorium,kluczPubliczny:klucz,zmianaHasla})]})})
  const http=serwer(zapis,serie,undefined,undefined,
    klub(pliki.klub,zegarek?{zegarek:h=>straznik=zegarekIntervals(zegarek,{laboratorium,zegar,zglos:powod=>log('zegarek',{powod})})(h)}:{}),null,heritage,wspolna)
  http.once('close',()=>{heritage.close();serie.zamknij();zapis.zamknij();g.zamknij()})
  function kopia(powod='plan'){
    try{
      rejestruj()
      const k=zrobKopie({pliki,cel:kopie,commit,powod,zegar,klucz:kluczK})
      Object.assign(stan,{ostatnia:k.czas,wynik:'ok'})
      log('kopia-gotowa',{nazwa:k.nazwa,usunieteStare:posprzataj({cel:kopie,zegar,klucz:kluczK}).length})
      return k
    }catch(e){
      stan.wynik='nieudana'
      log('kopia-nieudana',{powod:e.message})
      return null
    }
  }
  const poprzednia=spisKopii(kopie).findLast(k=>sprawdzKopie(k.katalog,{klucz:kluczK}).ok)
  if(poprzednia)Object.assign(stan,{ostatnia:poprzednia.czas,wynik:'ok'})
  if(!poprzednia||zegar()-poprzednia.czas>=coKopia)kopia('start')
  const zegarKopii=setInterval(()=>kopia(),coKopia)
  // Polecenia obsługi działają w osobnym procesie. Serwer zauważa ich skutek najpóźniej po minucie, także bez ruchu.
  const zegarZmian=setInterval(()=>{try{wspolna.odswiez()}catch(e){log('odswiezenie-nieudane',{powod:e.message})}},60000)
  // Gdy nikt się nie loguje, sami pytamy, czy logowanie żyje. Inaczej nadzór nie odróżniłby ciszy od awarii.
  const zegarLogowania=pytaj&&setInterval(()=>void pytaj.zdrowie(),600000)
  const zegarZegarka=straznik&&setInterval(()=>straznik.tura().catch(e=>log('zegarek',{powod:e.message})),60000)
  const straz=nadzor({zegar,commit,katalog,progi,kopie:()=>stan,zalegle:osobowe.zalegle,klucze:(pytaj??zrodlo).stan,dziennik:()=>g.stan().nr,zegarek:straznik?.zaleglosci,
    ...(lustro?{lustro:()=>stanLustra(lustro),rejestr:()=>czytajRejestr(kopie,{klucz:kluczK})}:{})})
  const slucha=(s,p)=>new Promise((ok,nie)=>{s.once('error',nie);s.listen(p,'127.0.0.1',ok)})
  await slucha(http,port)
  await slucha(straz.serwer,zdrowie)
  log('start',{commit,tryb,port:http.address().port,dziennik:g.stan().nr})
  return {
    g,kopia,zegarek:straznik,odswiez:wspolna.odswiez,sprawdz:straz.sprawdz,oczyszczone:()=>trwa,
    port:http.address().port,zdrowie:straz.serwer.address().port,
    // Porządne zatrzymanie: kończymy rozpoczęte żądania, potem zamykamy bazy.
    async stop(){
      if(zamykam)return
      zamykam=true
      clearInterval(zegarKopii)
      clearInterval(zegarZmian)
      clearInterval(zegarZegarka)
      clearInterval(zegarLogowania)
      straz.zamknij()
      await straznik?.zatrzymaj()
      const koniec=once(http,'close')
      http.close()
      http.closeIdleConnections()
      setTimeout(()=>http.closeAllConnections(),5000).unref()
      await koniec
      await trwa
      log('stop')
    }
  }
}
