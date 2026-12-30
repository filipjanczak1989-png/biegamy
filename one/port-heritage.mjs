// Port należący do One. Lokalne tabele rozszerzenia w tym samym pliku SQLite.
// Żadnej kopii treści wiadomości, aktywności, celów dystansu ani kont.
export function portOne(db){
  const zewnatrz=!db.isTransaction
  db.exec('SAVEPOINT port_one')
  try{
    db.exec(`CREATE TABLE IF NOT EXISTS one_odczyt_zdarzenia(org TEXT,konto TEXT,nr TEXT,PRIMARY KEY(org,konto,nr));
      CREATE TABLE IF NOT EXISTS one_cele_czas(org TEXT,konto TEXT,sekundy INTEGER,dni INTEGER,PRIMARY KEY(org,konto));
      CREATE TABLE IF NOT EXISTS one_zapisy_celu(org TEXT,konto TEXT,klucz TEXT,sekundy INTEGER,dni INTEGER,PRIMARY KEY(org,konto,klucz));
      CREATE TABLE IF NOT EXISTS one_przejecie(wersja INTEGER PRIMARY KEY)`)
    if(!db.prepare('SELECT 1 FROM one_przejecie WHERE wersja=1').get()){
      const jest=name=>db.prepare('SELECT 1 FROM sqlite_master WHERE name=?').get(name)
      if(jest('heritage_odczyt'))db.exec('INSERT OR IGNORE INTO one_odczyt_zdarzenia SELECT org,konto,nr FROM heritage_odczyt')
      if(jest('hv_cele'))db.exec(`INSERT OR IGNORE INTO one_cele_czas SELECT org,id,json_extract(dane,'$.sekundy'),json_extract(dane,'$.dni') FROM hv_cele`)
      db.exec('INSERT INTO one_przejecie VALUES(1)')
    }
    db.exec('RELEASE port_one')
  }catch(e){db.exec(zewnatrz?'ROLLBACK':'ROLLBACK TO port_one; RELEASE port_one');throw e}
  function cele({org,konto}){
    return db.prepare('SELECT sekundy,dni FROM one_cele_czas WHERE org=? AND konto=?').get(org,konto)
  }
  function zapisz(k,{sekundy,dni,klucz,metry},sprawdz){
    if(metry!==undefined||![sekundy,dni].every(x=>Number.isSafeInteger(x)&&x>0)||dni>7||
      typeof klucz!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(klucz))throw Object.assign(Error(),{kod:400})
    const a=[k.org,k.konto],b=[...a,klucz]
    db.exec('BEGIN IMMEDIATE')
    try{
      const stare=db.prepare('SELECT sekundy,dni FROM one_zapisy_celu WHERE org=? AND konto=? AND klucz=?').get(...b)
      if(stare){
        if(stare.sekundy!==sekundy||stare.dni!==dni)throw Object.assign(Error(),{kod:409})
      }else{
        db.prepare('INSERT INTO one_zapisy_celu VALUES(?,?,?,?,?)').run(...b,sekundy,dni)
        db.prepare('INSERT OR REPLACE INTO one_cele_czas VALUES(?,?,?,?)').run(...a,sekundy,dni)
        db.prepare('DELETE FROM heritage_sygnaly WHERE org=? AND konto=?').run(...a)
      }
      sprawdz()
      db.exec('COMMIT')
    }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
    return cele(k)
  }
  function skrzynka({org,konto},lista,nr,sprawdz){
    sprawdz()
    if(nr!==undefined){
      if(!lista.some(x=>x.nr===nr))throw Object.assign(Error(),{kod:404})
      db.prepare('INSERT OR IGNORE INTO one_odczyt_zdarzenia VALUES(?,?,?)').run(org,konto,nr)
    }
    const znane=db.prepare('SELECT 1 FROM one_odczyt_zdarzenia WHERE org=? AND konto=? AND nr=?')
    return lista.map(w=>({...w,nowa:!znane.get(org,konto,w.nr)}))
  }
  return {cele,zapisz,skrzynka}
}
