// Kasowanie danych Wiesława tak, żeby treść znikała z pliku bazy, a nie tylko z tabeli. SQLite domyślnie zostawia skasowane wiersze
// na wolnych stronach. secure_delete nadpisuje je zerami. Ustawienie dotyczy połączenia, a połączenie należy do klubu, więc włączamy je
// tylko na czas własnego kasowania i przywracamy poprzednią wartość. Po kasowaniu dziennik WAL jest zrzucany, żeby treść nie została w nim.
export function kasowanie(db){
  const stan=db.prepare('PRAGMA secure_delete')
  return fn=>{
    const przed=Object.values(stan.get())[0]
    db.exec('PRAGMA secure_delete=ON')
    let zmiany=0
    try{zmiany=fn()}finally{db.exec('PRAGMA secure_delete='+(przed===1?'ON':przed===2?'FAST':'OFF'))}
    // Zrzut dziennika jest najlepszym staraniem: gdy inne połączenie czyta, SQLite dokończy go przy następnej okazji.
    if(zmiany)try{db.exec('PRAGMA wal_checkpoint(TRUNCATE)')}catch{}
    return zmiany
  }
}
