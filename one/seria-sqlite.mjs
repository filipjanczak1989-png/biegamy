import {DatabaseSync} from 'node:sqlite'
// Dokument mówi, gdzie leżą wizyty i profile: lista w nim samym (dawniej) albo słowo „tabela”. Brak obu to uszkodzony zapis i One nie startuje.
// Oba odczyty działają na otwartej bazie, także w postaci sprzed trzeciej wersji. Korzystają z nich też polecenia, które nie uruchamiają One.
// Jeden odczyt JSON na sto tysięcy wierszy: powtarzające się nazwy są wtedy w pamięci raz, a start jest krótszy.
const razem=teksty=>{const w=[];for(let i=0;i<teksty.length;i+=100000)w.push(JSON.parse('['+teksty.slice(i,i+100000).join()+']'));return w.length===1?w[0]:w.flat()}
export function dziennikWizyt(db,d=JSON.parse(db.prepare('SELECT dane FROM migawka WHERE id=1').get().dane)){
  if(Array.isArray(d?.wizyty))return d.wizyty
  return d?.wizyty==='tabela'?razem(db.prepare('SELECT wpis FROM wizyty ORDER BY nr').all().map(w=>w.wpis)):[]
}
export function dokumentSerii(db,d=JSON.parse(db.prepare('SELECT dane FROM migawka WHERE id=1').get().dane)){
  return d?.wizyty==='tabela'||d?.profile==='tabela'?{...d,wizyty:dziennikWizyt(db,d),...(d.profile==='tabela'?{profile:razem(db.prepare('SELECT dane FROM profile ORDER BY zakres').all().map(w=>w.dane))}:{})}:d
}
// Osobny plik prób. Nie aktualizuje schematu innych baz.
export function seriaSQLite(plik,punkt=()=>{}){
  const db=new DatabaseSync(plik)
  try{
    db.exec('PRAGMA synchronous=FULL; PRAGMA busy_timeout=1000')
    const id=db.prepare('PRAGMA application_id').get().application_id
    const wersja=db.prepare('PRAGMA user_version').get().user_version
    if(!id&&!wersja&&!db.prepare('SELECT name FROM sqlite_master LIMIT 1').get()){
      db.exec(`BEGIN IMMEDIATE;
      CREATE TABLE kroki(k TEXT NOT NULL, nr INTEGER NOT NULL CHECK(nr BETWEEN 1 AND 16), PRIMARY KEY(k,nr)) STRICT;
      PRAGMA application_id=0x424d5331;
      PRAGMA user_version=1;
      COMMIT;`)
    }else if(id!==0x424d5331||![1,2,3].includes(wersja))throw Error('Nieznana baza sesji.')
    // Wersja druga dodaje wyłącznie migawkę czterech syntetycznych planów.
    // Przy otwarciu poprzedniej próby nie znamy jej zgód. Wymagamy ich ponowienia.
    if(wersja<2){
      db.exec(`BEGIN IMMEDIATE;
      CREATE TABLE migawka(id INTEGER PRIMARY KEY CHECK(id=1),nr INTEGER NOT NULL,dane TEXT NOT NULL) STRICT;
      INSERT INTO migawka VALUES(1,0,'${wersja===1?'[]':'null'}');
      PRAGMA user_version=2;
      COMMIT;`)
    }
    // Wersja trzecia trzyma dziennik wizyt i profile w osobnych tabelach. Zapis na zajęcia dopisuje jeden wiersz, a zmiana planu poprawia jeden,
    // zamiast przepisywać dane wszystkich klubów od nowa.
    if(wersja<3)db.exec(`BEGIN IMMEDIATE;
      CREATE TABLE wizyty(nr INTEGER PRIMARY KEY CHECK(nr>0),org TEXT NOT NULL,klient TEXT,wpis TEXT NOT NULL) STRICT;
      CREATE INDEX wizyty_klient ON wizyty(klient);
      CREATE TABLE profile(zakres INTEGER PRIMARY KEY CHECK(zakres>0),dane TEXT NOT NULL) STRICT;
      PRAGMA user_version=3;
      COMMIT;`)
    const czytaj=db.prepare('SELECT nr,dane FROM migawka WHERE id=1')
    const zapisz=db.prepare('UPDATE migawka SET nr=nr+1,dane=? WHERE id=1 AND nr=?'),podnies=db.prepare('UPDATE migawka SET nr=nr+1 WHERE id=1 AND nr=?')
    const ostatnia=db.prepare('SELECT count(*) n,coalesce(max(nr),0) ostatni FROM wizyty'),wstaw=db.prepare('INSERT INTO wizyty VALUES(?,?,?,?)'),popraw=db.prepare('UPDATE wizyty SET org=?,klient=?,wpis=? WHERE nr=?'),utnij=db.prepare('DELETE FROM wizyty WHERE nr>?')
    const wstawProfil=db.prepare('INSERT INTO profile VALUES(?,?) ON CONFLICT(zakres) DO UPDATE SET dane=excluded.dane'),bezProfili=db.prepare('DELETE FROM profile')
    const numer=db.prepare('SELECT nr FROM migawka WHERE id=1')
    const start=numer.get()
    let rewizja=start.nr
    const blad=()=>Object.assign(Error('Wymagany restart próby.'),{kod:503})
    function aktualna(){
      if(numer.get()?.nr!==rewizja)throw blad()
    }
    function transakcja(fn){
      db.exec('BEGIN IMMEDIATE')
      try{fn();db.exec('COMMIT')}
      catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
      rewizja++
    }
    // Wpisy, które leżą już w tabeli: numer wiersza to miejsce na liście. Wpisów nikt nie zmienia w miejscu, więc wystarczy porównać same odnośniki.
    let znane=null,pelny=false
    const wiersz=w=>[w.org,w.klient??null,JSON.stringify(w)]
    function uzgodnij(wizyty){
      const bylo=znane,n=Math.min(bylo?bylo.length:0,wizyty.length)
      if(!bylo)utnij.run(0)
      for(let i=0;i<n;i++)if(bylo[i]!==wizyty[i])popraw.run(...wiersz(wizyty[i]),i+1)
      if(bylo?.length>n)utnij.run(n)
      for(let i=n;i<wizyty.length;i++)wstaw.run(i+1,...wiersz(wizyty[i]))
    }
    // Pełny zapis: odmowy jako dokument, wizyty i profile jako wiersze, wszystko w jednej transakcji.
    // czesc: podane profile są jedynymi, które się zmieniły. Reszta zostaje w tabeli taka, jaka jest.
    function utrwal(dane,{czesc=false}={}){
      const wizyty=dane?.wizyty,profile=Array.isArray(wizyty)&&Array.isArray(dane.profile)?dane.profile:null
      if(profile&&!profile.every(p=>Number.isSafeInteger(p?.zakres)&&p.zakres>0))throw Object.assign(Error('Nieznany profil.'),{kod:503})
      if(czesc&&!pelny)return false
      if(czesc)znane??=dziennikWizyt(db)
      const dokument=JSON.stringify(Array.isArray(wizyty)?{...dane,wizyty:'tabela',...(profile?{profile:'tabela'}:{})}:dane)
      transakcja(()=>{
        if(zapisz.run(dokument,rewizja).changes!==1)throw blad()
        if(Array.isArray(wizyty))uzgodnij(wizyty)
        if(profile&&!czesc)bezProfili.run()
        for(const p of profile??[])wstawProfil.run(p.zakres,JSON.stringify(p))
      })
      if(Array.isArray(wizyty))znane=wizyty.slice()
      pelny=profile!==null
      return true
    }
    // Same nowe wizyty. Profile się przy tym nie zmieniają, więc nie zapisujemy ich drugi raz.
    // Fałsz znaczy: baza nie ma jeszcze dokumentu, do którego te wizyty należą, więc potrzebny jest pełny zapis.
    function dopiszWizyty(nowe){
      if(!pelny)return false
      znane??=dziennikWizyt(db)
      transakcja(()=>{
        if(podnies.run(rewizja).changes!==1)throw blad()
        nowe.forEach((w,i)=>wstaw.run(znane.length+i+1,...wiersz(w)))
      })
      znane.push(...nowe)
      return true
    }
    const stan=db.prepare('SELECT count(*) n,coalesce(max(nr),0) ostatni FROM kroki WHERE k=?')
    const zapis=db.prepare('INSERT INTO kroki VALUES (?,?)')
    function odczytaj(k){
      const {n,ostatni}=stan.get(k)
      if(n!==ostatni)throw Object.assign(Error('Nieciągły zapis.'),{kod:503})
      return n
    }
    function dopisz(k,nr){
      db.exec('BEGIN IMMEDIATE')
      try{
        punkt('przed')
        const wersja=odczytaj(k)
        if(wersja===nr)zapis.run(k,nr+1)
        else if(wersja!==nr+1)throw Object.assign(Error('Konflikt.'),{kod:409})
        punkt('po')
        db.exec('COMMIT')
      }catch(e){
        if(db.isTransaction)db.exec('ROLLBACK')
        throw e
      }
      punkt('zatwierdzono')
    }
    // Wersja i treść muszą pochodzić z tego samego odczytu SQLite.
    function migawka(){
      const w=czytaj.get()
      if(w?.nr!==rewizja)throw blad()
      return JSON.parse(w.dane)
    }
    function calosc(){
      const d=migawka()
      if(d?.wizyty!=='tabela')return d
      const c=dokumentSerii(db,d)
      znane=c.wizyty
      return {...c,wizyty:znane.slice()}
    }
    // Dokument sprzed trzeciej wersji albo wstawiony z zewnątrz niesie wizyty i profile w sobie i to one są ważne. Przenosimy je raz, przy otwarciu.
    {
      const d=migawka()
      pelny=d?.wizyty==='tabela'&&d.profile==='tabela'
      if(Array.isArray(d?.wizyty)||d?.wizyty==='tabela'&&Array.isArray(d.profile))utrwal({...d,wizyty:dziennikWizyt(db,d)})
    }
    const {n,ostatni}=ostatnia.get()
    if(n!==ostatni)throw Object.assign(Error('Nieciągły dziennik wizyt.'),{kod:503})
    return {odczytaj,dopisz,get migawka(){return calosc()},zakresy:()=>pelny?new Set(db.prepare('SELECT zakres FROM profile').all().map(w=>w.zakres)):new Set((calosc()?.profile??[]).map(w=>w.zakres)),aktualna,utrwal,dopiszWizyty,zamknij:()=>db.close()}
  }catch(e){
    db.close()
    throw e
  }
}
