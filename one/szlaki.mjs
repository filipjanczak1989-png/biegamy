import {poprawny,trasa} from './world/atlas.mjs'
function sprawdz(ok){if(!ok)throw Object.assign(Error('World'),{kod:400})}
export function szlakiOne(db,poziom=()=>1){
  db.exec('CREATE TABLE IF NOT EXISTS u3_stan(org TEXT,konto TEXT,dane TEXT,PRIMARY KEY(org,konto))')
  db.exec('CREATE TABLE IF NOT EXISTS u3_czas(org TEXT,konto TEXT,szlak TEXT,czas REAL,slad TEXT,PRIMARY KEY(org,konto,szlak))')
  db.exec('CREATE TABLE IF NOT EXISTS u3_odcinki(org TEXT,konto TEXT,szlak TEXT,nr INTEGER,czas REAL,PRIMARY KEY(org,konto,szlak,nr))')
  const dodaj=db.prepare('INSERT INTO u3_odcinki VALUES(?,?,?,?,?) ON CONFLICT(org,konto,szlak,nr) DO UPDATE SET czas=min(czas,excluded.czas)')
  return (k,q)=>{
    const {org,konto,rola}=k
    sprawdz(org&&konto&&rola==='zawodnik')
    const ja=[org,konto]
    const stan=JSON.parse(db.prepare('SELECT dane FROM u3_stan WHERE org=? AND konto=?').get(...ja)?.dane??'{}')
    const zapisz=()=>db.prepare('INSERT OR REPLACE INTO u3_stan VALUES(?,?,?)').run(...ja,JSON.stringify(stan))
    if(q.op==='ulubione'){
      sprawdz(trasa(q.droga))
      const inne=(stan.ulubione??[]).filter(d=>d.join()!==q.droga.join())
      stan.ulubione=q.usun?inne:[q.droga,...inne].slice(0,12)
      zapisz()
    }else if(q.op==='klub'){
      sprawdz(typeof q.klub==='string'&&(!q.klub||/^[A-Z0-9-]{3,18}$/.test(q.klub))&&['miedz','turkus','zloto'].includes(q.ramka))
      const prog=['miedz','turkus','zloto'].indexOf(q.ramka)+1
      if(prog>1&&q.ramka!==stan.ramka)sprawdz(poziom(k)>=prog)
      stan.klub=q.klub
      stan.ramka=q.ramka
      zapisz()
    }else if(q.op==='duch'){
      const {klucz,slad}=q
      sprawdz(typeof klucz==='string'&&/^(polska|iten|gory|morze|miasto|stadion)\/(trening|rower|dzieci|przygoda)\/(klawisze|symulator|ruch)\/(true|false)$/.test(klucz))
      sprawdz(Array.isArray(slad)&&slad.length===161&&slad[0]===0&&slad.every((t,i)=>Number.isFinite(t)&&t<1e6&&(!i||t-slad[i-1]>=5/18-.00001)))
      db.exec('SAVEPOINT zapis_ducha')
      try{
        db.prepare('INSERT INTO u3_czas VALUES(?,?,?,?,?) ON CONFLICT(org,konto,szlak) DO UPDATE SET czas=min(czas,excluded.czas),slad=excluded.slad').run(...ja,klucz,slad[160],JSON.stringify(slad))
        for(let nr=0;nr<4;nr++)dodaj.run(...ja,klucz,nr,slad[40*nr+40]-slad[40*nr])
        db.exec('RELEASE zapis_ducha')
      }catch(err){
        db.exec('ROLLBACK TO zapis_ducha; RELEASE zapis_ducha')
        throw err
      }
    }else if(q.op==='etap'){
      const z=q.z
      sprawdz(z===null||poprawny(z))
      for(const [x,pola] of [[z?.punkt,['m','t']],[z?.kursor,['nr','m','t','metry','czas','wersja']]]){
        if(x!==undefined)sprawdz(x&&Object.keys(x).length===pola.length&&pola.every(k=>Number.isFinite(x[k])&&x[k]>=0&&x[k]<=2**32))
      }
      if(z?.punkt)sprawdz(z.punkt.m<800&&z.punkt.t<=1e6&&z.punkt.m<=18*z.punkt.t+.001)
      if(z?.kursor)sprawdz(Number.isInteger(z.kursor.nr)&&z.kursor.nr<=3000)
      if(z&&!z.punkt){
        stan.odwiedzone=[...new Set([...(stan.odwiedzone??[]),...z.droga])]
        stan.historia=[z.droga.at(-1),...(stan.historia??[])].slice(0,50)
        if(z.droga.length===z.n&&z.n>1)stan.trofea=[...new Set([...(stan.trofea??[]),z.n])]
      }
      stan.etap=z&&(z.punkt||z.droga.length<z.n)?{...(z.punkt?{punkt:z.punkt}:{}),...(z.kursor?{kursor:z.kursor}:{}),n:z.n,droga:z.droga,tryb:z.tryb,naped:z.naped,format:z.format,bez:z.bez,t:z.t,...(trasa(z.cel)?{cel:z.cel}:{})}:null
      zapisz()
    }else sprawdz(q.op==='stan')
    stan.duchy=db.prepare('SELECT szlak,czas,slad FROM u3_czas WHERE org=? AND konto=?').all(...ja)
    const rekordy=new Map(stan.duchy.map(d=>[d.szlak,d]))
    for(const r of db.prepare('SELECT szlak,nr,czas FROM u3_odcinki WHERE org=? AND konto=? ORDER BY nr').all(...ja)){
      const d=rekordy.get(r.szlak)
      if(d)(d.odcinki??=[])[r.nr]=r.czas
    }
    if(stan.klub){
      const params=[org,stan.klub]
      stan.zespol=db.prepare("SELECT count(*) n FROM u3_stan WHERE org=? AND json_extract(dane,'$.klub')=?").get(...params).n
      stan.ranking=db.prepare(`WITH wyniki AS (
        SELECT szlak,czas,c.konto=? moje,rank() OVER (PARTITION BY szlak ORDER BY czas) miejsce
        FROM u3_czas c JOIN u3_stan s USING(org,konto) WHERE org=? AND json_extract(dane,'$.klub')=?)
        SELECT * FROM wyniki WHERE miejsce<=3 OR moje ORDER BY szlak,czas LIMIT 150`).all(konto,...params)
      stan.cel=db.prepare("SELECT count(DISTINCT szlak) n FROM u3_czas JOIN u3_stan USING(org,konto) WHERE org=? AND json_extract(dane,'$.klub')=?").get(...params).n
    }
    return stan
  }
}
