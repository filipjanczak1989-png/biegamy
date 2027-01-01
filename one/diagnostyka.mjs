// Dziennik błędów serwera: co się zepsuło, w którym miejscu kodu i jak często. Nie wie, komu i przy jakich danych.
// Zapisuje wyłącznie pola z listy WZORY, każde według własnego wzoru. Treść wyjątku, adres, sesja, treść żądania i odpowiedzi nigdy tu nie
// trafiają, bo treść wyjątku potrafi zacytować dane: JSON.parse cytuje czytany tekst, a wyjątek z własną treścią cytuje to, co mu podano.
// Odmowa to nie błąd: wyjątek z kodem 4xx jest zwykłą odpowiedzią serwera. Opis i zasady: hosting/DIAGNOSTYKA.md.
import {execFileSync} from 'node:child_process'
import {createHash,randomBytes} from 'node:crypto'
import {appendFileSync,existsSync,mkdirSync,readFileSync,readdirSync,statSync,unlinkSync,writeFileSync} from 'node:fs'
import {constants} from 'node:os'
import {join} from 'node:path'

const DOBA=86400000,H=3600000
export const DNI=14,WPISOW_NA_GODZINE=20,ROZMIAR_DNIA=1_000_000,FORMAT='biegamy-one-diagnostyka'
const KORZEN=new URL('./',import.meta.url),PLIK=/^bledy-(\d{4}-\d\d-\d\d)\.jsonl$/,PACZKA=/^diagnostyka-(\d{4})(\d\d)(\d\d)\d{4}\.json$/
// Numer do przepisania z ekranu: bez liter podobnych do cyfr i bez samogłosek, żeby nie ułożył się w słowo.
const NIEZNANE='nieznane',ALFABET='BCDFGHJKMNPQRSTVWXZ23456789'

// Znak błędu nadaje system albo Node. Lista jest zamknięta, żeby nie wszedł nią żaden inny napis.
const ZNAKI=new Set([...Object.keys(constants.errno),'ENOTFOUND','EAI_AGAIN']),znakBledu=x=>typeof x==='string'&&(ZNAKI.has(x)||/^(UND_)?ERR_[A-Z0-9_]{1,50}$/.test(x))
// Rodzaje wyjątków, które zna silnik albo Node. Własna nazwa klasy nie wchodzi do dziennika.
const RODZAJE=new Set(['Error','TypeError','RangeError','ReferenceError','SyntaxError','EvalError','URIError','AggregateError','AssertionError','DOMException'])
// Opis to zawsze jedno z tych zdań. Wzór czyta treść wyjątku, ale nic z niej nie przepisuje.
const OPISY=[
  [/^Cannot read propert/,'odczyt pola z pustej wartości'],
  [/^Cannot set propert/,'zapis pola w pustej wartości'],
  [/^Cannot destructure/,'rozpakowanie pustej wartości'],
  [/^Cannot convert undefined or null/,'pusta wartość zamiast obiektu'],
  [/ is not a function/,'wywołanie czegoś, co nie jest funkcją'],
  [/ is not iterable/,'przejście po czymś, co nie jest listą'],
  [/ is not defined$/,'nazwa, której nie ma w kodzie'],
  [/^Invalid time value/,'nieprawidłowa data'],
  [/^Maximum call stack/,'zbyt głębokie wywołania'],
  [/^Assignment to constant/,'zmiana stałej'],
  [/^Niepełne lub sprzeczne dane Heritage$/,'niepełne lub sprzeczne dane Heritage'],
  [/^UNIQUE constraint failed/,'baza: wpis już istnieje'],
  [/^NOT NULL constraint failed/,'baza: brakuje wymaganej wartości'],
  [/^FOREIGN KEY constraint failed/,'baza: brakuje powiązanego wpisu'],
  [/^CHECK constraint failed/,'baza: wartość spoza dozwolonych'],
  [/^database is locked/,'baza zajęta przez inny proces'],
  [/^database disk image is malformed/,'baza uszkodzona'],
  [/^(disk I\/O error|attempt to write a readonly database|unable to open database file)/,'baza: dysk odmawia'],
  [/^database or disk is full/,'baza: brak miejsca na dysku'],
  [/^no such (table|column)/,'baza: brakuje tabeli albo kolumny'],
  [/^cannot (start|commit|rollback)/,'baza: transakcja w złym stanie'],
  [/JSON/,'niepoprawny JSON'],
  [/(aborted|timeout|timed out)/i,'przekroczony czas'],
  [/^fetch failed/,'brak odpowiedzi drugiej strony']
]
const INNY='inny błąd'
// Obszar czyta się z miejsca w kodzie, a nie z żądania. Pierwszy pasujący wygrywa.
const OBSZARY=[
  [/^studio\//,'Studio OS'],
  [/^heritage\/(ulica|miasto|organizator|akcje|panel-ulicy)|^akcje/,'Miasto Dobra'],
  [/^(heritage\/|odznaki|port-heritage)/,'Heritage'],
  [/^convergence\/(intervals|plan-zegarka)/,'Zegarek'],
  [/^(genesis\/|convergence\/)/,'Konta i zgody'],
  [/^(czeslaw|lokalne)/,'Wiesław'],
  [/^(world\/|szlaki|arena)/,'World i Arena'],
  [/^hosting\//,'Serwer i kopie'],
  [/^(rozmowy|push|ustawienia-powiadomien)/,'Rozmowy i powiadomienia'],
  [/^(jadlo|jadlospis|posilki|biblioteka-jedzenia|dziennik-jedzenia)/,'Żywienie'],
  [/^(zespol-trenera|porownywarka|profil-sportowy|forma|analiza|bol|zawody)/,'Panel trenera i analiza'],
  [/^(terminy|plan-zawodnika|warsztat|samodzielny|kalendarz-osoby|tydzien|odcinki|okres)/,'Plan i kalendarz'],
  [/^(dziennik|aktywnosci|rozmowa-treningu|plan-importu|pomiar-biegu|wykonanie|fit|gpx|rejestr|bramka-fit)/,'Dziennik treningów']
]
const RESZTA='One'
export const MODULY_DZIENNIKA=[...new Set([...OBSZARY.map(o=>o[1]),RESZTA])]
// Prace w tle i miejsca poza poleceniami. Nazwa spoza listy nie wejdzie do dziennika.
export const PRACE=['proces','plik strony','powiadomienie zegarka','bieg z telefonu','zegarek w tle','kopia zapasowa','czyszczenie kopii','odświeżenie zmian','pamięć Wiesława','start Wiesława','strona publiczna']

// Znane są tylko polecenia z rejestrów, których kompletności pilnuje bramka izolacji. Nazwa wymyślona przez klienta to „nieznane”.
let polecenia=null
function znane(){
  if(polecenia)return polecenia
  const json=p=>JSON.parse(readFileSync(new URL(p,KORZEN),'utf8'))
  try{
    const r=json('convergence/izolacja-rejestr.json'),s=json('convergence/uprawnienia-studio.json')
    polecenia=new Set([...Object.keys(r.zeZnacznikiem),...Object.keys(r.bezZnacznika)].map(n=>n.replace(/^one:/,'')).concat(Object.keys(s.role).map(n=>'studioOs:'+n),'studioOs','urzadzenie','heritage','genesis','wejscie','zegarek','dawne'))
  }catch{polecenia=new Set()}
  return polecenia
}
export function operacjaZadania(typ,podtyp){
  if(typeof typ!=='string')return NIEZNANE
  const pelna=typeof podtyp==='string'?typ+':'+podtyp:null
  return pelna&&znane().has(pelna)?pelna:znane().has(typ)?typ:NIEZNANE
}

const RAMKA=/^[a-z0-9_\-./]{1,90}\.m?js:\d{1,6}( [A-Za-z_$][\w$.]{0,80})?$/i
const WZORY={
  v:x=>x===1,
  co:x=>x==='blad'||x==='seria',
  czas:x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(x)&&Number.isFinite(Date.parse(x)),
  numer:x=>typeof x==='string'&&/^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(x),
  blad:x=>typeof x==='string'&&/^B-[0-9a-f]{8}$/.test(x),
  wydanie:x=>typeof x==='string'&&/^([0-9a-f]{8}|laboratorium|nieznane)$/.test(x),
  modul:x=>MODULY_DZIENNIKA.includes(x),
  operacja:x=>x===NIEZNANE||PRACE.includes(x)||znane().has(x),
  kod:x=>Number.isInteger(x)&&x>=400&&x<600,
  rodzaj:x=>RODZAJE.has(x)||x==='Inny',
  znak:x=>x===null||znakBledu(x),
  opis:x=>x===INNY||OPISY.some(o=>o[1]===x),
  slad:x=>Array.isArray(x)&&x.length<=5&&x.every(r=>typeof r==='string'&&RAMKA.test(r)),
  ile:x=>Number.isSafeInteger(x)&&x>0
}
const POLA={blad:['v','co','czas','numer','blad','wydanie','modul','operacja','kod','rodzaj','znak','opis','slad'],seria:['v','co','czas','blad','wydanie','ile']}
// Sito działa przy zapisie, przy odczycie i przy paczce. Wpis, który choć jednym polem odbiega od wzoru, nie przechodzi w całości.
export function sito(w){
  const pola=POLA[w?.co]
  if(!pola||!pola.every(p=>WZORY[p](w[p])))return null
  return Object.fromEntries(pola.map(p=>[p,Array.isArray(w[p])?[...w[p]]:w[p]]))
}

const tekst=x=>{try{return typeof x==='string'?x:''}catch{return ''}}
const pole=(e,n)=>{try{return e?.[n]}catch{return undefined}}
// Miejsca w naszym kodzie, od najgłębszego. Treść wyjątku może udawać ślad, więc odcinamy ją, zanim cokolwiek przeczytamy. Gdy nie da się jej
// odnaleźć, zostają same pliki i numery linii.
export function sladBledu(e){
  const caly=tekst(pole(e,'stack')),tresc=tekst(pole(e,'message')),i=tresc?caly.indexOf(tresc):-1
  const pewny=!tresc||i>=0,reszta=i>=0?caly.slice(i+tresc.length):caly,ramki=[]
  for(const linia of reszta.split('\n')){
    const m=/^\s+at (?:(.+?) \()?(file:\/\/\/[^)\s]+):(\d{1,6}):\d+\)?$/.exec(linia)
    if(!m||!m[2].startsWith(KORZEN.href))continue
    const plik=m[2].slice(KORZEN.href.length).split('?')[0]
    if(!RAMKA.test(plik+':1')||plik.includes('..')||!existsSync(new URL(plik,KORZEN)))continue
    const nazwa=(m[1]??'').replace(/^(async |new |get |set |Object\.|Function\.)+/,'').replace(/ \[as .+$/,'')
    const ramka=plik+':'+m[3]+(pewny&&/^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)?$/.test(nazwa)?' '+nazwa:'')
    if(RAMKA.test(ramka)&&ramki.push(ramka)===5)break
  }
  return ramki
}
// Pomocnik, który tylko rzuca odmowę, stoi w każdym śladzie. Obszar i rodzaj błędu wskazuje dopiero ten, kto go zawołał.
const POMOCNIK=/ (wymagaj|warunek|blad|odmow|sprawdz)$/
// odmowa: kod 5xx, który jest zamierzoną odpowiedzią, na przykład funkcja wyłączona na tym serwerze.
export const nieoczekiwany=e=>{const k=pole(e,'kod');return !(Number.isInteger(k)&&k>=400&&k<500)&&pole(e,'odmowa')!==true}
// Kod odpowiedzi. Kontrola danych Heritage rzuca wyjątek bez kodu także na złe żądanie, więc zostaje przy 400, ale do dziennika trafia.
export const kodOdpowiedzi=e=>{
  const k=pole(e,'kod')
  return Number.isInteger(k)&&k>=400&&k<600?k:pole(e,'name')==='RangeError'&&/^Niepełne lub sprzeczne dane Heritage$/.test(tekst(pole(e,'message')))?400:500
}
export function rozpoznaj(e){
  const tresc=tekst(pole(e,'message')),nazwa=tekst(pole(e,'name')),znak=tekst(pole(e,'code')),slad=sladBledu(e)
  const w={rodzaj:RODZAJE.has(nazwa)?nazwa:'Inny',znak:znakBledu(znak)?znak:null,opis:OPISY.find(o=>o[0].test(tresc))?.[1]??INNY,slad}
  const miejsce=slad.find(r=>!POMOCNIK.test(r))??slad[0]??''
  return {...w,modul:OBSZARY.find(o=>o[0].test(miejsce))?.[1]??RESZTA,blad:'B-'+createHash('sha256').update(JSON.stringify([w.rodzaj,w.znak,w.opis,miejsce])).digest('hex').slice(0,8)}
}

const dzien=ms=>new Date(ms).toISOString().slice(0,10),godzina=ms=>Math.floor(ms/H)
const DYSK={appendFileSync,mkdirSync,readFileSync,readdirSync,statSync,unlinkSync,writeFileSync}
// Laboratorium działa z kopii repozytorium, więc numer wydania zna Git. Serwer podaje go sam.
export function wydanieLaboratorium(){
  try{return execFileSync('git',['rev-parse','HEAD'],{cwd:KORZEN,encoding:'utf8',stdio:['ignore','pipe','ignore'],windowsHide:true}).trim()}catch{return 'laboratorium'}
}
// katalog: miejsce na pliki dziennika, poza bazami i poza kopiami zapasowymi. wydanie: numer commita.
// pisz: krótka linia do dziennika usługi. dysk: podmiana dla prób awarii.
export function diagnostyka({katalog,wydanie='nieznany',zegar=Date.now,pisz=()=>{},dysk=DYSK,dni=DNI}){
  const wersja=/^[0-9a-f]{8,40}$/.test(wydanie)?wydanie.slice(0,8):wydanie==='laboratorium'?wydanie:NIEZNANE,od=zegar()
  const rodzaje=new Map(),kolejka=[]
  let awaria=null,zgubione=0,ostrzezono=-Infinity,sprzatano=null,odNowej=true
  // Jedna próba zapisu wszystkiego, co czeka. Gdy dysk odmawia, wpisy czekają w pamięci, a serwer pracuje dalej.
  function oproznij(){
    while(kolejka.length){
      const w=kolejka[0],plik=join(katalog,'bledy-'+w.czas.slice(0,10)+'.jsonl')
      let zajete=0
      try{zajete=dysk.statSync(plik).size}catch{}
      // Po starcie i po awarii w pliku może stać urwany wiersz. Nowy wpis zaczyna się wtedy od nowej linii.
      const linia=(odNowej?'\n':'')+JSON.stringify(w)+'\n'
      // Pełny plik dnia przyjmuje już tylko serie, czyli same liczby.
      if(zajete+linia.length<=ROZMIAR_DNIA*(w.co==='seria'?1.1:1))dysk.appendFileSync(plik,linia,{mode:0o600})
      else zgubione++
      kolejka.shift()
      odNowej=false
    }
  }
  function zapisz(w=null){
    if(w)kolejka.push(w)
    while(kolejka.length>200){kolejka.shift();zgubione++}
    try{
      dysk.mkdirSync(katalog,{recursive:true,mode:0o700})
      dysk.appendFileSync(join(katalog,'bledy-'+dzien(zegar())+'.jsonl'),'',{mode:0o600})
      oproznij()
      awaria=null
    }catch(e){
      odNowej=true
      const znak=tekst(pole(e,'code'))
      awaria={powod:znakBledu(znak)?znak:'odmowa'}
      if(zegar()-ostrzezono>=H){
        ostrzezono=zegar()
        try{pisz('dziennik-bledow-nie-zapisuje',{powod:awaria.powod})}catch{}
      }
    }
  }
  function sprzatnij(){
    const dzis=dzien(zegar())
    if(sprzatano===dzis)return
    try{
      for(const n of dysk.readdirSync(katalog)){
        const d=PLIK.exec(n)?.[1]??PACZKA.exec(n)?.slice(1).join('-')
        if(d&&Date.parse(d)<Date.parse(dzis)-(dni-1)*DOBA)dysk.unlinkSync(join(katalog,n))
      }
      sprzatano=dzis
    }catch(e){if(pole(e,'code')==='ENOENT')sprzatano=dzis}
    // Proces żyje tygodniami, więc pamięć trzyma ten sam okres co pliki.
    const granica=dzien(Date.parse(dzis)-(dni-1)*DOBA)
    for(const [blad,r] of rodzaje){
      for(const d of Object.keys(r.dni))if(d<granica){r.ile-=r.dni[d];delete r.dni[d]}
      if(!Object.keys(r.dni).length)rodzaje.delete(blad)
    }
  }
  function dolicz(w,ile=1){
    const ms=Date.parse(w.czas),r=rodzaje.get(w.blad)??{pierwszy:ms,ostatni:ms,ile:0,dni:{},godzina:null,wpisow:0,pominiete:0,awarie:0}
    r.pierwszy=Math.min(r.pierwszy,ms)
    r.ostatni=Math.max(r.ostatni,ms)
    r.ile+=ile
    r.dni[w.czas.slice(0,10)]=(r.dni[w.czas.slice(0,10)]??0)+ile
    rodzaje.set(w.blad,r)
    return r
  }
  // Powtórki ponad limit idą do pliku jako jedna liczba na godzinę, więc częstotliwość jest pełna, a plik krótki.
  function serie(wszystkie=false){
    for(const [blad,r] of rodzaje)if(r.pominiete&&(wszystkie||r.godzina!==godzina(zegar()))){
      zapisz(sito({v:1,co:'seria',czas:new Date(Math.min(zegar(),(r.godzina+1)*H-1000)).toISOString().slice(0,19)+'Z',blad,wydanie:wersja,ile:r.pominiete}))
      r.pominiete=0
    }
  }
  function wczytaj(){
    const lista=[]
    let nazwy=[]
    try{nazwy=dysk.readdirSync(katalog).filter(n=>PLIK.test(n)).sort()}catch{return lista}
    const najstarszy=Date.parse(dzien(zegar()))-(dni-1)*DOBA
    for(const n of nazwy)if(Date.parse(PLIK.exec(n)[1])>=najstarszy){
      let tresc=''
      try{tresc=dysk.readFileSync(join(katalog,n),'utf8')}catch{continue}
      for(const l of tresc.split('\n')){
        let w=null
        try{w=l&&sito(JSON.parse(l))}catch{}
        if(w)lista.push(w)
      }
    }
    return lista
  }
  sprzatnij()
  for(const w of wczytaj())dolicz(w,w.ile??1)
  // Dziennik, który nie zapisuje, ma być widać od startu, a nie dopiero przy pierwszym błędzie.
  zapisz()
  // Złe dane z formularza (400) są w dzienniku, ale nie robią alarmu.
  const wGodzinie=()=>{const teraz=godzina(zegar());return [...rodzaje.values()].reduce((a,r)=>a+(r.godzina===teraz?r.awarie:0),0)}
  // Zwraca numer, który człowiek może podać w zgłoszeniu. Sam nigdy nie rzuca wyjątku: awaria dziennika nie może zepsuć odpowiedzi.
  function zglos(e,miejsce){
    try{
      if(!nieoczekiwany(e))return null
      const {typ,podtyp,praca,kod=500}=miejsce??{}
      sprzatnij()
      serie()
      const teraz=zegar(),numer=[...randomBytes(8)].map(b=>ALFABET[b%ALFABET.length]).join('').replace(/^(.{4})/,'$1-')
      const w=sito({v:1,co:'blad',czas:new Date(teraz).toISOString().slice(0,19)+'Z',numer,wydanie:wersja,operacja:PRACE.includes(praca)?praca:operacjaZadania(typ,podtyp),kod,...rozpoznaj(e)})
      if(!w){zgubione++;return null}
      const r=dolicz(w)
      if(r.godzina!==godzina(teraz))Object.assign(r,{godzina:godzina(teraz),wpisow:0,awarie:0})
      if(kod>=500)r.awarie++
      // Powtórka ponad limit dostaje numer rodzaju, bo własnego wpisu nie ma.
      if(r.wpisow>=WPISOW_NA_GODZINE){r.pominiete++;return w.blad}
      r.wpisow++
      zapisz(w)
      try{pisz('blad-serwera',{numer:w.numer,blad:w.blad,modul:w.modul,operacja:w.operacja,opis:w.opis})}catch{}
      return w.numer
    }catch{
      zgubione++
      return null
    }
  }
  const stan=()=>{
    const dzis=dzien(zegar())
    return {dziala:!awaria,powod:awaria?.powod??null,czeka:kolejka.length,zgubione,rodzajow:rodzaje.size,godzina:wGodzinie(),dzis:[...rodzaje.values()].reduce((a,r)=>a+(r.dni[dzis]??0),0)}
  }
  // Powtórki z bieżącej godziny i wpisy, które czekały na dysk, idą do pliku. Gospodarz robi to co dziesięć minut i przy zatrzymaniu.
  function zrzut(){
    try{serie(true);zapisz()}catch{zgubione++}
  }
  // Paczka dla kogoś, kto naprawia. Powstaje z plików od nowa przez sito, więc nie wyjdzie w niej nic, czego nie wpuściłby zapis.
  function paczka(dodatek={}){
    zrzut()
    const wpisy=[...wczytaj(),...kolejka],grupy=new Map()
    for(const w of wpisy){
      const g=grupy.get(w.blad)??{blad:w.blad,ile:0,pierwszy:w.czas,ostatni:w.czas,dni:{},wydania:[],operacje:{}}
      const ile=w.ile??1
      g.ile+=ile
      if(w.czas<g.pierwszy)g.pierwszy=w.czas
      if(w.czas>g.ostatni)g.ostatni=w.czas
      g.dni[w.czas.slice(0,10)]=(g.dni[w.czas.slice(0,10)]??0)+ile
      if(!g.wydania.includes(w.wydanie))g.wydania.push(w.wydanie)
      if(w.co==='blad'){
        g.operacje[w.operacja]=(g.operacje[w.operacja]??0)+1
        for(const p of ['modul','rodzaj','znak','opis','slad'])g[p]??=w[p]
      }
      grupy.set(w.blad,g)
    }
    return {format:FORMAT,wersja:1,utworzono:new Date(zegar()).toISOString().slice(0,19)+'Z',wydanie:wersja,od:new Date(od).toISOString().slice(0,19)+'Z',node:process.version,system:process.platform+' '+process.arch,
      dziennik:stan(),dni,...dodatek,bledy:[...grupy.values()].sort((a,b)=>b.ile-a.ile),ostatnie:wpisy.filter(w=>w.co==='blad').slice(-200)}
  }
  function zapiszPaczke(cel,dodatek){
    const plik=join(cel,'diagnostyka-'+new Date(zegar()).toISOString().slice(0,16).replace(/\D/g,'')+'.json')
    dysk.mkdirSync(cel,{recursive:true,mode:0o700})
    dysk.writeFileSync(plik,JSON.stringify(paczka(dodatek),null,1)+'\n',{mode:0o600})
    return plik
  }
  return {zglos,stan,paczka,zapiszPaczke,zrzut}
}
