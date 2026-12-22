import {dziennik,poKorekcie} from './dziennik.mjs'

function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź źródło, zgodę i wersję importu.'),{kod})
}
const pokrycie=(w,v)=>Math.abs(w.utc-v.utc)<=120000||
  (w.utc<v.utc+v.czas*1000&&v.utc<w.utc+w.czas*1000)
const tenSam=(w,v)=>w.id===v.id&&w.dostawca===v.dostawca

// Dziennik decyzji w tym samym SQLite co partie i plan. Nie odtwarzaj
// poprzednich wersji z najnowszego pliku ani z aktualnej daty urządzenia.
export function bramka(db,terminy,{dopuszczona}={}){
  function sprawdz(k){
    let ok=false
    try{
      const odpowiedz=dopuszczona?.(Object.freeze({org:k.org,konto:k.konto,rola:k.rola,rewizja:k.rewizja}))
      if(odpowiedz instanceof Promise)odpowiedz.catch(()=>{})
      ok=odpowiedz===true
    }catch{}
    wymagaj(ok,403)
  }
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
      wymagaj(!potwierdz()?.then,409)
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
      zapisz(k,{...w,nazwa:'',odbiorca:p.odbiorcaOceny(s,k.konto),wersja:1,typ:'import',aktywny:true})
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
  const zapamietaj=db.prepare('INSERT INTO decyzje_fit VALUES(?,?,?,?,?)')
  const pokwitowanie=db.prepare('SELECT podpis,wynik FROM decyzje_fit WHERE org=? AND konto=? AND klucz=?')
  const poprzednia=db.prepare(`SELECT wynik FROM decyzje_fit WHERE org=? AND konto=?
    AND json_extract(wynik,'$.id')=? AND json_extract(wynik,'$.wersja')=? LIMIT 1`)
  function zatwierdz(p,s,ref,potwierdz,wybor=null){
    wymagaj(ref&&Object.keys(ref).sort().join()==='id,klucz,plan,wersja'&&
      typeof ref.id==='string'&&/^[a-f0-9]{64}$/.test(ref.id)&&
      typeof ref.klucz==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(ref.klucz)&&
      [ref.plan,ref.wersja].every(x=>Number.isSafeInteger(x)&&x>0)&&typeof potwierdz==='function')
    return transakcja(p,s,(k,m,stan)=>{
      const w=terminy.partiaDziennika(p,s,ref)
      sprawdz(k)
      const args=[k.org,k.konto],klucz=[...args,(wybor?'rozstrzygnijFit/':'zatwierdzImport/')+ref.klucz]
      const podpis=JSON.stringify([ref.id,ref.plan,ref.wersja,wybor])
      const zapis=pokwitowanie.get(...klucz)
      wymagaj(!zapis||zapis.podpis===podpis,409)
      const wczesniej=zapis??poprzednia.get(...args,w.id,w.partia)
      if(wczesniej){
        const wynik=JSON.parse(wczesniej.wynik)
        const aktywny=m.wpisy.find(x=>x.id===wynik.wpis&&x.dostawca===wynik.dostawca)
        wymagaj(aktywny&&(!wybor||zapis)&&m.wersja>=wynik.dziennik,409)
        wymagaj(wynik.stan==='duplikat'?pokrycie(w,aktywny):aktywny.partia===w.partia,409)
        if(!zapis)zapamietaj.run(...klucz,podpis,wczesniej.wynik)
        return wynik
      }
      const stary=m.historia.find(x=>tenSam(w,x))?.wersje.at(-1)
      const kolizje=m.wpisy.filter(x=>!tenSam(w,x)&&pokrycie(w,x))
      const [inny]=kolizje
      if(wybor){
        wymagaj(kolizje.length===1&&wybor.dziennik===m.wersja&&
          wybor.dostawca===inny.dostawca&&wybor.wpis===inny.id,409)
      }else wymagaj(!kolizje.length,409)
      const duplikat=wybor?.wybor==='duplikat'
      wymagaj(!duplikat||!stary?.aktywny,409)
      if(!duplikat){
        const odbiorca=p.odbiorcaOceny(s,k.konto)
        zapisz(k,{...w,nazwa:'',odbiorca:stary&&stary.odbiorca!==odbiorca?null:odbiorca,wersja:(stary?.wersja??0)+1,aktywny:true,
          typ:stary?'korekta FIT':'import',decyzja:wybor})
      }
      const cel=duplikat?inny:w
      const po=stan()
      wymagaj(!po.para&&po.wpisy.filter(x=>tenSam(x,cel)).length===1&&
        po.historia.find(x=>tenSam(x,cel))?.wersje.at(-1)?.aktywny,409)
      const wynik={id:w.id,plan:w.plan,wersja:w.partia,stan:duplikat?'duplikat':'zatwierdzona',
        dostawca:cel.dostawca,wpis:cel.id,dziennik:po.wersja}
      zapamietaj.run(...klucz,podpis,JSON.stringify(wynik))
      return wynik
    },()=>{
      const wynik=potwierdz()
      sprawdz(p.kontekst(s))
      return wynik
    })
  }
  function rozstrzygnij(p,s,q){
    const {dziennik,wybor,dostawca,wpis,...ref}=q
    wymagaj(['osobny','duplikat'].includes(wybor)&&typeof wpis==='string'&&typeof dostawca==='string')
    return zatwierdz(p,s,ref,()=>{},{dziennik,wybor,dostawca,wpis})
  }
  function wycofaj(org,konto,id,partia){
    const w=odczyt(org,konto).findLast(x=>x.dostawca==='fit'&&x.id===id)
    if(w?.aktywny)zapisz({org,konto},{...w,nazwa:w.nazwa??'',typ:'wycofaj',aktywny:false,wersja:w.wersja+1,wycofanoW:partia})
  }
  function podglad(p,s,ref){
    wymagaj(ref&&Object.keys(ref).sort().join()==='id,plan,wersja')
    const k=p.kontekst(s)
    const w=terminy.partiaDziennika(p,s,ref)
    const m=p.wykonaj(s,'porownaj',{})
    wymagaj(!m.para,409)
    const wpis=m.wpisy.find(x=>tenSam(x,w))
    const decyzja=poprzednia.get(k.org,k.konto,w.id,w.partia)
    const kolizje=m.wpisy.filter(x=>!tenSam(w,x)&&pokrycie(w,x))
    const wynik=decyzja&&JSON.parse(decyzja.wynik)
    if(wynik)wymagaj(wynik.stan==='duplikat'?
      kolizje.some(x=>x.id===wynik.wpis&&x.dostawca===wynik.dostawca):wpis?.partia===w.partia,409)
    return {dziennik:m.wersja,stan:wynik?wynik.stan:wpis?'korekta':'nowy',
      kolizje:kolizje.map(({dostawca,id,dzien,metry})=>({dostawca,wpis:id,dzien,metry}))}
  }
  function port(p){
    return {kontekst:s=>p.kontekst(s),wykonaj:(...args)=>p.wykonaj(...args),
      zatwierdz:(s,ref,potwierdz)=>zatwierdz(p,s,ref,potwierdz)}
  }
  const ostatni=db.prepare("SELECT zapis FROM przyjete_importy WHERE org=? AND konto=? AND dostawca='fit' AND id=? ORDER BY wersja DESC LIMIT 1")
  function wlasny(org,konto,id){
    const w=ostatni.get(org,konto,id)
    return w&&JSON.parse(w.zapis)
  }
  return {wlasny,odczyt,telefon,popraw,port,podglad,rozstrzygnij,wycofaj}
}
