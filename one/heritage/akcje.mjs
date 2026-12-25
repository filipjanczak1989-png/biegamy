import {kluczDaty} from './dzien.mjs'
import {rozlicz,kamienie} from '../akcje.mjs'
import {licznik} from './postep.mjs'
import {wymagaj} from './reguly.mjs'

// Organizator przekazuje zatwierdzone okno oraz uchwyty autoryzacji uczestników.
// Nigdy nie wystawiamy listy uczestników ani samego portu w HTTP.
export function odczytAkcji(db,{wydarzenie,odczyt,zegar=Date.now}){
  db.exec(`CREATE TABLE IF NOT EXISTS heritage_zamkniete(
    org TEXT,id TEXT,metry INTEGER,progi TEXT NOT NULL,PRIMARY KEY(org,id))`)
  const zamkniete=db.prepare('SELECT metry,progi FROM heritage_zamkniete WHERE org=? AND id=?')
  const zapisz=db.prepare('INSERT OR IGNORE INTO heritage_zamkniete VALUES(?,?,?,?)')
  return function raport(upowaznienie,grupy=null){
    const e=wydarzenie(upowaznienie)
    wymagaj(e?.zatwierdzone===true&&[e.org,e.id].every(x=>typeof x==='string'&&x.trim()))
    const klucz=[e.org,e.id]
    const archiwum=()=>{
      const w=zamkniete.get(...klucz)
      if(w)return {stan:'archiwum',metry:w.metry,progi:JSON.parse(w.progi),brutto:null}
    }
    const poprzedni=archiwum()
    if(poprzedni)return poprzedni
    const teraz=zegar(),o=e.okno
    wymagaj(typeof o.zamknieta==='boolean'&&typeof o.wystartowala==='boolean')
    const stan=rozlicz(o,[],teraz).stan
    const progi=e.progi??[]
    kamienie(o.celM,null,progi)
    if(stan==='archiwum'){
      // Wyłącznie ostateczny licznik organizatora, nigdy rekonstrukcja z obecnych aktywności.
      const metry=e.metryKoncowe??null
      wymagaj(metry===null||Number.isSafeInteger(metry)&&metry>=0)
      zapisz.run(...klucz,metry,JSON.stringify(progi))
      return archiwum()
    }
    if(stan!=='otwarte')return {stan,metry:null,progi,brutto:null}
    wymagaj(Array.isArray(e.uczestnicy))
    const osoby=new Map(),brutto={gps:0,sprzet:0,recznie:0}
    const migawki=[]
    for(const uchwyt of e.uczestnicy){
      const m=odczyt(uchwyt,'akcja')
      wymagaj(m.zakres==='akcja'&&m.org===e.org&&!osoby.has(m.konto))
      migawki.push(m)
      osoby.set(m.konto,m.zmiany)
      // Bramki typu i dostawcy pochodzą z One. Limit działa wspólnie na osobę i dzień.
      for(const zrodlo of Object.keys(brutto)){
        const wybrane=m.zmiany.filter(z=>z.zrodlo===zrodlo)
        brutto[zrodlo]+=rozlicz({...o,limitM:Number.MAX_SAFE_INTEGER},wybrane,teraz).metry
        wymagaj(Number.isSafeInteger(brutto[zrodlo]))
      }
    }
    const podzial=grupy?new Map():null
    const wynik=licznik(o,osoby,teraz,progi,podzial)
    for(const m of migawki)m.sprawdzAktualnosc()
    const po=wydarzenie(upowaznienie)
    wymagaj(po?.zatwierdzone===true&&po.org===e.org&&po.id===e.id&&
      Number.isSafeInteger(e.wersja)&&po.wersja===e.wersja&&rozlicz(po.okno,[],zegar()).stan==='otwarte')
    if(grupy)grupy([...podzial.values()])
    return {...wynik,brutto}
  }
}

// Zestawienie audytowe pozostaje w zakresie organizatora.
export function wyjasnij(raport){
  const {stan,brutto,metry}=raport
  if(stan!=='otwarte')return {stan,metry,zrodlo:stan==='archiwum'?'archiwum organizatora':'brak',wplata:null}
  const suma=brutto.gps+brutto.sprzet+brutto.recznie
  wymagaj(Number.isSafeInteger(suma)&&Number.isSafeInteger(metry)&&metry>=0&&metry<=suma)
  return {stan,brutto,ponadLimity:suma-metry,metry,wplata:null}
}

// Tylko własny wkład. Ewidencja kolejności rozdziela wspólny limit między
// ostatnie aktywne rewizje. Suma kontrolna musi być równa wynikowi One.
export function mojWklad(m,okno,teraz,k){
  wymagaj(m.org===k.org&&m.konto===k.konto&&m.zakres==='akcja')
  m.sprawdzAktualnosc()
  const wynik=rozlicz(okno,m.zmiany,teraz)
  if(wynik.stan!=='otwarte')return {stan:wynik.stan,pozycje:[]}
  const wybrane=new Map(m.zmiany.map(z=>[z.id,z]))
  const dni=new Map(),pozycje=[]
  let suma=0
  for(const z of [...wybrane.values()].sort((a,b)=>a.utc-b.utc||a.id.localeCompare(b.id))){
    const brutto=rozlicz({...okno,limitM:Number.MAX_SAFE_INTEGER},[{...z,wersja:1}],teraz).metry
    if(!brutto)continue
    const dzien=kluczDaty(new Date(z.utc)),przed=dni.get(dzien)??0
    const metry=Math.min(brutto,okno.limitM-przed)
    dni.set(dzien,przed+metry)
    suma+=metry
    pozycje.push({id:z.id,wersja:z.wersja,dzien,zrodlo:z.zrodlo,brutto,metry})
  }
  wymagaj(suma===wynik.metry)
  m.sprawdzAktualnosc()
  return {stan:wynik.stan,metry:suma,pozycje}
}
