// Wyniki policzone dla jednej osoby, trzymane w pamięci procesu. Panel trenera pyta o wszystkich przy każdym odczycie, a w dzienniku zmienia się zwykle jedna osoba.
// Nikt nie musi pamiętać o unieważnianiu: każda zmiana wiersza z org i konto, w dowolnej tabeli tej bazy, oznacza osobę wyzwalaczem.
// Zapis z innego połączenia (usuwanie konta, cofnięcie zgody, przejście) albo nowa tabela kasuje całość. Uprawnień pamięć nie zna: sprawdza je wołający, zawsze na żywo.
export function pamiecOsob(db,{bezczynnosc=900000}={}){
  const osoby=new Map(),pragma=n=>db.prepare('PRAGMA '+n).get()[n]
  let schemat=null,obce=null,sprzatanie=null
  db.exec('CREATE TEMP TABLE IF NOT EXISTS zmienione_osoby(org TEXT NOT NULL,konto TEXT NOT NULL)')
  const zmienione=db.prepare('SELECT DISTINCT org,konto FROM temp.zmienione_osoby'),wyzeruj=db.prepare('DELETE FROM temp.zmienione_osoby')
  const cytat=n=>'"'+n.replaceAll('"','""')+'"'
  function wyzwalacze(){
    for(const {name} of db.prepare("SELECT name FROM main.sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all()){
      const pola=db.prepare('SELECT name FROM pragma_table_info(?)').all(name).map(w=>w.name)
      if(!['org','konto'].every(p=>pola.includes(p)))continue
      for(const [co,wiersze] of [['INSERT',['NEW']],['DELETE',['OLD']],['UPDATE',['OLD','NEW']]]){
        db.exec(`CREATE TEMP TRIGGER IF NOT EXISTS ${cytat('zmiana_'+co+'_'+name)} AFTER ${co} ON main.${cytat(name)} BEGIN
          ${wiersze.map(w=>`INSERT INTO zmienione_osoby SELECT ${w}.org,${w}.konto WHERE NOT EXISTS(SELECT 1 FROM zmienione_osoby WHERE org=${w}.org AND konto=${w}.konto);`).join('\n')} END`)
      }
    }
  }
  function odswiez(){
    const s=pragma('schema_version')
    if(s!==schemat){
      wyzwalacze()
      schemat=s
      osoby.clear()
    }
    const o=pragma('data_version')
    if(o!==obce){
      obce=o
      osoby.clear()
    }
    const l=zmienione.all()
    for(const {org,konto} of l)osoby.delete(org+'/'+konto)
    if(l.length)wyzeruj.run()
  }
  // znacznik: wszystko, od czego wynik zależy poza tą bazą (dzień, zakresy i okres zgody). Inny znacznik to nowe obliczenie.
  function trzymaj(org,konto,nazwa,znacznik,policz){
    odswiez()
    const o=org+'/'+konto,byl=osoby.get(o)?.get(nazwa)
    if(byl?.znacznik===znacznik)return byl.wynik
    const wynik=policz()
    if(!osoby.has(o))osoby.set(o,new Map())
    osoby.get(o).set(nazwa,{znacznik,wynik})
    clearTimeout(sprzatanie)
    sprzatanie=setTimeout(()=>osoby.clear(),bezczynnosc)
    sprzatanie.unref?.()
    return wynik
  }
  // Czy warto liczyć z wyprzedzeniem. O tym, czy wynik wolno pokazać, rozstrzyga dopiero pełny znacznik w trzymaj().
  function jest(org,konto,nazwa,poczatek){
    odswiez()
    return !!osoby.get(org+'/'+konto)?.get(nazwa)?.znacznik.startsWith(poczatek)
  }
  const zapomnij=(org,konto)=>osoby.delete(org+'/'+konto)
  return {trzymaj,jest,zapomnij,ile:()=>osoby.size,zamknij:()=>{clearTimeout(sprzatanie);osoby.clear()}}
}
