// Jeden serwer One na danych żywego laboratorium: te same moduły co w Becie, prawdziwe pliki baz i logowanie u próbnego wydawcy na tym
// komputerze. Używa go budowa historii (zbuduj.mjs) i zwykły start (start.mjs). Danych prawdziwych osób tu nie ma i nie może być.
import {zalozKlucz} from '../alpha/mobile/klucz.mjs'
import '../przygotuj.mjs'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHmac,randomBytes,randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {DatabaseSync} from 'node:sqlite'
import {serwer} from '../serwer.mjs'
import {diagnostyka,wydanieLaboratorium} from '../diagnostyka.mjs'
import {klub} from '../klub.mjs'
import {archiwum} from '../archiwum.mjs'
import {seriaSQLite} from '../seria-sqlite.mjs'
import {dane} from '../dane.mjs'
import {publiczne} from '../publiczne.mjs'
import {genesis} from '../genesis/genesis.mjs'
import {decyzjaImportu} from '../genesis/most-fit.mjs'
import {sesje,dostawcaTestowy} from '../genesis/uwierzytelnienie.mjs'
import {dostawcaBiegaMy,pobieranieKluczy,zrodloKluczy} from '../genesis/dostawca-biegamy.mjs'
import {tozsamosc} from '../convergence/tozsamosc.mjs'
import {przydzialProfili} from '../convergence/profile.mjs'
import {wygaszanie} from '../convergence/wygaszanie.mjs'
import {pakietyOrganizacji} from '../convergence/pakiety.mjs'
import {daneOsobowe} from '../convergence/dane-osobowe.mjs'
import {odlozOdwolanie,zegarekIntervals} from '../convergence/intervals.mjs'
import {biegZTelefonu} from '../convergence/bieg-z-telefonu.mjs'
import {nowySekret,totp,wydawcaProbny} from '../convergence/wydawca-probny.mjs'
import {dokumenty} from '../convergence/dokumenty.mjs'

// Ten sam dziennik błędów co na serwerze, w katalogu laboratorium.
export const dziennikBledow=katalog=>diagnostyka({katalog:join(katalog,'diagnostyka'),wydanie:wydanieLaboratorium()})
export const bazy=katalog=>Object.fromEntries(['genesis','klub','heritage','proba','serie'].map(n=>[n,join(katalog,n+'.sqlite')]))
// Konta logowania. Hasła i sekrety drugiego składnika powstają tutaj, w katalogu laboratorium, i nie opuszczają tego komputera.
export function kontaOsob(katalog,osoby){
  const plik=join(katalog,'konta.json')
  mkdirSync(katalog,{recursive:true,mode:0o700})
  if(!existsSync(plik))writeFileSync(plik,JSON.stringify(osoby.map(({id,nazwa,role})=>({konto:id,id:randomUUID(),email:id+'@example.test',nazwa,
    rola:role.includes('trener')?'trener':'zawodnik',haslo:'proba-'+randomBytes(9).toString('base64url'),totp:nowySekret()})),null,1),{mode:0o600})
  return JSON.parse(readFileSync(plik,'utf8'))
}
// budowa: dostawca testowy, którym historia wchodzi na konta bez haseł. W zwykłym starcie go nie ma.
// telefon: wejście przez bramę telefonów (brama.mjs). Dostawca dowodów z parowanie.mjs. Wtedy nie ma listy osób próbnych ani logowania hasłem.
// ruch: ten sam dostawca przy otwartym klubie Flagship. Wydaje dowody tylko w tym procesie, dla zmyślonych ludzi na maszynach (ruch.mjs).
// wieslaw: opcjonalny pomocnik, domyślnie wyłączony. Na własnym komputerze włącza go BM_WIESLAW=1.
// zegarek: ustawienia próbnego intervals.icu, jak w convergence/start.mjs. ulica: opis ulicy Miasta Dobra (heritage/ulica-one.mjs).
export async function otworz(katalog,konta,{budowa=false,ruch=false,zegarek=null,ulica=null,trasa=()=>[],port=0,director=false,paraOne,telefon=null,wieslaw=process.env.BM_WIESLAW==='1'}={}){
  const pliki=bazy(katalog),g=genesis(pliki.genesis),testowy=budowa||ruch?dostawcaTestowy():null
  let http,straznik=null
  // Znak usunięcia konta: stały dla osoby w tym laboratorium i nie zdradza jej numeru.
  const znak=konto=>createHmac('sha256',konta.map(k=>k.id).join()).update(konto).digest('hex')
  const wydawca=wydawcaProbny(konta,{dozwolone:o=>o==='http://127.0.0.1:'+http?.address()?.port})
  const adresWydawcy=await wydawca.start(),zrodlo=zrodloKluczy({pobierz:pobieranieKluczy(adresWydawcy,{laboratorium:true})})
  await zrodlo.odswiez()
  const dostawca=dostawcaBiegaMy({wydawca:adresWydawcy,zrodlo,laboratorium:true,kluczPubliczny:wydawca.kluczPubliczny})
  const heritage=new DatabaseSync(pliki.heritage,{timeout:5000})
  const uslugi=klub(pliki.klub,{dopuszczona:k=>decyzjaImportu(g,k).ok,biegZTelefonu:biegZTelefonu({laczenie:false}),...(zegarek?{zegarek:h=>straznik=zegarekIntervals(zegarek,{laboratorium:true})(h)}:{})})
  const zapis=archiwum(pliki.proba),serie=seriaSQLite(pliki.serie)
  // Kod z aplikacji liczymy przy każdym pytaniu, bo żyje pół minuty.
  const osobyProbne=()=>trasa(konta.filter(k=>!g.usuniete(k.konto)).map(k=>({...k,kod:totp(k.totp,Date.now())})))
  const wspolna=tozsamosc(g,dane,{beta:'Laboratorium',osobyProbne:budowa||telefon?null:osobyProbne,numer:przydzialProfili(heritage),wygaszanie:wygaszanie(),
    osobowe:daneOsobowe(g,{pliki,przedUsunieciem:k=>{return zegarek&&odlozOdwolanie(pliki.klub,zegarek.klucz,k)}}),
    pakiety:pakietyOrganizacji(heritage,dane.katalog),uwierzytelnienie:sesje(g,{dostawcy:telefon?[telefon]:[...(testowy?[testowy]:[]),dostawca],laboratorium:true})})
  // Zasady są tu do przeczytania jako projekty, z miejscami do uzupełnienia. Nikt ich nie przyjmuje, bo nie są jeszcze zatwierdzone.
  wspolna.publiczne=publiczne({podglad:true,zasady:dokumenty()})
  const bledy=dziennikBledow(katalog)
  http=serwer(zapis,serie,undefined,undefined,uslugi,null,heritage,wspolna,null,{wieslaw,ulica:ulica&&{opis:ulica,znak},sekretSzkicow:zalozKlucz(katalog),diagnostyka:bledy,director,paraOne})
  http.listen(port,'127.0.0.1')
  await once(http,'listening')
  async function zamknij(){
    await straznik?.zatrzymaj()
    http.closeAllConnections()
    http.close()
    await once(http,'close')
    bledy.zrzut()
    await wydawca.zamknij()
    heritage.close();serie.zamknij();zapis.zamknij();g.zamknij()
  }
  return {adresWydawcy,http,g,dostawca,testowy,bledy,adres:'http://127.0.0.1:'+http.address().port,straznik:()=>straznik,zamknij}
}

// Po odczycie JSON oba wejścia muszą odbudować Map używaną przez Identity.
export function przygotujUlice(u,org,osoby){
  if(u?.org!==org)return
  u.obsada=new Map(osoby.map(o=>[o.id,o.nazwa]))
  u.spotkanie=new Date(Date.parse(u.okno.start)+19*86400000).toISOString().slice(0,10)
}
