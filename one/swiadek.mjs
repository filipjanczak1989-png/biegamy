// Świadek decyzji (KOP-01): kopia ostatnich wpisów dziennika Genesis poza katalogiem danych.
//
// Powód: cały katalog baz wrócił ze starszego obrazu. Trener, któremu zawodnik cofnął zgodę, znów widział jego plan, a nowy trener stracił dostęp. Baza sama
// nie może wiedzieć, że jest stara. Wie to dopiero plik, który leży gdzie indziej i pamięta dalszy ciąg tego samego łańcucha skrótów.
//
//   <katalog>/<numer>-decyzje.sqlite   wpisy dziennika z ostatnich 90 dni: tyle samo, ile żyje rejestr usunięć obok kopii. Starszej kopii i tak nie wolno odtworzyć.
//   <katalog>/<numer>-plany.sqlite     wersje planów treningowych (swiadek-planow.mjs).
//   <katalog>/<numer>-wpisy.sqlite     treningi i wiadomości z ostatnich 90 dni (swiadek-wpisow.mjs).
//   <katalog>/<numer>-ochrona.sqlite   zapas ochrony po objawie (ochrona/zapas.mjs), z tego samego powodu w tym samym miejscu.
//
// numer to początek skrótu pierwszego wpisu, więc kopia tej samej bazy trafia do tego samego świadka, a obca nigdy.
//
// Przy starcie: baza starsza od świadka dostaje brakujące wpisy, po sprawdzeniu każdego ogniwa. Baza, która poszła inną drogą, i baza, której świadek zaginął,
// nie wstają. O tym, co się wtedy stało, rozstrzyga człowiek, nie program. Świadek nie chroni przed cofnięciem całej maszyny razem z nim: do tego jest druga
// lokalizacja (hosting) i alarm zapamiętany na urządzeniu osoby.
import {DatabaseSync} from 'node:sqlite'
import {copyFileSync,existsSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {basename,dirname,join,resolve} from 'node:path'
const DOBA=86400000,CZEKANIE=200
export const PAMIEC_SWIADKA=90
const ZNACZNIK='swiadek.json'
// Miejsce dla laboratorium: obok katalogu danych, nie w nim. Na serwerze podaje je gospodarz.
export const obokDanych=katalog=>join(dirname(resolve(katalog)),'swiadek-one')
export const plikDecyzji=(katalog,id)=>join(katalog,id+'-decyzje.sqlite')
const znacznik=plik=>join(dirname(resolve(plik)),ZNACZNIK)
// Baza, która miała świadka, niesie o tym znak. Inaczej zgubiony świadek wyglądałby tak samo jak świadek, którego nigdy nie było.
// Zwraca katalog, w którym świadek ostatnio leżał, albo null.
export function mialaSwiadka(plik,id){try{const z=JSON.parse(readFileSync(znacznik(plik),'utf8'))[basename(plik)];return z?.id===id?z.katalog:null}catch{return null}}
export function zaznaczSwiadka(plik,id,katalog){
  let z={}
  try{z=JSON.parse(readFileSync(znacznik(plik),'utf8'))}catch{}
  const gdzie=resolve(katalog),bylo=z[basename(plik)]
  if(bylo?.id!==id||bylo.katalog!==gdzie)writeFileSync(znacznik(plik),JSON.stringify({...z,[basename(plik)]:{id,katalog:gdzie}}),{mode:0o600,flush:true})
}
export const zapomnijSwiadka=plik=>rmSync(znacznik(plik),{force:true})

export function swiadek(katalog,id,{zegar=Date.now}={}){
  mkdirSync(katalog,{recursive:true,mode:0o700})
  const plik=plikDecyzji(katalog,id),db=new DatabaseSync(plik,{timeout:CZEKANIE})
  try{
    db.exec(`PRAGMA synchronous=FULL; PRAGMA secure_delete=ON;
      CREATE TABLE IF NOT EXISTS decyzje(nr INTEGER PRIMARY KEY,czas INTEGER NOT NULL,poprzedni TEXT NOT NULL,skrot TEXT NOT NULL,osoby TEXT NOT NULL,wpis TEXT NOT NULL,tresci TEXT NOT NULL) STRICT`)
  }catch(e){db.close();throw e}
  const p=t=>db.prepare(t),ostatni=p('SELECT nr,skrot FROM decyzje ORDER BY nr DESC LIMIT 1'),pierwszy=p('SELECT nr,poprzedni FROM decyzje ORDER BY nr LIMIT 1'),jeden=p('SELECT skrot FROM decyzje WHERE nr=?'),
    dodaj=p('INSERT INTO decyzje VALUES(?,?,?,?,?,?,?)'),dotyczace=p("SELECT nr,tresci FROM decyzje WHERE nr<? AND tresci<>'[]' AND EXISTS(SELECT 1 FROM json_each(osoby) WHERE value=?)"),bezTresci=p("UPDATE decyzje SET tresci='[]' WHERE nr=?")
  return {
    plik,
    glowa:()=>{const g=ostatni.get();return g?{...g}:null},
    // Skrót wpisu o tym numerze. Znamy też ostatni wpis sprzed początku pamięci.
    skrot(nr){const od=pierwszy.get();return od&&nr===od.nr-1?od.poprzedni:jeden.get(nr)?.skrot??null},
    po:nr=>p('SELECT wpis,tresci FROM decyzje WHERE nr>? ORDER BY nr').all(nr).map(w=>({wpis:JSON.parse(w.wpis),tresci:JSON.parse(w.tresci)})),
    // Wpisy trafiają tu razem albo wcale. Konto usunięte traci treść także tutaj, w tej samej chwili co w bazie.
    dopisz(wpisy){
      if(!wpisy.length)return
      db.exec('BEGIN IMMEDIATE')
      try{
        for(const {wpis,tresci,osoby} of wpisy){
          dodaj.run(wpis.nr,wpis.czas,wpis.poprzedni,wpis.skrot,JSON.stringify(osoby),JSON.stringify(wpis),JSON.stringify(tresci))
          if(wpis.typ==='konto.usuniete')for(const {nr} of dotyczace.all(wpis.nr,wpis.podmiot))bezTresci.run(nr)
        }
        // Ostatni wpis zostaje zawsze: bez niego nie byłoby z czym porównać bazy.
        p('DELETE FROM decyzje WHERE czas<? AND nr<(SELECT max(nr) FROM decyzje)').run(zegar()-PAMIEC_SWIADKA*DOBA)
        db.exec('COMMIT')
      }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
    },
    zamknij(){try{db.close()}catch{}}
  }
}

// Zdarzenia, które do odtworzonej kopii dopisuje rejestr usunięć. Każde coś odbiera, żadne nikomu niczego nie daje.
const ODBIERA=new Set(['konto.usuniete','konto.wyczyszczone','relacja.zakonczona','czlonkostwo.odebrane','zaproszenie.cofniete','zgoda.cofnieta','zdrowie.cofnieta','zdrowie.wyczyszczone']),SKUTEK=new Set(['konto.usuniete','zdrowie.cofnieta','zgoda.cofnieta'])
const kogo=w=>{const d=JSON.parse(w.dane);return [w.typ,w.org,w.podmiot,d.kategoria??d.odbiorca??'',d.zakres??''].join()}
// Kopię odtworzono bez świadka: rejestr usunięć dopisał do niej swoje i dzienniki się rozeszły. Jeżeli wszystko, co dopisał, zna też świadek, ten ogon można
// zastąpić ciągiem od świadka. Gdy jest w nim cokolwiek innego, rozstrzyga człowiek.
function poOdtworzeniu(w,dziennik){
  const s=w.glowa(),b=dziennik.stan()
  let nr=Math.min(s.nr,b.nr)
  while(nr>0&&dziennik.skrot(nr)!==w.skrot(nr)){if(w.skrot(nr)===null)return null;nr--}
  if(nr<1)return null
  const ogon=dziennik.surowe(nr).map(x=>x.wpis),dalej=w.po(nr),zna=new Set(dalej.map(x=>kogo(x.wpis))),konta=new Set(dalej.filter(x=>x.wpis.typ==='konto.usuniete').map(x=>x.wpis.podmiot))
  return ogon.every(z=>z.autor==='system'&&ODBIERA.has(z.typ)&&(!SKUTEK.has(z.typ)||zna.has(kogo(z))||konta.has(z.podmiot)))?{utnij:nr,brakuje:dalej}:null
}
// Zgodność bazy ze świadkiem. Zwraca wpisy, których bazie brakuje. dziennik: {stan,skrot(nr),surowe(od)} z zdarzenia.mjs.
export function porownaj(w,dziennik){
  const s=w.glowa(),b=dziennik.stan()
  if(!s)return {brakuje:[]}
  if(b.nr>=s.nr)return dziennik.skrot(s.nr)===s.skrot?{brakuje:[]}:poOdtworzeniu(w,dziennik)??{rozjazd:s.nr}
  const znany=w.skrot(b.nr)
  if(znany===null)return {luka:b.nr}
  return znany===b.skrot?{brakuje:w.po(b.nr)}:poOdtworzeniu(w,dziennik)??{rozjazd:b.nr}
}
export const ODMOWY=Object.freeze({
  rozjazd:'Bazy i świadek decyzji poszły różnymi drogami. Nie wiadomo, które zgody i współprace obowiązują, więc serwer nie wstaje. Sprawdź, czy to bazy tego serwera.',
  luka:'Bazy są starsze niż pamięć świadka decyzji. Nie wiadomo, które zgody od tamtej pory cofnięto, więc serwer nie wstaje. Użyj nowszej kopii.',
  zaginal:'Bazy miały świadka decyzji, a teraz go nie ma. Nie da się sprawdzić, czy nie wróciły ze starszej kopii, więc serwer nie wstaje. Przywróć świadka albo uzgodnij stan poleceniem „uzgodnij”.'
})
export const jestSwiadek=(katalog,id)=>existsSync(plikDecyzji(katalog,id))
// Bazy albo świadek zmieniły miejsce. Bierzemy kopię wiedzy z dawnego i niczego w nim nie zmieniamy, bo może tam pracować inny serwer.
export function przejmij(skad,dokad,id,pliki=['-ochrona.sqlite','-plany.sqlite','-wpisy.sqlite','-decyzje.sqlite']){
  if(!skad||resolve(skad)===resolve(dokad)||!pliki.some(n=>existsSync(join(skad,id+n))))return false
  mkdirSync(dokad,{recursive:true,mode:0o700})
  for(const n of pliki){
    const z=join(skad,id+n),na=join(dokad,id+n)
    if(!existsSync(z))continue
    rmSync(na,{force:true})
    const db=new DatabaseSync(z,{timeout:5000})
    try{db.prepare('VACUUM INTO ?').run(na)}finally{db.close()}
  }
  const slad=join(skad,id+'-ochrona.slad')
  if(pliki.includes('-ochrona.sqlite')&&existsSync(slad))copyFileSync(slad,join(dokad,id+'-ochrona.slad'))
  return true
}
