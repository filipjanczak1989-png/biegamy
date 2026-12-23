import {randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {SYSTEM} from '../genesis/genesis.mjs'
import {wymagaj,idKonta} from '../genesis/zdarzenia.mjs'
import {MAPA,PLIKI,WERSJA_MAPY,oczyscMigawke,kopiaMigawki} from './mapa-danych.mjs'
import {numeryStale} from './profile.mjs'

// Kopia danych i usuwanie danych osoby z czterech plików One i Heritage według mapy danych.
// Pracuje na własnych połączeniach do plików, więc tak samo działa na żywych bazach i na kopii zapasowej.
const bezpieczna=n=>'"'+n.replaceAll('"','""')+'"'
function otworz(plik,{zapis=false}={}){
  const db=new DatabaseSync(plik,{readOnly:!zapis})
  db.exec('PRAGMA busy_timeout=5000'+(zapis?'; PRAGMA synchronous=FULL; PRAGMA secure_delete=ON':''))
  return db
}
const tabele=db=>db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(t=>t.name)
const kolumny=(db,t)=>db.prepare('SELECT name FROM pragma_table_xinfo(?)').all(t).map(c=>c.name).join()
// Nieznana tabela lub kolumna to dane, o których nikt nie zdecydował. Wtedy nie udajemy, że wszystko usunięto.
// starsza: kopia z wcześniejszego wydania może nie mieć kolumn dodanych później. Danych w nich też nie ma.
export function rozbieznosci(db,nazwa,{starsza=false}={}){
  const wynik=[]
  for(const t of tabele(db)){
    const m=Object.hasOwn(MAPA[nazwa],t)?MAPA[nazwa][t]:null,sa=kolumny(db,t),jest=new Set(sa.split(','))
    if(!m)wynik.push(nazwa+'.'+t+': tabela spoza mapy danych')
    else if(sa!==(starsza?m.kolumny.split(',').filter(k=>jest.has(k)).join():m.kolumny))wynik.push(nazwa+'.'+t+': inne kolumny niż w mapie danych')
  }
  return wynik
}
// Warunek z mapy zna wszystkie dzisiejsze kolumny. Brakującą czytamy jako NULL, czyli tak, jak wyglądałaby po aktualizacji bazy.
function usunWiersze(db,t,m){
  const jest=new Set(kolumny(db,t).split(',')),brak=m.kolumny.split(',').filter(k=>!jest.has(k)),T=bezpieczna(t)
  return 'DELETE FROM '+T+' WHERE '+(brak.length?'rowid IN (SELECT _wiersz FROM (SELECT rowid AS _wiersz,*,'+brak.map(k=>'NULL AS '+bezpieczna(k)).join()+' FROM '+T+') AS '+T+' WHERE '+m.usun+')':m.usun)
}
const poKolei=(db,nazwa)=>{const jest=new Set(tabele(db));return Object.entries(MAPA[nazwa]).filter(([t])=>jest.has(t))}
// Numery profili osoby. Leżą w pliku heritage, w tabeli One.
function numery(pliki,konto){
  const db=otworz(pliki.heritage)
  try{
    const przydzielone=tabele(db).includes('one_profile')?db.prepare('SELECT nr FROM one_profile WHERE konto=?').all(konto).map(w=>w.nr):[]
    return [...numeryStale(konto),...przydzielone].map(String)
  }finally{db.close()}
}
// :k i :numery podajemy tylko tam, gdzie warunek ich używa. SQLite odrzuca nadmiarowe parametry.
const dla=(sql,p)=>Object.fromEntries(Object.entries(p).filter(([k])=>new RegExp(':'+k+'\\b').test(sql)))
const wzorNumeru=konto=>new RegExp('(^|[^a-z0-9_-])'+konto+'($|[^a-z0-9_-])')

// Gdzie numer konta jeszcze występuje, poza miejscami dozwolonymi w mapie.
export function pozostalosci(pliki,konto){
  const wzor=wzorNumeru(konto),wynik=[]
  for(const nazwa of PLIKI){
    const db=otworz(pliki[nazwa])
    try{
      for(const [t,m] of poKolei(db,nazwa))for(const w of db.prepare('SELECT * FROM '+bezpieczna(t)).iterate()){
        for(const [k,v] of Object.entries(w))if(typeof v==='string'&&wzor.test(v)&&!Object.hasOwn(m.zostaje??{},k))wynik.push(nazwa+'.'+t+'.'+k)
        // W migawce numer może zostać tylko przy decyzjach w cudzym planie. Wizyty, odmowy i własny profil to pozostałość.
        if(m.dokument&&oczyscMigawke(JSON.parse(w.dane),{konto,numery:numeryStale(konto),znak:()=>'-'}).zmiana)wynik.push(nazwa+'.'+t+'.dane')
      }
    }finally{db.close()}
  }
  return [...new Set(wynik)]
}

export function wyczyscPliki(pliki,konto){
  wymagaj(idKonta(konto))
  const lista=numery(pliki,konto),parametry={k:konto,numery:JSON.stringify(lista)}
  const znaki=new Map(),znak=org=>{if(!znaki.has(org))znaki.set(org,'byly-'+randomUUID());return znaki.get(org)}
  let wiersze=0
  for(const nazwa of PLIKI){
    const db=otworz(pliki[nazwa],{zapis:true})
    try{
      const nieznane=rozbieznosci(db,nazwa,{starsza:true})
      wymagaj(!nieznane.length,503,'Mapa danych nie zna: '+nieznane.join(', '))
      db.exec('BEGIN IMMEDIATE')
      try{
        for(const [t,m] of poKolei(db,nazwa)){
          if(m.usun)wiersze+=Number(db.prepare(usunWiersze(db,t,m)).run(dla(m.usun,parametry)).changes)
          if(m.zamien)db.prepare(m.zamien).run(dla(m.zamien,parametry))
          if(m.dokument){
            const w=db.prepare('SELECT nr,dane FROM migawka WHERE id=1').get()
            const {dane,zmiana}=oczyscMigawke(JSON.parse(w.dane),{konto,numery:lista,znak})
            // W działającym One dokument jest już czysty. Zapis z zewnątrz unieważniłby jego numer wersji.
            if(zmiana)db.prepare('UPDATE migawka SET dane=? WHERE id=1').run(JSON.stringify(dane))
          }
        }
        db.exec('COMMIT')
      }catch(e){db.exec('ROLLBACK');throw e}
      // Przebudowa pliku usuwa też ślady wcześniejszych wersji wierszy z wolnych stron.
      db.exec('VACUUM')
    }finally{db.close()}
  }
  const slady=pozostalosci(pliki,konto)
  wymagaj(!slady.length,500,'Numer konta nadal występuje: '+slady.join(', '))
  return {wiersze}
}

export function kopiaPlikow(pliki,konto,nazwaOrg=id=>id){
  const lista=numery(pliki,konto),parametry={k:konto,numery:JSON.stringify(lista)}
  const inni=new Map()
  const m=(id,rola)=>{
    if(id===konto)return 'Ty'
    if(!inni.has(id))inni.set(id,rola+' '+(1+[...inni.values()].filter(x=>x.startsWith(rola+' ')).length))
    return inni.get(id)
  }
  const sekcje=[]
  for(const nazwa of PLIKI){
    const db=otworz(pliki[nazwa])
    try{
      const nieznane=rozbieznosci(db,nazwa)
      wymagaj(!nieznane.length,503,'Mapa danych nie zna: '+nieznane.join(', '))
      for(const [t,o] of poKolei(db,nazwa)){
        if(o.dokument){
          sekcje.push(...kopiaMigawki(JSON.parse(db.prepare('SELECT dane FROM migawka WHERE id=1').get().dane),{konto,numery:lista},m))
          continue
        }
        if(!o.kopia)continue
        const wiersze=db.prepare('SELECT * FROM '+bezpieczna(t)+' WHERE '+o.kopia.gdzie).all(dla(o.kopia.gdzie,parametry))
          .map(r=>({...(r.org?{organizacja:nazwaOrg(r.org)}:{}),...o.kopia.wiersz({...r},m)}))
        if(wiersze.length)sekcje.push({sekcja:o.kopia.etykieta,wiersze})
      }
    }finally{db.close()}
  }
  return sekcje
}

const PONOWIENIE=600000
// Usługa gospodarza: jedna dla kopii danych, usuwania i dokańczania przerwanych usunięć.
// przedUsunieciem: ostatnia chwila na dane, które muszą zadziałać poza bazą, na przykład odwołanie dostępu do zegarka.
// zarejestruj: zapis usunięcia poza bazami, zanim zacznie się czyszczenie. Gdyby czyszczenie stanęło, starsza kopia i tak nie wskrzesi konta.
export function daneOsobowe(g,{pliki,zegar=Date.now,przedUsunieciem=()=>{},zarejestruj=()=>{},poUsunieciu=()=>{},zglos=console.error}){
  wymagaj(PLIKI.every(p=>typeof pliki?.[p]==='string'),503)
  const nieudane=new Map()
  function wyczysc(konto,zapomnij){
    zapomnij(konto)
    let blad=null
    try{zarejestruj(konto)}catch(e){blad=e}
    przedUsunieciem(konto)
    const wynik=wyczyscPliki(pliki,konto)
    // Dane już zniknęły, ale bez wpisu w rejestrze usunięcie nie jest skończone. Zostaje na liście i będzie ponowione.
    if(blad)throw blad
    g.odnotujWyczyszczenie(SYSTEM,{konto,mapa:WERSJA_MAPY})
    poUsunieciu(konto)
    return wynik
  }
  return {
    kopia(konto){
      const tozsamosc=g.eksport(SYSTEM,{konto})
      return {format:'biegamy-one-kopia-danych',wersja:1,mapa:WERSJA_MAPY,wykonano:new Date(zegar()).toISOString(),tozsamosc,
        dane:kopiaPlikow(pliki,konto,id=>{try{return g.organizacja(id).nazwa}catch{return id}}),
        objasnienia:['Czasy są w milisekundach od 1.01.1970 UTC albo jako data.','Inne osoby występują tylko przez swoją rolę, na przykład "trener 1".',
          'Konto BiegaMy.run i jego dane to osobny system. Ich kopię pobierzesz w BiegaMy.run.']}
    },
    // Usunięcie konta w Genesis odcina dostęp od razu, niezależnie od tego, kto je zlecił: osoba, operator czy
    // polecenie obsługi z innego procesu. Tutaj znikają pozostałe dane. Nieudane czyszczenie nie zatrzymuje
    // innych, zostaje na liście zaległych, którą widzi nadzór, i jest ponawiane najwyżej co dziesięć minut.
    dokoncz(zapomnij){
      let gotowe=0
      for(const konto of g.doWyczyszczenia(SYSTEM,{mapa:WERSJA_MAPY})){
        if(zegar()-(nieudane.get(konto)??-Infinity)<PONOWIENIE)continue
        try{
          wyczysc(konto,zapomnij)
          nieudane.delete(konto)
          gotowe++
        }catch(e){
          nieudane.set(konto,zegar())
          zglos('Czyszczenie danych wstrzymane: '+e.message)
        }
      }
      return gotowe
    },
    gotowe:konto=>g.usuniete(konto)&&!g.doWyczyszczenia(SYSTEM,{mapa:WERSJA_MAPY}).includes(konto),
    zalegle:()=>g.doWyczyszczenia(SYSTEM,{mapa:WERSJA_MAPY}).length,
    // Czego mapa nie zna w bazach, które właśnie otworzyło to wydanie. Przy takiej bazie pobranie i usunięcie danych odpowiedzą odmową.
    nieznane:()=>PLIKI.flatMap(n=>{const db=otworz(pliki[n]);try{return rozbieznosci(db,n)}finally{db.close()}})
  }
}
