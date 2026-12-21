import {createHash} from 'node:crypto'
import {aktywnosci} from './reguly.mjs'

const nazwa=x=>typeof x==='string'&&/^[a-z0-9_-]{1,48}$/.test(x)
function sprawdz(ok,kod=409){
  if(!ok)throw Object.assign(Error('Odmowa odczytu rewizji Heritage'),{kod})
}
const skrot=dane=>createHash('sha256').update(JSON.stringify(dane)).digest('hex')
const zakresy=['sport','pisanie','pojedynek','akcja']

// synchroniczna projekcja serwera (również wewnątrz transakcji społeczności).
// Nie przyjmuj funkcji dostępu, kluczy organizacji ani zakresu z JSON klienta.
export function portAktywnosci(db,{autoryzuj,pobierz,zegar=Date.now}){
  db.exec(`CREATE TABLE IF NOT EXISTS heritage_rewizje(
    org TEXT,konto TEXT,zakres TEXT,wersja INTEGER,liczba INTEGER,skrot TEXT,
    PRIMARY KEY(org,konto,zakres))`)
  const ostatni=db.prepare('SELECT * FROM heritage_rewizje WHERE org=? AND konto=? AND zakres=?')
  const zapisz=db.prepare('INSERT INTO heritage_rewizje VALUES(?,?,?,?,?,?) ON CONFLICT(org,konto,zakres) DO UPDATE SET wersja=excluded.wersja,liczba=excluded.liczba,skrot=excluded.skrot WHERE wersja=? AND skrot=?')
  let zajety=false
  function osobno(fn){
    sprawdz(!zajety)
    zajety=true
    try{return fn()}finally{zajety=false}
  }
  return (sesja,zakres)=>osobno(()=>odczyt(sesja,zakres))
  function odczyt(sesja,zakres,oczekiwana){
    sprawdz(zakresy.includes(zakres),403)
    function kontekst(){
      const k=autoryzuj(sesja)
      sprawdz(k&&nazwa(k.org)&&nazwa(k.konto)&&nazwa(k.uzytkownik)&&
        Number.isSafeInteger(k.rewizja)&&k.rewizja>=0&&Array.isArray(k.prawa)&&k.prawa.includes(zakres),403)
      return Object.freeze({org:k.org,konto:k.konto,uzytkownik:k.uzytkownik,rewizja:k.rewizja,zakres})
    }
    const k=kontekst()
    const potwierdz=()=>sprawdz(JSON.stringify(kontekst())===JSON.stringify(k),403)
    const m=pobierz(k)
    potwierdz()
    sprawdz(m?.org===k.org&&m.konto===k.konto&&m.zakres===zakres&&m.kompletna===true&&
      Number.isSafeInteger(m.wersja)&&m.wersja>=0&&Array.isArray(m.zmiany))
    if(oczekiwana!==undefined)sprawdz(m.wersja===oczekiwana)
    const unikalne=new Map()
    for(const z of m.zmiany){
      sprawdz(z?.org===k.org&&z.konto===k.konto&&z.zatwierdzona===true&&nazwa(z.id))
      sprawdz(!Object.hasOwn(z,'jednostka')||z.jednostka==='m')
      const {id,wersja,utc,metry,typ,aktywna,zrodlo,ext=null}=z
      const w={id,wersja,utc,metry,typ,aktywna,zrodlo}
      if(zakres==='sport'||zakres==='pojedynek')w.sekundy=z.sekundy??null
      if(zakres==='sport')w.feel=z.feel??null
      if(zakres==='akcja')w.ext=ext
      const klucz=id+':'+wersja
      const stara=unikalne.get(klucz)
      if(stara)sprawdz(JSON.stringify(w)===JSON.stringify(stara))
      else unikalne.set(klucz,Object.freeze(w))
    }
    const zmiany=Object.freeze([...unikalne.values()])
    try{aktywnosci(zmiany,zegar())}catch{sprawdz(false)}
    // Lista jest uporządkowana i dopisywana. Zmiana historii wymaga nowej rewizji.
    const klucz=[k.org,k.konto,zakres]
    potwierdz()
    const prev=ostatni.get(...klucz)
    const hash=skrot(zmiany)
    if(prev){
      sprawdz(m.wersja>=prev.wersja&&zmiany.length>=prev.liczba&&
        (zmiany.length===prev.liczba?hash:skrot(zmiany.slice(0,prev.liczba)))===prev.skrot)
      if(m.wersja===prev.wersja)sprawdz(hash===prev.skrot)
    }
    const wersja=m.wersja
    if(oczekiwana!==undefined){
      sprawdz(prev?.wersja===wersja&&prev.skrot===hash)
      return hash
    }
    if(!prev||prev.wersja!==wersja){
      const r=zapisz.run(...klucz,wersja,zmiany.length,hash,prev?.wersja??null,prev?.skrot??null)
      sprawdz(r.changes===1)
    }
    function sprawdzAktualnosc(){
      osobno(()=>{
        potwierdz()
        sprawdz(odczyt(sesja,zakres,wersja)===hash)
        potwierdz()
      })
    }
    return Object.freeze({...k,wersja,zmiany,sprawdzAktualnosc})
  }
}
