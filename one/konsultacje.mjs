import {data,dodaj,dzis} from './plan-zawodnika.mjs'

// Konsultacje umówione przez trenera poza studiem: dzień, godzina, czas i forma. Studio ma na to treningi indywidualne w swoim grafiku.
// Stoją w tym samym kalendarzu co reszta (kalendarz-osoby.mjs), u trenera i u zawodnika. Bez tematu i bez notatek, żeby nikt nie wpisał tu zdrowia.
// Umówić się mogą dwie osoby, które mogą ze sobą rozmawiać (platforma.rozmowa). Tabela powstaje z pierwszą konsultacją, więc na serwerze,
// na którym nikt ich nie używa, poprzednie wydanie otworzy bazę bez pytania o zapisy.
const odmowa=(ok,kod=400)=>{if(!ok)throw Object.assign(Error('Sprawdź dane konsultacji.'),{kod})}
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const liczba=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b
export const FORMY=['telefon','wideo','spotkanie','wspólny trening']
const LIMIT=200,NAPRZOD=365
export const TABELA_KONSULTACJI=`CREATE TABLE IF NOT EXISTS konsultacje(
  org TEXT NOT NULL,konto TEXT NOT NULL,trener TEXT NOT NULL,id TEXT NOT NULL,wersja INTEGER NOT NULL,dzien TEXT NOT NULL,od INTEGER NOT NULL,minuty INTEGER NOT NULL,
  forma TEXT NOT NULL,odwolal TEXT CHECK(odwolal IN ('trener','zawodnik')),zapisano INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT`

export function konsultacje(db){
  const jest=()=>!!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='konsultacje'").get()
  const jedna=(org,id)=>jest()?db.prepare('SELECT * FROM konsultacje WHERE org=? AND id=?').get(org,id):undefined
  function strona(p,s){
    const k=p.kontekst(s)
    odmowa(['trener','zawodnik'].includes(k.rola)&&!k.zablokowane,403)
    return k
  }
  // Trener widzi konsultacje tylko z tymi, z którymi dziś współpracuje. Zawodnik swoje: przyszłe z obecnym trenerem, minione wszystkie.
  function wTygodniu(p,s,od,koniec){
    const k=strona(p,s)
    if(!jest())return []
    const teraz=dzis(),trener=k.rola==='trener'
    return db.prepare(`SELECT * FROM konsultacje WHERE org=? AND ${trener?'trener':'konto'}=? AND dzien BETWEEN ? AND ? ORDER BY dzien,od,id`).all(k.org,k.konto,od,koniec)
      .filter(w=>wspolpraca(p,s,w)||!trener&&w.dzien<teraz)
      .map(w=>({id:w.id,wersja:w.wersja,dzien:w.dzien,od:w.od,minuty:w.minuty,forma:w.forma,odwolal:w.odwolal,...(trener?{zawodnik:w.konto,z:p.nazwaPodopiecznego(s,w.konto)}:{})}))
  }
  function wspolpraca(p,s,w){
    try{return p.rozmowa(s,w.konto)===w.trener}catch(e){if(e.kod===403)return false;throw e}
  }
  const transakcja=fn=>{
    db.exec('BEGIN IMMEDIATE')
    try{const w=fn();db.exec('COMMIT');return w}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  function umowKonsultacje(p,s,q){
    const k=strona(p,s),teraz=dzis()
    odmowa(k.rola==='trener',403)
    odmowa(klucze(q,'id','wersja','zawodnik','dzien','od','minuty','forma')&&typeof q.id==='string'&&/^[a-f0-9]{32}$/.test(q.id)&&liczba(q.wersja,0,1e9))
    odmowa(typeof q.zawodnik==='string'&&data(q.dzien)&&liczba(q.od,0,1435)&&q.od%5===0&&liczba(q.minuty,10,240)&&q.minuty%5===0&&q.od+q.minuty<=1440&&FORMY.includes(q.forma))
    odmowa(wspolpraca(p,s,{konto:q.zawodnik,trener:k.konto}),403)
    db.exec(TABELA_KONSULTACJI)
    return transakcja(()=>{
      const byl=jedna(k.org,q.id),tresc=['dzien','od','minuty','forma']
      odmowa(!byl||byl.trener===k.konto&&byl.konto===q.zawodnik,403)
      if(byl&&byl.wersja===q.wersja+1&&!byl.odwolal&&tresc.every(n=>byl[n]===q[n]))return {wersja:byl.wersja,ponowienie:true}
      odmowa((byl?.wersja??0)===q.wersja&&!byl?.odwolal,409)
      odmowa(q.dzien>=teraz&&q.dzien<=dodaj(teraz,NAPRZOD),409)
      odmowa(byl||db.prepare('SELECT count(*) n FROM konsultacje WHERE org=? AND trener=? AND dzien>=?').get(k.org,k.konto,teraz).n<LIMIT,429)
      db.prepare('INSERT OR REPLACE INTO konsultacje VALUES(?,?,?,?,?,?,?,?,?,NULL,?)').run(k.org,q.zawodnik,k.konto,q.id,q.wersja+1,q.dzien,q.od,q.minuty,q.forma,Date.now())
      return {wersja:q.wersja+1,ponowienie:false}
    })
  }
  // Odwołać może każda ze stron. Wpis zostaje z informacją, kto odwołał, żeby druga osoba nie czekała.
  function odwolajKonsultacje(p,s,q){
    const k=strona(p,s)
    odmowa(klucze(q,'id','wersja')&&typeof q.id==='string'&&liczba(q.wersja,1,1e9))
    return transakcja(()=>{
      const w=jedna(k.org,q.id)
      odmowa(w&&w[k.rola==='trener'?'trener':'konto']===k.konto&&wspolpraca(p,s,w),404)
      if(w.odwolal===k.rola&&w.wersja===q.wersja+1)return {wersja:w.wersja,ponowienie:true}
      odmowa(w.wersja===q.wersja&&!w.odwolal&&w.dzien>=dzis(),409)
      db.prepare('UPDATE konsultacje SET odwolal=?,wersja=wersja+1,zapisano=? WHERE org=? AND id=?').run(k.rola,Date.now(),k.org,q.id)
      return {wersja:q.wersja+1,ponowienie:false}
    })
  }
  return {wTygodniu,polecenia:{umowKonsultacje,odwolajKonsultacje}}
}
