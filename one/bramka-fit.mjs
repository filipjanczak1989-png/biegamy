import {dziennik,poKorekcie} from './dziennik.mjs'

function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź źródło, zgodę i wersję importu.'),{kod})
}
const pokrycie=(w,v)=>Math.abs(w.utc-v.utc)<=120000||
  (w.utc<v.utc+v.czas*1000&&v.utc<w.utc+w.czas*1000)
const tenSam=(w,v)=>w.id===v.id&&w.dostawca===v.dostawca

// Dziennik decyzji w tym samym SQLite co partie i plan. Nie odtwarzaj
// poprzednich wersji z najnowszego pliku ani z aktualnej daty urządzenia.
export function bramka(db,terminy){
  db.exec(`CREATE TABLE IF NOT EXISTS przyjete_importy(
    nr INTEGER PRIMARY KEY,org TEXT NOT NULL,konto TEXT NOT NULL,
    dostawca TEXT NOT NULL,id TEXT NOT NULL,wersja INTEGER NOT NULL,
    zapis TEXT NOT NULL,UNIQUE(org,konto,dostawca,id,wersja)) STRICT;
    CREATE TABLE IF NOT EXISTS decyzje_fit(
    org TEXT,konto TEXT,klucz TEXT,podpis TEXT NOT NULL,wynik TEXT NOT NULL,
    PRIMARY KEY(org,konto,klucz)) STRICT`)
  const lista=db.prepare('SELECT zapis FROM przyjete_importy WHERE org=? AND konto=? ORDER BY nr')
  const dodaj=db.prepare('INSERT INTO przyjete_importy(org,konto,dostawca,id,wersja,zapis) VALUES(?,?,?,?,?,?)')
  function zapisz(k,w){
    dodaj.run(k.org,k.konto,w.dostawca,w.id,w.wersja,JSON.stringify(w))
  }
  function odczyt(org,konto){
    return lista.all(org,konto).map(x=>JSON.parse(x.zapis))
  }
  function transakcja(p,s,fn,potwierdz=()=>{}){
    db.exec('BEGIN IMMEDIATE')
    try{
      const k=p.kontekst(s)
      wymagaj(k.rola==='zawodnik'&&!k.zablokowane,403)
      const stan=()=>p.wykonaj(s,'porownaj',{})
      const przed=stan()
      wymagaj(!przed.para,409)
      const wynik=fn(k,przed,stan)
      potwierdz()
      const teraz=p.kontekst(s)
      wymagaj(['rola','org','konto','rewizja'].every(x=>teraz[x]===k[x])&&!teraz.zablokowane,409)
      db.exec('COMMIT')
      return wynik
    }catch(e){db.exec('ROLLBACK');throw e}
  }
  // Wyłącznie zaufany adapter hosta. HTTP nie może deklarować pomiaru GPS.
  function telefon(p,s,dane){
    return transakcja(p,s,(k,m)=>{
      const d=dziennik().otworz(k.org,k.konto)
      d.port('gps','telefon')(dane)
      const w=d.wpisy()[0]
      wymagaj(w.id!=='proba')
      const pierwszy=odczyt(k.org,k.konto).find(x=>tenSam(x,w))
      if(pierwszy){
        wymagaj(Object.keys(w).every(x=>w[x]===pierwszy[x]),409)
        return {powtorzenie:true}
      }
      wymagaj(!m.wpisy.some(x=>pokrycie(w,x)),409)
      zapisz(k,{...w,wersja:1,typ:'import',aktywny:true})
      return {powtorzenie:false}
    })
  }
  function popraw(p,s,q){
    return transakcja(p,s,(k,m)=>{
      wymagaj(q.wersja===m.wersja,409)
      const pole=q.operacja==='opis'?'opis':q.operacja==='dystans'?'metry':null
      wymagaj(Object.keys(q).sort().join()===['id','dostawca','operacja','wersja',...(pole?[pole]:[])].sort().join())
      const w=odczyt(k.org,k.konto).findLast(x=>tenSam(x,q))
      wymagaj(w&&w.dostawca==='telefon')
      let z
      try{z=poKorekcie(w,q.operacja,q.metry,q.opis)}catch{wymagaj(false,409)}
      wymagaj(w.aktywny?q.operacja!=='przywroc':q.operacja==='przywroc',409)
      const nowy={...w,...z,nazwa:q.opis?.nazwa??w.nazwa??'',wersja:w.wersja+1}
      wymagaj(!m.wpisy.some(x=>!tenSam(w,x)&&pokrycie(nowy,x)),409)
      zapisz(k,nowy)
      return {wersja:m.wersja+1}
    })
  }
  function port(p){
    return {kontekst:s=>p.kontekst(s),wykonaj:(...args)=>p.wykonaj(...args)}
  }
  return {odczyt,telefon,popraw,port}
}
