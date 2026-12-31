import {dopuszczalne} from './decyzje.mjs'
// Wyłącznie lokalny sprawdzian stałej pary. Nie przechowuje próbek ani sesji.
// Kolejność dziennika wyznacza stan. Brak zapisu częściowego i nadpisania historii.
import {DatabaseSync} from 'node:sqlite'

function wymagaj(ok,kod){
  if(!ok)throw Object.assign(Error('Sprawdź wersję próby importu.'),{kod})
}
export function archiwum(plik){
  const db=new DatabaseSync(plik)
  try{
    db.exec('PRAGMA busy_timeout=1000')
    db.exec('PRAGMA synchronous=FULL')
    const wersja=db.prepare('PRAGMA user_version').get().user_version
    wymagaj(wersja===0||wersja===1,503)
    const aplikacja=db.prepare('PRAGMA application_id').get().application_id
    wymagaj(wersja===0?aplikacja===0:aplikacja===0x424d4f31,503)
    if(wersja===0){
      wymagaj(!db.prepare('SELECT name FROM sqlite_master LIMIT 1').get(),503)
      db.exec(`BEGIN IMMEDIATE;
        CREATE TABLE proba(
          zakres TEXT NOT NULL, nr INTEGER NOT NULL,
          decyzja TEXT NOT NULL CHECK(decyzja IN ('wczytaj','duplikat','osobny','cofnij')),
          PRIMARY KEY(zakres,nr)
        ) STRICT;
        PRAGMA application_id=0x424d4f31;
        PRAGMA user_version=1;
        COMMIT;`)
    }
    const odczyt=db.prepare('SELECT nr,decyzja FROM proba WHERE zakres=? ORDER BY nr')
    const dodaj=db.prepare('INSERT INTO proba(zakres,nr,decyzja) VALUES(?,?,?)')
    function stan(zakres){
      wymagaj(Number.isSafeInteger(zakres)&&zakres>0,400)
      let nr=0
      let decyzja=null
      for(const w of odczyt.iterate(String(zakres))){
        wymagaj(w.nr===nr+1,503)
        wymagaj(dopuszczalne({nr,decyzja}).includes(w.decyzja),503)
        decyzja=w.decyzja
        nr++
      }
      return {nr,decyzja}
    }

    function operacja(zakres,nr,typ){
      db.exec('BEGIN IMMEDIATE')
      try{
        const przed=stan(zakres)
        wymagaj(przed.nr===nr&&dopuszczalne(przed).includes(typ),409)
        dodaj.run(String(zakres),nr+1,typ)
        const wynik=stan(zakres)
        db.exec('COMMIT')
        return wynik
      }catch(e){
        if(db.isTransaction)db.exec('ROLLBACK')
        throw e
      }
    }
    function bezpiecznie(akcja){
      return (...args)=>{
        try{return akcja(...args)}
        catch(e){
          if(e.kod)throw e
          wymagaj(false,503)
        }
      }
    }
    return {stan:bezpiecznie(stan),operacja:bezpiecznie(operacja),zamknij:()=>db.close()}
  }catch(e){
    db.close()
    throw e
  }
}
