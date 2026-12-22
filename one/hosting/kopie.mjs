import {createHash,randomBytes} from 'node:crypto'
import {closeSync,copyFileSync,existsSync,fsyncSync,mkdirSync,openSync,readFileSync,readdirSync,renameSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {basename,dirname,join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {genesis,SYSTEM} from '../genesis/genesis.mjs'
import {dziennik,wymagaj} from '../genesis/zdarzenia.mjs'
import {pozostalosci,wyczyscPliki} from '../convergence/dane-osobowe.mjs'
import {WERSJA_MAPY} from '../convergence/mapa-danych.mjs'
import {dopisz,glowa,napis,obejmuje,podpisz,poprawnaGlowa,zgodnyPodpis} from './usuniecia.mjs'

// Kopie zapasowe pięciu baz One. Zasady:
// - wszystkie bazy w jednym, nieprzerwanym kroku procesu serwera, więc kopia jest spójna między plikami;
// - kopia bez sprawdzonego manifestu nie istnieje: powstaje w katalogu roboczym i dopiero gotowa zmienia nazwę;
// - usunięte konto znika także z zachowanych kopii, bez czekania na rotację;
// - odtworzenie nigdy nie nadpisuje istniejących baz, ponawia usunięcia z rejestru i wymaga dowodu, że rejestr jest aktualny.
//   Bez dowodu bazy trafiają najwyżej do kwarantanny, której serwer nie otworzy;
// - klucz podpisuje manifest i rejestr. Bez klucza (tylko laboratorium) nic nie jest podpisane.
export const BAZY=['genesis','klub','proba','serie','heritage']
const MANIFEST='manifest.json',REJESTR='usuniecia.json',KWARANTANNA='KWARANTANNA.json',OSWIADCZENIA='oswiadczenia.jsonl',FORMAT='biegamy-one-kopia',FORMAT_REJESTRU='biegamy-one-rejestr-usuniec'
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
function zapiszManifest(katalog,m,klucz){
  zapiszAtomowo(join(katalog,MANIFEST),JSON.stringify(klucz?{...m,podpis:podpisz(klucz,FORMAT,JSON.stringify(m))}:m,null,1))
}
// Pełne sprawdzenie: podpis, skróty plików, spójność SQLite, wersje i łańcuch dziennika Genesis.
export function sprawdzKopie(katalog,{klucz=null}={}){
  const nie=powod=>({ok:false,powod})
  let m
  try{m=JSON.parse(readFileSync(join(katalog,MANIFEST),'utf8'))}catch{return nie('brak manifestu')}
  if(m?.format!==FORMAT||m.wersja!==1||BAZY.some(n=>!m.bazy?.[n]))return nie('nieznany manifest')
  const {podpis,...tresc}=m
  if(klucz&&!zgodnyPodpis(klucz,FORMAT,JSON.stringify(tresc),podpis))return nie('brak podpisu tego serwera')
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

export function zrobKopie({pliki,cel,commit='nieznany',powod='plan',zegar=Date.now,klucz=null,punkt=()=>{}}){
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
    // Głowa rejestru z chwili kopii. Rejestr, który jej nie zawiera, jest od tej kopii starszy albo pochodzi z innego serwera.
    const usuniecia=jestRejestr(cel)?glowa(czytajRejestr(cel,{klucz})):null
    zapiszManifest(tmp,opisz(tmp,{czas,commit,powod,...(usuniecia?{usuniecia}:{})}),klucz)
    const w=sprawdzKopie(tmp,{klucz})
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

// Rejestr usunięć obok kopii. Zapis tylko dopisuje. Uszkodzonego rejestru nie zastępuje nowym, bo to byłaby cicha utrata usunięć.
export const jestRejestr=cel=>existsSync(join(cel,REJESTR))
export function zapiszRejestr(cel,lista,{zegar=Date.now,klucz=null}={}){
  mkdirSync(cel,{recursive:true,mode:0o700})
  const jest=jestRejestr(cel),stare=jest?czytajRejestr(cel,{klucz}):[],nowe=dopisz(stare,lista)
  if(!jest||nowe.length>stare.length){
    const r={format:FORMAT_REJESTRU,wersja:1,...glowa(nowe),zapisano:zegar(),usuniecia:nowe}
    zapiszAtomowo(join(cel,REJESTR),JSON.stringify(klucz?{...r,podpis:podpisz(klucz,FORMAT_REJESTRU,JSON.stringify(r))}:r))
  }
  return glowa(nowe)
}
// Brak pliku to brak wiedzy, a nie brak usunięć.
export function czytajRejestr(cel,{klucz=null}={}){
  const p=join(cel,REJESTR)
  wymagaj(existsSync(p),409,'Brak rejestru usunięć. Bez niego nie wiadomo, kto usunął konto.')
  let r
  try{r=JSON.parse(readFileSync(p,'utf8'))}catch{r=null}
  const lista=r?.format===FORMAT_REJESTRU&&r.wersja===1&&Array.isArray(r.usuniecia)&&r.usuniecia.every(u=>typeof u?.konto==='string'&&Number.isSafeInteger(u.czas))?r.usuniecia:null
  wymagaj(lista&&poprawnaGlowa(r)&&lista.length===r.numer&&obejmuje(lista,r),409,'Rejestr usunięć jest uszkodzony')
  const {podpis,...tresc}=r
  wymagaj(!klucz||zgodnyPodpis(klucz,FORMAT_REJESTRU,JSON.stringify(tresc),podpis),409,'Rejestr usunięć nie ma podpisu tego serwera')
  return lista
}
// Usunięcia zapisane w samej bazie Genesis, także w wersji, której ten kod nie umie otworzyć.
export const usunieciaZBazy=plik=>odczyt(plik,db=>db.prepare("SELECT 1 FROM sqlite_master WHERE name='g_usuniecia'").get()?db.prepare('SELECT konto,czas FROM g_usuniecia ORDER BY czas,konto').all().map(u=>({...u})):[])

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
export function oczyscKopie({cel,konta,zegar=Date.now,klucz=null}){
  const wynik={oczyszczone:0,bez:0,bledy:[]}
  for(const k of spisKopii(cel)){
    const stara=sprawdzKopie(k.katalog,{klucz})
    if(!stara.ok){wynik.bledy.push(k.nazwa+': '+stara.powod);continue}
    const tu=konta.filter(konto=>zna(k.katalog,konto))
    if(!tu.length){wynik.bez++;continue}
    const tmp=roboczy(cel)
    try{
      for(const n of BAZY)copyFileSync(join(k.katalog,n+'.sqlite'),join(tmp,n+'.sqlite'))
      usunPonownie(plikiW(tmp),tu,zegar)
      const {czas,commit,powod,usuniecia}=stara.manifest
      zapiszManifest(tmp,opisz(tmp,{czas,commit,powod,...(usuniecia?{usuniecia}:{}),oczyszczono:zegar()}),klucz)
      const w=sprawdzKopie(tmp,{klucz})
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

// rejestr    lista z czytajRejestr(). Obowiązkowa.
// dowod      głowa rejestru z niezależnego świadka. Rejestr musi zawierać wszystko, co świadek widział.
// bezDowodu  powód podany przez człowieka, gdy świadka nie ma. Bazy powstają, ale w kwarantannie.
export function odtworz({kopia,cel,rejestr,dowod=null,bezDowodu=null,zegar=Date.now,klucz=null}){
  const w=sprawdzKopie(kopia,{klucz})
  wymagaj(w.ok,409,'Nie odtwarzam: '+w.powod)
  wymagaj(Array.isArray(rejestr),409,'Nie odtwarzam bez rejestru usunięć. Usunięte konta wróciłyby do życia.')
  wymagaj(!w.manifest.usuniecia||obejmuje(rejestr,w.manifest.usuniecia),409,'Rejestr usunięć jest starszy niż kopia albo pochodzi z innego serwera')
  if(dowod)sprawdzDowod(rejestr,dowod)
  else wymagaj(typeof bezDowodu==='string'&&bezDowodu.trim().length>=10,409,'Brak świadka, że rejestr usunięć jest aktualny. Podaj świadka albo odtwórz do kwarantanny.')
  mkdirSync(cel,{recursive:true,mode:0o700})
  const pliki=plikiW(cel)
  wymagaj(!Object.values(pliki).some(p=>existsSync(p)||existsSync(p+'-journal')),409,'W katalogu docelowym są już bazy. Niczego nie nadpisuję.')
  try{
    // Kwarantanna powstaje przed bazami. Przerwane odtworzenie nie zostawi baz, które wyglądają na gotowe.
    zapiszAtomowo(join(cel,KWARANTANNA),JSON.stringify({od:zegar(),powod:dowod?'odtwarzanie w toku':bezDowodu.trim(),kopia:basename(kopia),rejestr:napis(glowa(rejestr))}))
    for(const n of BAZY)copyFileSync(join(kopia,n+'.sqlite'),pliki[n])
    const ponowione=doprowadz(pliki,rejestr,zegar)
    if(dowod)rmSync(join(cel,KWARANTANNA))
    return {czas:w.manifest.czas,commit:w.manifest.commit,ponowioneUsuniecia:ponowione,kwarantanna:!dowod}
  }catch(e){
    for(const p of Object.values(pliki))for(const s of ['','-journal'])rmSync(p+s,{force:true})
    rmSync(join(cel,KWARANTANNA),{force:true})
    throw e
  }
}
function sprawdzDowod(rejestr,dowod){
  wymagaj(poprawnaGlowa(dowod),409,'Nieczytelny świadek')
  wymagaj(dowod.numer<=rejestr.length,409,`Rejestr kończy się na pozycji ${rejestr.length}, a świadek widział ${dowod.numer}. Brakuje usunięć. Poszukaj nowszego rejestru.`)
  wymagaj(obejmuje(rejestr,dowod),409,'Rejestr nie zgadza się ze świadkiem. Pochodzi z innego serwera albo ktoś go zmienił.')
}
// Bazy zgodne z rejestrem: usunięcia ponowione, żadnych śladów, nic nie czeka.
function doprowadz(pliki,rejestr,zegar){
  const ponowione=usunPonownie(pliki,rejestr.map(u=>u.konto),zegar)
  for(const {konto} of rejestr){
    const slady=pozostalosci(pliki,konto)
    wymagaj(!slady.length,500,'Po ponowieniu usunięć numer konta nadal występuje: '+slady.join(', '))
  }
  for(const p of Object.values(pliki))naDysk(p)
  return ponowione
}
export function wKwarantannie(katalog){
  const p=join(katalog,KWARANTANNA)
  if(!existsSync(p))return null
  try{return JSON.parse(readFileSync(p,'utf8'))}catch{return {powod:'nieczytelny zapis kwarantanny'}}
}
export const zatrzymajWKwarantannie=(katalog,powod,zegar=Date.now)=>zapiszAtomowo(join(katalog,KWARANTANNA),JSON.stringify({od:zegar(),powod}))
// Koniec kwarantanny: świadek potwierdza rejestr albo człowiek bierze decyzję na siebie. Oświadczenie zostaje obok kopii.
export function zwolnij({katalog,kopie,klucz=null,rejestr=czytajRejestr(kopie,{klucz}),dowod=null,oswiadczenie=null,zegar=Date.now}){
  const k=wKwarantannie(katalog)
  wymagaj(k,409,'Te bazy nie są w kwarantannie')
  if(dowod)sprawdzDowod(rejestr,dowod)
  else wymagaj(typeof oswiadczenie==='string'&&oswiadczenie.trim().length>=20,409,'Podaj świadka albo oświadczenie: skąd wiadomo, że nikt więcej nie usunął konta')
  const ponowione=doprowadz(plikiW(katalog),rejestr,zegar)
  if(!dowod)writeFileSync(join(kopie,OSWIADCZENIA),JSON.stringify({czas:zegar(),kwarantanna:k,rejestr:napis(glowa(rejestr)),oswiadczenie:oswiadczenie.trim()})+'\n',{flag:'a',mode:0o600})
  rmSync(join(katalog,KWARANTANNA))
  return {ponowioneUsuniecia:ponowione,podstawa:dowod?'świadek':'oświadczenie'}
}
// Bazy starsze niż rejestr obok nich (na przykład wgrane ręcznie): usunięcia ponawiamy, zanim ktokolwiek wejdzie.
export function wyrownajZRejestrem(pliki,rejestr,zegar=Date.now){
  const znane=new Set(usunieciaZBazy(pliki.genesis).map(u=>u.konto)),brak=rejestr.filter(u=>!znane.has(u.konto)&&zna(dirname(pliki.genesis),u.konto))
  return brak.length?doprowadz(pliki,rejestr,zegar):0
}

// Przed otwarciem baz. Kwarantanna i brak rejestru zatrzymują start. Usunięcia, których bazy nie znają, są ponawiane.
export function przedStartem({katalog,kopie,klucz=null,zegar=Date.now}){
  const k=wKwarantannie(katalog),pliki=plikiW(katalog)
  wymagaj(!k,503,'Bazy są w kwarantannie: '+k?.powod)
  let konta=0
  if(existsSync(pliki.genesis)){
    // Zwykłe otwarcie, nie do odczytu: po nagłym wyłączeniu SQLite musi najpierw cofnąć niedokończony zapis.
    const db=new DatabaseSync(pliki.genesis)
    try{if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='g_konta'").get())konta=db.prepare('SELECT count(*) n FROM g_konta').get().n}finally{db.close()}
  }
  wymagaj(!konta||jestRejestr(kopie),503,'Bazy zawierają konta, a obok nie ma rejestru usunięć. Nie wiadomo, czy ktoś z nich nie usunął konta.')
  if(!jestRejestr(kopie))zapiszRejestr(kopie,[],{zegar,klucz})
  const rejestr=czytajRejestr(kopie,{klucz})
  return konta?wyrownajZRejestrem(pliki,rejestr,zegar):0
}
// Rejestr zaginął albo jest uszkodzony, a serwer ma żywe bazy: odbudowa z baz. Uszkodzony plik zostaje pod inną nazwą.
export function odbudujRejestr({katalog,kopie,klucz=null,dowod=null,oswiadczenie=null,zegar=Date.now}){
  const lista=dopisz([],usunieciaZBazy(plikiW(katalog).genesis))
  if(dowod)sprawdzDowod(lista,dowod)
  else wymagaj(typeof oswiadczenie==='string'&&oswiadczenie.trim().length>=20,409,'Podaj świadka albo oświadczenie: skąd wiadomo, że bazy znają wszystkie usunięcia')
  if(jestRejestr(kopie))renameSync(join(kopie,REJESTR),join(kopie,'zastapiony-'+zegar()+'-'+REJESTR))
  const g=zapiszRejestr(kopie,lista,{zegar,klucz})
  if(!dowod)writeFileSync(join(kopie,OSWIADCZENIA),JSON.stringify({czas:zegar(),rejestr:napis(g),oswiadczenie:oswiadczenie.trim()})+'\n',{flag:'a',mode:0o600})
  return g
}

// Zachowujemy wszystko z ostatnich godzin, potem jedną kopię na dobę. Najnowsza sprawna kopia nie jest usuwana nigdy.
export function posprzataj({cel,zegar=Date.now,godziny=48,dni=14,klucz=null}){
  const teraz=zegar(),lista=spisKopii(cel).reverse(),dobowe=new Set(),usuniete=[]
  const ostatnia=lista.find(k=>sprawdzKopie(k.katalog,{klucz}).ok)?.nazwa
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
