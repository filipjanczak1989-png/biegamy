import {randomBytes} from 'node:crypto'
import {existsSync,mkdirSync,readlinkSync,renameSync,rmSync,symlinkSync} from 'node:fs'
import {basename,join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {wymagaj} from '../genesis/zdarzenia.mjs'
import {BAZY,czytajRejestr,odtworz,plikiW,przeniesRejestr,sprawdzKopie,usunieciaZBazy,zapiszRejestr,zrobKopie} from './kopie.mjs'
import {NIEZNANE} from './nadzor.mjs'
import {glowa} from './usuniecia.mjs'

// Aktualizacja i wycofanie. Każde wydanie to osobny katalog z kodem jednego commita:
//   <baza>/wydania/<sha>/   <baza>/biezace -> wydania/<sha>
// Cofnięcie kodu to zmiana jednego dowiązania. Bazy wracają z kopii sprzed aktualizacji tylko wtedy, gdy nowe
// wydanie zmieniło ich wersję, bo stary kod nowszej bazy nie otworzy. Wtedy raport mówi, od kiedy brakuje zapisów.
//
// usluga: {stop(), start(), stan()}  stan() zwraca {commit, stan} działającej usługi albo null.
// probaNaKopii(sha, katalog, dotad): uruchamia wydanie na kopii danych, na innych portach, i zwraca true. Kopie próby i jej
// rejestr usunięć są w <katalog>/kopie. Próba działa bez zegarków: dwa serwery nie mogą używać tych samych tokenów.
const SHA=/^[0-9a-f]{40}$/
const czekaj=ms=>new Promise(r=>setTimeout(r,ms))
export const biezace=baza=>existsSync(join(baza,'biezace'))?basename(readlinkSync(join(baza,'biezace'))):null
function przelacz(baza,sha){
  const tmp=join(baza,'.biezace-'+randomBytes(4).toString('hex'))
  symlinkSync(join('wydania',sha),tmp)
  renameSync(tmp,join(baza,'biezace'))
}
// Na tym samym serwerze świadkiem jest żywa baza: rejestr uzupełniony o jej usunięcia jest z definicji najnowszy.
function rejestrNaMiejscu(bazy,kopie,klucz){
  zapiszRejestr(kopie,usunieciaZBazy(plikiW(bazy).genesis),{klucz})
  const rejestr=czytajRejestr(kopie,{klucz})
  return {rejestr,dowod:glowa(rejestr)}
}
const wersje=pliki=>Object.fromEntries(BAZY.map(n=>{
  const db=new DatabaseSync(pliki[n],{readOnly:true})
  try{return [n,db.prepare('PRAGMA user_version').get().user_version]}finally{db.close()}
}))
// Uwagi, które były już przed aktualizacją (na przykład niedziałająca druga lokalizacja), nie świadczą przeciw nowemu wydaniu.
// Inaczej poprawki, która je usuwa, nie dałoby się wdrożyć.
const bezLiczb=u=>u.startsWith(NIEZNANE)?NIEZNANE:u.replace(/\d+/g,'#')
export const bezNowychUwag=(s,dotad=[])=>{const znane=new Set(dotad.map(bezLiczb));return s.stan==='ok'||!!s.uwagi?.length&&s.uwagi.every(u=>znane.has(bezLiczb(u)))}
async function zdrowe(usluga,sha,limit,dotad){
  for(const koniec=Date.now()+limit;Date.now()<koniec;await czekaj(200)){
    const s=await usluga.stan().catch(()=>null)
    if(s?.commit===sha&&bezNowychUwag(s,dotad))return true
  }
  return false
}
// Próba na kopii danych. Użytkownicy jej nie widzą, a błąd niczego nie zatrzymuje.
async function probuj({sha,kopia,bazy,kopie,klucz,probaNaKopii,dotad,pisz}){
  const proba=join(kopie,'.proba-'+randomBytes(4).toString('hex'))
  try{
    odtworz({kopia,cel:proba,klucz,...rejestrNaMiejscu(bazy,kopie,klucz)})
    // Ten sam rejestr, a nie odbudowany z baz: druga lokalizacja potwierdziła właśnie jego.
    przeniesRejestr(kopie,join(proba,'kopie'),{klucz})
    return await probaNaKopii(sha,proba,dotad)===true
  }catch(e){pisz('próba na kopii: '+e.message);return false}
  finally{rmSync(proba,{recursive:true,force:true})}
}
export async function wdroz({baza,sha,bazy,kopie,usluga,probaNaKopii,klucz=null,limit=60000,pisz=()=>{}}){
  wymagaj(SHA.test(sha??'')&&existsSync(join(baza,'wydania',sha)),404,'Nie ma takiego wydania')
  const poprzednie=biezace(baza)
  wymagaj(poprzednie!==sha,409,'To wydanie już działa')
  const dotad=(poprzednie?await usluga.stan().catch(()=>null):null)?.uwagi??[]
  if(poprzednie&&!await probuj({sha,kopia:(await usluga.kopia()).katalog,bazy,kopie,klucz,probaNaKopii,dotad,pisz}))
    return {wynik:'odrzucone',dziala:poprzednie,powod:'nowe wydanie nie uruchomiło się na kopii danych'}
  await usluga.stop()
  const przed=poprzednie?zrobKopie({pliki:plikiW(bazy),cel:kopie,commit:poprzednie,powod:'przed-aktualizacja',klucz}):null
  przelacz(baza,sha)
  await usluga.start()
  if(await zdrowe(usluga,sha,limit,dotad))return {wynik:'wdrozone',dziala:sha,kopia:przed?.nazwa??null}
  pisz('wydanie nie osiągnęło zdrowego stanu, wycofuję')
  if(!poprzednie)return {wynik:'nieudane',dziala:null}
  return {...await cofnij({baza,sha:poprzednie,bazy,kopie,usluga,kopia:przed.katalog,zDanymi:true,klucz,limit,dotad}),wynik:'wycofane'}
}
// zDanymi: zgoda na powrót razem z danymi z chwili aktualizacji. Bez niej polecenie, które zabrałoby komuś zapisy, tylko o tym mówi.
// probaNaKopii: stare wydanie najpierw wstaje na odtworzonej kopii. Dopóki nie wstanie, obecne pracuje dalej.
export async function cofnij({baza,sha,bazy,kopie,usluga,kopia,zDanymi=false,probaNaKopii=null,klucz=null,limit=60000,dotad=null,pisz=()=>{}}){
  wymagaj(SHA.test(sha??'')&&existsSync(join(baza,'wydania',sha)),404,'Nie ma takiego wydania')
  const w=sprawdzKopie(kopia,{klucz})
  wymagaj(w.ok&&w.manifest.commit===sha,409,'Kopia nie pochodzi z tego wydania albo jest uszkodzona')
  const teraz=wersje(plikiW(bazy)),zmienione=BAZY.filter(n=>teraz[n]!==w.manifest.bazy[n].wersja)
  if(zmienione.length&&!zDanymi)return {wynik:'zgoda',dziala:biezace(baza),zmienione,daneZ:w.manifest.czas}
  dotad??=(await usluga.stan().catch(()=>null))?.uwagi??[]
  if(zmienione.length&&probaNaKopii&&!await probuj({sha,kopia,bazy,kopie,klucz,probaNaKopii,dotad,pisz}))
    return {wynik:'odrzucone',dziala:biezace(baza),powod:'poprzednie wydanie nie uruchomiło się na kopii danych'}
  await usluga.stop()
  let odlozone=null
  if(zmienione.length){
    // Rejestr uzupełniamy z nowszych baz, zanim je odłożymy: ktoś mógł usunąć konto już po aktualizacji.
    const naMiejscu=rejestrNaMiejscu(bazy,kopie,klucz)
    // Nowszych baz nie kasujemy. Mogą być potrzebne do odzyskania zapisów z czasu po aktualizacji.
    odlozone=join(kopie,'odlozone-'+new Date().toISOString().replace(/[-:]|\.\d+/g,''))
    mkdirSync(odlozone,{mode:0o700})
    for(const [n,p] of Object.entries(plikiW(bazy)))for(const s of ['','-journal'])if(existsSync(p+s))renameSync(p+s,join(odlozone,n+'.sqlite'+s))
    odtworz({kopia,cel:bazy,klucz,...naMiejscu})
  }
  przelacz(baza,sha)
  await usluga.start()
  const ok=await zdrowe(usluga,sha,limit,[...dotad,...(zmienione.length?[]:[NIEZNANE])])
  // Nowsze wydanie mogło dodać kolumny bez zmiany wersji bazy. Stare z nimi działa, ale danych, których nie zna, nie wyda ani nie usunie.
  const nieznane=(await usluga.stan().catch(()=>null))?.uwagi?.find(u=>u.startsWith(NIEZNANE))
  return {wynik:ok?'cofniete':'nieudane',dziala:sha,...(nieznane?{uwaga:nieznane}:{}),
    bazy:zmienione.length?{zKopii:basename(kopia),zmienione,brakZapisowOd:w.manifest.czas,odlozone:basename(odlozone)}:'bez zmian'}
}
