import {createHash} from 'node:crypto'
import {kluczDaty} from './dzien.mjs'
import {rozlicz,kamienie} from '../akcje.mjs'
import {licznik} from './postep.mjs'
import {wymagaj} from './reguly.mjs'

// Organizator przekazuje zatwierdzone okno oraz uchwyty autoryzacji uczestników.
// Nigdy nie wystawiamy listy uczestników ani samego portu w HTTP.
// Tabele licznika akcji. Zakłada je też most One przy starcie serwera, żeby mapa danych znała je od początku: tabela, która pojawia się
// dopiero przy pierwszym odczycie akcji, zatrzymałaby kopię danych i usuwanie kont.
// heritage_akcja_odeszli: wkład osób, które usunęły konto w trakcie akcji. Jedna liczba na akcję: bez osoby, bez daty, bez pojedynczych biegów.
// heritage_akcja_udzialy: zapisana zgoda osoby na jedną ulicę (ulica-one.mjs) i jej wkład z ostatniego przeliczenia.
// heritage_akcja_pokwitowania: skrót znaku usunięcia, bez metrów. Pilnuje, żeby ponowione usunięcie nie dodało wkładu drugi raz.
export function tabeleAkcji(db){
  db.exec(`CREATE TABLE IF NOT EXISTS heritage_zamkniete(org TEXT,id TEXT,metry INTEGER,progi TEXT NOT NULL,PRIMARY KEY(org,id));
    CREATE TABLE IF NOT EXISTS heritage_akcja_odeszli(org TEXT,id TEXT,metry INTEGER NOT NULL,PRIMARY KEY(org,id));
    CREATE TABLE IF NOT EXISTS heritage_akcja_pokwitowania(org TEXT,id TEXT,znak TEXT,PRIMARY KEY(org,id,znak));
    CREATE TABLE IF NOT EXISTS heritage_akcja_udzialy(org TEXT,id TEXT,konto TEXT,kiedy INTEGER NOT NULL,tekst TEXT NOT NULL,metry INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(org,id,konto))`)
}
// Zapis wkładu osoby, która odchodzi: jedna liczba na akcję i skrót znaku usunięcia. Ponowione usunięcie niczego nie dodaje.
export function dopiszOdeszlych(db,{org,id,znak,metry}){
  wymagaj([org,id].every(x=>typeof x==='string'&&x.trim())&&typeof znak==='string'&&/^[A-Za-z0-9_-]{16,128}$/.test(znak)&&Number.isSafeInteger(metry)&&metry>=0)
  const skrot=createHash('sha256').update(JSON.stringify([org,id,znak])).digest('hex')
  // Organizator wydarzenia zdejmuje osobę z listy w tej samej transakcji, w której zachowuje jej wkład.
  const wewnatrz=db.isTransaction
  db.exec(wewnatrz?'SAVEPOINT wklad_odeszlych':'BEGIN IMMEDIATE')
  try{
    const nowe=db.prepare('INSERT OR IGNORE INTO heritage_akcja_pokwitowania VALUES(?,?,?)').run(org,id,skrot).changes===1
    if(nowe&&metry)db.prepare('INSERT INTO heritage_akcja_odeszli VALUES(?,?,?) ON CONFLICT(org,id) DO UPDATE SET metry=metry+excluded.metry').run(org,id,metry)
    db.exec(wewnatrz?'RELEASE wklad_odeszlych':'COMMIT')
    return {zachowano:nowe?metry:0,powtorka:!nowe}
  }catch(err){
    db.exec(wewnatrz?'ROLLBACK TO wklad_odeszlych; RELEASE wklad_odeszlych':'ROLLBACK')
    throw err
  }
}
// odczytOdchodzacego: odczyt aktywności osoby, której konto jest już zamknięte, a dane jeszcze nie zniknęły. Bez niego używamy zwykłego
// odczytu, który dla zamkniętego konta odmówi, i wtedy usunięcie zatrzyma się z błędem, zamiast po cichu zgubić wkład.
export function odczytAkcji(db,{wydarzenie,odczyt,odczytOdchodzacego=odczyt,zegar=Date.now}){
  tabeleAkcji(db)
  const zamkniete=db.prepare('SELECT metry,progi FROM heritage_zamkniete WHERE org=? AND id=?')
  const zapisz=db.prepare('INSERT OR IGNORE INTO heritage_zamkniete VALUES(?,?,?,?)')
  const odeszli=db.prepare('SELECT metry FROM heritage_akcja_odeszli WHERE org=? AND id=?')
  const zachowane=klucz=>odeszli.get(...klucz)?.metry??0
  // Wołane przy usuwaniu konta, zanim znikną aktywności osoby i zanim organizator zdejmie ją z listy uczestników.
  // znak: identyfikator tego usunięcia, ten sam przy pierwszym usunięciu i przy każdym ponowieniu z kopii: odcisk konta z rejestru usunięć
  // (hosting/usuniecia.mjs, z kluczem serwera). Nigdy sam numer konta.
  // Liczy się wkład po limitach i korektach, dokładnie ten, który osoba wnosiła do sumy w chwili odejścia.
  function zachowaj(upowaznienie,uchwyt,znak){
    wymagaj(typeof znak==='string'&&/^[A-Za-z0-9_-]{16,128}$/.test(znak))
    const e=wydarzenie(upowaznienie)
    wymagaj(e?.zatwierdzone===true&&[e.org,e.id].every(x=>typeof x==='string'&&x.trim()))
    const klucz=[e.org,e.id],teraz=zegar(),o=e.okno
    wymagaj(typeof o.zamknieta==='boolean'&&typeof o.wystartowala==='boolean')
    // Przed startem nie ma czego zachować, a po zamknięciu obowiązuje licznik końcowy organizatora.
    if(zamkniete.get(...klucz)||rozlicz(o,[],teraz).stan!=='otwarte')return {zachowano:0,powtorka:false}
    const m=odczytOdchodzacego(uchwyt,'akcja')
    wymagaj(m.zakres==='akcja'&&m.org===e.org&&typeof m.konto==='string'&&!znak.includes(m.konto))
    const metry=rozlicz(o,m.zmiany,teraz).metry
    wymagaj(Number.isSafeInteger(metry)&&metry>=0)
    m.sprawdzAktualnosc()
    return dopiszOdeszlych(db,{org:e.org,id:e.id,znak,metry})
  }
  raport.zachowaj=zachowaj
  return raport
  // grupy: metry każdej obecnej osoby, wyłącznie dla spisu drużyn (organizator.mjs). Wkładu osób, które odeszły, nie da się do nikogo przypisać.
  function raport(upowaznienie,grupy=null){
    const e=wydarzenie(upowaznienie)
    wymagaj(e?.zatwierdzone===true&&[e.org,e.id].every(x=>typeof x==='string'&&x.trim()))
    const klucz=[e.org,e.id]
    const archiwum=()=>{
      const w=zamkniete.get(...klucz)
      if(w)return {stan:'archiwum',metry:w.metry,progi:JSON.parse(w.progi),brutto:null}
    }
    const poprzedni=archiwum()
    if(poprzedni)return poprzedni
    const teraz=zegar(),o=e.okno
    wymagaj(typeof o.zamknieta==='boolean'&&typeof o.wystartowala==='boolean')
    const stan=rozlicz(o,[],teraz).stan
    const progi=e.progi??[]
    kamienie(o.celM,null,progi)
    if(stan==='archiwum'){
      // Wyłącznie ostateczny licznik organizatora, nigdy rekonstrukcja z obecnych aktywności.
      const metry=e.metryKoncowe??null
      wymagaj(metry===null||Number.isSafeInteger(metry)&&metry>=0)
      zapisz.run(...klucz,metry,JSON.stringify(progi))
      return archiwum()
    }
    if(stan!=='otwarte')return {stan,metry:null,progi,brutto:null}
    wymagaj(Array.isArray(e.uczestnicy))
    const osoby=new Map(),brutto={gps:0,sprzet:0,recznie:0}
    const migawki=[]
    for(const uchwyt of e.uczestnicy){
      const m=odczyt(uchwyt,'akcja')
      wymagaj(m.zakres==='akcja'&&m.org===e.org&&!osoby.has(m.konto))
      migawki.push(m)
      osoby.set(m.konto,m.zmiany)
      // Bramki typu i dostawcy pochodzą z One. Limit działa wspólnie na osobę i dzień.
      for(const zrodlo of Object.keys(brutto)){
        const wybrane=m.zmiany.filter(z=>z.zrodlo===zrodlo)
        brutto[zrodlo]+=rozlicz({...o,limitM:Number.MAX_SAFE_INTEGER},wybrane,teraz).metry
        wymagaj(Number.isSafeInteger(brutto[zrodlo]))
      }
    }
    const podzial=grupy?new Map():null
    const zywi=licznik(o,osoby,teraz,progi,podzial),poOdejsciu=zachowane(klucz),razem=zywi.metry+poOdejsciu
    wymagaj(Number.isSafeInteger(razem))
    // Kamienie liczą się od pełnej sumy, razem z wkładem osób, których już nie ma.
    const wynik={...zywi,metry:razem,progi:kamienie(o.celM,razem,progi)}
    for(const m of migawki)m.sprawdzAktualnosc()
    const po=wydarzenie(upowaznienie)
    wymagaj(po?.zatwierdzone===true&&po.org===e.org&&po.id===e.id&&
      Number.isSafeInteger(e.wersja)&&po.wersja===e.wersja&&rozlicz(po.okno,[],zegar()).stan==='otwarte')
    if(grupy)grupy([...podzial.values()])
    return {...wynik,brutto,...(poOdejsciu?{odeszli:poOdejsciu}:{})}
  }
}

// Zestawienie audytowe pozostaje w zakresie organizatora.
export function wyjasnij(raport){
  const {stan,brutto,metry}=raport
  if(stan!=='otwarte')return {stan,metry,zrodlo:stan==='archiwum'?'archiwum organizatora':'brak',wplata:null}
  // odeszli: zachowany wkład osób, które usunęły konto. Brutto opisuje tylko obecnych uczestników.
  const suma=brutto.gps+brutto.sprzet+brutto.recznie,odeszli=raport.odeszli??0,obecni=metry-odeszli
  wymagaj(Number.isSafeInteger(suma)&&Number.isSafeInteger(metry)&&Number.isSafeInteger(odeszli)&&odeszli>=0&&obecni>=0&&obecni<=suma)
  return {stan,brutto,ponadLimity:suma-obecni,metry,...(odeszli?{odeszli}:{}),wplata:null}
}

// Tylko własny wkład. Ewidencja kolejności rozdziela wspólny limit między
// ostatnie aktywne rewizje. Suma kontrolna musi być równa wynikowi One.
export function mojWklad(m,okno,teraz,k){
  wymagaj(m.org===k.org&&m.konto===k.konto&&m.zakres==='akcja')
  m.sprawdzAktualnosc()
  const wynik=rozlicz(okno,m.zmiany,teraz)
  if(wynik.stan!=='otwarte')return {stan:wynik.stan,pozycje:[]}
  const wybrane=new Map(m.zmiany.map(z=>[z.id,z]))
  const dni=new Map(),pozycje=[]
  let suma=0
  for(const z of [...wybrane.values()].sort((a,b)=>a.utc-b.utc||a.id.localeCompare(b.id))){
    const brutto=rozlicz({...okno,limitM:Number.MAX_SAFE_INTEGER},[{...z,wersja:1}],teraz).metry
    if(!brutto)continue
    const dzien=kluczDaty(new Date(z.utc)),przed=dni.get(dzien)??0
    const metry=Math.min(brutto,okno.limitM-przed)
    dni.set(dzien,przed+metry)
    suma+=metry
    pozycje.push({id:z.id,wersja:z.wersja,dzien,zrodlo:z.zrodlo,brutto,metry})
  }
  wymagaj(suma===wynik.metry)
  m.sprawdzAktualnosc()
  return {stan:wynik.stan,metry:suma,pozycje}
}

// Jedno miejsce dla obu dróg usuwania: pierwszego (daneOsobowe, przedUsunieciem) i ponowionego na kopii (hosting/kopie.mjs, przedUsunieciem).
// akcjeOsoby(konto,{pliki}) zwraca trwające akcje, w których osoba bierze udział: [{raport,upowaznienie,uchwyt}], gdzie raport to wynik
// odczytAkcji otwarty na pliku heritage z podanych plików. znak(konto) daje odcisk z rejestru usunięć.
// Błąd przerywa usuwanie przed skasowaniem danych, więc wkład nie zginie: usuwanie zostanie ponowione.
export function zachowajPrzyUsunieciu({akcjeOsoby,znak}){
  return (konto,kontekst)=>{
    let metry=0
    for(const {raport,upowaznienie,uchwyt} of akcjeOsoby(konto,kontekst))metry+=raport.zachowaj(upowaznienie,uchwyt,znak(konto)).zachowano
    return metry
  }
}
