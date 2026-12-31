// Jedna kasa pomocnika: rozmowa, streszczenie i drugi czytnik, każde z osobną częścią limitu. Każda rezerwacja ma numer i przeżywa awarię procesu.
// Rezerwacja, której proces nie zdążył rozliczyć, nie znika i nie wisi bez końca: po starcie staje się „niepotwierdzona”, liczy się w swoim dniu
// po górnym oszacowaniu (dostawca mógł ją policzyć), a operator może ją rozliczyć kwotą z panelu dostawcy. Limity są dzienne i miesięczne, więc nic nie blokuje na stałe.
// ai:false wyłącza wszystkie wywołania modelu. Reguły ochrony, plan i rozmowa lokalna z tego pliku nie korzystają.
import {DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {koszt,gornySzacunekWejscia,CENNIK_HAIKU} from '../drugi-czytelnik/budzet.mjs'
export const RODZAJE=Object.freeze(['rozmowa','refleksja','czytnik'])
export const LIMITY_KASY=Object.freeze({dzienUSD:.25,miesiacUSD:3,osobaDzienUSD:.1,osobaMiesiacUSD:1,czytnikCzesc:.4})
const dzien=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(t),MIKRO=1e9
export function kasa({plik=':memory:',zegar=Date.now,limity={},ai=true}={}){
  const l={...LIMITY_KASY,...limity}
  for(const [n,v] of Object.entries(l))if(!(v>=0)||!Number.isFinite(v))throw Error('kasa: limit '+n)
  if(l.czytnikCzesc>=1)throw Error('kasa: czytnik nie może zabrać całego limitu')
  const db=new DatabaseSync(plik,{timeout:3000}),proces=randomUUID()
  db.exec(`PRAGMA synchronous=FULL;
    CREATE TABLE IF NOT EXISTS kasa(nr INTEGER PRIMARY KEY AUTOINCREMENT,osoba TEXT NOT NULL,rodzaj TEXT NOT NULL,dzien TEXT NOT NULL,rezerwa INTEGER NOT NULL,koszt INTEGER,stan TEXT NOT NULL,proces TEXT NOT NULL,zmiana INTEGER NOT NULL) STRICT;
    CREATE INDEX IF NOT EXISTS kasa_dzien ON kasa(dzien);
    CREATE TABLE IF NOT EXISTS kasa_ustawienia(k TEXT PRIMARY KEY,v TEXT NOT NULL) STRICT`)
  // Proces kasy jest jeden, więc każda otwarta rezerwacja innego procesu to ślad awarii.
  const porzucone=db.prepare("UPDATE kasa SET stan='niepotwierdzona',zmiana=? WHERE stan='otwarta' AND proces<>?").run(zegar(),proces).changes
  const czytaj=k=>JSON.parse(db.prepare('SELECT v FROM kasa_ustawienia WHERE k=?').get(k)?.v??'null'),pisz=(k,v)=>db.prepare('INSERT OR REPLACE INTO kasa_ustawienia VALUES(?,?)').run(k,JSON.stringify(v))
  // Zegar cofnięty na komputerze nie otwiera nowego dnia: liczy się najpóźniejszy dzień, jaki kasa widziała.
  const dzis=()=>{const d=dzien(zegar()),byl=czytaj('dzien');if(byl===null||d>byl){pisz('dzien',d);return d}return byl}
  const suma=(gdzie,...a)=>Number(db.prepare('SELECT COALESCE(SUM(COALESCE(koszt,rezerwa)),0) s FROM kasa WHERE '+gdzie).get(...a).s)/MIKRO
  const wlaczone=()=>ai===true&&czytaj('ai')!==false
  const osobiste=o=>czytaj('osoba:'+o)??{}
  const zostalo=(osoba,rodzaj)=>{
    const d=dzis(),m=d.slice(0,7)+'-%',o=osobiste(osoba),cz=rodzaj==='czytnik',czesc=cz?l.czytnikCzesc:1-l.czytnikCzesc,r=cz?"rodzaj='czytnik'":"rodzaj<>'czytnik'"
    return Math.min(l.dzienUSD*czesc-suma(r+' AND dzien=?',d),l.miesiacUSD*czesc-suma(r+' AND dzien LIKE ?',m),
      (o.dzienUSD??l.osobaDzienUSD)*czesc-suma(r+' AND osoba=? AND dzien=?',osoba,d),(o.miesiacUSD??l.osobaMiesiacUSD)*czesc-suma(r+' AND osoba=? AND dzien LIKE ?',osoba,m))
  }
  function rezerwuj(osoba,rodzaj,usd){
    if(!RODZAJE.includes(rodzaj)||!(usd>0)||!Number.isFinite(usd))throw Error('kasa: rezerwacja')
    db.exec('BEGIN IMMEDIATE')
    try{
      const ok=wlaczone()&&usd<=zostalo(osoba,rodzaj)+1e-12
      const nr=ok?Number(db.prepare("INSERT INTO kasa(osoba,rodzaj,dzien,rezerwa,stan,proces,zmiana) VALUES(?,?,?,?,'otwarta',?,?)").run(osoba,rodzaj,dzis(),Math.ceil(usd*MIKRO),proces,zegar()).lastInsertRowid):null
      db.exec('COMMIT');return nr
    }catch(e){db.exec('ROLLBACK');throw e}
  }
  // Rozliczenie działa raz. usd null: wywołanie wysłane, ale bez odpowiedzi, więc zostaje górne oszacowanie. Kwota wyższa od rezerwacji też wchodzi w całości.
  function rozlicz(nr,usd){
    if(usd!==null&&!(usd>=0&&Number.isFinite(usd)))throw Error('kasa: kwota')
    return db.prepare("UPDATE kasa SET koszt=?,stan=?,zmiana=? WHERE nr=? AND stan='otwarta'").run(usd===null?null:Math.round(usd*MIKRO),usd===null?'niepotwierdzona':'rozliczona',zegar(),nr).changes===1
  }
  return Object.freeze({
    porzucone,limity:Object.freeze(l),wlaczone,rezerwuj,rozlicz,zostalo,
    ustawAi(tak){pisz('ai',tak===true);return wlaczone()},
    ustawOsobe(osoba,{dzienUSD,miesiacUSD}={}){for(const v of [dzienUSD,miesiacUSD])if(v!==undefined&&!(v>=0&&Number.isFinite(v)))throw Error('kasa: limit osoby');pisz('osoba:'+osoba,{...(dzienUSD!==undefined?{dzienUSD}:{}),...(miesiacUSD!==undefined?{miesiacUSD}:{})})},
    // Decyzja operatora po sprawdzeniu u dostawcy. Dotyczy wyłącznie rezerwacji po awarii i zostawia ślad.
    potwierdz(nr,usd){if(!(usd>=0&&Number.isFinite(usd)))throw Error('kasa: kwota');return db.prepare("UPDATE kasa SET koszt=?,stan='potwierdzona',zmiana=? WHERE nr=? AND stan='niepotwierdzona'").run(Math.round(usd*MIKRO),zegar(),nr).changes===1},
    niepotwierdzone:()=>db.prepare("SELECT nr,osoba,rodzaj,dzien,rezerwa FROM kasa WHERE stan='niepotwierdzona' ORDER BY nr").all().map(w=>({nr:w.nr,osoba:w.osoba,rodzaj:w.rodzaj,dzien:w.dzien,goraUSD:w.rezerwa/MIKRO})),
    stan(osoba=null){const d=dzis(),w=osoba===null?['',[]]:[' AND osoba=?',[osoba]];return {ai:wlaczone(),dzien:d,...Object.fromEntries(RODZAJE.map(r=>[r+'USD',suma('rodzaj=? AND dzien=?'+w[0],r,d,...w[1])])),miesiacUSD:suma('dzien LIKE ?'+w[0],d.slice(0,7)+'-%',...w[1]),niepotwierdzonych:db.prepare("SELECT COUNT(*) n FROM kasa WHERE stan='niepotwierdzona'"+w[0]).get(...w[1]).n}},
    usunOsobe(osoba){db.prepare("UPDATE kasa SET osoba='usunieta' WHERE osoba=?").run(osoba);db.prepare('DELETE FROM kasa_ustawienia WHERE k=?').run('osoba:'+osoba)},
    // Księga w kształcie pokoju (lets-talk/lab.mjs) i duszy: used/all/cap/total i book(kwota,nr,rodzaj). Nadwyżka nad limitem to odmowa przed wysłaniem.
    dla(osoba){
      const otwarte=new Map()
      return {cap:0,total:0,wydane:()=>suma("rodzaj<>'czytnik' AND osoba=? AND dzien=?",osoba,dzis()),used:()=>-zostalo(osoba,'rozmowa'),all:()=>wlaczone()?-Infinity:Infinity,
        book(kwota,nr=null,rodzaj='rozmowa'){
          if(nr===null){const n=rezerwuj(osoba,rodzaj,kwota);if(n===null)throw Object.assign(Error('limit'),{lokalny:true});otwarte.set(n,kwota);return n}
          const r=otwarte.get(nr);if(r===undefined)return nr
          otwarte.delete(nr);rozlicz(nr,Math.max(0,r+kwota));return nr
        }}
    },
    // Ten sam zapis dla drugiego czytnika (interfejs rezerwuj/rozlicz z budzet.mjs). Czytnik nie zna osoby w chwili rezerwacji, więc dostaje ją z kontekstu.
    dlaCzytnika(kto){return {
      stan:()=>({wydaneUSD:suma("rodzaj='czytnik' AND dzien=?",dzis())}),
      rezerwuj(z){const we=gornySzacunekWejscia(z);if(we>=CENNIK_HAIKU.progPromptu)return {ok:false,powod:'prompt-za-dlugi'};const usd=koszt({pamiecZapis:we,wyjscie:z.max_tokens??0}),nr=rezerwuj(kto(),'czytnik',usd);return nr===null?{ok:false,powod:'limit'}:{ok:true,kwota:usd,nr}},
      rozlicz(r,zuzycie){rozlicz(r.nr,zuzycie&&(zuzycie.wejscie||zuzycie.wyjscie)?koszt(zuzycie):null)}}},
    zamknij(){db.close()}
  })
}
