import {usunZOchrony} from '../ochrona/zapas.mjs'
import {usunZPlanow} from '../swiadek-planow.mjs'
import {odswiezWpisy} from '../swiadek-wpisow.mjs'
import {randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {SYSTEM} from '../genesis/genesis.mjs'
import {wymagaj,idKonta,wpisCofniecia} from '../genesis/zdarzenia.mjs'
import {DANE_O_ZDROWIU,MAPA,PLIKI,WERSJA_MAPY,oczyscMigawke,kopiaMigawki} from './mapa-danych.mjs'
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

// swiadek: gdzie leży zapas ochrony pracującego serwera (genesis().swiadek). Kopie i bazy odtworzone go nie mają.
export function wyczyscPliki(pliki,konto,swiadek=null){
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
          if(m.zamien?.includes(':znaki'))parametry.znaki=JSON.stringify(Object.fromEntries(db.prepare('SELECT DISTINCT org FROM '+bezpieczna(t)+' WHERE klient=?').all(konto).map(({org})=>[org,znak(org)])))
          if(m.zamien)db.prepare(m.zamien).run(dla(m.zamien,parametry))
          if(m.dokument){
            const w=db.prepare('SELECT nr,dane FROM migawka WHERE id=1').get()
            const {dane,zmiana}=oczyscMigawke(JSON.parse(w.dane),{konto,numery:lista,znak})
            // W działającym One dokument jest już czysty. Zapis z zewnątrz unieważniłby jego numer wersji.
            if(zmiana)db.prepare('UPDATE migawka SET dane=? WHERE id=1').run(JSON.stringify(dane))
          }
        }
        db.exec('COMMIT')
      }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
      // Przebudowa pliku usuwa też ślady wcześniejszych wersji wierszy z wolnych stron.
      db.exec('VACUUM')
    }finally{db.close()}
  }
  wymagaj(usunZPlanow(swiadek,konto),503,'Nie da się usunąć planu od świadka')
  wymagaj(odswiezWpisy(swiadek,pliki.klub,konto),503,'Nie da się usunąć wpisów od świadka')
  wymagaj(usunZOchrony(pliki.klub,konto,swiadek),503,'Nie da się usunąć zapisu ochrony')
  const slady=pozostalosci(pliki,konto)
  wymagaj(!slady.length,500,'Numer konta nadal występuje: '+slady.join(', '))
  return {wiersze}
}

// Gdzie są jeszcze dane o zdrowiu jednego rodzaju. Pusta lista znaczy, że One żadnych nie ma.
const krokiZdrowia=kategoria=>Object.entries(DANE_O_ZDROWIU[kategoria])
export function sladyZdrowia(pliki,konto,kategoria){
  return krokiZdrowia(kategoria).flatMap(([nazwa,kroki])=>{
    const db=otworz(pliki[nazwa])
    try{
      const jest=new Set(tabele(db))
      return kroki.filter(k=>jest.has(k.tabela)&&db.prepare('SELECT 1 FROM '+k.tabela+' WHERE '+k.gdzie+' LIMIT 1').get({k:konto})).map(k=>nazwa+'.'+k.tabela)
    }finally{db.close()}
  })
}
// Cofnięta zgoda na jeden rodzaj danych o zdrowiu. Znikają wyłącznie one, a bieg, okrążenia, plan i reszta dziennika zostają.
export function wyczyscZdrowie(pliki,konto,kategoria){
  wymagaj(idKonta(konto)&&Object.hasOwn(DANE_O_ZDROWIU,kategoria))
  let wiersze=0
  for(const [nazwa,kroki] of krokiZdrowia(kategoria)){
    const db=otworz(pliki[nazwa],{zapis:true})
    try{
      const nieznane=rozbieznosci(db,nazwa,{starsza:true})
      wymagaj(!nieznane.length,503,'Mapa danych nie zna: '+nieznane.join(', '))
      const jest=new Set(tabele(db))
      let zmiany=0
      db.exec('BEGIN IMMEDIATE')
      try{
        for(const {tabela,gdzie,popraw} of kroki.filter(k=>jest.has(k.tabela))){
          if(!popraw){zmiany+=Number(db.prepare('DELETE FROM '+tabela+' WHERE '+gdzie).run({k:konto}).changes);continue}
          for(const {_wiersz,...r} of db.prepare('SELECT rowid AS _wiersz,* FROM '+tabela+' WHERE '+gdzie).all({k:konto})){
            const nowe=Object.entries(popraw(r))
            db.prepare('UPDATE '+tabela+' SET '+nowe.map(([k])=>k+'=?').join()+' WHERE rowid=?').run(...nowe.map(([,v])=>v),_wiersz)
            zmiany++
          }
        }
        db.exec('COMMIT')
      }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
      // Tak samo jak przy usuwaniu konta: przebudowa pliku zabiera też ślady z wolnych stron.
      if(zmiany)db.exec('VACUUM')
      wiersze+=zmiany
    }finally{db.close()}
  }
  const slady=sladyZdrowia(pliki,konto,kategoria)
  wymagaj(!slady.length,500,'Dane o zdrowiu nadal są w: '+slady.join(', '))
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
// Cofnięta zgoda na dane o zdrowiu przechodzi tę samą drogę, tylko dotyczy jednego rodzaju danych, a konto zostaje.
export function daneOsobowe(g,{pliki,zegar=Date.now,przedUsunieciem=()=>{},zarejestruj=()=>{},poUsunieciu=()=>{},zglos=console.error}){
  wymagaj(PLIKI.every(p=>typeof pliki?.[p]==='string'),503)
  const nieudane=new Map()
  let wRejestrze=0
  // odejscie: to, co serwer musi zachować z danych osoby, zanim znikną (wkład w ulicę Miasta Dobra).
  function wyczysc(konto,zapomnij,odejscie){
    zapomnij(konto)
    let blad=null
    try{zarejestruj(konto)}catch(e){blad=e}
    odejscie(konto)
    przedUsunieciem(konto)
    const wynik=wyczyscPliki(pliki,konto,g.swiadek)
    // Dane już zniknęły, ale bez wpisu w rejestrze usunięcie nie jest skończone. Zostaje na liście i będzie ponowione.
    if(blad)throw blad
    g.odnotujWyczyszczenie(SYSTEM,{konto,mapa:WERSJA_MAPY})
    poUsunieciu(konto)
    return wynik
  }
  function wyczyscJedno({konto,kategoria,nr}){
    let blad=null
    try{zarejestruj(wpisCofniecia({konto,kategoria,nr}))}catch(e){blad=e}
    wyczyscZdrowie(pliki,konto,kategoria)
    wymagaj(odswiezWpisy(g.swiadek,pliki.klub,konto),503,'Nie da się odświeżyć wpisów u świadka')
    if(kategoria==='bol')wymagaj(usunZPlanow(g.swiadek,konto,{tylkoBol:true}),503,'Nie da się usunąć śladu zgłoszenia od świadka')
    if(blad)throw blad
    g.odnotujWyczyszczenieZdrowia(SYSTEM,{konto,kategoria,nr,mapa:WERSJA_MAPY})
    poUsunieciu(konto,kategoria)
  }
  const cofniecia=()=>g.zdrowieDoWyczyszczenia(SYSTEM,{mapa:WERSJA_MAPY})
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
    dokoncz(zapomnij,odejscie=()=>{}){
      let gotowe=0
      // Cofnięta zgoda dla trenera działa od razu, a rejestr poza bazami pilnuje, żeby nie wróciła ze starszą kopią (KOP-01).
      const cofniete=g.ileCofnietychZgod()
      if(cofniete!==wRejestrze&&!(zegar()-(nieudane.get('zgody')??-Infinity)<1000))try{zarejestruj();wRejestrze=cofniete;nieudane.delete('zgody')}catch(e){nieudane.set('zgody',zegar());zglos('Rejestr cofniętych zgód wstrzymany: '+e.message)}
      const zadania=[...g.doWyczyszczenia(SYSTEM,{mapa:WERSJA_MAPY}).map(konto=>[konto,()=>wyczysc(konto,zapomnij,odejscie)]),...cofniecia().map(c=>[wpisCofniecia(c),()=>wyczyscJedno(c)])]
      for(const [co,zrob] of zadania){
        if(zegar()-(nieudane.get(co)??-Infinity)<PONOWIENIE)continue
        try{
          zrob()
          nieudane.delete(co)
          gotowe++
        }catch(e){
          nieudane.set(co,zegar())
          zglos('Czyszczenie danych wstrzymane: '+e.message)
        }
      }
      return gotowe
    },
    gotowe:konto=>g.usuniete(konto)&&!g.doWyczyszczenia(SYSTEM,{mapa:WERSJA_MAPY}).includes(konto),
    gotoweZdrowie:(konto,kategoria)=>!cofniecia().some(c=>c.konto===konto&&c.kategoria===kategoria),
    // Dane zapisane, zanim ktokolwiek zapytał o zgodę. Osoba ma się o nich dowiedzieć i zdecydować.
    saDaneOZdrowiu:(konto,kategoria)=>sladyZdrowia(pliki,konto,kategoria).length>0,
    zalegle:()=>g.doWyczyszczenia(SYSTEM,{mapa:WERSJA_MAPY}).length+cofniecia().length+(g.ileCofnietychZgod()===wRejestrze?0:1),
    // Czego mapa nie zna w bazach, które właśnie otworzyło to wydanie. Przy takiej bazie pobranie i usunięcie danych odpowiedzą odmową.
    nieznane:()=>PLIKI.flatMap(n=>{const db=otworz(pliki[n]);try{return rozbieznosci(db,n)}finally{db.close()}})
  }
}
