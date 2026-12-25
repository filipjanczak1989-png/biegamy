import {poprawny} from './world/atlas.mjs'
function sprawdz(ok){if(!ok)throw Object.assign(Error('World'),{kod:400})}
export function szlakiOne(db){
  db.exec('CREATE TABLE IF NOT EXISTS u3_stan(org TEXT,konto TEXT,dane TEXT,PRIMARY KEY(org,konto))')
  return (k,q)=>{
    const {org,konto,rola}=k
    sprawdz(org&&konto&&rola==='zawodnik')
    const ja=[org,konto]
    const stan=JSON.parse(db.prepare('SELECT dane FROM u3_stan WHERE org=? AND konto=?').get(...ja)?.dane??'{}')
    const zapisz=()=>db.prepare('INSERT OR REPLACE INTO u3_stan VALUES(?,?,?)').run(...ja,JSON.stringify(stan))
    if(q.op==='etap'){
      const z=q.z
      sprawdz(z===null||poprawny(z))
      stan.etap=z&&{n:z.n,droga:z.droga,tryb:z.tryb,naped:z.naped,format:z.format,bez:z.bez,t:z.t}
      zapisz()
    }else sprawdz(q.op==='stan')
    return stan
  }
}
