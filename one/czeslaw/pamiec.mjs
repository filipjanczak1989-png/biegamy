// Pamięć rozmów z Czesławem. Zakres: jedna osoba, jedna organizacja, jedna osobowość. Nikt inny jej nie czyta, także trener i właściciel.
// Retencja: 30 dni i najwyżej 200 wpisów na rozmowę, starsze znikają przy każdym dopisaniu. Usuwanie: osoba kasuje rozmowę albo wszystkie
// jednym poleceniem; usunięcie konta kasuje wszystko. Kopia danych oddaje całość. Pamięć nie trafia do modelu: brama AI nie przyjmuje
// historii rozmowy, więc każde pytanie do modelu jest osobne.
export const RETENCJA=30*86400000,LIMIT_WPISOW=200,LIMIT_TEKSTU=4000
export function pamiec(db,{zegar=Date.now}={}){
  db.exec(`CREATE TABLE IF NOT EXISTS czeslaw_rozmowy(
    nr INTEGER PRIMARY KEY AUTOINCREMENT,org TEXT NOT NULL,konto TEXT NOT NULL,osobowosc TEXT NOT NULL,kto TEXT NOT NULL CHECK(kto IN('czlowiek','czeslaw')),
    tekst TEXT NOT NULL,zrodlo TEXT,czas INTEGER NOT NULL) STRICT;
    CREATE INDEX IF NOT EXISTS czeslaw_rozmowa ON czeslaw_rozmowy(org,konto,osobowosc,nr)`)
  const dodaj=db.prepare('INSERT INTO czeslaw_rozmowy(org,konto,osobowosc,kto,tekst,zrodlo,czas) VALUES(?,?,?,?,?,?,?)')
  const ostatnie=db.prepare('SELECT kto,tekst,zrodlo,czas FROM czeslaw_rozmowy WHERE org=? AND konto=? AND osobowosc=? AND czas>? ORDER BY nr DESC LIMIT ?')
  const stare=db.prepare('DELETE FROM czeslaw_rozmowy WHERE czas<=?')
  const nadmiar=db.prepare(`DELETE FROM czeslaw_rozmowy WHERE org=?1 AND konto=?2 AND osobowosc=?3 AND nr NOT IN
    (SELECT nr FROM czeslaw_rozmowy WHERE org=?1 AND konto=?2 AND osobowosc=?3 ORDER BY nr DESC LIMIT ?4)`)
  const jedna=db.prepare('DELETE FROM czeslaw_rozmowy WHERE org=? AND konto=? AND osobowosc=?'),osoby=db.prepare('DELETE FROM czeslaw_rozmowy WHERE org=? AND konto=?')
  const konta=db.prepare('DELETE FROM czeslaw_rozmowy WHERE konto=?'),wszystkie=db.prepare('SELECT osobowosc,kto,tekst,zrodlo,czas FROM czeslaw_rozmowy WHERE konto=? ORDER BY nr')
  return {
    dopisz(k,osobowosc,kto,tekst,zrodlo=null){
      stare.run(zegar()-RETENCJA)
      dodaj.run(k.org,k.konto,osobowosc,kto,String(tekst).slice(0,LIMIT_TEKSTU),zrodlo,zegar())
      nadmiar.run(k.org,k.konto,osobowosc,LIMIT_WPISOW)
    },
    historia:(k,osobowosc,ile=20)=>ostatnie.all(k.org,k.konto,osobowosc,zegar()-RETENCJA,Math.min(Math.max(ile,1),LIMIT_WPISOW)).reverse(),
    zapomnij:(k,osobowosc=null)=>(osobowosc===null?osoby.run(k.org,k.konto):jedna.run(k.org,k.konto,osobowosc)).changes,
    sprzataj:()=>stare.run(zegar()-RETENCJA).changes,
    usunKonto:konto=>konta.run(konto).changes,
    kopia:konto=>wszystkie.all(konto)
  }
}
