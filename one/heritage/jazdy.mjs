import {AKTYWNOSCI,zZegarka} from '../rodzaje.mjs'
// Jazdy na rowerze z zegarka, ze startem i czasem. Telefon potrafi zapisać tę samą jazdę jako bieg, a wtedy nie liczy się ona do odznak biegowych.
// Jazda, którą osoba usunęła z dziennika, niczego nie wstrzymuje. Bez adaptera zegarka lista jest pusta.
export function jazdyZZegarka(db){
  const jest=t=>!!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t)
  return (p,s)=>{
    const k=p.kontekst(s)
    if(k.rola!=='zawodnik')throw Object.assign(Error(),{kod:403})
    if(!jest('intervals_aktywnosci'))return []
    const usuniete=new Set(jest('aktywnosci')?db.prepare('SELECT zegarek FROM aktywnosci a WHERE org=? AND konto=? AND zegarek IS NOT NULL AND aktywna=0 AND wersja=(SELECT max(wersja) FROM aktywnosci b WHERE (b.org,b.konto,b.id)=(a.org,a.konto,a.id))').all(k.org,k.konto).map(w=>w.zegarek):[])
    return db.prepare("SELECT id,dane FROM intervals_aktywnosci WHERE org=? AND konto=? AND stan='inna' AND brak IS NULL ORDER BY id").all(k.org,k.konto).filter(w=>!usuniete.has(w.id))
      .map(w=>JSON.parse(w.dane)).filter(d=>AKTYWNOSCI[zZegarka(d.nazwa)]?.grupa==='rower'&&Number.isSafeInteger(d.utc)&&d.czas>0).map(({utc,czas})=>({utc,czas}))
  }
}
