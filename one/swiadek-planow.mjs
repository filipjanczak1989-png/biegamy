// Świadek planów (XXXVII-01 Wicedyrektora): wersje planu treningowego z ostatnich 90 dni poza katalogiem danych, obok świadka decyzji (swiadek.mjs).
//
// Powód: trener skrócił trening z 6200 do 2300 m, baza wróciła ze starszej kopii i Wiesław znów podał 6200 m. Zgody i alarmy były bieżące, plan nie.
// Plan w One jest dopisywany: każda zmiana, anulowanie, przywrócenie i dzień wolny to następna wersja pod kluczem zawodnik i trener. Wystarczy więc oddać bazie
// wersje, których jej brakuje.
//
// Gdy tego nie da się zrobić uczciwie (ta sama wersja ma inną treść albo w ciągu brakuje wersji), planu tej osoby nie da się potwierdzić. Jej treningi stoją:
// Wiesław go nie podaje i nic nie wychodzi na zegarek, dopóki trener nie zapisze planu jeszcze raz. Pozostałych osób to nie dotyczy.
//
// Zgłoszeń bólu tu nie ma. Świadek zna tylko godzinę ostatniej zmiany: baza, która jej nie ma, nie wie o czymś ważnym, więc osoba potwierdza raz, co i jak.
// Pozostałych danych (wykonanie, wiadomości, starty, siłownia) świadek nie odtwarza. Mówi o tym opis odtwarzania w hosting/.
import {DatabaseSync} from 'node:sqlite'
import {existsSync} from 'node:fs'
import {mialaSwiadka,przejmij,zaznaczSwiadka} from './swiadek.mjs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
const DOBA=86400000,CZEKANIE=200,PAMIEC=90
const TABELE=['plan_biegow','odcinki_biegu','dopiski_planu']
export const plikPlanow=gdzie=>join(gdzie.katalog,gdzie.id+'-plany.sqlite')
const odcisk=t=>createHash('sha256').update(t).digest('hex').slice(0,32)
const nazwa=k=>JSON.stringify(k)

function otworz(gdzie){
  const w=new DatabaseSync(plikPlanow(gdzie),{timeout:CZEKANIE})
  try{w.exec(`PRAGMA synchronous=FULL; PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS plany(org TEXT NOT NULL,konto TEXT NOT NULL,trener TEXT NOT NULL,wersja INTEGER NOT NULL,czas INTEGER NOT NULL,odcisk TEXT NOT NULL,wiersze TEXT NOT NULL,PRIMARY KEY(org,konto,trener,wersja)) STRICT;
    CREATE TABLE IF NOT EXISTS okresy_planu(org TEXT NOT NULL,konto TEXT NOT NULL,klucz TEXT NOT NULL,data TEXT NOT NULL,wartosc INTEGER NOT NULL,PRIMARY KEY(org,konto,klucz)) STRICT;
    CREATE TABLE IF NOT EXISTS zmiany_bolu(konto TEXT PRIMARY KEY,kiedy INTEGER NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS niepotwierdzone(org TEXT NOT NULL,konto TEXT NOT NULL,trener TEXT NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,konto,trener)) STRICT`)}catch(e){w.close();throw e}
  return w
}
// db: baza klubu, już z tabelami planu. plik: jej ścieżka, żeby zgubiony świadek nie wyglądał jak taki, którego nigdy nie było. poBolu(konto): zgłoszenie bólu zmieniło się po tej kopii.
export function swiadekPlanow(db,gdzie,{zegar=Date.now,poBolu=()=>{},plik=null}={}){
  const dawniej=plik&&mialaSwiadka(plik,gdzie.id)
  if(dawniej&&!existsSync(plikPlanow(gdzie)))przejmij(dawniej,gdzie.katalog,gdzie.id,['-plany.sqlite'])
  const zginal=!!dawniej&&!existsSync(plikPlanow(gdzie)),w=otworz(gdzie),p=t=>w.prepare(t),b=t=>db.prepare(t)
  const wersjeBazy=b('SELECT wersja FROM plan_biegow WHERE org=? AND konto=? AND trener=? AND wersja>=? ORDER BY wersja'),wiersz=TABELE.map(t=>b('SELECT * FROM '+t+' WHERE org=? AND konto=? AND trener=? AND wersja=?')),
    glowaBazy=b('SELECT max(wersja) nr FROM plan_biegow WHERE org=? AND konto=? AND trener=?'),glowa=p('SELECT max(wersja) nr,min(wersja) od FROM plany WHERE org=? AND konto=? AND trener=?'),jeden=p('SELECT odcisk,wiersze FROM plany WHERE org=? AND konto=? AND trener=? AND wersja=?'),
    dodaj=p('INSERT INTO plany VALUES(?,?,?,?,?,?,?) ON CONFLICT(org,konto,trener,wersja) DO NOTHING'),bezKlucza=p('DELETE FROM plany WHERE org=? AND konto=? AND trener=?'),stare=p('DELETE FROM plany WHERE org=? AND konto=? AND trener=? AND czas<? AND wersja<?'),
    okresBazy=b("SELECT klucz,data,wartosc FROM zdarzenia WHERE org=? AND konto=? AND autor='okres'"),dodajOkres=p('INSERT INTO okresy_planu VALUES(?,?,?,?,?) ON CONFLICT(org,konto,klucz) DO NOTHING'),
    watpliwe=p('SELECT wersja FROM niepotwierdzone WHERE org=? AND konto=? AND trener=?'),pewny=p('DELETE FROM niepotwierdzone WHERE org=? AND konto=? AND trener=?')
  const wpis=(k,nr)=>JSON.stringify(wiersz.map(s=>{const r=s.get(...k,nr);return r?{...r}:null}))
  const razem=(d,f)=>{d.exec('BEGIN IMMEDIATE');try{const x=f();d.exec('COMMIT');return x}catch(e){if(d.isTransaction)d.exec('ROLLBACK');throw e}}
  // Wersje, których świadek nie ma, przechodzą do niego razem z numerami okresów współpracy: bez nich powrót trenera odwołałby plan drugi raz.
  function odnotuj(k){
    const g=glowa.get(...k).nr??0,teraz=zegar(),nowe=wersjeBazy.all(...k,g?g+1:1).map(x=>x.wersja)
    razem(w,()=>{
      for(const nr of nowe){const t=wpis(k,nr);dodaj.run(...k,nr,JSON.parse(t)[0].czas,odcisk(t),t)}
      for(const o of okresBazy.all(k[0],k[1]))dodajOkres.run(k[0],k[1],o.klucz,o.data,o.wartosc)
      // Trener zapisał plan po odtworzeniu. Od tej chwili to jego decyzja jest bieżąca, a dawny spór przestaje mieć znaczenie.
      const s=watpliwe.get(...k)
      if(s&&(glowaBazy.get(...k).nr??0)>s.wersja){
        bezKlucza.run(...k)
        for(const {wersja:nr} of wersjeBazy.all(...k,1)){const t=wpis(k,nr);dodaj.run(...k,nr,JSON.parse(t)[0].czas,odcisk(t),t)}
        pewny.run(...k)
      }
      stare.run(...k,teraz-PAMIEC*DOBA,glowa.get(...k).nr??0)
    })
  }
  const zalegle=new Map()
  let kolejka=false,ponawia=null
  function oproznij(){
    kolejka=false
    for(const [n,k] of zalegle)try{k.length===1?bolW(k[0]):odnotuj(k);zalegle.delete(n)}catch{}
    if(!zalegle.size){clearInterval(ponawia);ponawia=null}else ponawia??=setInterval(oproznij,2000).unref()
  }
  // Zapis planu trwa w jednym nieprzerwanym kroku. Mikrozadanie rusza zaraz po nim, więc przed wysłaniem odpowiedzi, a po zatwierdzeniu albo wycofaniu transakcji.
  const zapisano=k=>{zalegle.set(nazwa(k),k);if(!kolejka){kolejka=true;queueMicrotask(oproznij)}}
  const maBol=()=>!!b("SELECT 1 FROM sqlite_master WHERE name='zgloszenia_bolu'").get(),ostatniBol=konto=>b('SELECT max(zapisano) kiedy FROM zgloszenia_bolu WHERE konto=?').get(konto).kiedy
  function bolW(konto){const kiedy=ostatniBol(konto);if(kiedy===null)p('DELETE FROM zmiany_bolu WHERE konto=?').run(konto);else p('INSERT INTO zmiany_bolu VALUES(?,?) ON CONFLICT(konto) DO UPDATE SET kiedy=excluded.kiedy').run(konto,kiedy)}

  // Przed pierwszym poleceniem. Zwraca, ilu wersji bazie brakowało i ilu planów nie da się potwierdzić.
  function przywroc(){
    let wersji=0
    const klucze=new Map([...w.prepare('SELECT DISTINCT org,konto,trener FROM plany').all(),...b('SELECT DISTINCT org,konto,trener FROM plan_biegow').all()].map(r=>[r.org,r.konto,r.trener]).map(k=>[nazwa(k),k]))
    const spor=[],dopisz=[]
    for(const k of klucze.values()){
      const s=glowa.get(...k),nr=glowaBazy.get(...k).nr??0
      // Zgubionego świadka nie da się o nic zapytać, więc żaden dotychczasowy plan nie jest potwierdzony.
      if(s.nr===null){if(zginal)spor.push([k,nr]);else zapisano(k);continue}
      const wspolna=Math.min(nr,s.nr)
      // Ostatnia wersja, którą znają oboje, musi być tą samą wersją. Poniżej pamięci świadka nie ma czego porównać.
      if(nr<s.od-1||wspolna>=s.od&&jeden.get(...k,wspolna).odcisk!==odcisk(wpis(k,wspolna))){spor.push([k,nr]);continue}
      if(nr<s.nr)dopisz.push([k,nr])
      else if(nr>s.nr||watpliwe.get(...k))zapisano(k)
    }
    if(dopisz.length)razem(db,()=>{
      for(const [k,nr] of dopisz)for(const x of p('SELECT wiersze FROM plany WHERE org=? AND konto=? AND trener=? AND wersja>? ORDER BY wersja').all(...k,nr)){
        for(const [i,r] of JSON.parse(x.wiersze).entries())if(r)b('INSERT INTO '+TABELE[i]+'('+Object.keys(r).join()+') VALUES('+Object.keys(r).map(()=>'?').join()+')').run(...Object.values(r))
        wersji++
      }
      for(const o of p('SELECT org,konto,klucz,data,wartosc FROM okresy_planu').all())
        b("INSERT INTO zdarzenia(org,konto,autor,rodzaj,data,klucz,wartosc) VALUES(?,?,'okres','okresWspolpracy',?,?,?) ON CONFLICT(org,konto,autor,klucz) DO NOTHING").run(o.org,o.konto,o.data,o.klucz,o.wartosc)
    })
    razem(w,()=>{for(const [k,nr] of spor)p('INSERT INTO niepotwierdzone VALUES(?,?,?,?) ON CONFLICT(org,konto,trener) DO UPDATE SET wersja=max(wersja,excluded.wersja)').run(...k,nr)})
    if(maBol()){
      for(const {konto,kiedy} of p('SELECT konto,kiedy FROM zmiany_bolu').all())if((ostatniBol(konto)??-1)<kiedy)poBolu(konto)
      for(const {konto} of b('SELECT DISTINCT konto FROM zgloszenia_bolu').all())zapisano([konto])
    }
    if(zalegle.size)oproznij()
    if(plik)zaznaczSwiadka(plik,gdzie.id,gdzie.katalog)
    return {wersji,niepotwierdzonych:spor.length}
  }
  const niepewne=p('SELECT org,trener FROM niepotwierdzone WHERE konto=?')
  return Object.freeze({
    przywroc,zapisano,
    bol:konto=>zapisano([konto]),
    // Czy plan tej osoby czeka na potwierdzenie trenera. Brak odczytu to nie dowód, że jest bieżący.
    niepotwierdzony(konto){try{return niepewne.all(konto).length>0}catch{return true}},
    zalega:()=>zalegle.size>0,
    zamknij(){oproznij();clearInterval(ponawia);w.close()}
  })
}
// Usunięte konto znika stąd tak samo jak z bazy klubu: plan zawodnika w całości, a plan ułożony przez trenera, który odszedł, zostaje zawodnikowi.
// tylkoBol: osoba cofnęła zgodę na dane o bólu.
export function usunZPlanow(gdzie,konto,{tylkoBol=false}={}){
  if(!gdzie||!existsSync(plikPlanow(gdzie)))return true
  const w=otworz(gdzie)
  try{
    w.prepare('DELETE FROM zmiany_bolu WHERE konto=?').run(konto)
    if(!tylkoBol){
      for(const t of ['plany','niepotwierdzone','okresy_planu'])w.prepare('DELETE FROM '+t+' WHERE konto=?').run(konto)
    }
    return true
  }catch{return false}finally{w.close()}
}
