import {createHash,randomBytes} from 'node:crypto'
import {closeSync,copyFileSync,existsSync,fsyncSync,mkdirSync,openSync,readFileSync,readdirSync,renameSync,rmSync,rmdirSync,statSync,writeFileSync} from 'node:fs'
import {basename,dirname,join,resolve} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {genesis,SYSTEM} from '../genesis/genesis.mjs'
import {ochronaDoBazy,ochronaPoKopii,plikiOchrony} from '../ochrona/zapas.mjs'
import {jestSwiadek,plikDecyzji,zapomnijSwiadka} from '../swiadek.mjs'
import {ZDROWIE,COFNIETE_ZGODY,OBOWIAZUJACE_ZGODY,blad,dziennik,wpisCofniecia,wpisZgody,wymagaj} from '../genesis/zdarzenia.mjs'
import {pozostalosci,sladyZdrowia,wyczyscPliki,wyczyscZdrowie} from '../convergence/dane-osobowe.mjs'
import {WERSJA_MAPY} from '../convergence/mapa-danych.mjs'
import {dopisz,dzien,glowa,napis,nowszy,obejmuje,odcisk,podpisz,podstawa,poprawnaGlowa,poprawnyRejestr,pusty,rejestrZ,skroc,zgodnyPodpis} from './usuniecia.mjs'

// Kopie zapasowe pięciu baz One. Zasady:
// - wszystkie bazy w jednym, nieprzerwanym kroku procesu serwera, więc kopia jest spójna między plikami;
// - kopia bez sprawdzonego manifestu nie istnieje: powstaje w katalogu roboczym i dopiero gotowa zmienia nazwę;
// - usunięte konto i dane o zdrowiu, na które osoba cofnęła zgodę, znikają także z zachowanych kopii, bez czekania na rotację;
// - odtworzenie nigdy nie nadpisuje istniejących baz i zawsze ponawia usunięcia z najnowszego rejestru, jaki znajdzie, bez względu
//   na to, co podał wywołujący. Bez dowodu, że rejestr jest aktualny, odmawia, zanim wgra bazy. Na wyraźne żądanie odkłada je do
//   podkatalogu kwarantanny, którego żaden serwer nie otwiera;
// - klucz podpisuje manifest i rejestr. Bez klucza (tylko laboratorium) nic nie jest podpisane.
export const BAZY=['genesis','klub','proba','serie','heritage']
const MANIFEST='manifest.json',REJESTR='usuniecia.json',KWARANTANNA='kwarantanna',OPIS='opis.json',OSWIADCZENIA='oswiadczenia.jsonl',FORMAT='biegamy-one-kopia',FORMAT_REJESTRU='biegamy-one-rejestr-usuniec'
// Tyle dni żyje wpis w rejestrze usunięć. Kopii starszej niż początek rejestru nie wolno już odtworzyć.
export const RETENCJA_REJESTRU=90
const NAZWA=/^kopia-(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)(\d{3})Z-[0-9a-f]{4}$/
// Świadek decyzji i zapas ochrony (swiadek.mjs) leżą obok kopii i rejestru usunięć: poza katalogiem danych i w tym, co trafia do drugiej lokalizacji.
export const swiadekPrzyKopiach=kopie=>join(kopie,'ochrona')
export const plikiW=katalog=>Object.fromEntries(BAZY.map(n=>[n,join(katalog,n+'.sqlite')]))
const skrotPliku=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
// Na Windows odbywają się wyłącznie próby (gospodarz.mjs). Tam wymuszenie zapisu wymaga uchwytu z prawem zapisu, a katalogu nie da się wymusić wcale.
const WINDOWS=process.platform==='win32'
function naDysk(p){
  if(WINDOWS&&statSync(p).isDirectory())return
  const f=openSync(p,WINDOWS?'r+':'r')
  try{fsyncSync(f)}finally{closeSync(f)}
}
function zapiszAtomowo(p,tresc){
  const tmp=p+'.'+randomBytes(4).toString('hex')
  writeFileSync(tmp,tresc,{mode:0o600})
  naDysk(tmp)
  renameSync(tmp,p)
  naDysk(dirname(p))
}
// Kolejność kopii wynika z nazwy, więc nazwa niesie milisekundy. Z dokładnością do sekundy dwie kopie z tej samej
// sekundy (start usługi i kopia ręczna) układałaby losowa końcówka i "ostatnia" bywałaby starszą.
const nazwaKopii=ms=>'kopia-'+new Date(ms).toISOString().replace(/[-:.]/g,'')+'-'+randomBytes(2).toString('hex')
export const czasKopii=nazwa=>{const m=NAZWA.exec(nazwa);return m?Date.UTC(m[1],m[2]-1,m[3],m[4],m[5],m[6],m[7]):null}
const roboczy=cel=>{const k=join(cel,'.w-toku-'+randomBytes(6).toString('hex'));mkdirSync(k,{recursive:true,mode:0o700});return k}
const odczyt=(plik,fn)=>{const db=new DatabaseSync(plik,{readOnly:true});try{db.exec('PRAGMA busy_timeout=5000');return fn(db)}finally{db.close()}}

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
  if(m?.format!==FORMAT||m.wersja!==1||!m.dziennik||BAZY.some(n=>!m.bazy?.[n]))return nie('nieznany manifest')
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
  let l
  try{l=odczyt(join(katalog,'genesis.sqlite'),db=>dziennik(db).sprawdzLancuch())}catch{return nie('dziennik Genesis w budowie, której nie umiemy sprawdzić')}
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
    // zrodlo: skąd pochodzi kopia. Dopóki te bazy istnieją, same mówią, kto usunął konto po wykonaniu kopii.
    zapiszManifest(tmp,opisz(tmp,{czas,commit,powod,zrodlo:resolve(pliki.genesis),...(usuniecia?{usuniecia}:{})}),klucz)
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

// Rejestr usunięć obok kopii, poza bazami. Zapis tylko dopisuje i skraca wpisy po terminie. Uszkodzonego rejestru nie zastępuje nowym,
// bo to byłaby cicha utrata usunięć. Dwa procesy (usługa i aktualizacja) nie piszą naraz: inna kolejność wpisów to inny łańcuch.
export const jestRejestr=cel=>existsSync(join(cel,REJESTR))
function zBlokada(cel,fn){
  const p=join(cel,'.rejestr-w-uzyciu')
  for(let i=0;;i++)try{mkdirSync(p,{mode:0o700});break}
  catch(e){
    // Windows przez chwilę po zdjęciu cudzej blokady odpowiada EPERM zamiast EEXIST. To też znaczy „zajęte”. Trwały brak uprawnień kończy się po pięciu sekundach.
    const chwila=()=>Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,10)
    if(WINDOWS&&['EPERM','EACCES'].includes(e.code)&&i<500){chwila();continue}
    if(e.code!=='EEXIST')throw e
    // Blokada po procesie, który padł w trakcie zapisu.
    try{if(Date.now()-statSync(p).mtimeMs>30000){rmdirSync(p);continue}}catch{continue}
    wymagaj(i<500,503,'Rejestr usunięć jest zajęty')
    chwila()
  }
  try{return fn()}finally{rmdirSync(p)}
}
const zapisany=(r,klucz)=>klucz?{...r,podpis:podpisz(klucz,FORMAT_REJESTRU,JSON.stringify(r))}:r
// wlasnie: konto usuwane w tej chwili. Dostaje dzisiejszy dzień, choćby baza zapisała wcześniejszy, bo wpis sprzed początku rejestru
// uchodzi za przeterminowany i jest pomijany. Zegar cofnięty aż tak daleko zatrzymuje zapis, a z nim całe usunięcie: zostaje zaległe.
export function zapiszRejestr(cel,lista,{zegar=Date.now,klucz=null,wlasnie=null}={}){
  mkdirSync(cel,{recursive:true,mode:0o700})
  return zBlokada(cel,()=>{
    const jest=jestRejestr(cel),stary=jest?czytajRejestr(cel,{klucz}):pusty(),teraz=zegar(),od=podstawa(stary).dzien
    wymagaj(od===null||dzien(teraz)>=od,503,'Zegar serwera wskazuje dzień sprzed początku rejestru usunięć')
    const usuniete=lista.map(u=>u.konto===wlasnie?{...u,czas:Math.max(u.czas,teraz)}:u)
    const nowy=skroc(dopisz(stary,usuniete,klucz),dzien(teraz-RETENCJA_REJESTRU*86400000))
    if(!jest||napis(glowa(nowy))!==napis(glowa(stary))||podstawa(nowy).numer!==podstawa(stary).numer)
      zapiszAtomowo(join(cel,REJESTR),JSON.stringify(zapisany({format:FORMAT_REJESTRU,wersja:2,...glowa(nowy),zapisano:teraz,podstawa:podstawa(nowy),usuniecia:nowy},klucz)))
    return glowa(nowy)
  })
}
// Brak pliku to brak wiedzy, a nie brak usunięć.
export function czytajRejestr(cel,{klucz=null}={}){
  const p=join(cel,REJESTR)
  wymagaj(existsSync(p),409,'Brak rejestru usunięć. Bez niego nie wiadomo, kto usunął konto.')
  let r
  try{r=JSON.parse(readFileSync(p,'utf8'))}catch{r=null}
  const rejestr=r?.format===FORMAT_REJESTRU&&r.wersja===2&&Array.isArray(r.usuniecia)&&r.podstawa?rejestrZ(r.usuniecia,r.podstawa):null
  wymagaj(poprawnyRejestr(rejestr)&&poprawnaGlowa(r)&&napis(glowa(rejestr))===napis(r),409,'Rejestr usunięć jest uszkodzony')
  const {podpis,...tresc}=r
  wymagaj(!klucz||zgodnyPodpis(klucz,FORMAT_REJESTRU,JSON.stringify(tresc),podpis),409,'Rejestr usunięć nie ma podpisu tego serwera')
  return rejestr
}
// Rejestr przeniesiony bez zmian, razem z podpisem: pobrany z drugiej lokalizacji albo dla próby nowego wydania na kopii danych.
export function przeniesRejestr(skad,dokad,{klucz=null}={}){
  czytajRejestr(skad,{klucz})
  mkdirSync(dokad,{recursive:true,mode:0o700})
  zBlokada(dokad,()=>zapiszAtomowo(join(dokad,REJESTR),readFileSync(join(skad,REJESTR))))
}
// Kiedy rejestr ostatnio się zmienił. Nadzór liczy od tej chwili czas na potwierdzenie świadka.
export const zapisanoRejestr=cel=>JSON.parse(readFileSync(join(cel,REJESTR),'utf8')).zapisano
// Usunięcia zapisane w samej bazie Genesis, także w wersji, której ten kod nie umie otworzyć: konta i cofnięte zgody na dane o zdrowiu.
export const usunieciaZBazy=plik=>odczyt(plik,db=>[
  ...(jestTabela(db,'g_usuniecia')?db.prepare('SELECT konto,czas FROM g_usuniecia ORDER BY czas,konto').all().map(u=>({...u})):[]),
  ...(jestTabela(db,'g_zdrowie_cofniecia')?db.prepare('SELECT konto,kategoria,nr,czas FROM g_zdrowie_cofniecia ORDER BY czas,konto,kategoria,nr').all().map(c=>({konto:wpisCofniecia(c),czas:c.czas})):[]),
  ...(jestTabela(db,'g_zgody')&&jestTabela(db,'g_usuniecia')?db.prepare(COFNIETE_ZGODY).all().map(c=>({konto:wpisZgody(c),czas:c.czas})):[])])
const jestTabela=(db,t)=>!!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t)

// Konta z tej bazy, które rejestr każe usunąć, a baza jeszcze o tym nie wie albo nie dokończyła czyszczenia.
function duchy(plik,usuniete){
  return odczyt(plik,db=>{
    const gotowe=new Set(jestTabela(db,'g_usuniecia')?db.prepare('SELECT konto FROM g_usuniecia WHERE wyczyszczone IS NOT NULL').all().map(x=>x.konto):[])
    return (jestTabela(db,'g_konta')?db.prepare('SELECT id FROM g_konta ORDER BY id').all():[]).map(x=>x.id).filter(id=>usuniete(id)&&!gotowe.has(id))
  })
}
// Cofnięte zgody na dane o zdrowiu, których ta baza nie zna albo po których nie skończyła sprzątać. Baza pamięta, ile razy osoba cofnęła
// daną zgodę, a rejestr może mieć następny numer.
//   kopia    zachowana kopia: usuwamy z niej same dane, a jej dziennik zostaje nietknięty. Kopia, która takich danych nie ma, zostaje cała.
//   naStart  na tych bazach za chwilę stanie serwer, więc cofnięcie musi trafić do dziennika, także w bazie sprzed zgód.
// Bez jednego i drugiego: baza odtworzona. Cofnięcie zapisujemy, o ile ma gdzie. Bazy sprzed zgód nie podnosimy, bo może czekać na dawne wydanie.
function cofnieteZgody(pliki,usuniete,{kopia=false,naStart=false}={}){
  const lista=odczyt(pliki.genesis,db=>{
    if(!jestTabela(db,'g_konta'))return []
    const zna=jestTabela(db,'g_zdrowie_cofniecia'),bylo=zna&&db.prepare('SELECT count(*) n,count(wyczyszczone) gotowe FROM g_zdrowie_cofniecia WHERE konto=? AND kategoria=?')
    const konta=db.prepare('SELECT id FROM g_konta'+(jestTabela(db,'g_usuniecia')?' WHERE id NOT IN (SELECT konto FROM g_usuniecia)':'')+' ORDER BY id').all().map(x=>x.id).filter(id=>!usuniete(id))
    return konta.flatMap(konto=>ZDROWIE.flatMap(kategoria=>{
      const {n,gotowe}=zna?bylo.get(konto,kategoria):{n:0,gotowe:0}
      return gotowe<n||usuniete(wpisCofniecia({konto,kategoria,nr:n+1}))?[{konto,kategoria,zapisz:naStart||zna&&!kopia}]:[]
    }))
  })
  return lista.filter(c=>c.zapisz||sladyZdrowia(pliki,c.konto,c.kategoria).length)
}
// Zgody dla trenera, które ta baza uważa za obowiązujące, a rejestr mówi, że osoba je cofnęła (KOP-01). Zachowanych kopii nie przerabiamy: zgoda to nie są
// dane o zdrowiu, a cofnięcie i tak zadziała, zanim ktokolwiek otworzy odtworzoną bazę.
const zgodyDoCofniecia=(pliki,usuniete,{kopia=false}={})=>kopia?[]:odczyt(pliki.genesis,db=>jestTabela(db,'g_zgody')?db.prepare(OBOWIAZUJACE_ZGODY).all().filter(z=>usuniete(wpisZgody(z))).map(z=>({...z})):[])
const zRejestru=(r,klucz)=>{const znane=new Set(r.map(u=>u.odcisk));return id=>znane.has(odcisk(id,klucz))}
const budowa=db=>({wersja:db.prepare('PRAGMA user_version').get().user_version,obiekty:db.prepare("SELECT type,name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type,name").all().map(o=>({...o}))})
// Kopia ma zostać kopią swojego wydania. Nowszy kod przy otwarciu podnosi bazę Genesis, a starszy już by jej nie otworzył, więc
// powrót do niego by się nie udał. Cofamy tylko to, co doszło przy podniesieniu: puste tabele i indeksy. Gdyby zmieniło się coś
// jeszcze, baza zostaje podniesiona, a powrót zatrzyma próba na kopii. Dlatego nowe wersje Genesis tylko dodają tabele.
function oddajBudowe(plik,przed){
  const db=new DatabaseSync(plik),taka=()=>JSON.stringify(budowa(db))===JSON.stringify(przed)
  try{
    if(taka())return
    const byly=new Set(przed.obiekty.map(o=>o.name)),nowe=budowa(db).obiekty.filter(o=>!byly.has(o.name)).map(o=>({tabela:o.type==='table',co:o.type+' "'+o.name.replaceAll('"','""')+'"'}))
    db.exec('PRAGMA secure_delete=ON; BEGIN IMMEDIATE')
    if(nowe.every(o=>!o.tabela||!db.prepare('SELECT 1 FROM '+o.co.slice(6)+' LIMIT 1').get()))
      for(const o of nowe.sort((a,b)=>a.tabela-b.tabela))db.exec('DROP '+o.co)
    db.exec('PRAGMA user_version='+przed.wersja)
    db.exec(taka()?'COMMIT':'ROLLBACK')
  }finally{db.close()}
}
// Numer bazy, ten sam, pod którym zna ją świadek. null: to jeszcze nie jest baza Genesis.
const numerBazy=plik=>existsSync(plik)?odczyt(plik,db=>jestTabela(db,'g_zdarzenia')?db.prepare('SELECT skrot FROM g_zdarzenia WHERE nr=1').get()?.skrot.slice(0,32)??null:null):null
// Późniejsze decyzje osób wracają do starszej bazy, zanim rejestr usunięć dopisze do niej cokolwiek nowego. Odwrotna kolejność rozdzieliłaby dzienniki.
function odSwiadka(pliki,swiadek,zegar){
  const id=swiadek&&numerBazy(pliki.genesis)
  if(!id||!jestSwiadek(swiadek,id))return 0
  const przed=odczyt(pliki.genesis,budowa),g=genesis(pliki.genesis,{zegar,swiadek}),ile=g.swiadek.przywrocone
  g.zamknij()
  oddajBudowe(pliki.genesis,przed)
  return ile
}
// Ponawia usunięcia na bazach, które ich nie znają (kopia sprzed usunięcia), i kończy czyszczenie przerwane w chwili kopii.
function usunPonownie(pliki,usuniete,zegar,o={}){
  const konta=duchy(pliki.genesis,usuniete),cofniete=cofnieteZgody(pliki,usuniete,o),przed=odczyt(pliki.genesis,budowa),g=genesis(pliki.genesis,{zegar})
  let ile=0
  try{
    for(const konto of konta)if(g.kontekst(konto).stan!=='usuniete')g.usunKonto(SYSTEM,{konto,powod:'odtworzenie-kopii'})
    for(const konto of g.doWyczyszczenia(SYSTEM,{mapa:WERSJA_MAPY})){
      // Ta sama chwila co przy pierwszym usunięciu: konto jest już zamknięte, dane jeszcze są. Kto musi coś z nich zachować bez osoby
      // (wkład do trwającej akcji), robi to tutaj, na plikach tej kopii. Błąd zatrzymuje ponowienie, zanim cokolwiek zniknie.
      o.przedUsunieciem?.(konto,{pliki})
      wyczyscPliki(pliki,konto)
      g.odnotujWyczyszczenie(SYSTEM,{konto,mapa:WERSJA_MAPY})
      ile++
    }
    for(const konto of konta){
      const slady=pozostalosci(pliki,konto)
      wymagaj(!slady.length,500,'Po ponowieniu usunięć numer konta nadal występuje: '+slady.join(', '))
    }
    for(const {konto,kategoria,zapisz} of cofniete){
      if(zapisz)while(usuniete(wpisCofniecia({konto,kategoria,nr:g.cofnieciaZdrowia(konto,kategoria)+1})))g.cofnijZdrowie(SYSTEM,{konto,kategoria,powod:'odtworzenie-kopii'})
      else{wyczyscZdrowie(pliki,konto,kategoria);ile++}
    }
    if(!o.kopia)for(const c of g.zdrowieDoWyczyszczenia(SYSTEM,{mapa:WERSJA_MAPY})){
      wyczyscZdrowie(pliki,c.konto,c.kategoria)
      g.odnotujWyczyszczenieZdrowia(SYSTEM,{...c,mapa:WERSJA_MAPY})
      ile++
    }
    // Dopiero teraz: usunięcie konta kończy jego współpracę, a z nią zgody.
    for(const z of zgodyDoCofniecia(pliki,usuniete,o)){g.cofnijZgodePoKopii(SYSTEM,z);ile++}
    const stan=g.sprawdz()
    wymagaj(stan.ok,500,'Po ponowieniu usunięć dziennik Genesis jest niespójny')
  }finally{g.zamknij()}
  oddajBudowe(pliki.genesis,przed)
  if(ile){
    const db=new DatabaseSync(pliki.genesis)
    try{db.exec('PRAGMA secure_delete=ON; VACUUM')}finally{db.close()}
  }
  for(const p of Object.values(pliki))naDysk(p)
  return ile
}

const KOPIA={kopia:true}
const zaleglosci=(pliki,usuniete,o)=>duchy(pliki.genesis,usuniete).length>0||cofnieteZgody(pliki,usuniete,o).length>0||zgodyDoCofniecia(pliki,usuniete,o).length>0

// Usunięte konta i dane bez zgody znikają z zachowanych kopii. Każda kopia jest przebudowywana obok i podmieniana gotowa.
// Kopia, której nie da się sprawdzić, nie jest po cichu pomijana. konta: numery z bazy, rejestr: odczytany czytajRejestr().
export function oczyscKopie({cel,konta=[],rejestr=pusty(),zegar=Date.now,klucz=null,przedUsunieciem=null}){
  const wynik={oczyszczone:0,bez:0,bledy:[]},lista=new Set(konta),znane=zRejestru(rejestr,klucz),usuniete=id=>lista.has(id)||znane(id)
  for(const k of spisKopii(cel)){
    const stara=sprawdzKopie(k.katalog,{klucz})
    if(!stara.ok){wynik.bledy.push(k.nazwa+': '+stara.powod);continue}
    if(!zaleglosci(plikiW(k.katalog),usuniete,KOPIA)){wynik.bez++;continue}
    const tmp=roboczy(cel)
    try{
      for(const n of BAZY)copyFileSync(join(k.katalog,n+'.sqlite'),join(tmp,n+'.sqlite'))
      usunPonownie(plikiW(tmp),usuniete,zegar,{...KOPIA,przedUsunieciem})
      const {czas,commit,powod,zrodlo,usuniecia}=stara.manifest
      zapiszManifest(tmp,opisz(tmp,{czas,commit,powod,zrodlo,...(usuniecia?{usuniecia}:{}),oczyszczono:zegar()}),klucz)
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
    // Po nagłym wyłączeniu obok bazy leży niedokończony zapis. Zwykłe otwarcie go cofa.
    for(const p of Object.values(plikiW(katalog)))if(existsSync(p+'-journal')){
      const db=new DatabaseSync(p)
      try{db.prepare('SELECT count(*) FROM sqlite_master').get()}finally{db.close()}
    }
    if(zaleglosci(plikiW(katalog),usuniete,KOPIA)){
      usunPonownie(plikiW(katalog),usuniete,zegar,{...KOPIA,przedUsunieciem})
      wynik.oczyszczone++
    }
  }catch(e){wynik.bledy.push(basename(katalog)+': '+e.message)}
  return wynik
}
// Czy w zachowanych kopiach jest ktoś, kto usunął konto. Czyszczenie mogło się nie dokończyć przed zatrzymaniem serwera.
export function trzebaOczyscic({cel,rejestr,klucz=null}){
  const usuniete=zRejestru(rejestr,klucz)
  return [...spisKopii(cel).map(k=>k.katalog),...odlozone(cel)].some(k=>{try{return zaleglosci(plikiW(k),usuniete,KOPIA)}catch{return true}})
}
const odlozone=cel=>existsSync(cel)?readdirSync(cel).filter(n=>n.startsWith('odlozone-')).sort().map(n=>join(cel,n)):[]

// Odtworzenie do pustego katalogu.
//   rejestr      z czytajRejestr() albo lista z bazy. Nie wierzymy mu na słowo: dołączamy rejestr leżący obok kopii i usunięcia z baz,
//                z których kopia powstała, jeżeli jeszcze istnieją. Pominięty albo nieaktualny argument nikogo więc nie wskrzesi.
//   dowod        głowa rejestru od niezależnego świadka. Rejestr musi zawierać wszystko, co świadek widział.
//   swiadek      katalog świadka decyzji tego serwera. Bez niego kopia nie zna zgód i współprac z czasu po jej wykonaniu, poza cofniętymi zgodami z rejestru.
//   kwarantanna  true: brak dowodu nie jest odmową, ale bazy trafiają do podkatalogu, którego żaden serwer nie otwiera.
// Dowodem aktualności jest świadek albo pierwotne bazy, które poszły dalej niż kopia. Bez jednego i drugiego: odmowa, zanim cokolwiek
// zostanie wgrane.
export function odtworz({kopia,cel,rejestr,dowod=null,kwarantanna=false,zegar=Date.now,klucz=null,przedUsunieciem=null,swiadek=null}){
  const w=sprawdzKopie(kopia,{klucz})
  wymagaj(w.ok,409,'Nie odtwarzam: '+w.powod)
  const {aktualny,pierwotne}=znajdzRejestr({kopia,rejestr,klucz,manifest:w.manifest})
  const od=podstawa(aktualny).dzien
  wymagaj(od===null||dzien(w.manifest.czas)>=od,409,'Kopia jest starsza niż rejestr usunięć sięga. Nie wiadomo, kto usunął konto przed '+od+'.')
  wymagaj(!w.manifest.usuniecia||obejmuje(aktualny,w.manifest.usuniecia),409,'Rejestr usunięć jest starszy niż kopia albo pochodzi z innego serwera')
  if(dowod)sprawdzDowod(aktualny,dowod)
  const pewny=!!dowod||pierwotne
  wymagaj(pewny||kwarantanna===true,409,'Nie odtwarzam: nie da się potwierdzić, że rejestr usunięć jest aktualny. Podaj świadka.')
  mkdirSync(cel,{recursive:true,mode:0o700})
  const pliki=plikiW(cel),obok=join(cel,KWARANTANNA),zajete=()=>blad(409,'W katalogu docelowym są już bazy. Niczego nie nadpisuję.')
  // Podkatalog jest zarazem zamkiem: drugie odtwarzanie w to samo miejsce odpada, zanim czegokolwiek dotknie.
  try{mkdirSync(obok,{mode:0o700})}catch(e){throw e.code==='EEXIST'?zajete():e}
  if(Object.values(pliki).some(p=>existsSync(p)||existsSync(p+'-journal'))){
    rmdirSync(obok)
    throw zajete()
  }
  try{
    // Praca zawsze zaczyna się w kwarantannie. Pod właściwe nazwy trafiają dopiero bazy, w których ponowiono i sprawdzono usunięcia.
    opiszKwarantanne(cel,{od:zegar(),powod:pewny?'odtwarzanie w toku':'nie da się potwierdzić, że rejestr usunięć jest aktualny',kopia:basename(kopia),rejestr:napis(glowa(aktualny)),czasKopii:w.manifest.czas,...(pierwotne?{pierwotne:dirname(w.manifest.zrodlo)}:{})})
    for(const n of BAZY)copyFileSync(join(kopia,n+'.sqlite'),plikiW(obok)[n])
    odSwiadka(plikiW(obok),swiadek,zegar)
    const ponowione=usunPonownie(plikiW(obok),zRejestru(aktualny,klucz),zegar,{przedUsunieciem})
    if(pewny)przenies(cel,swiadek)
    return {czas:w.manifest.czas,commit:w.manifest.commit,ponowioneUsuniecia:ponowione,kwarantanna:!pewny}
  }catch(e){
    rmSync(obok,{recursive:true,force:true})
    for(const p of Object.values(pliki))rmSync(p,{force:true})
    throw e
  }
}
// Najpełniejsza wiedza o usunięciach, jaką da się zebrać, i informacja, czy pochodzi z pierwotnych baz.
function znajdzRejestr({kopia,rejestr,klucz,manifest}){
  let podany=null
  if(rejestr!==undefined&&rejestr!==null){
    const surowy=Array.isArray(rejestr)&&rejestr.length>0&&rejestr.every(u=>typeof u?.konto==='string'&&Number.isSafeInteger(u.czas))
    wymagaj(surowy||poprawnyRejestr(rejestr),409,'Nieczytelny rejestr usunięć')
    podany=surowy?dopisz(pusty(),rejestr,klucz):rejestr
  }
  const obok=jestRejestr(dirname(kopia))?czytajRejestr(dirname(kopia),{klucz}):null,pierwotne=usunieciaPoKopii(manifest)
  wymagaj(podany||obok||pierwotne,409,'Nie odtwarzam bez rejestru usunięć. Usunięte konta wróciłyby do życia.')
  const wspolny=podany&&obok?nowszy(podany,obok):podany??obok??pusty()
  wymagaj(wspolny,409,'Dwa rejestry usunięć się wykluczają. Pochodzą z różnych serwerów albo ktoś jeden z nich zmienił.')
  return {aktualny:pierwotne?dopisz(wspolny,pierwotne,klucz):wspolny,pierwotne:!!pierwotne}
}
// Bazy, z których zrobiono kopię, jeżeli nadal istnieją i są jej dalszym ciągiem: dziennik zawiera ostatni wpis z kopii i coś po nim.
// Dziennik równy kopii niczego nie dowodzi. To może być ta sama stara kopia, wgrana ręcznie w miejsce pierwotnych baz.
function usunieciaPoKopii({zrodlo,dziennik:d}){
  if(typeof zrodlo!=='string'||!existsSync(zrodlo))return null
  try{
    const ciag=odczyt(zrodlo,db=>db.prepare('SELECT skrot FROM g_zdarzenia WHERE nr=?').get(d.nr)?.skrot===d.skrot&&db.prepare('SELECT max(nr) n FROM g_zdarzenia').get().n>d.nr)
    return ciag?usunieciaZBazy(zrodlo):null
  }catch{return null}
}
function sprawdzDowod(rejestr,dowod){
  wymagaj(poprawnaGlowa(dowod),409,'Nieczytelny świadek')
  const mam=glowa(rejestr).numer
  wymagaj(dowod.numer<=mam,409,`Rejestr kończy się na wpisie ${mam}, a świadek widział ${dowod.numer}. Brakuje usunięć. Poszukaj nowszego rejestru.`)
  wymagaj(obejmuje(rejestr,dowod),409,'Rejestr nie zgadza się ze świadkiem. Pochodzi z innego serwera albo ktoś go zmienił.')
}
export function wKwarantannie(katalog){
  const k=join(katalog,KWARANTANNA)
  if(!existsSync(k))return null
  try{return JSON.parse(readFileSync(join(k,OPIS),'utf8'))}catch{return {powod:'nieczytelny opis kwarantanny'}}
}
const opiszKwarantanne=(katalog,opis)=>zapiszAtomowo(join(katalog,KWARANTANNA,OPIS),JSON.stringify(opis))
// Sprawdzone bazy wychodzą z kwarantanny. Gdy serwer padnie w połowie, etap w opisie pozwala dokończyć przeniesienie.
function przenies(katalog,swiadek=null){
  const k=join(katalog,KWARANTANNA)
  const opis=wKwarantannie(katalog)
  opiszKwarantanne(katalog,{...opis,etap:'przenoszenie'})
  // Alarmów późniejszych niż kopia w niej nie ma. Ochrona, która leży obok pierwotnych baz, przechodzi razem z osobami, a bez niej każdy potwierdza raz (KOP-01).
  // Świadek, który był przy tym cały czas, wie o alarmach wszystko i nie ma o co pytać.
  const id=swiadek&&numerBazy(plikiW(existsSync(plikiW(k).genesis)?k:katalog).genesis)
  if(id&&existsSync(plikiOchrony('',{katalog:swiadek,id}).baza))ochronaDoBazy(plikiW(existsSync(plikiW(k).klub)?k:katalog).klub,{katalog:swiadek,id})
  else ochronaPoKopii(plikiW(katalog).klub,{od:opis?.czasKopii??0,poprzednia:opis?.pierwotne?plikiW(opis.pierwotne).klub:null})
  for(const [n,p] of Object.entries(plikiW(k)))if(existsSync(p))renameSync(p,plikiW(katalog)[n])
  naDysk(katalog)
  rmSync(k,{recursive:true})
  naDysk(katalog)
}
const zdanie=t=>typeof t==='string'&&t.trim().length>=20
const oswiadcz=(kopie,wpis)=>writeFileSync(join(kopie,OSWIADCZENIA),JSON.stringify(wpis)+'\n',{flag:'a',mode:0o600})
// Koniec kwarantanny: świadek potwierdza rejestr albo człowiek bierze decyzję na siebie. Oświadczenie zostaje obok kopii.
export function zwolnij({katalog,kopie,klucz=null,rejestr=czytajRejestr(kopie,{klucz}),dowod=null,oswiadczenie=null,zegar=Date.now,przedUsunieciem=null}){
  const k=wKwarantannie(katalog),swiadek=swiadekPrzyKopiach(kopie)
  wymagaj(k,409,'Te bazy nie są w kwarantannie')
  if(dowod)sprawdzDowod(rejestr,dowod)
  else wymagaj(zdanie(oswiadczenie),409,'Podaj świadka albo oświadczenie: skąd wiadomo, że nikt więcej nie usunął konta')
  odSwiadka(plikiW(join(katalog,KWARANTANNA)),swiadek,zegar)
  const ponowione=usunPonownie(plikiW(join(katalog,KWARANTANNA)),zRejestru(rejestr,klucz),zegar,{przedUsunieciem})
  if(!dowod)oswiadcz(kopie,{czas:zegar(),kwarantanna:k,rejestr:napis(glowa(rejestr)),oswiadczenie:oswiadczenie.trim()})
  przenies(katalog,swiadek)
  return {ponowioneUsuniecia:ponowione,podstawa:dowod?'świadek':'oświadczenie'}
}
// Przed otwarciem baz. Kwarantanna i brak rejestru zatrzymują start. Usunięcia, których bazy nie znają, są ponawiane, zanim ktokolwiek
// wejdzie. Dotyczy też baz wgranych ręcznie, z pominięciem odtworz().
export function przedStartem({katalog,kopie,klucz=null,zegar=Date.now,przedUsunieciem=null}){
  const swiadek=swiadekPrzyKopiach(kopie)
  if(wKwarantannie(katalog)?.etap==='przenoszenie')przenies(katalog,swiadek)
  const k=wKwarantannie(katalog),pliki=plikiW(katalog)
  wymagaj(!k,503,'Bazy są w kwarantannie: '+k?.powod)
  let konta=0
  if(existsSync(pliki.genesis)){
    // Zwykłe otwarcie, nie do odczytu: po nagłym wyłączeniu SQLite musi najpierw cofnąć niedokończony zapis.
    const db=new DatabaseSync(pliki.genesis)
    try{if(jestTabela(db,'g_konta'))konta=db.prepare('SELECT count(*) n FROM g_konta').get().n}finally{db.close()}
  }
  przepiszStary(kopie,{klucz,zegar})
  wymagaj(!konta||jestRejestr(kopie),503,'Bazy zawierają konta, a obok nie ma rejestru usunięć. Nie wiadomo, czy ktoś z nich nie usunął konta.')
  if(!jestRejestr(kopie))zapiszRejestr(kopie,[],{zegar,klucz})
  const usuniete=zRejestru(czytajRejestr(kopie,{klucz}),klucz)
  if(konta)odSwiadka(pliki,swiadek,zegar)
  if(!konta||!zaleglosci(pliki,usuniete,{naStart:true}))return 0
  // Baza nie wie o czymś, co rejestr pamięta, więc ktoś wgrał starszą. Ochrona leżąca obok zostaje, a gdy jej nie ma, alarmy z tego czasu są nieznane.
  if(!existsSync(plikiOchrony(pliki.klub).baza)&&!existsSync(plikiOchrony('',{katalog:swiadek,id:numerBazy(pliki.genesis)}).baza))ochronaPoKopii(pliki.klub,{od:zegar()-30*86400000,zegar})
  return usunPonownie(pliki,usuniete,zegar,{naStart:true,przedUsunieciem})
}
// Rejestr w pierwszej postaci: lista {konto,czas} bez podpisu, sprzed tej poprawki. Przyjmujemy go tylko z własnego katalogu kopii.
function przepiszStary(kopie,{klucz,zegar}){
  const p=join(kopie,REJESTR)
  if(!existsSync(p))return
  let r
  try{r=JSON.parse(readFileSync(p,'utf8'))}catch{return}
  if(!Array.isArray(r)||!r.every(u=>typeof u?.konto==='string'&&Number.isSafeInteger(u.czas)))return
  renameSync(p,join(kopie,'zastapiony-'+zegar()+'-'+REJESTR))
  zapiszRejestr(kopie,r,{zegar,klucz})
}
// Świadek decyzji zaginął albo poszedł inną drogą niż bazy, więc serwer nie wstaje. Człowiek mówi, skąd wie, że to są bieżące bazy, i bierze to na siebie.
// Dawny świadek zostaje pod inną nazwą. Alarmów to nie dotyczy: jeżeli zapas ochrony zginął razem ze świadkiem, każda osoba potwierdza raz, że nic się nie działo.
export function uzgodnij({katalog,kopie,oswiadczenie,zegar=Date.now}){
  const pliki=plikiW(katalog),swiadek=swiadekPrzyKopiach(kopie),id=numerBazy(pliki.genesis)
  wymagaj(id&&!wKwarantannie(katalog),409,'Nie ma tu baz, które można uzgodnić')
  wymagaj(zdanie(oswiadczenie),409,'Podaj oświadczenie: skąd wiadomo, że te bazy są bieżące i nikt później nie cofnął zgody ani nie zmienił trenera')
  const p=plikDecyzji(swiadek,id),odlozony=existsSync(p)?'odlozony-'+zegar()+'-'+basename(p):null
  if(odlozony)renameSync(p,join(swiadek,odlozony))
  const ochrona=existsSync(plikiOchrony('',{katalog:swiadek,id}).baza)?'zachowana':ochronaPoKopii(pliki.klub,{od:zegar()-30*86400000,zegar})
  zapomnijSwiadka(pliki.genesis)
  oswiadcz(kopie,{czas:zegar(),swiadekDecyzji:odlozony??'zaginął',oswiadczenie:oswiadczenie.trim()})
  return {odlozony,ochrona}
}
// Rejestr zaginął albo jest uszkodzony, a serwer ma żywe bazy: odbudowa z baz. Uszkodzony plik zostaje pod inną nazwą.
export function odbudujRejestr({katalog,kopie,klucz=null,dowod=null,oswiadczenie=null,zegar=Date.now}){
  const lista=usunieciaZBazy(plikiW(katalog).genesis),nowy=dopisz(pusty(),lista,klucz)
  if(dowod)sprawdzDowod(nowy,dowod)
  else wymagaj(zdanie(oswiadczenie),409,'Podaj świadka albo oświadczenie: skąd wiadomo, że bazy znają wszystkie usunięcia')
  if(jestRejestr(kopie))renameSync(join(kopie,REJESTR),join(kopie,'zastapiony-'+zegar()+'-'+REJESTR))
  const g=zapiszRejestr(kopie,lista,{zegar,klucz})
  if(!dowod)oswiadcz(kopie,{czas:zegar(),rejestr:napis(g),oswiadczenie:oswiadczenie.trim()})
  return g
}

// Zachowujemy wszystko z ostatnich godzin, potem jedną kopię na dobę. Najnowsza sprawna kopia nie jest usuwana nigdy.
export const PELNE_GODZINY=48
export function posprzataj({cel,zegar=Date.now,godziny=PELNE_GODZINY,dni=14,klucz=null}){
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
    // Czyszczenie kopii w osobnym procesie mogło właśnie zmienić nazwę katalogu.
    const wiek=teraz-(statSync(join(cel,n),{throwIfNoEntry:false})?.mtimeMs??teraz)
    if(/^\.(w-toku|proba)-/.test(n)&&wiek>3600000||n.startsWith('odlozone-')&&wiek>7*86400000)rmSync(join(cel,n),{recursive:true,force:true})
  }
  return usuniete
}
