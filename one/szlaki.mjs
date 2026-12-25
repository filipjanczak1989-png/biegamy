import {poprawny} from './world/atlas.mjs'
function sprawdz(ok){if(!ok)throw Object.assign(Error('World'),{kod:400})}
export function szlakiOne(db){
  db.exec('CREATE TABLE IF NOT EXISTS u3_stan(org TEXT,konto TEXT,dane TEXT,PRIMARY KEY(org,konto))')
  db.exec('CREATE TABLE IF NOT EXISTS u3_czas(org TEXT,konto TEXT,szlak TEXT,czas REAL,slad TEXT,PRIMARY KEY(org,konto,szlak))')
  return (k,q)=>{
    const {org,konto,rola}=k
    sprawdz(org&&konto&&rola==='zawodnik')
    const ja=[org,konto]
    const stan=JSON.parse(db.prepare('SELECT dane FROM u3_stan WHERE org=? AND konto=?').get(...ja)?.dane??'{}')
    const zapisz=()=>db.prepare('INSERT OR REPLACE INTO u3_stan VALUES(?,?,?)').run(...ja,JSON.stringify(stan))
    if(q.op==='duch'){
      const {klucz,slad}=q
      sprawdz(typeof klucz==='string'&&/^(polska|iten|gory|morze|miasto|stadion)\/(trening|rower|dzieci|przygoda)\/(klawisze|symulator|ruch)\/(true|false)$/.test(klucz))
      sprawdz(Array.isArray(slad)&&slad.length===161&&slad[0]===0&&slad.every((t,i)=>Number.isFinite(t)&&t<1e6&&(!i||t-slad[i-1]>=5/18-.00001)))
      db.prepare('INSERT INTO u3_czas VALUES(?,?,?,?,?) ON CONFLICT(org,konto,szlak) DO UPDATE SET czas=min(czas,excluded.czas),slad=excluded.slad').run(...ja,klucz,slad[160],JSON.stringify(slad))
    }else if(q.op==='etap'){
      const z=q.z
      sprawdz(z===null||poprawny(z))
      stan.etap=z&&{n:z.n,droga:z.droga,tryb:z.tryb,naped:z.naped,format:z.format,bez:z.bez,t:z.t}
      zapisz()
    }else sprawdz(q.op==='stan')
    stan.duchy=db.prepare('SELECT szlak,czas,slad FROM u3_czas WHERE org=? AND konto=?').all(...ja)
    return stan
  }
}
