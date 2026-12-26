// Sieć i franczyza: kilka samodzielnych organizacji, z których każda zostaje administratorem swoich danych.
// Do sieci wchodzi się kodem i decyzją właściciela. Sieć widzi liczby, nigdy osoby, a pieniądze tylko wtedy, gdy klub sam to włączy.
import {randomBytes} from 'node:crypto'
import {wymagaj,pola,tekst,kluczOk,wPolsce,dodajDni} from './wspolne.mjs'
import {PROG_ANONIMOWOSCI} from './zywe.mjs'

export function siecStudiow(db,{zegar,dziennik,obiekt,karnety,centrum,analiza}){
  db.exec(`CREATE TABLE IF NOT EXISTS studio_sieci(id TEXT PRIMARY KEY,nazwa TEXT NOT NULL,org TEXT NOT NULL,kod TEXT NOT NULL UNIQUE,czas INTEGER NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS studio_sieci_studia(siec TEXT NOT NULL,org TEXT NOT NULL,finanse INTEGER NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(siec,org)) STRICT`)
  const siec=(k,id)=>{const s=db.prepare('SELECT * FROM studio_sieci WHERE id=?').get(String(id));wymagaj(s&&db.prepare('SELECT 1 FROM studio_sieci_studia WHERE siec=? AND org=?').get(s.id,k.org),404);return s}
  function liczby(k,finanse){
    const d=wPolsce(zegar()).dzien,od=dodajDni(d,-27),c={...k,miejsca:obiekt.lokalizacje(k.org).map(l=>l.id)},w=karnety.wejsciaDnia(c,od,d),osob=new Set(w.map(x=>x.konto)).size,st=obiekt.stanowiska(k.org).filter(s=>!s.wycofane),p=centrum.popularnosc(c,od,d),m=p.reduce((n,x)=>n+x.miejsc,0)
    // Przy kilku osobach liczba mówiłaby o konkretnym człowieku.
    const malo=osob<PROG_ANONIMOWOSCI
    return {lokalizacji:c.miejsca.length,stanowisk:st.length,awarii:st.filter(s=>obiekt.wylaczone(k.org).has(s.id)).length,wizyt:malo?null:w.length,osob:malo?null:osob,wypelnienie:malo||!m?null:Math.round(100*p.reduce((n,x)=>n+x.zapisanych,0)/m),...(finanse&&!malo?{naleznosciNetto:analiza.finanse(c,od,d).zrealizowane.naleznosciNetto}:{})}
  }
  const polecenia={
    sieci:['W','multi',(k,q)=>{
      pola(q)
      return db.prepare('SELECT s.*,x.finanse FROM studio_sieci s JOIN studio_sieci_studia x ON x.siec=s.id WHERE x.org=? ORDER BY s.czas').all(k.org).map(s=>{
        const prowadze=s.org===k.org,l=db.prepare('SELECT * FROM studio_sieci_studia WHERE siec=? ORDER BY czas').all(s.id)
        return {id:s.id,nazwa:s.nazwa,prowadze,finanse:!!s.finanse,...(prowadze?{kod:s.kod}:{}),kluby:l.map(x=>{const o=x.org===k.org?k:k.inna(x.org);return o&&{nazwa:o.nazwa,my:x.org===k.org,...(prowadze||x.org===k.org?liczby(o,!!x.finanse||x.org===k.org):{})}}).filter(Boolean)}
      })
    }],
    zalozSiec:['W','multi',(k,q)=>{
      pola(q,'klucz nazwa')
      const kod=randomBytes(10).toString('hex')
      obiekt.transakcja(()=>{
        wymagaj(db.prepare('INSERT INTO studio_sieci VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING').run(kluczOk(q.klucz),tekst(q.nazwa,60,3),k.org,kod,zegar()).changes,409)
        db.prepare('INSERT INTO studio_sieci_studia VALUES(?,?,1,?)').run(q.klucz,k.org,zegar())
      })
      dziennik(k,'siec.zalozona','')
      return {id:q.klucz,kod}
    }],
    dolaczDoSieci:['W',null,(k,q)=>{
      pola(q,'kod finanse')
      wymagaj(typeof q.finanse==='boolean')
      const s=typeof q.kod==='string'&&/^[a-f0-9]{20}$/.test(q.kod)?db.prepare('SELECT * FROM studio_sieci WHERE kod=?').get(q.kod):null
      wymagaj(s,404,'Nie ma sieci o takim kodzie.')
      wymagaj(db.prepare('SELECT COUNT(*) AS n FROM studio_sieci_studia WHERE siec=?').get(s.id).n<200,409)
      db.prepare('INSERT INTO studio_sieci_studia VALUES(?,?,?,?) ON CONFLICT(siec,org) DO UPDATE SET finanse=excluded.finanse').run(s.id,k.org,Number(q.finanse),zegar())
      dziennik(k,'siec.dolaczono','')
      return {id:s.id,nazwa:s.nazwa}
    }],
    opuscSiec:['W',null,(k,q)=>{
      pola(q,'id')
      const s=siec(k,q.id)
      obiekt.transakcja(()=>{
        db.prepare('DELETE FROM studio_sieci_studia WHERE siec=? AND org=?').run(s.id,k.org)
        // Bez założyciela sieć nie ma prowadzącego, więc kończy się dla wszystkich.
        if(s.org===k.org){db.prepare('DELETE FROM studio_sieci_studia WHERE siec=?').run(s.id);db.prepare('DELETE FROM studio_sieci WHERE id=?').run(s.id)}
      })
      dziennik(k,'siec.opuszczona','')
      return true
    }]
  }
  return {polecenia}
}
