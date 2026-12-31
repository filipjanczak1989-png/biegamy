// Świadek wpisów (RC XXXIX): treningi i wiadomości z ostatnich 90 dni poza katalogiem danych, obok świadka decyzji i planów.
//
// Powód: po powrocie najstarszej kopii brakowało 1000 z 1500 treningów, choć serwer potwierdził każdy z nich. Zgody, alarmy i plany były bieżące.
//
// Dziennik One jest dopisywany: poprawka to następna wersja, a nie zmiana wiersza. Wystarczy więc oddać bazie wiersze, których jej brakuje. Nigdy nie zastępujemy
// wiersza, który w bazie już jest. Gdy ta sama wersja ma tu i tam inną treść, bazy poszły różnymi drogami i dla tego wpisu obowiązuje baza.
//
// Poza zakresem, i mówi o tym hosting/POWROT.md: oceny, notatki i ból (dane o zdrowiu mają mieć jedno miejsce), jedzenie, zdjęcia, starty, siłownia, studio,
// społeczność i odznaki. Odznaki liczą się na nowo z treningów.
import {DatabaseSync} from 'node:sqlite'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {mialaSwiadka,przejmij} from './swiadek.mjs'
export const PAMIEC_WPISOW=90
const DOBA=86400000,CZEKANIE=200
// klucz: czym wiersz różni się od innych. wersja: kolejne wersje tego samego wpisu. pomin: numer nadawany przez bazę. osoby: czyje to dane.
const TABELE={
  aktywnosci:{klucz:['org','konto','id'],wersja:'wersja',osoby:['konto']},
  przyjete_importy:{klucz:['org','konto','dostawca','id'],wersja:'wersja',pomin:'nr',osoby:['konto']},
  partie_fit:{klucz:['org','konto','trener','plan','pierwszy'],osoby:['konto']},
  pomiary_biegu:{klucz:['org','konto','trener','plan','nr'],osoby:['konto']},
  decyzje_fit:{klucz:['org','konto','klucz'],osoby:['konto']},
  wiadomosci_zawodnikow:{klucz:['org','autor','klucz'],pomin:'nr',osoby:['autor','adresat']},
  zdarzenia:{klucz:['org','konto','autor','klucz'],pomin:'nr',osoby:['konto','autor'],tylko:"rodzaj='wiadomosc'"}
}
export const plikWpisow=gdzie=>join(gdzie.katalog,gdzie.id+'-wpisy.sqlite')
const jest=(db,t)=>!!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t)
const razem=(d,f)=>{d.exec('BEGIN IMMEDIATE');try{const x=f();d.exec('COMMIT');return x}catch(e){if(d.isTransaction)d.exec('ROLLBACK');throw e}}
const naKlucz=(t,r)=>JSON.stringify(TABELE[t].klucz.map(k=>r[k])),naWersje=(t,r)=>TABELE[t].wersja?r[TABELE[t].wersja]:0
// Autor w starszych wiadomościach stoi jako „zawodnik:konto”.
const osoby=(t,r)=>TABELE[t].osoby.map(k=>String(r[k]).replace(/^(trener|zawodnik):/,''))
const tresc=(t,r)=>JSON.stringify({...r,...(TABELE[t].pomin?{[TABELE[t].pomin]:undefined}:{})})
function otworz(gdzie){
  const w=new DatabaseSync(plikWpisow(gdzie),{timeout:CZEKANIE})
  try{w.exec(`PRAGMA synchronous=FULL; PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS wpisy(tabela TEXT NOT NULL,klucz TEXT NOT NULL,wersja INTEGER NOT NULL,kto TEXT NOT NULL,drugi TEXT NOT NULL,kiedy INTEGER NOT NULL,wiersz TEXT NOT NULL,PRIMARY KEY(tabela,klucz,wersja)) STRICT;
    CREATE INDEX IF NOT EXISTS wpisy_kto ON wpisy(kto); CREATE INDEX IF NOT EXISTS wpisy_drugi ON wpisy(drugi); CREATE INDEX IF NOT EXISTS wpisy_kiedy ON wpisy(kiedy);
    CREATE TABLE IF NOT EXISTS wpisy_stan(tabela TEXT PRIMARY KEY,ostatni INTEGER NOT NULL,ile INTEGER NOT NULL,odcisk TEXT NOT NULL) STRICT`)}catch(e){w.close();throw e}
  return w
}
const zapis=w=>{
  const s=w.prepare('INSERT INTO wpisy VALUES(?,?,?,?,?,?,?) ON CONFLICT(tabela,klucz,wersja) DO UPDATE SET wiersz=excluded.wiersz,kto=excluded.kto,drugi=excluded.drugi')
  return (t,r,kiedy)=>{const [kto,drugi=kto]=osoby(t,r);s.run(t,naKlucz(t,r),naWersje(t,r),kto,drugi,kiedy,tresc(t,r))}
}
const wiersze=(db,t,gdzie='1',...a)=>db.prepare(`SELECT rowid rw,* FROM ${t} WHERE ${TABELE[t].tylko??'1'} AND ${gdzie} ORDER BY rowid`).iterate(...a)
const bezNumeru=({rw,...r})=>r

export function swiadekWpisow(db,gdzie,{zegar=Date.now,plik=null}={}){
  const dawniej=plik&&mialaSwiadka(plik,gdzie.id)
  if(dawniej&&!existsSync(plikWpisow(gdzie)))przejmij(dawniej,gdzie.katalog,gdzie.id,['-wpisy.sqlite'])
  const w=otworz(gdzie),dodaj=zapis(w),tabele=Object.keys(TABELE).filter(t=>jest(db,t))
  // Sama liczba i ostatni numer nie wystarczą: dwie różne historie bazy mogą mieć je równe. Dlatego także treść ostatniego wiersza.
  const stan=t=>{const s=db.prepare(`SELECT max(rowid) ostatni,count(*) ile FROM ${t}`).get(),r=s.ile?db.prepare(`SELECT * FROM ${t} WHERE rowid=?`).get(s.ostatni):null;return [s.ostatni??0,s.ile,createHash('sha256').update(JSON.stringify(r)).digest('hex').slice(0,32)]}
  const zapiszStan=()=>{for(const t of tabele)w.prepare('INSERT INTO wpisy_stan VALUES(?,?,?,?) ON CONFLICT(tabela) DO UPDATE SET ostatni=excluded.ostatni,ile=excluded.ile,odcisk=excluded.odcisk').run(t,...stan(t))}
  const zalegle=new Map()
  let kolejka=false,ponawia=null,koniec=false
  function oproznij(){
    // Wiersz w otwartej transakcji nie jest jeszcze potwierdzony. Pytamy ponownie, gdy się skończy.
    if(db.isTransaction&&!koniec){setImmediate(oproznij);return}
    kolejka=false
    if(zalegle.size)try{
      razem(w,()=>{for(const [,[t,rw,klucz]] of zalegle){
        if(klucz){w.prepare('DELETE FROM wpisy WHERE tabela=? AND klucz=? AND wersja=?').run(t,...klucz);continue}
        // Wycofany wiersz po prostu się tu nie znajdzie.
        const r=[...wiersze(db,t,'rowid=?',rw)][0]
        if(r)dodaj(t,bezNumeru(r),zegar())
      }zapiszStan()})
      zalegle.clear()
    }catch{}
    if(!zalegle.size){clearInterval(ponawia);ponawia=null}else ponawia??=setInterval(oproznij,2000).unref()
  }
  // Wyzwalacze są tymczasowe: należą do tego połączenia i nie zostają w pliku bazy, więc starsze wydanie ich nie zobaczy.
  function sluchaj(){
    db.function('one_swiadek_wpisu',{varargs:true},(t,rw,klucz=null,wersja=null)=>{
      const n=t+(klucz===null?rw:'-'+klucz+wersja)
      zalegle.delete(n);zalegle.set(n,[t,rw,klucz===null?null:[klucz,wersja]])
      if(!kolejka){kolejka=true;queueMicrotask(oproznij)}
      return null
    })
    for(const t of tabele){
      const m=TABELE[t],nowy=m.tylko?`WHEN NEW.${m.tylko}`:'',stary=m.tylko?`WHEN OLD.${m.tylko}`:'',klucz=`json_array(${m.klucz.map(k=>'OLD.'+k).join()})`,wersja=m.wersja?'OLD.'+m.wersja:'0'
      db.exec(`CREATE TEMP TRIGGER swiadek_${t}_i AFTER INSERT ON main.${t} ${nowy} BEGIN SELECT one_swiadek_wpisu('${t}',NEW.rowid); END;
        CREATE TEMP TRIGGER swiadek_${t}_u AFTER UPDATE ON main.${t} ${nowy} BEGIN SELECT one_swiadek_wpisu('${t}',NEW.rowid); END;
        CREATE TEMP TRIGGER swiadek_${t}_d AFTER DELETE ON main.${t} ${stary} BEGIN SELECT one_swiadek_wpisu('${t}',OLD.rowid,${klucz},${wersja}); END`)
    }
  }
  // Przed pierwszym poleceniem. usuniete(konto): konta usunięte w wydaniu, które nie znało tego świadka, nie mogą stąd wrócić.
  function przywroc({usuniete=gdzie.usuniete??(()=>false)}={}){
    let dopisano=0,sporne=0
    const obce=[...new Set(w.prepare('SELECT DISTINCT kto k FROM wpisy UNION SELECT DISTINCT drugi FROM wpisy').all().map(x=>x.k))].filter(k=>usuniete(k))
    if(obce.length)razem(w,()=>{for(const k of obce)w.prepare('DELETE FROM wpisy WHERE kto=?1 OR drugi=?1').run(k)})
    razem(db,()=>{for(const t of tabele){
      const m=TABELE[t],takie=db.prepare(`SELECT * FROM ${t} WHERE ${m.klucz.map(k=>k+' IS ?').join(' AND ')}${m.wersja?' ORDER BY '+m.wersja:''}`)
      let klucz=null,znane=null,pomin=false
      for(const x of w.prepare('SELECT klucz,wersja,wiersz FROM wpisy WHERE tabela=? ORDER BY klucz,wersja').iterate(t)){
        if(x.klucz!==klucz){klucz=x.klucz;znane=new Map(takie.all(...JSON.parse(klucz)).map(r=>[naWersje(t,r),r]));pomin=false}
        if(pomin)continue
        const w0=znane.get(x.wersja)
        if(w0){
          if(tresc(t,w0)===x.wiersz)continue
          // Wiadomość wycofana albo ukryta po tej kopii zostaje wycofana. To jedyna zmiana wiersza, który baza już ma.
          if(t==='wiadomosci_zawodnikow'){const n=JSON.parse(x.wiersz);if(w0.stan==='jest'&&n.stan!=='jest'){db.prepare('UPDATE wiadomosci_zawodnikow SET stan=?,tekst=? WHERE org=? AND autor=? AND klucz=?').run(n.stan,n.tekst,n.org,n.autor,n.klucz);dopisano++}}
          else if(m.wersja){sporne++;pomin=true}
          continue
        }
        // Dziura w wersjach: baza jest starsza niż pamięć świadka. Wersja bez poprzedniej nic nie znaczy.
        if(m.wersja&&x.wersja>1&&!znane.has(x.wersja-1)&&!(znane.size===0&&x.wersja===0)){sporne++;pomin=true;continue}
        const r=JSON.parse(x.wiersz),n=Object.keys(r)
        const {changes}=db.prepare(`INSERT OR IGNORE INTO ${t}(${n.join()}) VALUES(${n.map(()=>'?').join()})`).run(...Object.values(r))
        if(changes){dopisano++;znane.set(x.wersja,r)}else pomin=true
      }
    }})
    // Czego świadek nie zna: pierwszy start, praca starszego wydania albo narzędzie obok. Zwykle nie ma czego czytać, bo liczba i ostatni numer się zgadzają.
    razem(w,()=>{
      for(const t of tabele){
        const s=w.prepare('SELECT ostatni,ile,odcisk FROM wpisy_stan WHERE tabela=?').get(t),[ostatni,ile,odcisk]=stan(t)
        if(s?.ostatni===ostatni&&s.ile===ile&&s.odcisk===odcisk)continue
        const ma=w.prepare('SELECT 1 FROM wpisy WHERE tabela=? AND klucz=? AND wersja=?')
        for(const x of wiersze(db,t)){const r=bezNumeru(x);if(!ma.get(t,naKlucz(t,r),naWersje(t,r)))dodaj(t,r,zegar())}
      }
      w.prepare('DELETE FROM wpisy WHERE kiedy<?').run(zegar()-PAMIEC_WPISOW*DOBA)
      zapiszStan()
    })
    sluchaj()
    return {dopisano,sporne}
  }
  return Object.freeze({przywroc,zalega:()=>zalegle.size>0,zamknij(){koniec=true;oproznij();clearInterval(ponawia);w.close()}})
}
// Usunięte konto i cofnięta zgoda: świadek zapomina wszystko o osobie i bierze to, co po czyszczeniu zostało w bazie. Po usuniętym koncie nie zostaje nic.
export function odswiezWpisy(gdzie,plikKlubu,konto,{zegar=Date.now}={}){
  if(!gdzie||!existsSync(plikWpisow(gdzie)))return true
  const w=otworz(gdzie),db=new DatabaseSync(plikKlubu,{timeout:5000,readOnly:true})
  try{
    const dodaj=zapis(w)
    razem(w,()=>{
      w.prepare('DELETE FROM wpisy WHERE kto=?1 OR drugi=?1').run(konto)
      for(const t of Object.keys(TABELE))if(jest(db,t))for(const x of wiersze(db,t,'('+TABELE[t].osoby.map(k=>`${k} IN (?1,'trener:'||?1,'zawodnik:'||?1)`).join(' OR ')+')',konto))dodaj(t,bezNumeru(x),zegar())
    })
    return true
  }catch{return false}finally{w.close();db.close()}
}
