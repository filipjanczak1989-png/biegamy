import {DatabaseSync} from 'node:sqlite'
// Osobny plik prób. Nie aktualizuje schematu innych baz.
export function seriaSQLite(plik,punkt=()=>{}){
  const db=new DatabaseSync(plik)
  try{
    db.exec('PRAGMA synchronous=FULL; PRAGMA busy_timeout=1000')
    const id=db.prepare('PRAGMA application_id').get().application_id
    const wersja=db.prepare('PRAGMA user_version').get().user_version
    if(!id&&!wersja&&!db.prepare('SELECT name FROM sqlite_master LIMIT 1').get()){
      db.exec(`BEGIN IMMEDIATE;
      CREATE TABLE kroki(k TEXT NOT NULL, nr INTEGER NOT NULL CHECK(nr BETWEEN 1 AND 16), PRIMARY KEY(k,nr)) STRICT;
      PRAGMA application_id=0x424d5331;
      PRAGMA user_version=1;
      COMMIT;`)
    }else if(id!==0x424d5331||![1,2].includes(wersja))throw Error('Nieznana baza sesji.')
    // Wersja druga dodaje wyłącznie migawkę czterech syntetycznych planów.
    // Przy otwarciu poprzedniej próby nie znamy jej zgód. Wymagamy ich ponowienia.
    if(wersja!==2){
      db.exec(`BEGIN IMMEDIATE;
      CREATE TABLE migawka(id INTEGER PRIMARY KEY CHECK(id=1),nr INTEGER NOT NULL,dane TEXT NOT NULL) STRICT;
      INSERT INTO migawka VALUES(1,0,'${wersja===1?'[]':'null'}');
      PRAGMA user_version=2;
      COMMIT;`)
    }
    const czytaj=db.prepare('SELECT nr,dane FROM migawka WHERE id=1')
    const zapisz=db.prepare('UPDATE migawka SET nr=nr+1,dane=? WHERE id=1 AND nr=?')
    const numer=db.prepare('SELECT nr FROM migawka WHERE id=1')
    const start=numer.get()
    let rewizja=start.nr
    const blad=()=>Object.assign(Error('Wymagany restart próby.'),{kod:503})
    function aktualna(){
      if(numer.get()?.nr!==rewizja)throw blad()
    }
    function utrwal(dane){
      if(zapisz.run(JSON.stringify(dane),rewizja).changes!==1)throw blad()
      rewizja++
    }
    const stan=db.prepare('SELECT count(*) n,coalesce(max(nr),0) ostatni FROM kroki WHERE k=?')
    const zapis=db.prepare('INSERT INTO kroki VALUES (?,?)')
    function odczytaj(k){
      const {n,ostatni}=stan.get(k)
      if(n!==ostatni)throw Object.assign(Error('Nieciągły zapis.'),{kod:503})
      return n
    }
    function dopisz(k,nr){
      db.exec('BEGIN IMMEDIATE')
      try{
        punkt('przed')
        const wersja=odczytaj(k)
        if(wersja===nr)zapis.run(k,nr+1)
        else if(wersja!==nr+1)throw Object.assign(Error('Konflikt.'),{kod:409})
        punkt('po')
        db.exec('COMMIT')
      }catch(e){
        db.exec('ROLLBACK')
        throw e
      }
      punkt('zatwierdzono')
    }
    // Wersja i treść muszą pochodzić z tego samego odczytu SQLite.
    function migawka(){
      const w=czytaj.get()
      if(w?.nr!==rewizja)throw blad()
      return JSON.parse(w.dane)
    }
    return {odczytaj,dopisz,get migawka(){return migawka()},aktualna,utrwal,zamknij:()=>db.close()}
  }catch(e){
    db.close()
    throw e
  }
}
