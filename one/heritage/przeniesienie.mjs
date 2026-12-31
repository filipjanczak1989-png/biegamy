// Narzędzie offline. Baza docelowa jest izolowanym archiwum, bez publikacji.
import {DatabaseSync,backup} from 'node:sqlite'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import {existsSync} from 'node:fs'
import {probaMigracji} from './proba-migracji.mjs'
import {wymagaj} from './reguly.mjs'

const typy=['tablica','próba','wyzwanie','world']
const hash=x=>createHash('sha256').update(x).digest('hex')
const klucz=z=>JSON.stringify([z.org,z.athlete,z.rodzaj,z.id])
function przygotuj({konta,zdarzenia}){
  probaMigracji(konta,zdarzenia)
  const rekordy=new Map()
  for(const z of zdarzenia){
    wymagaj(typy.includes(z.rodzaj)&&z.proba===true&&z.autor?.trim()&&
      ['grupa','prywatny','znajomi','publiczny'].includes(z.widocznosc)&&
      (z.rodzaj!=='tablica'||z.widocznosc==='grupa')&&
      (z.rodzaj!=='world'||z.widocznosc==='prywatny'))
    const id=klucz(z),tekst=JSON.stringify(z)
    wymagaj(isDeepStrictEqual(JSON.parse(tekst),z))
    wymagaj(!rekordy.has(id)||rekordy.get(id)===tekst)
    rekordy.set(id,tekst)
  }
  wymagaj(rekordy.size>0)
  return rekordy
}
const podpisPartii=mapa=>hash(JSON.stringify([...mapa].sort(([a],[b])=>a<b?-1:a>b?1:0)))
const wersja=db=>db.prepare('PRAGMA user_version').get().user_version
function sprawdz(db){
  wymagaj(db.prepare('PRAGMA application_id').get().application_id===72612026&&
    [1,2].includes(wersja(db))&&db.prepare('PRAGMA integrity_check').get().integrity_check==='ok')
  const partie=new Map(db.prepare('SELECT nazwa,podpis FROM partie').all().map(p=>[p.nazwa,{podpis:p.podpis,wpisy:[]}]))
  const v=wersja(db)
  for(const z of db.prepare('SELECT * FROM archiwum').iterate()){
    wymagaj(partie.has(z.partia)&&z.id===klucz(JSON.parse(z.dane))&&(v===1||z.skrot===hash(z.dane)))
    partie.get(z.partia).wpisy.push([z.id,z.dane])
  }
  for(const p of partie.values())wymagaj(p.wpisy.length&&podpisPartii(p.wpisy)===p.podpis)
}
function atomowo(db,fn){
  db.exec('BEGIN IMMEDIATE')
  try{
    sprawdz(db)
    const r=fn()
    sprawdz(db)
    db.exec('COMMIT')
    return r
  }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
}

export function archiwum(plik){
  const nowa=!existsSync(plik)
  const db=new DatabaseSync(plik)
  try{
    if(nowa)db.exec(`BEGIN IMMEDIATE;
      CREATE TABLE archiwum(id TEXT PRIMARY KEY,dane TEXT NOT NULL,partia TEXT NOT NULL) STRICT;
      CREATE TABLE partie(nazwa TEXT PRIMARY KEY,podpis TEXT NOT NULL) STRICT;
      PRAGMA application_id=72612026; PRAGMA user_version=1; COMMIT`)
    sprawdz(db)
  }catch(e){db.close();throw e}
  function schemat(v){
    atomowo(db,()=>{
      wymagaj([1,2].includes(v))
      if(wersja(db)===v)return
      if(v===2){
        db.exec('ALTER TABLE archiwum ADD COLUMN skrot TEXT')
        const u=db.prepare('UPDATE archiwum SET skrot=? WHERE id=?')
        for(const z of db.prepare('SELECT id,dane FROM archiwum').all())u.run(hash(z.dane),z.id)
        db.exec('PRAGMA user_version=2')
      }else db.exec('ALTER TABLE archiwum DROP COLUMN skrot; PRAGMA user_version=1')
    })
  }
  function porownaj(zrodlo){
    const oczekiwane=przygotuj(zrodlo)
    sprawdz(db)
    const inne=[],nadmiar=[]
    for(const z of db.prepare('SELECT id,dane FROM archiwum ORDER BY id').iterate()){
      if(!oczekiwane.has(z.id))nadmiar.push(z.id)
      else if(oczekiwane.get(z.id)!==z.dane)inne.push(z.id)
      oczekiwane.delete(z.id)
    }
    return {brak:[...oczekiwane.keys()].sort(),inne,nadmiar}
  }
  function przenies(partia,zrodlo,poZapisie=()=>{}){
    wymagaj(typeof partia==='string'&&partia.trim())
    const mapa=przygotuj(zrodlo)
    const podpis=podpisPartii(mapa)
    return atomowo(db,()=>{
      const znana=db.prepare('SELECT podpis FROM partie WHERE nazwa=?').get(partia)
      wymagaj(!znana||znana.podpis===podpis)
      if(!znana)db.prepare('INSERT INTO partie VALUES(?,?)').run(partia,podpis)
      const nowy=wersja(db)===2
      const dodaj=db.prepare('INSERT INTO archiwum VALUES(?,?,?'+(nowy?',?':'')+')')
      const szukaj=db.prepare('SELECT dane,partia FROM archiwum WHERE id=?')
      let ile=0
      for(const [id,dane] of mapa){
        const z=szukaj.get(id)
        if(z){wymagaj(z.partia===partia&&z.dane===dane);continue}
        wymagaj(!znana)
        dodaj.run(id,dane,partia,...(nowy?[hash(dane)]:[]))
        poZapisie(++ile)
      }
      return ile
    })
  }
  function cofnij(partia){
    return atomowo(db,()=>{
      const n=db.prepare('DELETE FROM archiwum WHERE partia=?').run(partia).changes
      db.prepare('DELETE FROM partie WHERE nazwa=?').run(partia)
      return n
    })
  }
  async function kopia(cel){
    wymagaj(!existsSync(cel))
    sprawdz(db)
    await backup(db,cel)
    const k=new DatabaseSync(cel,{readOnly:true})
    try{sprawdz(k)}finally{k.close()}
  }
  return {przenies,porownaj,schemat,kopia,cofnij,zamknij:()=>db.close()}
}
