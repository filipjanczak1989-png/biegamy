// Dostawa Cloud II (307a5c1a). Tabele przeliczenia powstają dopiero przy włączeniu (Klaudiusz I), żeby powrót do 1.4.6 działał.
// Włącznik i rejestr odznak okresowych liczonych według daty treningu (Dyrektor, 31.12.2026). Samo wgranie kodu niczego nie zmienia:
// dopóki operator nie włączy przeliczenia, reguły działają po staremu. Przeliczenie odbywa się przy zwykłym odczycie sportu, w tej samej transakcji co przyznanie,
// więc przerwanie w dowolnym miejscu zostawia konto albo przed, albo po, a ponowne uruchomienie niczego nie dubluje.
//   czynne       odznaki okresowe liczą się z całej historii; te sprzed włączenia trafiają do rejestru odzyskanych i do jednego podsumowania
//   wstrzymane   nic nowego nie przybywa, a wszystko, co przyznano, zostaje w gablocie
//   wycofane     odzyskane odznaki zostały usunięte, bo przeliczenie było błędne. To wyjście awaryjne, a nie skutek korekty treningu
const NAZWA='odznaki-okresowe-v1'
const blad=(kod,t)=>Object.assign(Error(t),{kod})
export function tabelePrzeliczenia(db){
  db.exec(`CREATE TABLE IF NOT EXISTS heritage_przeliczenia(
    nazwa TEXT PRIMARY KEY,stan TEXT NOT NULL CHECK(stan IN ('czynne','wstrzymane','wycofane')),od INTEGER NOT NULL,zmiana INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS heritage_odzyskane(
    org TEXT,konto TEXT,id TEXT,nr INTEGER,czas INTEGER,zapisano INTEGER,wlasna INTEGER,PRIMARY KEY(org,konto,id))`)
}
// Tabele powstają dopiero przy włączeniu. Do tego czasu baza wygląda jak w 1.4.6 i powrót do tamtego wydania działa bez dodatkowych kroków.
const sa=db=>!!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='heritage_przeliczenia'").get()
export const stanPrzeliczenia=db=>{if(!sa(db))return null;const w=db.prepare('SELECT stan,od,zmiana FROM heritage_przeliczenia WHERE nazwa=?').get(NAZWA);return w?{...w}:null}
export const odzyskane=(db,org,konto)=>!sa(db)?[]:db.prepare('SELECT id,nr,czas,zapisano FROM heritage_odzyskane WHERE org=? AND konto=? ORDER BY nr,czas,id').all(org,konto).map(w=>({...w}))
function transakcja(db,fn){
  db.exec('BEGIN IMMEDIATE')
  try{const w=fn();db.exec('COMMIT');return w}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
}
const ustaw=(db,stan,od,teraz)=>db.prepare('INSERT INTO heritage_przeliczenia VALUES(?,?,?,?) ON CONFLICT(nazwa) DO UPDATE SET stan=excluded.stan,od=excluded.od,zmiana=excluded.zmiana').run(NAZWA,stan,od,teraz)
// Drugie włączenie czynnego przeliczenia nie przesuwa granicy „sprzed włączenia”, więc restart w trakcie jest bezpieczny.
export function wlacz(db,teraz){
  if(!Number.isSafeInteger(teraz))throw blad(400,'Brak chwili włączenia.')
  tabelePrzeliczenia(db)
  return transakcja(db,()=>{const s=stanPrzeliczenia(db);if(s?.stan!=='czynne')ustaw(db,'czynne',teraz,teraz);return stanPrzeliczenia(db)})
}
// Przed powrotem do wydania sprzed przeliczenia: starszy kod nie zna tych tabel i nie umiałby z nich usunąć osoby. Odznaki zostają w gablocie,
// znika podsumowanie i możliwość wycofania. Po ponownej aktualizacji przeliczenie włącza się od nowa i niczego nie przyznaje drugi raz.
export function przedPowrotem(db){
  if(!sa(db))return {zdjete:false}
  return transakcja(db,()=>{
    const odzyskanych=db.prepare('SELECT count(*) AS n FROM heritage_odzyskane').get().n
    db.exec(`DELETE FROM heritage_sygnaly WHERE EXISTS(SELECT 1 FROM heritage_odzyskane o WHERE (o.org,o.konto)=(heritage_sygnaly.org,heritage_sygnaly.konto));DROP TABLE heritage_odzyskane;DROP TABLE heritage_przeliczenia`)
    return {zdjete:true,odzyskanych}
  })
}
export function wstrzymaj(db,teraz){
  tabelePrzeliczenia(db)
  return transakcja(db,()=>{const s=stanPrzeliczenia(db);if(s?.stan==='wycofane')throw blad(409,'Przeliczenie jest już wycofane.');if(s?.stan==='czynne')ustaw(db,'wstrzymane',s.od,teraz);return stanPrzeliczenia(db)})
}
// Usuwa wyłącznie to, co dopisało przeliczenie: wiersz niezmieniony od wpisania, bez decyzji rozjemcy i taki, którego dotychczasowa reguła sama by wtedy nie dała.
// Odznaki z BiegaMy.run, zdobyte przed włączeniem i zdobyte na bieżąco po nim zostają. Historia ocen też zostaje.
export function wycofaj(db,teraz,{potwierdzam}={}){
  if(potwierdzam!==true)throw blad(400,'Wycofanie usuwa odzyskane odznaki. Potrzebne jest potwierdzenie.')
  tabelePrzeliczenia(db)
  return transakcja(db,()=>{
    const s=stanPrzeliczenia(db);if(!s)throw blad(409,'Przeliczenia nie włączono.')
    const wszystkie=db.prepare('SELECT count(*) AS n FROM heritage_odzyskane').get().n
    const {changes}=db.prepare(`DELETE FROM heritage_medale AS m WHERE EXISTS(SELECT 1 FROM heritage_odzyskane o WHERE (o.org,o.konto,o.id,o.nr,o.czas)=(m.org,m.konto,m.id,m.nr,m.czas) AND o.wlasna=0)
      AND NOT EXISTS(SELECT 1 FROM heritage_decyzje d WHERE (d.org,d.konto,d.id)=(m.org,m.konto,m.id))`).run()
    db.exec(`DELETE FROM heritage_sygnaly WHERE EXISTS(SELECT 1 FROM heritage_odzyskane o WHERE (o.org,o.konto)=(heritage_sygnaly.org,heritage_sygnaly.konto));DELETE FROM heritage_odzyskane`)
    ustaw(db,'wycofane',s.od,teraz)
    return {usuniete:Number(changes),zostaly:wszystkie-Number(changes)}
  })
}
// Same liczby do odbioru, bez kont.
export function raport(db){
  if(!sa(db))return {stan:null,odzyskanych:0,osob:0,najwiecej:0,odznaki:{}}
  const l=db.prepare('SELECT konto,org,count(*) AS n FROM heritage_odzyskane GROUP BY org,konto').all(),po=db.prepare('SELECT id,count(*) AS n FROM heritage_odzyskane GROUP BY id ORDER BY id').all()
  return {stan:stanPrzeliczenia(db),odzyskanych:l.reduce((n,x)=>n+x.n,0),osob:l.length,najwiecej:Math.max(0,...l.map(x=>x.n)),odznaki:Object.fromEntries(po.map(x=>[x.id,x.n]))}
}
