import {randomBytes} from 'node:crypto'
import {existsSync,mkdirSync,readlinkSync,renameSync,rmSync,symlinkSync} from 'node:fs'
import {basename,join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {wymagaj} from '../genesis/zdarzenia.mjs'
import {BAZY,czytajRejestr,odtworz,plikiW,sprawdzKopie,zrobKopie} from './kopie.mjs'

// Aktualizacja i wycofanie. Każde wydanie to osobny katalog z kodem jednego commita:
//   <baza>/wydania/<sha>/   <baza>/biezace -> wydania/<sha>
// Cofnięcie kodu to zmiana jednego dowiązania. Bazy wracają z kopii sprzed aktualizacji tylko wtedy, gdy nowe
// wydanie zmieniło ich wersję, bo stary kod nowszej bazy nie otworzy. Wtedy raport mówi, od kiedy brakuje zapisów.
//
// usluga: {stop(), start(), stan()}  stan() zwraca {commit, stan} działającej usługi albo null.
// probaNaKopii(sha, katalog): uruchamia nowe wydanie na kopii danych, na innych portach, i zwraca true.
const SHA=/^[0-9a-f]{40}$/
const czekaj=ms=>new Promise(r=>setTimeout(r,ms))
export const biezace=baza=>existsSync(join(baza,'biezace'))?basename(readlinkSync(join(baza,'biezace'))):null
function przelacz(baza,sha){
  const tmp=join(baza,'.biezace-'+randomBytes(4).toString('hex'))
  symlinkSync(join('wydania',sha),tmp)
  renameSync(tmp,join(baza,'biezace'))
}
const wersje=pliki=>Object.fromEntries(BAZY.map(n=>{
  const db=new DatabaseSync(pliki[n],{readOnly:true})
  try{return [n,db.prepare('PRAGMA user_version').get().user_version]}finally{db.close()}
}))
async function zdrowe(usluga,sha,limit){
  for(const koniec=Date.now()+limit;Date.now()<koniec;await czekaj(200)){
    const s=await usluga.stan().catch(()=>null)
    if(s?.commit===sha&&s.stan==='ok')return true
  }
  return false
}
export async function wdroz({baza,sha,bazy,kopie,usluga,probaNaKopii,limit=60000,pisz=()=>{}}){
  wymagaj(SHA.test(sha??'')&&existsSync(join(baza,'wydania',sha)),404,'Nie ma takiego wydania')
  const poprzednie=biezace(baza)
  wymagaj(poprzednie!==sha,409,'To wydanie już działa')
  // Najpierw próba na kopii bieżących danych. Użytkownicy jej nie widzą, a błąd niczego nie zatrzymuje.
  if(poprzednie){
    const proba=join(kopie,'.proba-'+randomBytes(4).toString('hex')),k=await usluga.kopia()
    odtworz({kopia:k.katalog,cel:proba,rejestr:czytajRejestr(kopie)})
    let ok=false
    try{ok=await probaNaKopii(sha,proba)}catch(e){pisz('próba na kopii: '+e.message)}
    finally{rmSync(proba,{recursive:true,force:true})}
    if(!ok)return {wynik:'odrzucone',dziala:poprzednie,powod:'nowe wydanie nie uruchomiło się na kopii danych'}
  }
  await usluga.stop()
  const przed=poprzednie?zrobKopie({pliki:plikiW(bazy),cel:kopie,commit:poprzednie,powod:'przed-aktualizacja'}):null
  przelacz(baza,sha)
  await usluga.start()
  if(await zdrowe(usluga,sha,limit))return {wynik:'wdrozone',dziala:sha,kopia:przed?.nazwa??null}
  pisz('wydanie nie osiągnęło zdrowego stanu, wycofuję')
  if(!poprzednie)return {wynik:'nieudane',dziala:null}
  return {...await cofnij({baza,sha:poprzednie,bazy,kopie,usluga,kopia:przed.katalog,limit}),wynik:'wycofane'}
}
export async function cofnij({baza,sha,bazy,kopie,usluga,kopia,limit=60000}){
  wymagaj(SHA.test(sha??'')&&existsSync(join(baza,'wydania',sha)),404,'Nie ma takiego wydania')
  const w=sprawdzKopie(kopia)
  wymagaj(w.ok&&w.manifest.commit===sha,409,'Kopia nie pochodzi z tego wydania albo jest uszkodzona')
  await usluga.stop()
  const teraz=wersje(plikiW(bazy)),zmienione=BAZY.filter(n=>teraz[n]!==w.manifest.bazy[n].wersja)
  let odlozone=null
  if(zmienione.length){
    // Nowszych baz nie kasujemy. Mogą być potrzebne do odzyskania zapisów z czasu po aktualizacji.
    odlozone=join(kopie,'odlozone-'+new Date().toISOString().replace(/[-:]|\.\d+/g,''))
    mkdirSync(odlozone,{mode:0o700})
    for(const [n,p] of Object.entries(plikiW(bazy)))for(const s of ['','-journal'])if(existsSync(p+s))renameSync(p+s,join(odlozone,n+'.sqlite'+s))
    odtworz({kopia,cel:bazy,rejestr:czytajRejestr(kopie)})
  }
  przelacz(baza,sha)
  await usluga.start()
  return {wynik:await zdrowe(usluga,sha,limit)?'cofniete':'nieudane',dziala:sha,
    bazy:zmienione.length?{zKopii:basename(kopia),zmienione,brakZapisowOd:w.manifest.czas,odlozone:basename(odlozone)}:'bez zmian'}
}
