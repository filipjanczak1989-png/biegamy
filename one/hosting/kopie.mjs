import {createHash,randomBytes} from 'node:crypto'
import {closeSync,copyFileSync,existsSync,fsyncSync,mkdirSync,openSync,readFileSync,readdirSync,renameSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {basename,join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {genesis,SYSTEM} from '../genesis/genesis.mjs'
import {dziennik,wymagaj} from '../genesis/zdarzenia.mjs'
import {wyczyscPliki} from '../convergence/dane-osobowe.mjs'
import {WERSJA_MAPY} from '../convergence/mapa-danych.mjs'

// Kopie zapasowe pięciu baz One. Zasady:
// - wszystkie bazy w jednym, nieprzerwanym kroku procesu serwera, więc kopia jest spójna między plikami;
// - kopia bez sprawdzonego manifestu nie istnieje: powstaje w katalogu roboczym i dopiero gotowa zmienia nazwę;
// - usunięte konto znika także z zachowanych kopii, bez czekania na rotację;
// - odtworzenie nigdy nie nadpisuje istniejących baz i ponawia usunięcia z rejestru.
export const BAZY=['genesis','klub','proba','serie','heritage']
const MANIFEST='manifest.json',REJESTR='usuniecia.json',FORMAT='biegamy-one-kopia'
const NAZWA=/^kopia-(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)(\d{3})Z-[0-9a-f]{4}$/
export const plikiW=katalog=>Object.fromEntries(BAZY.map(n=>[n,join(katalog,n+'.sqlite')]))
const skrotPliku=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
function naDysk(p){
  const f=openSync(p,'r')
  try{fsyncSync(f)}finally{closeSync(f)}
}
function zapiszAtomowo(p,tresc){
  const tmp=p+'.'+randomBytes(4).toString('hex')
  writeFileSync(tmp,tresc,{mode:0o600})
  naDysk(tmp)
  renameSync(tmp,p)
}
// Kolejność kopii wynika z nazwy, więc nazwa niesie milisekundy. Z dokładnością do sekundy dwie kopie z tej samej
// sekundy (start usługi i kopia ręczna) układałaby losowa końcówka i "ostatnia" bywałaby starszą.
const nazwaKopii=ms=>'kopia-'+new Date(ms).toISOString().replace(/[-:.]/g,'')+'-'+randomBytes(2).toString('hex')
const czasKopii=nazwa=>{const m=NAZWA.exec(nazwa);return m?Date.UTC(m[1],m[2]-1,m[3],m[4],m[5],m[6],m[7]):null}
const roboczy=cel=>{const k=join(cel,'.w-toku-'+randomBytes(6).toString('hex'));mkdirSync(k,{recursive:true,mode:0o700});return k}
const odczyt=(plik,fn)=>{const db=new DatabaseSync(plik,{readOnly:true});try{return fn(db)}finally{db.close()}}

function opisz(katalog,dodatek){
  const bazy=Object.fromEntries(BAZY.map(n=>{
    const p=join(katalog,n+'.sqlite')
    naDysk(p)
    return [n,{sha256:skrotPliku(p),bajty:statSync(p).size,...odczyt(p,db=>({wersja:db.prepare('PRAGMA user_version').get().user_version,aplikacja:db.prepare('PRAGMA application_id').get().application_id}))}]
  }))
  return {format:FORMAT,wersja:1,mapa:WERSJA_MAPY,...dodatek,bazy,dziennik:odczyt(join(katalog,'genesis.sqlite'),db=>({...db.prepare('SELECT nr,skrot FROM g_zdarzenia ORDER BY nr DESC LIMIT 1').get()}))}
}
// Pełne sprawdzenie: skróty plików, spójność SQLite, wersje i łańcuch dziennika Genesis.
export function sprawdzKopie(katalog){
  const nie=powod=>({ok:false,powod})
  let m
  try{m=JSON.parse(readFileSync(join(katalog,MANIFEST),'utf8'))}catch{return nie('brak manifestu')}
  if(m.format!==FORMAT||m.wersja!==1||BAZY.some(n=>!m.bazy?.[n]))return nie('nieznany manifest')
  for(const n of BAZY){
    const p=join(katalog,n+'.sqlite'),o=m.bazy[n]
    if(!existsSync(p))return nie('brak pliku '+n)
    if(statSync(p).size!==o.bajty||skrotPliku(p)!==o.sha256)return nie('zmieniony plik '+n)
    try{
      const w=odczyt(p,db=>[db.prepare('PRAGMA integrity_check').get().integrity_check,db.prepare('PRAGMA user_version').get().user_version])
      if(w[0]!=='ok'||w[1]!==o.wersja)return nie('uszkodzona baza '+n)
    }catch{return nie('uszkodzona baza '+n)}
  }
  const l=odczyt(join(katalog,'genesis.sqlite'),db=>dziennik(db).sprawdzLancuch())
  if(!l.ok||l.nr!==m.dziennik.nr||l.skrot!==m.dziennik.skrot)return nie('dziennik Genesis niezgodny z manifestem')
  return {ok:true,manifest:m}
}

export function zrobKopie({pliki,cel,commit='nieznany',powod='plan',zegar=Date.now,punkt=()=>{}}){
  mkdirSync(cel,{recursive:true,mode:0o700})
  const tmp=roboczy(cel),czas=zegar()
  try{
    for(const n of BAZY){
      const db=new DatabaseSync(pliki[n])
      try{
        db.exec('PRAGMA busy_timeout=5000')
        db.prepare('VACUUM INTO ?').run(join(tmp,n+'.sqlite'))
      }finally{db.close()}
      punkt(n)
    }
    zapiszAtomowo(join(tmp,MANIFEST),JSON.stringify(opisz(tmp,{czas,commit,powod}),null,1))
    const w=sprawdzKopie(tmp)
    wymagaj(w.ok,500,'Kopia nie przeszła sprawdzenia: '+w.powod)
    const nazwa=nazwaKopii(czas)
    renameSync(tmp,join(cel,nazwa))
    return {nazwa,katalog:join(cel,nazwa),czas}
  }catch(e){
    rmSync(tmp,{recursive:true,force:true})
    throw e
  }
}
export const spisKopii=cel=>existsSync(cel)?readdirSync(cel).filter(n=>NAZWA.test(n)).sort().map(nazwa=>({nazwa,katalog:join(cel,nazwa),czas:czasKopii(nazwa)})):[]

// Rejestr usunięć obok kopii: wyłącznie losowe numery kont i czas. Potrzebny, gdy odtwarzamy kopię,
// do której nie dało się dotrzeć w chwili usunięcia, na przykład z drugiej lokalizacji.
export function zapiszRejestr(cel,lista){
  mkdirSync(cel,{recursive:true,mode:0o700})
  const razem=new Map([...czytajRejestr(cel),...lista].map(u=>[u.konto,{konto:u.konto,czas:u.czas}]))
  zapiszAtomowo(join(cel,REJESTR),JSON.stringify([...razem.values()].sort((a,b)=>a.czas-b.czas)))
}
export function czytajRejestr(cel){
  const p=join(cel,REJESTR)
  return existsSync(p)?JSON.parse(readFileSync(p,'utf8')):[]
}

// Ponawia usunięcia na bazach, które ich nie znają (kopia sprzed usunięcia).
function usunPonownie(pliki,konta,zegar){
  const g=genesis(pliki.genesis,{zegar})
  let ile=0
  try{
    for(const konto of konta){
      let stan
      try{stan=g.kontekst(konto).stan}catch(e){if(e.kod===404)continue;throw e}
      if(stan!=='usuniete')g.usunKonto(SYSTEM,{konto,powod:'odtworzenie-kopii'})
    }
    for(const konto of g.doWyczyszczenia(SYSTEM,{mapa:WERSJA_MAPY})){
      wyczyscPliki(pliki,konto)
      g.odnotujWyczyszczenie(SYSTEM,{konto,mapa:WERSJA_MAPY})
      ile++
    }
  }finally{g.zamknij()}
  if(ile){
    const db=new DatabaseSync(pliki.genesis)
    try{db.exec('PRAGMA secure_delete=ON; VACUUM')}finally{db.close()}
  }
  return ile
}
const zna=(katalog,konto)=>odczyt(join(katalog,'genesis.sqlite'),db=>!!db.prepare('SELECT 1 FROM g_konta WHERE id=?').get(konto)&&
  !(db.prepare("SELECT 1 FROM sqlite_master WHERE name='g_usuniecia'").get()&&db.prepare('SELECT 1 FROM g_usuniecia WHERE konto=? AND wyczyszczone IS NOT NULL').get(konto)))

// Usunięte konta znikają z zachowanych kopii. Każda kopia jest przebudowywana obok i podmieniana gotowa.
// Kopia, której nie da się sprawdzić, nie jest po cichu pomijana.
export function oczyscKopie({cel,konta,zegar=Date.now}){
  const wynik={oczyszczone:0,bez:0,bledy:[]}
  for(const k of spisKopii(cel)){
    const stara=sprawdzKopie(k.katalog)
    if(!stara.ok){wynik.bledy.push(k.nazwa+': '+stara.powod);continue}
    const tu=konta.filter(konto=>zna(k.katalog,konto))
    if(!tu.length){wynik.bez++;continue}
    const tmp=roboczy(cel)
    try{
      for(const n of BAZY)copyFileSync(join(k.katalog,n+'.sqlite'),join(tmp,n+'.sqlite'))
      usunPonownie(plikiW(tmp),tu,zegar)
      const {czas,commit,powod}=stara.manifest
      zapiszAtomowo(join(tmp,MANIFEST),JSON.stringify(opisz(tmp,{czas,commit,powod,oczyszczono:zegar()}),null,1))
      const w=sprawdzKopie(tmp)
      wymagaj(w.ok,500,'Oczyszczona kopia nie przeszła sprawdzenia: '+w.powod)
      renameSync(tmp,join(cel,nazwaKopii(czas)))
      rmSync(k.katalog,{recursive:true,force:true})
      wynik.oczyszczone++
    }catch(e){
      rmSync(tmp,{recursive:true,force:true})
      wynik.bledy.push(k.nazwa+': '+e.message)
    }
  }
  // Bazy odłożone po wycofanej aktualizacji też zawierają dane osób. Jeśli ich wersji nie umiemy otworzyć,
  // mówimy o tym. O skasowaniu decyduje człowiek albo termin w posprzataj.
  for(const katalog of odlozone(cel))try{
    const tu=konta.filter(konto=>zna(katalog,konto))
    if(tu.length){
      usunPonownie(plikiW(katalog),tu,zegar)
      wynik.oczyszczone++
    }
  }catch(e){wynik.bledy.push(basename(katalog)+': '+e.message)}
  return wynik
}
const odlozone=cel=>existsSync(cel)?readdirSync(cel).filter(n=>n.startsWith('odlozone-')).sort().map(n=>join(cel,n)):[]

export function odtworz({kopia,cel,rejestr=[],zegar=Date.now}){
  const w=sprawdzKopie(kopia)
  wymagaj(w.ok,409,'Nie odtwarzam: '+w.powod)
  mkdirSync(cel,{recursive:true,mode:0o700})
  const pliki=plikiW(cel)
  wymagaj(!Object.values(pliki).some(p=>existsSync(p)||existsSync(p+'-journal')),409,'W katalogu docelowym są już bazy. Niczego nie nadpisuję.')
  for(const n of BAZY)copyFileSync(join(kopia,n+'.sqlite'),pliki[n])
  const ponowione=usunPonownie(pliki,rejestr.map(u=>u.konto),zegar)
  for(const p of Object.values(pliki))naDysk(p)
  return {czas:w.manifest.czas,commit:w.manifest.commit,ponowioneUsuniecia:ponowione}
}

// Zachowujemy wszystko z ostatnich godzin, potem jedną kopię na dobę. Najnowsza sprawna kopia nie jest usuwana nigdy.
export function posprzataj({cel,zegar=Date.now,godziny=48,dni=14}){
  const teraz=zegar(),lista=spisKopii(cel).reverse(),dobowe=new Set(),usuniete=[]
  const ostatnia=lista.find(k=>sprawdzKopie(k.katalog).ok)?.nazwa
  for(const k of lista){
    const wiek=teraz-k.czas,doba=new Date(k.czas).toISOString().slice(0,10)
    if(k.nazwa===ostatnia||wiek<=godziny*3600000)continue
    if(wiek<=dni*86400000&&!dobowe.has(doba)){dobowe.add(doba);continue}
    rmSync(k.katalog,{recursive:true,force:true})
    usuniete.push(k.nazwa)
  }
  // Resztki po przerwanej pracy i bazy odłożone po wycofanej aktualizacji nie zostają na zawsze.
  if(existsSync(cel))for(const n of readdirSync(cel)){
    const wiek=teraz-statSync(join(cel,n)).mtimeMs
    if(/^\.(w-toku|proba)-/.test(n)&&wiek>3600000||n.startsWith('odlozone-')&&wiek>7*86400000)rmSync(join(cel,n),{recursive:true,force:true})
  }
  return usuniete
}
