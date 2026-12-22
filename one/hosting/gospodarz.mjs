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
import {dostawcaBiegaMy,pobieranieKluczy,zrodloKluczy} from '../genesis/dostawca-biegamy.mjs'
import {tozsamosc} from '../convergence/tozsamosc.mjs'
import {przydzialProfili} from '../convergence/profile.mjs'
import {wygaszanie} from '../convergence/wygaszanie.mjs'
import {pakietyOrganizacji} from '../convergence/pakiety.mjs'
import {daneOsobowe} from '../convergence/dane-osobowe.mjs'
import {plikiW,posprzataj,spisKopii,sprawdzKopie,zapiszRejestr,zrobKopie} from './kopie.mjs'
import {nadzor} from './nadzor.mjs'

// Gospodarz One poza laboratorium: tryb docelowy, bez person próbnych, kodów operatora i dostawcy testowego.
// Tryb "proba" łączy się wyłącznie z wydawcą na tym komputerze. Tryb "beta" jest zamknięty w kodzie, nie
// w konfiguracji: jego otwarcie wymaga osobnej zgody dyrektora i osobnego commita.
export const BETA_DOZWOLONA=false
const H=3600000
export async function gospodarz({tryb,katalog,kopie,port=0,zdrowie=0,logowanie,commit='nieznany',coKopia=6*H,progi,zegar=Date.now,pisz=x=>console.log(JSON.stringify(x))}){
  wymagaj(['proba','beta'].includes(tryb),503,'Nieznany tryb')
  wymagaj(tryb!=='beta'||BETA_DOZWOLONA,503,'Tryb beta czeka na zgodę dyrektora')
  const laboratorium=tryb==='proba',log=(co,dodatek={})=>pisz({czas:new Date(zegar()).toISOString(),co,...dodatek})
  mkdirSync(katalog,{recursive:true,mode:0o700})
  const pliki=plikiW(katalog)
  // Klucze publiczne pobieramy przed otwarciem portu. Bez nich nikt by się nie zalogował, a błąd byłby niewidoczny.
  const zrodlo=zrodloKluczy({pobierz:pobieranieKluczy(logowanie.wydawca,{laboratorium}),zegar,zglos:powod=>log('klucze-niedostepne',{powod})})
  wymagaj(await zrodlo.odswiez(),503,'Brak kluczy logowania')
  const g=genesis(pliki.genesis,{zegar})
  const stan={ostatnia:null,wynik:'brak',nieoczyszczone:0}
  let trwa=Promise.resolve(),zamykam=false
  // Czyszczenie kopii działa w osobnym procesie: przebudowa wielu plików nie zatrzymuje użytkowników.
  function oczysc(){
    stan.nieoczyszczone++
    trwa=trwa.then(()=>new Promise(gotowe=>execFile(process.execPath,['--no-warnings',fileURLToPath(new URL('polecenie.mjs',import.meta.url)),'oczysc',kopie],{timeout:H},(e,wyjscie)=>{
      let w=null
      try{w=JSON.parse(wyjscie)}catch{}
      if(!e&&w&&!w.bledy.length)stan.nieoczyszczone--
      log('kopie-oczyszczone',{oczyszczone:w?.oczyszczone??0,bledy:w?.bledy.length??1})
      gotowe()
    })))
    return trwa
  }
  const osobowe=daneOsobowe(g,{pliki,zegar,zglos:powod=>log('czyszczenie-wstrzymane',{powod}),poUsunieciu(){
    log('konto-usuniete')
    zapiszRejestr(kopie,g.usuniecia(SYSTEM))
    if(spisKopii(kopie).length)void oczysc()
  }})
  const heritage=new DatabaseSync(pliki.heritage)
  const zapis=archiwum(pliki.proba),serie=seriaSQLite(pliki.serie)
  const wspolna=tozsamosc(g,dane,{demo:false,numer:przydzialProfili(heritage),wygaszanie:wygaszanie(),osobowe,
    pakiety:pakietyOrganizacji(heritage,dane.katalog),uwierzytelnienie:sesje(g,{zegar,dostawcy:[dostawcaBiegaMy({wydawca:logowanie.wydawca,zrodlo,zegar,laboratorium,kluczPubliczny:logowanie.klucz??null})]})})
  const http=serwer(zapis,serie,undefined,undefined,klub(pliki.klub),null,heritage,wspolna)
  http.once('close',()=>{heritage.close();serie.zamknij();zapis.zamknij();g.zamknij()})
  function kopia(powod='plan'){
    try{
      const k=zrobKopie({pliki,cel:kopie,commit,powod,zegar})
      Object.assign(stan,{ostatnia:k.czas,wynik:'ok'})
      zapiszRejestr(kopie,g.usuniecia(SYSTEM))
      log('kopia-gotowa',{nazwa:k.nazwa,usunieteStare:posprzataj({cel:kopie,zegar}).length})
      return k
    }catch(e){
      stan.wynik='nieudana'
      log('kopia-nieudana',{powod:e.message})
      return null
    }
  }
  const poprzednia=spisKopii(kopie).findLast(k=>sprawdzKopie(k.katalog).ok)
  if(poprzednia)Object.assign(stan,{ostatnia:poprzednia.czas,wynik:'ok'})
  if(!poprzednia||zegar()-poprzednia.czas>=coKopia)kopia('start')
  const zegarKopii=setInterval(()=>kopia(),coKopia)
  // Polecenia obsługi działają w osobnym procesie. Serwer zauważa ich skutek najpóźniej po minucie, także bez ruchu.
  const zegarZmian=setInterval(()=>{try{wspolna.odswiez()}catch(e){log('odswiezenie-nieudane',{powod:e.message})}},60000)
  const straz=nadzor({zegar,commit,katalog,progi,kopie:()=>stan,zalegle:osobowe.zalegle,klucze:zrodlo.stan,dziennik:()=>g.stan().nr})
  const slucha=(s,p)=>new Promise((ok,nie)=>{s.once('error',nie);s.listen(p,'127.0.0.1',ok)})
  await slucha(http,port)
  await slucha(straz.serwer,zdrowie)
  log('start',{commit,tryb,port:http.address().port,dziennik:g.stan().nr})
  return {
    g,kopia,odswiez:wspolna.odswiez,sprawdz:straz.sprawdz,oczyszczone:()=>trwa,
    port:http.address().port,zdrowie:straz.serwer.address().port,
    // Porządne zatrzymanie: kończymy rozpoczęte żądania, potem zamykamy bazy.
    async stop(){
      if(zamykam)return
      zamykam=true
      clearInterval(zegarKopii)
      clearInterval(zegarZmian)
      straz.zamknij()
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
