import {autoryzacjaHeritage} from '../genesis/most-heritage.mjs'
import {wymagaj} from './reguly.mjs'
import {rozlicz} from '../akcje.mjs'

// Host łączy z dziennikOne. Uchwyty uczestników wystawia tylko serwer.
export function mostUlic(g,{sesja,dziennik,zgoda,zegar=Date.now}){
  const a=autoryzacjaHeritage(g,{sesja,zegar})
  return (u,zakres)=>{
    const kto=()=>{
      const k=a.aktywnosci(u.uchwyt)
      wymagaj(zakres==='akcja'&&k?.prawa.includes(zakres)&&u.org===k.org&&zgoda(k,u.akcja)===true)
      return k
    }
    const k=kto(),m=dziennik.odczyt(u.sesjaOne)
    wymagaj(k.org===m.org&&k.konto===m.konto)
    return {org:k.org,konto:k.konto,zakres,zmiany:m.zmiany.map(({id,wersja,aktywna,metry,typ,utc,zrodlo,ext})=>
      ({id,wersja,aktywna,metry,typ,utc,zrodlo,ext:ext??null})),sprawdzAktualnosc(){
        m.sprawdzAktualnosc()
        const p=kto()
        wymagaj(k.org===p.org&&k.konto===p.konto&&k.rewizja===p.rewizja)
      }}
  }
}
export function sumaPoUsunieciu(db){
  db.exec('CREATE TABLE IF NOT EXISTS u3_suma(org TEXT,id TEXT,metry INTEGER,n INTEGER,PRIMARY KEY(org,id))')
  const suma=(org,id)=>db.prepare('SELECT metry,n FROM u3_suma WHERE org=? AND id=?').get(org,id)??{metry:0,n:0}
  // W tej samej transakcji co jednorazowe usunięcie zapisu uczestnictwa.
  function odlacz(e,m,usunZapis,teraz){
    wymagaj(db.isTransaction&&m.org===e.org&&m.zakres==='akcja'&&e.zatwierdzone===true)
    const w=rozlicz(e.okno,m.zmiany,teraz)
    m.sprawdzAktualnosc()
    if(usunZapis(m.org,e.id,m.konto)!==1)return false
    if(w.stan==='otwarte'){
      wymagaj(Number.isSafeInteger(suma(e.org,e.id).metry+w.metry))
      db.prepare('INSERT INTO u3_suma VALUES(?,?,?,1) ON CONFLICT(org,id) DO UPDATE SET metry=metry+excluded.metry,n=n+1').run(e.org,e.id,w.metry)
    }
    return true
  }
  return {suma,odlacz}
}
