import {autoryzacjaHeritage} from '../genesis/most-heritage.mjs'
import {wymagaj} from './reguly.mjs'
import {rozlicz} from '../akcje.mjs'
import {odczytAkcji,tabeleAkcji,zachowajPrzyUsunieciu} from './akcje.mjs'
import {odcisk} from '../hosting/usuniecia.mjs'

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
  tabeleAkcji(db)
  // V3 przechowywało też metry. Przy dwóch istniejących saldach wymagamy uzgodnienia.
  db.exec('SAVEPOINT migracja_sum')
  try{
    db.exec(`INSERT INTO heritage_akcja_odeszli SELECT org,id,metry FROM u3_suma WHERE metry>0;
      UPDATE u3_suma SET metry=0 WHERE metry>0;
      RELEASE migracja_sum`)
  }catch(e){
    db.exec('ROLLBACK TO migracja_sum; RELEASE migracja_sum')
    throw e
  }
  const suma=(org,id)=>({
    metry:db.prepare('SELECT metry FROM heritage_akcja_odeszli WHERE org=? AND id=?').get(org,id)?.metry??0,
    n:db.prepare('SELECT n FROM u3_suma WHERE org=? AND id=?').get(org,id)?.n??0
  })
  // Tylko syntetyczny host w pamięci. Zapis uczestnictwa i pokwitowanie należą do jednej transakcji.
  function odlacz(e,m,usunZapis,teraz){
    wymagaj(db.isTransaction&&m.org===e.org&&m.zakres==='akcja'&&e.zatwierdzone===true)
    m.sprawdzAktualnosc()
    db.exec('SAVEPOINT wklad_osoby')
    try{
      const otwarte=rozlicz(e.okno,[],teraz).stan==='otwarte'
      if(otwarte){
        const raport=odczytAkcji(db,{wydarzenie:()=>e,zegar:()=>teraz,odczyt:()=>m})
        const zachowaj=zachowajPrzyUsunieciu({
          akcjeOsoby:()=>[{raport,upowaznienie:e.id,uchwyt:m.konto}],
          znak:k=>odcisk(k).toUpperCase()
        })
        zachowaj(m.konto)
      }
      if(usunZapis(m.org,e.id,m.konto)!==1){
        db.exec('ROLLBACK TO wklad_osoby; RELEASE wklad_osoby')
        return false
      }
      if(otwarte)db.prepare('INSERT INTO u3_suma VALUES(?,?,0,1) ON CONFLICT(org,id) DO UPDATE SET n=n+1').run(e.org,e.id)
      db.exec('RELEASE wklad_osoby')
      return true
    }catch(err){
      db.exec('ROLLBACK TO wklad_osoby; RELEASE wklad_osoby')
      throw err
    }
  }
  return {suma,odlacz}
}
