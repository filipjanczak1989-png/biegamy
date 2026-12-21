// Jedynie dla jawnej próby E2E. Dane nie wychodzą poza lokalną bazę Heritage.
export function probki(db,zegar){
  db.exec('CREATE TABLE IF NOT EXISTS heritage_start(id INTEGER PRIMARY KEY, czas INTEGER)')
  db.prepare('INSERT OR IGNORE INTO heritage_start VALUES(1,?)').run(zegar())
  const utc=db.prepare('SELECT czas FROM heritage_start').get().czas
  return ({org,konto,zakres})=>({org,konto,zakres,kompletna:true,wersja:1,
    zmiany:konto==='solo'?[]:[{org,konto,zatwierdzona:true,id:'przyklad',wersja:1,typ:'Spokojny',
      zrodlo:'gps',metry:5000,sekundy:1600,utc,aktywna:true}]})
}
