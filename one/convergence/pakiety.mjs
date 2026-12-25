// Rodzaj i pakiet organizacji po stronie One. Tabela leży w pliku SQLite One obok one_profile.
// Genesis nie zna pakietów. Tu zapada wyłącznie przydział startowy przy zakładaniu organizacji.
// Zmiana pakietu, limity i rozliczenia pozostają w One. Płatności nie istnieją.
// Przydziały startowe są propozycją Convergence do potwierdzenia przez właściciela One.
export const RODZAJE=Object.freeze({
  trener:Object.freeze({nazwa:'Niezależny trener',pakiet:'pro',trener:true}),
  studio:Object.freeze({nazwa:'Studio',pakiet:'studio',trener:false}),
  klub:Object.freeze({nazwa:'Klub',pakiet:'studio',trener:false})})
export function pakietyOrganizacji(db,katalog,domyslny='plus'){
  const znany=id=>katalog.some(p=>p.id===id)
  if(!znany(domyslny)||!Object.values(RODZAJE).every(r=>znany(r.pakiet)))throw Object.assign(Error('Nieznany pakiet'),{kod:503})
  db.exec('CREATE TABLE IF NOT EXISTS one_pakiety(org TEXT PRIMARY KEY,rodzaj TEXT NOT NULL,pakiet TEXT NOT NULL) STRICT')
  const czytaj=db.prepare('SELECT rodzaj,pakiet FROM one_pakiety WHERE org=?')
  return {
    // Organizacja bez wpisu powstała poza procesem zakładania (migracja, operator): pakiet domyślny.
    pakiet:org=>czytaj.get(org)?.pakiet??domyslny,
    odczyt(org){
      const w=czytaj.get(org)
      return w?{rodzaj:w.rodzaj,pakiet:w.pakiet,nazwa:katalog.find(p=>p.id===w.pakiet).nazwa}:null
    },
    // Wpis powstaje raz. Ponowne założenie tej samej organizacji nie zmienia pakietu.
    przydziel(org,rodzaj){
      if(!Object.hasOwn(RODZAJE,rodzaj))throw Object.assign(Error('Nieznany rodzaj organizacji'),{kod:400})
      db.prepare('INSERT INTO one_pakiety VALUES(?,?,?) ON CONFLICT(org) DO NOTHING').run(org,rodzaj,RODZAJE[rodzaj].pakiet)
    },
    // Operator zmienił pakiet. Organizacja założona poza tym procesem dostaje wpis dopiero teraz.
    zapisz(org,pakiet){
      if(!znany(pakiet))throw Object.assign(Error('Nieznany pakiet'),{kod:400})
      db.prepare("INSERT INTO one_pakiety VALUES(?,'studio',?) ON CONFLICT(org) DO UPDATE SET pakiet=excluded.pakiet").run(org,pakiet)
    },
    usun:org=>db.prepare('DELETE FROM one_pakiety WHERE org=?').run(org)
  }
}
