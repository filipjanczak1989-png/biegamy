import {projekcja,okresowe,wersja,wymagaj} from './reguly.mjs'
import {odzyskane,stanPrzeliczenia} from './przeliczenie.mjs'
import {ODZNAKI} from '../sport-science/odznaki-okresy.mjs'

const OKRESOWE=new Set(ODZNAKI)
// Pięć odznak, którym One od tej dostawy podaje fakty. Ich pierwsze przyznanie po włączeniu też idzie do podsumowania.
const NOWE_FAKTY=new Set(['pierwszy_start','stary_druh','pliszka','coach_whisperer','spam_friend'])

const pamiec=new WeakMap()
function ewaluator(db,org,konto){
  if(!pamiec.has(db))pamiec.set(db,new Map())
  const mapa=pamiec.get(db),id=JSON.stringify([org,konto])
  if(!mapa.has(id)){
    if(mapa.size>=128)mapa.delete(mapa.keys().next().value)
    mapa.set(id,projekcja())
  }
  return mapa.get(id)
}
// Jeden właściciel wybrany przez serwer. Historia przyznań jest monotoniczna.
// Kolejna ocena pokazuje aktualny stan reguł niezależnie od historii.
export function historia(db,{org,konto}){
  wymagaj([org,konto].every(x=>typeof x==='string'&&x.trim()))
  utworzTabeleOdznak(db)
  const ostatnia=db.prepare('SELECT * FROM heritage_oceny WHERE org=? AND konto=? ORDER BY nr DESC LIMIT 1')
  const dodaj=db.prepare('INSERT INTO heritage_oceny VALUES(?,?,?,?,?,?)')
  const medal=db.prepare('INSERT INTO heritage_medale VALUES(?,?,?,?,?) ON CONFLICT(org,konto,id) DO NOTHING')
  let dopisz=null
  const dopiszOdzyskana=(...a)=>(dopisz??=db.prepare('INSERT INTO heritage_odzyskane VALUES(?,?,?,?,?,?,?) ON CONFLICT DO NOTHING')).run(...a)
  function odczyt(){
    const lista=db.prepare('SELECT id,nr,czas FROM heritage_medale WHERE org=? AND konto=? ORDER BY nr,id').all(org,konto)
    const decyzje=db.prepare('SELECT id,stan,czas,nr,podstawa FROM heritage_decyzje LEFT JOIN heritage_podstawy USING(nr) WHERE org=? AND konto=? ORDER BY nr').all(org,konto)
    for(const b of lista){
      b.decyzje=decyzje.filter(d=>d.id===b.id)
      b.stan=b.decyzje.at(-1)?.stan??'ważna'
    }
    const p=ostatnia.get(org,konto)
    return {lista,nr:p?.nr??0,spelnione:p?JSON.parse(p.wynik):[]}
  }
  async function ocen({nr,teraz,zmiany,fakty,sprawdz,rowery=[],bezPowtorzen=false}){
    wymagaj(Number.isSafeInteger(nr)&&nr>0)
    const dotychczas=await ewaluator(db,org,konto)(zmiany,teraz,fakty),przeliczenie=stanPrzeliczenia(db)
    // Przy czynnym przeliczeniu odznaki okresowe daje tylko nowa ocena. Dawna liczyłaby ten sam bieg z dwóch urządzeń dwa razy.
    const kiedy=przeliczenie?.stan==='czynne'?okresowe(zmiany,teraz,rowery):null
    const ids=kiedy?[...dotychczas.filter(id=>!OKRESOWE.has(id)),...kiedy.keys()].sort():dotychczas
    const wynik=JSON.stringify(ids)
    db.exec('BEGIN IMMEDIATE')
    try{
      sprawdz?.()
      wymagaj(JSON.stringify(stanPrzeliczenia(db))===JSON.stringify(przeliczenie))
      const p=ostatnia.get(org,konto),pierwsze=!!kiedy&&!!p&&p.czas<przeliczenie.od
      if(nr===p?.nr)wymagaj(wynik===p.wynik&&teraz===p.czas&&wersja===p.reguly)
      else{
        wymagaj(nr===(p?.nr??0)+1&&(!p||teraz>=p.czas))
        if(!bezPowtorzen||pierwsze||p?.wynik!==wynik||p.reguly!==wersja)dodaj.run(org,konto,nr,teraz,wersja,wynik)
        for(const id of ids){
          const czas=kiedy?.get(id)??teraz,nowa=medal.run(org,konto,id,nr,czas).changes>0
          if(nowa&&(kiedy?.get(id)<przeliczenie?.od||pierwsze&&NOWE_FAKTY.has(id)))dopiszOdzyskana(org,konto,id,nr,czas,teraz,dotychczas.includes(id)?1:0)
        }
      }
      db.exec('COMMIT')
    }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
    return odczyt()
  }
  // Powtórny podgląd tej samej oceny nie tworzy zdarzenia. Wersja źródła i
  // numer decyzji są niezależne (np. po zmianie tygodnia, relacji lub roku).
  async function ocenMigawke(m,teraz,fakty,rowery=[]){
    wymagaj(m.org===org&&m.konto===konto&&m.zakres==='sport')
    const p=odczyt()
    // Pomiar do wyjaśnienia nie daje odznaki, bo odznaka zostaje na zawsze. Po wyjaśnieniu ten sam bieg liczy się od razu, z datą treningu tam, gdzie reguła ją zna.
    const czeka=new Set([...new Map(m.zmiany.map(z=>[z.id,z])).values()].filter(z=>z.doWyjasnienia).map(z=>z.id))
    return ocen({nr:p.nr+1,teraz,zmiany:m.zmiany.filter(z=>!czeka.has(z.id)).map(z=>z.bezTypuFIT?{...z,typ:'Wybieganie'}:z),fakty,rowery,sprawdz:m.sprawdzAktualnosc,
      bezPowtorzen:true})
  }
  // Wyłącznie dla zaufanego rozjemcy. Nie wystawiaj jako polecenia zawodnika.
  function decyzja(autoryzuj,{id,stan,powod,czas,poprzednia,podstawa='ocena'}){
    wymagaj(['ocena','korekta','nadużycie','odwołanie'].includes(podstawa)&&
      (podstawa!=='nadużycie'||stan==='unieważniona'))
    wymagaj(['ważna','zakwestionowana','unieważniona'].includes(stan)&&
      typeof powod==='string'&&powod.trim()&&Number.isSafeInteger(czas))
    db.exec('BEGIN IMMEDIATE')
    try{
      const autor=autoryzuj({org,konto,id,podstawa,stan})
      wymagaj(typeof autor==='string'&&autor.trim())
      const b=odczyt().lista.find(b=>b.id===id),d=b?.decyzje.at(-1)
      wymagaj(b&&poprzednia===(d?.nr??0)&&czas>=(d?.czas??b.czas))
      const r=db.prepare('INSERT INTO heritage_decyzje(org,konto,id,stan,czas,autor,powod) VALUES(?,?,?,?,?,?,?)')
        .run(org,konto,id,stan,czas,autor,powod)
      db.prepare('INSERT INTO heritage_podstawy VALUES(?,?)').run(r.lastInsertRowid,podstawa)
      db.exec('COMMIT')
    }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  return {ocen,ocenMigawke,odczyt,decyzja,odzyskane:()=>odzyskane(db,org,konto)}
}

export function utworzTabeleOdznak(db){
  db.exec(`CREATE TABLE IF NOT EXISTS heritage_decyzje(
    nr INTEGER PRIMARY KEY,org TEXT,konto TEXT,id TEXT,stan TEXT,czas INTEGER,autor TEXT,powod TEXT);
    CREATE TABLE IF NOT EXISTS heritage_podstawy(
    nr INTEGER PRIMARY KEY,podstawa TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS decyzje_konta ON heritage_decyzje(org,konto,id,nr);
    CREATE TABLE IF NOT EXISTS heritage_oceny(
    org TEXT,konto TEXT,nr INTEGER,czas INTEGER,reguly TEXT,wynik TEXT,
    PRIMARY KEY(org,konto,nr));
    CREATE TABLE IF NOT EXISTS heritage_medale(
    org TEXT,konto TEXT,id TEXT,nr INTEGER,czas INTEGER,PRIMARY KEY(org,konto,id))`)
}
