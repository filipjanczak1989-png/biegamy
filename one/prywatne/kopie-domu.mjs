// Pełna kopia domu: bazy, zgody i ich cofnięcia, świadek, rejestr usunięć, konta z hasłami (skróty) i klucz podpisu. Jeden katalog, który da się położyć na pendrivie.
//   <kopia>/kopia-domu.json      spis plików z sumami. Powstaje na końcu: bez niego kopii nie ma.
//   <kopia>/kopie/kopia-…        spójny obraz pięciu baz (hosting/kopie.mjs)
//   <kopia>/kopie/usuniecia.json, ochrona/   kto co cofnął, kto usunął konto, czyj alarm jest otwarty
//   <kopia>/konta.json, kopie.klucz
// Trasy zachowane w przeglądarce nie wchodzą do kopii i ekran to mówi.
//
// Przywracanie nigdy niczego nie kasuje: dotychczasowe dane przechodzą do „poprzednie”. Gdy nie wiadomo, czy kopia zna wszystkie cofnięte zgody, wracają dane,
// a zgody dla trenera nie. Każdy udziela ich wtedy od nowa.
import {createHash,randomBytes} from 'node:crypto'
import {closeSync,cpSync,existsSync,fsyncSync,mkdirSync,openSync,readFileSync,readdirSync,renameSync,rmSync,statSync,statfsSync,writeFileSync} from 'node:fs'
import {basename,dirname,join,relative,sep} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {SYSTEM,genesis} from '../genesis/genesis.mjs'
import {OBOWIAZUJACE_ZGODY} from '../genesis/zdarzenia.mjs'
import {czytajRejestr,jestRejestr,odtworz,plikiW,przeniesRejestr,spisKopii,sprawdzKopie,swiadekPrzyKopiach,zwolnij,zrobKopie,zapiszRejestr} from '../hosting/kopie.mjs'
import {plikDecyzji} from '../swiadek.mjs'
import {zapasOchrony} from '../ochrona/zapas.mjs'
import {czytajKonta} from './konta.mjs'
import {kluczKopii,plikKlucza} from './klucz.mjs'
import {glowa} from '../hosting/usuniecia.mjs'

const SPIS='kopia-domu.json',FORMAT='biegamy-kopia-domu',NAZWA=/^kopia-domu-\d{4}-\d\d-\d\d-\d{6}-[0-9a-f]{4}$/,ZAMIANA='.zamiana.json'
export const KATALOG_NA_NOSNIKU='BiegaMy kopie'
const blad=(powod,tekst)=>Object.assign(Error(tekst),{powod})
const wymagaj=(ok,powod,tekst)=>{if(!ok)throw blad(powod,tekst)}
const pliki=d=>readdirSync(d,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>relative(d,join(f.parentPath,f.name)).split(sep).join('/')).sort()
const suma=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const naDysk=p=>{const f=openSync(p,'r+');try{fsyncSync(f)}finally{closeSync(f)}}
const rozmiar=d=>existsSync(d)?pliki(d).reduce((n,f)=>n+statSync(join(d,f)).size,0):0
export const wolne=d=>{let k=d;while(!existsSync(k)&&dirname(k)!==k)k=dirname(k);const s=statfsSync(k);return s.bavail*s.bsize}
const MB=1048576
const miejsca=dom=>({dane:join(dom,'dane'),kopie:join(dom,'kopie'),konta:join(dom,'dane','konta.json')})
const znacznikCzasu=ms=>{const d=new Date(ms),z=(x,n=2)=>String(x).padStart(n,'0');return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate())+'-'+z(d.getHours())+z(d.getMinutes())+z(d.getSeconds())}

// obraz: nazwa świeżego obrazu baz zrobionego przez pracujący serwer. Bez niego (serwer stoi) obraz powstaje tutaj.
export function pelnaKopia(dom,cel,{obraz=null,wersja='nieznana',zegar=Date.now}={}){
  const m=miejsca(dom),klucz=Buffer.from(kluczKopii(dom),'hex')
  wymagaj(existsSync(plikiW(m.dane).genesis)&&existsSync(m.konta),'brak-danych','Nie ma jeszcze danych do skopiowania. Najpierw uruchom BiegaMy i załóż konto.')
  const potrzeba=2*rozmiar(m.dane)+20*MB
  wymagaj(wolne(cel)>potrzeba,'miejsce','Za mało miejsca na kopię. Potrzeba około '+Math.ceil(potrzeba/MB)+' MB.')
  wymagaj(obraz||wolne(m.kopie)>potrzeba,'miejsce','Za mało miejsca na dysku komputera, żeby zrobić kopię.')
  if(!obraz){if(!jestRejestr(m.kopie))zapiszRejestr(m.kopie,[],{zegar,klucz});obraz=zrobKopie({pliki:plikiW(m.dane),cel:m.kopie,commit:wersja,powod:'przycisk',zegar,klucz}).nazwa}
  const nazwa='kopia-domu-'+znacznikCzasu(zegar())+'-'+randomBytes(2).toString('hex'),tmp=join(cel,'.w-toku-'+nazwa)
  try{
    mkdirSync(join(tmp,'kopie'),{recursive:true,mode:0o700})
    cpSync(join(m.kopie,obraz),join(tmp,'kopie',obraz),{recursive:true})
    przeniesRejestr(m.kopie,join(tmp,'kopie'),{klucz})
    const sw=swiadekPrzyKopiach(m.kopie)
    if(existsSync(sw))for(const f of readdirSync(sw)){
      const p=join(sw,f),d=join(tmp,'kopie','ochrona',f)
      mkdirSync(dirname(d),{recursive:true})
      // Świadek pracuje razem z serwerem, więc jego bazy kopiujemy tak jak pozostałe: w jednym spójnym obrazie.
      if(f.endsWith('.sqlite')){const db=new DatabaseSync(p);try{db.exec('PRAGMA busy_timeout=5000');db.prepare('VACUUM INTO ?').run(d)}finally{db.close()}}
      else if(!/-(journal|wal|shm)$/.test(f))cpSync(p,d)
    }
    cpSync(m.konta,join(tmp,'konta.json'))
    cpSync(plikKlucza(dom),join(tmp,'kopie.klucz'))
    for(const f of pliki(tmp))naDysk(join(tmp,f))
    const lista=Object.fromEntries(pliki(tmp).map(f=>[f,suma(join(tmp,f))]))
    writeFileSync(join(tmp,SPIS),JSON.stringify({format:FORMAT,wersja:1,czas:zegar(),program:wersja,obraz,osob:czytajKonta(m.konta).konta.length,pliki:lista},null,1),{flag:'wx',flush:true})
    sprawdzKopieDomu(tmp)
    const gotowa=join(cel,nazwa)
    renameSync(tmp,gotowa)
    return {katalog:gotowa,...sprawdzKopieDomu(gotowa)}
  }catch(e){
    try{rmSync(tmp,{recursive:true,force:true})}catch{}
    if(['ENOSPC','EDQUOT'].includes(e.code))throw blad('miejsce','Zabrakło miejsca w trakcie kopiowania. Poprzednie kopie są całe.')
    if(['EIO','ENODEV','ENOENT','EPERM','EACCES','EROFS'].includes(e.code))throw blad('nosnik','Nie udało się zapisać kopii na tym nośniku. Sprawdź, czy jest podłączony i czy nie jest zablokowany przed zapisem.')
    throw e
  }
}
// Każdy bajt jeszcze raz, a potem bazy: podpis, spójność i łańcuch dziennika.
export function sprawdzKopieDomu(katalog){
  let s
  try{s=JSON.parse(readFileSync(join(katalog,SPIS),'utf8'))}catch{throw blad('kopia','W tym katalogu nie ma pełnej kopii BiegaMy.')}
  wymagaj(s.format===FORMAT&&s.wersja===1&&s.pliki&&typeof s.obraz==='string'&&/^kopia-[\w-]+$/.test(s.obraz),'kopia','Tej kopii nie umie przeczytać ta wersja BiegaMy.')
  const jest=pliki(katalog).filter(f=>f!==SPIS)
  wymagaj(JSON.stringify(jest)===JSON.stringify(Object.keys(s.pliki).sort()),'kopia','Kopia jest niekompletna. Brakuje pliku albo jest w niej coś obcego.')
  for(const f of jest)wymagaj(suma(join(katalog,f))===s.pliki[f],'kopia','Kopia jest uszkodzona: jeden z plików zmienił się od dnia zapisu.')
  const klucz=Buffer.from(readFileSync(join(katalog,'kopie.klucz'),'utf8').trim(),'hex'),w=sprawdzKopie(join(katalog,'kopie',s.obraz),{klucz})
  wymagaj(w.ok,'kopia','Kopia jest uszkodzona: '+w.powod+'.')
  czytajRejestr(join(katalog,'kopie'),{klucz})
  const k=czytajKonta(join(katalog,'konta.json'))
  return {czas:s.czas,program:s.program,osob:k.konta.length,obraz:s.obraz,bajty:Object.keys(s.pliki).reduce((n,f)=>n+statSync(join(katalog,f)).size,0)}
}
export function kopieDomu(cel){
  if(!existsSync(cel))return []
  return readdirSync(cel).filter(n=>NAZWA.test(n)&&existsSync(join(cel,n,SPIS))).map(n=>{try{return {nazwa:n,katalog:join(cel,n),czas:JSON.parse(readFileSync(join(cel,n,SPIS),'utf8')).czas}}catch{return null}}).filter(k=>Number.isSafeInteger(k?.czas)).sort((a,b)=>b.czas-a.czas)
}
// Ostatnie kopie na tym nośniku. Nowsza sprawna zastępuje najstarszą, ale trzy zostają zawsze.
export function przerzedz(cel,ile=10){for(const k of kopieDomu(cel).slice(Math.max(3,ile)))rmSync(k.katalog,{recursive:true,force:true})}

const nrDziennika=plik=>{const db=new DatabaseSync(plik,{readOnly:true});try{return {nr:db.prepare('SELECT max(nr) n FROM g_zdarzenia').get().n??0,id:db.prepare('SELECT skrot FROM g_zdarzenia WHERE nr=1').get()?.skrot.slice(0,32)??null}}catch{return {nr:0,id:null}}finally{db.close()}}
// Czy ten komputer pamięta dalszy ciąg tej samej historii: świadek decyzji leży obok i sięga co najmniej tak daleko jak kopia.
function swiadekZna(dom,obraz,klucz){
  const m=miejsca(dom),{id,nr}=nrDziennika(plikiW(obraz).genesis)
  if(!id||!existsSync(plikKlucza(dom))||!Buffer.from(readFileSync(plikKlucza(dom),'utf8').trim(),'hex').equals(klucz)||!jestRejestr(m.kopie))return false
  const p=plikDecyzji(swiadekPrzyKopiach(m.kopie),id)
  if(!existsSync(p))return false
  const db=new DatabaseSync(p,{readOnly:true})
  try{return db.prepare('SELECT max(nr) n FROM decyzje').get().n>=nr}catch{return false}finally{db.close()}
}
// Serwer musi stać. Zwraca, co wróciło i czy uprawnienia trenera zostały wyłączone.
export function przywrocDom(dom,katalog,{zegar=Date.now,punkt=()=>{}}={}){
  dokonczZamiane(dom)
  const s=sprawdzKopieDomu(katalog),m=miejsca(dom),obraz=join(katalog,'kopie',s.obraz),klucz=Buffer.from(readFileSync(join(katalog,'kopie.klucz'),'utf8').trim(),'hex')
  wymagaj(wolne(dom)>2*s.bajty+20*MB,'miejsce','Za mało miejsca na dysku, żeby przywrócić kopię.')
  const pewne=swiadekZna(dom,obraz,klucz),praca=join(dom,'.przywracanie-'+randomBytes(4).toString('hex')),nowe=miejsca(praca)
  let zgod=0
  try{
    mkdirSync(praca,{recursive:true,mode:0o700})
    if(pewne){
      const rejestr=czytajRejestr(m.kopie,{klucz})
      odtworz({kopia:obraz,cel:nowe.dane,rejestr,dowod:glowa(rejestr),zegar,klucz,swiadek:swiadekPrzyKopiach(m.kopie)})
    }else{
      cpSync(join(katalog,'kopie'),nowe.kopie,{recursive:true})
      odtworz({kopia:join(nowe.kopie,s.obraz),cel:nowe.dane,kwarantanna:true,zegar,klucz,swiadek:swiadekPrzyKopiach(nowe.kopie)})
      if(existsSync(join(nowe.dane,'kwarantanna')))zwolnij({katalog:nowe.dane,kopie:nowe.kopie,klucz,zegar,oswiadczenie:'Przywrócono z kopii domu. Zgody dla trenera wyłączone, bo nie wiadomo, czy kopia jest najnowsza.'})
      // Alarm zgłoszony po tej kopii jest nieznany. Każdy raz potwierdza, że nic się nie działo, zanim zobaczy plan.
      const obok=swiadekPrzyKopiach(nowe.kopie),{id}=nrDziennika(plikiW(nowe.dane).genesis),z=zapasOchrony(plikiW(nowe.dane).klub,{zegar,gdzie:{katalog:obok,id}})
      try{wymagaj(z.oznaczNiepewne(s.czas),'kopia','Nie udało się oznaczyć, że alarmy po tej kopii są nieznane.')}finally{z.zamknij()}
      // Nie wiemy, czy po tej kopii ktoś nie cofnął zgody. Wracają dane, a dostęp trenera nie.
      const g=genesis(plikiW(nowe.dane).genesis,{zegar,swiadek:swiadekPrzyKopiach(nowe.kopie)})
      try{
        const db=new DatabaseSync(plikiW(nowe.dane).genesis,{readOnly:true})
        let lista;try{lista=db.prepare(OBOWIAZUJACE_ZGODY).all()}finally{db.close()}
        for(const {org,zawodnik,odbiorca,zakres} of lista){g.cofnijZgodePoKopii(SYSTEM,{org,zawodnik,odbiorca,zakres});zgod++}
        zapiszRejestr(nowe.kopie,[...g.usuniecia(SYSTEM),...g.cofnieciaDoRejestru(SYSTEM)],{zegar,klucz})
      }finally{g.zamknij()}
    }
    // Hasła: gdy komputer pamięta nowsze, zostają. Inaczej wracają razem z kopią.
    let konta=join(katalog,'konta.json')
    if(pewne)try{if(czytajKonta(m.konta).konta.length)konta=m.konta}catch{}
    cpSync(konta,nowe.konta)
    if(!pewne)cpSync(join(katalog,'kopie.klucz'),plikKlucza(praca))
    punkt('gotowe')
    const do_=join(dom,'poprzednie',znacznikCzasu(zegar())+'-'+randomBytes(2).toString('hex'))
    mkdirSync(do_,{recursive:true})
    const ruchy=[['dane',true],...(pewne?[]:[['kopie',true],['kopie.klucz',true]])].map(([n])=>n)
    writeFileSync(join(dom,ZAMIANA),JSON.stringify({praca:basename(praca),poprzednie:relative(dom,do_),ruchy}),{flush:true})
    dokonczZamiane(dom,punkt)
    const wynik={czas:zegar(),kopiaZ:s.czas,pewne,zgod,osob:s.osob}
    writeFileSync(join(dom,'przywrocono.json'),JSON.stringify(wynik))
    return wynik
  }catch(e){
    if(!existsSync(join(dom,ZAMIANA)))rmSync(praca,{recursive:true,force:true})
    throw e
  }
}
// Podmiana to kilka zmian nazw. Gdy prąd zniknie w połowie, następny start kończy ją według zapisanego planu.
export function dokonczZamiane(dom,punkt=()=>{}){
  const p=join(dom,ZAMIANA)
  if(!existsSync(p))return false
  const z=JSON.parse(readFileSync(p,'utf8')),praca=join(dom,z.praca),poprzednie=join(dom,z.poprzednie)
  for(const n of z.ruchy){
    if(!existsSync(join(praca,n)))continue
    if(existsSync(join(dom,n)))renameSync(join(dom,n),join(poprzednie,n))
    punkt('odlozone '+n)
    renameSync(join(praca,n),join(dom,n))
    punkt('wstawione '+n)
  }
  rmSync(praca,{recursive:true,force:true})
  rmSync(p)
  return true
}
export {spisKopii}
