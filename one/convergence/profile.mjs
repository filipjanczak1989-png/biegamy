// Przydział numerów profili po stronie One. Tabela należy do One i leży w jego pliku SQLite,
// obok pozostałych tabel one_. To nie jest tożsamość: wyłącznie klucz składowania serii i importu.
const STALE=4
const stale=new Map([['bm/demo',1],['bm/b2',2],['klub/s1',3],['fit/f1',4]])
export const numeryStale=konto=>[...stale].filter(([k])=>k.split('/')[1]===konto).map(([,nr])=>nr)
export function przydzialProfili(db){
  db.exec('CREATE TABLE IF NOT EXISTS one_profile(org TEXT NOT NULL,konto TEXT NOT NULL,nr INTEGER NOT NULL UNIQUE,PRIMARY KEY(org,konto)) STRICT')
  const czytaj=db.prepare('SELECT nr FROM one_profile WHERE org=? AND konto=?')
  return function numer(org,konto){
    const staly=stale.get(org+'/'+konto)
    if(staly)return staly
    const jest=czytaj.get(org,konto)
    if(jest)return jest.nr
    db.exec('BEGIN IMMEDIATE')
    try{
      const nr=Math.max(STALE,db.prepare('SELECT coalesce(max(nr),0) n FROM one_profile').get().n)+1
      db.prepare('INSERT INTO one_profile VALUES(?,?,?)').run(org,konto,nr)
      db.exec('COMMIT')
      return nr
    }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
}
