// Zapas ochrony: drugie i trzecie miejsce na dysku dla stanu, który wstrzymuje trening (J17-02, KOP-01).
//
// Powód: podczas zgłoszenia bólu w klatce baza klubu była zajęta przez inny program. Alarm został w pamięci procesu, a po restarcie wróciły interwały.
// Dlatego alarm trafia w dwa niezależne pliki, a gdy oba odmówią, w trzeci, w którym miejsce jest zajęte z góry i nie trzeba na nie bazy ani wolnego dysku.
//
//   <baza>-ochrona.sqlite  ten sam stan co w bazie klubu: konto, rodzaj sprawy, godzina i chwila ostatniego zamknięcia. Bez słów o objawie.
//   <baza>-ochrona.slad    zgłoszenia, których nie przyjął żaden z dwóch plików. Znikają, gdy tylko trafią tam, gdzie trzeba.
//
// Oba pliki leżą u świadka, poza katalogiem danych (bez niego obok bazy), i nie wchodzą do kopii zapasowych: starsza kopia nie może cofnąć późniejszego alarmu ani
// przywrócić zamkniętego. Czas przechowywania i usuwanie są takie same
// jak w bazie. Konto usunięte znika z obu.
//
// Niepewność. Serwer może zginąć w chwili, gdy nie przyjmował zapisów żaden plik. Potem nikt już nie wie, co i komu przepadło. Dlatego działający serwer co pięć
// sekund zapisuje, że żyje i zapisuje. Gdy zginął nagle, a ostatni taki ślad jest starszy niż kilkanaście sekund, trening osób, które wtedy rozmawiały
// z Wiesławem, stoi do jednego potwierdzenia, a pozostali widzą zdanie o przerwie. Tak samo po powrocie z kopii zapasowej bez tego pliku.
import {DatabaseSync} from 'node:sqlite'
import {closeSync,existsSync,fsyncSync,openSync,readSync,renameSync,rmSync,writeSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {join} from 'node:path'
import {WAGA} from './straz.mjs'
const DOBA=86400000,MIEJSC=128,ROZMIAR=512,PUSTE=Buffer.alloc(ROZMIAR,32)
export const TETNO=5000,PRZERWA=12000,ROZMOWA=2*3600000,CZEKANIE=120
// gdzie: {katalog,id} świadka poza katalogiem danych (swiadek.mjs). Bez niego pliki leżą obok bazy.
export const plikiOchrony=(plik,gdzie=null)=>{const p=gdzie?join(gdzie.katalog,gdzie.id):String(plik).replace(/\.sqlite$/,'');return {baza:p+'-ochrona.sqlite',slad:p+'-ochrona.slad'}}
const TABELE=`CREATE TABLE IF NOT EXISTS ochrona(konto TEXT NOT NULL,rodzaj TEXT NOT NULL,od INTEGER NOT NULL,PRIMARY KEY(konto,rodzaj)) STRICT;
  CREATE TABLE IF NOT EXISTS zamkniecia(konto TEXT PRIMARY KEY,kiedy INTEGER NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS rozmowy(konto TEXT PRIMARY KEY,kiedy INTEGER NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS niepewni(konto TEXT PRIMARY KEY,od INTEGER NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS przerwy(nr INTEGER PRIMARY KEY,od INTEGER NOT NULL,do INTEGER NOT NULL,wszyscy INTEGER NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS potwierdzili(konto TEXT NOT NULL,przerwa INTEGER NOT NULL,PRIMARY KEY(konto,przerwa)) STRICT;
  CREATE TABLE IF NOT EXISTS biegi(id TEXT PRIMARY KEY,tetno INTEGER NOT NULL) STRICT`
// Tylko w wariancie „potwierdz” (straz.mjs): kto po upływie terminu ma jeszcze świadomie wrócić do treningów. Samo konto, bez rodzaju sprawy i bez godziny.
const POWROTY='CREATE TABLE IF NOT EXISTS powroty(konto TEXT PRIMARY KEY) STRICT'

// Miejsce na zgłoszenia, gdy bazy odmawiają. Nadpisujemy zajęte już bajty, więc działa także na pełnym dysku.
function slad(plik){
  let fd=null
  const otworz=()=>{
    if(fd!==null)return fd
    const nowy=!existsSync(plik)
    fd=openSync(plik,nowy?'w+':'r+',0o600)
    if(nowy){for(let i=0;i<MIEJSC;i++)writeSync(fd,PUSTE,0,ROZMIAR,i*ROZMIAR);fsyncSync(fd)}
    return fd
  }
  const miejsca=()=>{
    const f=otworz(),b=Buffer.alloc(ROZMIAR)
    return Array.from({length:MIEJSC},(_,i)=>{
      if(readSync(f,b,0,ROZMIAR,i*ROZMIAR)!==ROZMIAR)return null
      const t=b.toString('utf8').trim()
      // Wiersz przerwany w połowie zapisu nie jest pusty: coś tam zgłoszono.
      if(!t)return null
      try{const {k,o}=JSON.parse(t);return typeof k==='string'&&Array.isArray(o)?{k,o}:{k:null,o:[]}}catch{return {k:null,o:[]}}
    })
  }
  const wpisz=(i,b)=>{writeSync(otworz(),b,0,ROZMIAR,i*ROZMIAR);fsyncSync(fd)}
  const bezpiecznie=(f,zle)=>{try{return f()}catch{if(fd!==null)try{closeSync(fd)}catch{};fd=null;return zle}}
  return {
    przygotuj:()=>bezpiecznie(()=>{otworz();return true},false),
    dopisz:(konto,m)=>bezpiecznie(()=>{
      const l=miejsca(),i=Math.max(l.findIndex(x=>x?.k===konto),l.some(x=>x?.k===konto)?-1:l.findIndex(x=>x===null)),t=Buffer.from(JSON.stringify({k:konto,o:[...m]}))
      if(i<0||t.length>ROZMIAR)return false
      wpisz(i,Buffer.concat([t,PUSTE],ROZMIAR))
      return true
    },false),
    // null: pliku nie da się odczytać. uszkodzone: jest w nim ślad, którego nie rozumiemy.
    wczytaj:()=>bezpiecznie(()=>{const l=miejsca().filter(Boolean);return {wpisy:l.filter(x=>x.k!==null).map(x=>[x.k,new Map(x.o)]),uszkodzone:l.some(x=>x.k===null)}},null),
    wyczysc:konto=>bezpiecznie(()=>{miejsca().forEach((x,i)=>{if(x&&(konto===undefined||x.k===konto))wpisz(i,PUSTE)});return true},false),
    zamknij(){if(fd!==null)try{closeSync(fd)}catch{};fd=null}
  }
}

// Zapas leżał obok bazy, a teraz ma leżeć u świadka: alarmy i zamknięcia przechodzą, a plik obok znika. Niepewność przechodzi tylko wtedy, gdy świadek
// dopiero zaczyna. Świadek, który był przez cały czas, sam wie, co się działo.
function przeniesDoSwiadka(plik,gdzie){
  const obok=plikiOchrony(plik),tam=plikiOchrony(plik,gdzie)
  if(!existsSync(obok.baza))return
  if(!existsSync(tam.baza)){
    const db=new DatabaseSync(obok.baza)
    try{db.prepare('VACUUM INTO ?').run(tam.baza)}finally{db.close()}
  }else{
    const db=new DatabaseSync(tam.baza,{timeout:5000})
    try{
      db.prepare('ATTACH ? AS o').run(obok.baza)
      if(db.prepare("SELECT 1 FROM o.sqlite_master WHERE name='zamkniecia'").get())db.exec(`BEGIN IMMEDIATE;
        INSERT INTO main.ochrona SELECT konto,rodzaj,od FROM o.ochrona x WHERE od>coalesce((SELECT kiedy FROM main.zamkniecia WHERE konto=x.konto),-1) ON CONFLICT(konto,rodzaj) DO UPDATE SET od=max(od,excluded.od);
        INSERT INTO main.zamkniecia SELECT konto,kiedy FROM o.zamkniecia WHERE true ON CONFLICT(konto) DO UPDATE SET kiedy=max(kiedy,excluded.kiedy);COMMIT`)
    }finally{db.close()}
  }
  const stary=slad(obok.slad),w=existsSync(obok.slad)?stary.wczytaj():{wpisy:[]}
  stary.zamknij()
  const nowy=slad(tam.slad)
  try{if(!w||!w.wpisy.every(([k,m])=>nowy.dopisz(k,m)))return}finally{nowy.zamknij()}
  rmSync(obok.baza,{force:true})
  rmSync(obok.slad,{force:true})
}

export function zapasOchrony(plik,{zegar=Date.now,tetno=TETNO,gdzie=null,gosc=false}={}){
  if(gdzie)try{przeniesDoSwiadka(plik,gdzie)}catch{}
  const {baza,slad:plikSladu}=plikiOchrony(plik,gdzie),trzeci=slad(plikSladu),id=randomBytes(8).toString('hex')
  let db=null,sql=null,proba=-Infinity,zamkniety=false
  const zamknijBaze=()=>{try{db?.close()}catch{};db=null;sql=null}
  function polacz(){
    if(db||zamkniety)return db
    // Zepsuty dysk nie może kosztować czasu przy każdym pytaniu.
    if(performance.now()-proba<1000)return null
    proba=performance.now()
    try{
      db=new DatabaseSync(baza,{timeout:CZEKANIE})
      db.exec('PRAGMA synchronous=FULL; PRAGMA secure_delete=ON')
      if(!db.prepare("SELECT 1 FROM sqlite_master WHERE name='biegi'").get())db.exec('BEGIN IMMEDIATE;'+TABELE+';COMMIT')
      const p=t=>db.prepare(t)
      sql={sprawy:p('SELECT rodzaj,od FROM ochrona WHERE konto=?'),dodaj:p('INSERT INTO ochrona VALUES(?,?,?)'),usun:p('DELETE FROM ochrona WHERE konto=?'),osoby:p('SELECT DISTINCT konto FROM ochrona'),
        kiedy:p('SELECT kiedy FROM zamkniecia WHERE konto=?'),zamknij:p('INSERT INTO zamkniecia VALUES(?,?) ON CONFLICT(konto) DO UPDATE SET kiedy=max(kiedy,excluded.kiedy)'),bezZamkniecia:p('DELETE FROM zamkniecia WHERE konto=?'),
        rozmowa:p('INSERT INTO rozmowy VALUES(?,?) ON CONFLICT(konto) DO UPDATE SET kiedy=excluded.kiedy'),niepewny:p('SELECT od FROM niepewni WHERE konto=?'),pewny:p('DELETE FROM niepewni WHERE konto=?'),
        przerwy:p('SELECT nr,od,do,wszyscy FROM przerwy ORDER BY nr'),bez:p('SELECT 1 FROM potwierdzili WHERE konto=? AND przerwa=?'),potwierdz:p('INSERT OR IGNORE INTO potwierdzili VALUES(?,?)'),
        zyje:p('INSERT INTO biegi VALUES(?,?) ON CONFLICT(id) DO UPDATE SET tetno=excluded.tetno')}
    }catch(e){
      zamknijBaze()
      // Plik, który nie jest bazą, nie wróci do życia sam. Odkładamy go i zaczynamy nowy, a o tym, co w nim było, już nie wiemy.
      if(/malformed|not a database/i.test(e?.message??''))try{renameSync(baza,baza+'.uszkodzona-'+zegar());proba=-Infinity;if(polacz())przerwa(zegar()-30*DOBA,zegar(),true)}catch{}
    }
    return db
  }
  const razem=f=>{
    if(!polacz())return false
    try{db.exec('BEGIN IMMEDIATE');f();db.exec('COMMIT');return true}catch(e){
      try{db.exec('ROLLBACK')}catch{}
      if(/malformed|not a database/i.test(e?.message??''))zamknijBaze()
      return false
    }
  }
  function przerwa(od,koniec,wszyscy=false){
    return razem(()=>{
      db.prepare('INSERT INTO przerwy(od,do,wszyscy) VALUES(?,?,?)').run(od,koniec,wszyscy?1:0)
      // Kto rozmawiał z Wiesławem tuż przed przerwą, mógł coś zgłosić, gdy serwer już niczego nie zapisywał.
      db.prepare('INSERT INTO niepewni SELECT konto,? FROM rozmowy WHERE kiedy>? ON CONFLICT(konto) DO NOTHING').run(od,od-ROZMOWA)
    })
  }
  const zyje=()=>{if(!zamkniety)razem(()=>sql.zyje.run(id,zegar()))}
  // Otwarcie: czy poprzednie uruchomienie skończyło się samo, czy ktoś je zatrzymał. Drugi działający proces ma świeże tętno i niczego nie psuje.
  // gosc: ktoś tylko sprząta po usuniętym koncie, często obok pracującego serwera. Nie ocenia, czy była przerwa, i nie zostawia tętna.
  if(!gosc&&polacz()){
    try{
      const nagle=db.prepare('SELECT id,tetno FROM biegi WHERE tetno<?').all(zegar()-PRZERWA)
      if(nagle.length&&przerwa(Math.min(...nagle.map(b=>b.tetno)),zegar()))razem(()=>{for(const b of nagle)db.prepare('DELETE FROM biegi WHERE id=?').run(b.id)})
    }catch{}
    zyje()
  }
  trzeci.przygotuj()
  const pozostawione=gosc?null:trzeci.wczytaj()
  if(pozostawione?.uszkodzone)przerwa(zegar()-ROZMOWA,zegar())
  const puls=gosc?null:setInterval(zyje,tetno)
  puls?.unref?.()
  const saPowroty=()=>!!db.prepare("SELECT 1 FROM sqlite_master WHERE name='powroty'").get()
  const rozmawiali=new Map(),trwajace=()=>sql.przerwy.all().filter(p=>p.do>zegar()-(p.wszyscy?30*DOBA:DOBA))
  return Object.freeze({
    pozostawione:pozostawione?.wpisy??[],
    // null: nie da się odczytać. Brak odczytu to nie dowód, że wszystko w porządku.
    czytaj(konto){
      if(!polacz())return null
      try{return {otwarte:new Map(sql.sprawy.all(konto).map(w=>[w.rodzaj,w.od])),kiedy:sql.kiedy.get(konto)?.kiedy??-1}}catch{return null}
    },
    // Czy w ogóle jest o co pytać. Bez tego baza bez Wiesława dostawałaby jego tabele.
    wie(konto){const s=this.czytaj(konto);return !s||s.otwarte.size>0||this.niepewny(konto)!==null||this.czekaNaPowrot(konto)},
    czekaNaPowrot(konto){if(!polacz())return true;try{return saPowroty()&&!!db.prepare('SELECT 1 FROM powroty WHERE konto=?').get(konto)}catch{return true}},
    zapamietajPowrot:konto=>razem(()=>{db.exec(POWROTY);db.prepare('INSERT OR IGNORE INTO powroty VALUES(?)').run(konto)}),
    wrocil:konto=>razem(()=>{if(saPowroty())db.prepare('DELETE FROM powroty WHERE konto=?').run(konto)}),
    // Cały stan osoby naraz. kiedy: chwila zamknięcia sprawy, jeśli to ono jest powodem zapisu.
    zapisz:(konto,m,kiedy=null)=>razem(()=>{
      sql.usun.run(konto)
      for(const [r,od] of m)sql.dodaj.run(konto,r,od)
      if(kiedy!==null)sql.zamknij.run(konto,kiedy)
    }),
    wymaz(konto,{slad:zostaje=true}={}){
      rozmawiali.delete(konto)
      const w=razem(()=>{
        sql.usun.run(konto);sql.pewny.run(konto)
        if(saPowroty())db.prepare('DELETE FROM powroty WHERE konto=?').run(konto)
        if(zostaje)return sql.zamknij.run(konto,zegar())
        sql.bezZamkniecia.run(konto)
        for(const t of ['rozmowy','potwierdzili'])db.prepare('DELETE FROM '+t+' WHERE konto=?').run(konto)
      })
      return trzeci.wyczysc(konto)&&w
    },
    odloz:(konto,m)=>trzeci.dopisz(konto,m),
    odebrano:konto=>trzeci.wyczysc(konto),
    // Sam fakt, że osoba dziś rozmawiała. Najwyżej raz na dziesięć minut, znika po dobie.
    rozmawia(konto){
      if(zegar()-(rozmawiali.get(konto)??-Infinity)<600000&&zegar()>=rozmawiali.get(konto))return
      if(razem(()=>sql.rozmowa.run(konto,zegar())))rozmawiali.set(konto,zegar())
    },
    // Od kiedy nie wiadomo, czy zgłoszenie tej osoby nie przepadło. null: wiadomo.
    niepewny(konto){
      if(!polacz())return null
      try{
        const od=[sql.niepewny.get(konto)?.od,...trwajace().filter(p=>p.wszyscy&&!sql.bez.get(konto,p.nr)).map(p=>p.od)].filter(x=>x!==undefined)
        return od.length?Math.min(...od):null
      }catch{return null}
    },
    // Ostatnia przerwa dla tych, którzy wtedy nie rozmawiali. Tylko zdanie, bez blokady.
    przerwa(konto){
      if(!polacz())return null
      try{const p=trwajace().filter(p=>!sql.bez.get(konto,p.nr)).at(-1);return p?{od:p.od,do:p.do}:null}catch{return null}
    },
    potwierdz:konto=>razem(()=>{sql.pewny.run(konto);for(const p of trwajace())sql.potwierdz.run(konto,p.nr)}),
    // Jedna osoba: wiadomo, że po tej kopii coś zgłosiła, a nie wiadomo co (swiadek-planow.mjs).
    oznaczOsobe:konto=>razem(()=>db.prepare('INSERT INTO niepewni VALUES(?,?) ON CONFLICT(konto) DO NOTHING').run(konto,zegar())),
    oznaczNiepewne:(od,koniec=zegar())=>przerwa(od,koniec,true),
    osoby:()=>{if(!polacz())return [];try{return sql.osoby.all().map(w=>w.konto)}catch{return []}},
    sprzataj:dni=>razem(()=>{
      const t=zegar()
      db.prepare('DELETE FROM zamkniecia WHERE kiedy<=?').run(t-dni*DOBA)
      db.prepare('DELETE FROM rozmowy WHERE kiedy<=?').run(t-DOBA)
      db.prepare('DELETE FROM niepewni WHERE od<=?').run(t-dni*DOBA)
      db.prepare('DELETE FROM przerwy WHERE do<=?').run(t-dni*DOBA)
      db.exec('DELETE FROM potwierdzili WHERE przerwa NOT IN (SELECT nr FROM przerwy)')
    }),
    zamknij(){
      if(zamkniety)return
      clearInterval(puls)
      razem(()=>db.prepare('DELETE FROM biegi WHERE id=?').run(id))
      zamkniety=true
      zamknijBaze()
      trzeci.zamknij()
    }
  })
}
// Usunięte konto znika także stąd. Działa na plikach, bo usuwanie obejmuje też odtworzoną bazę, na której nie stoi żaden serwer.
export function usunZOchrony(plik,konto,gdzie=null){
  if(gdzie&&!usunZOchrony(plik,konto))return false
  const {baza}=plikiOchrony(plik,gdzie)
  if(!existsSync(baza))return true
  const z=zapasOchrony(plik,{gdzie,gosc:true})
  try{return z.wymaz(konto,{slad:false})}finally{z.zamknij()}
}
// Baza klubu wróciła z kopii, a świadek zna stan bieżący. Wpisujemy go do bazy: starsze wydanie, które za chwilę może na niej stanąć, świadka nie zna i bez tego
// podałoby plan osobie z trwającym alarmem.
export function ochronaDoBazy(plik,gdzie){
  const {baza}=plikiOchrony(plik,gdzie)
  if(!existsSync(baza)||!existsSync(plik))return 0
  const db=new DatabaseSync(plik,{timeout:5000})
  try{
    const jest=(gdzie,t)=>!!db.prepare('SELECT 1 FROM '+gdzie+".sqlite_master WHERE type='table' AND name=?").get(t)
    db.prepare('ATTACH ? AS o').run(baza)
    if(!jest('o','ochrona')||!jest('main','czeslaw_alarmy')||!jest('main','czeslaw_ostroznosc'))return 0
    db.exec(`BEGIN IMMEDIATE;
      DELETE FROM czeslaw_alarmy WHERE od<=(SELECT kiedy FROM o.zamkniecia z WHERE z.konto=czeslaw_alarmy.konto) AND NOT EXISTS(SELECT 1 FROM o.ochrona x WHERE x.konto=czeslaw_alarmy.konto AND x.rodzaj=czeslaw_alarmy.rodzaj);
      INSERT INTO czeslaw_alarmy SELECT konto,rodzaj,od FROM o.ochrona WHERE true ON CONFLICT(konto,rodzaj) DO UPDATE SET od=max(od,excluded.od);
      DELETE FROM czeslaw_ostroznosc`)
    // Skrót czyta wydanie 1.4.4: jedna, najcięższa sprawa osoby.
    const w=db.prepare('INSERT INTO czeslaw_ostroznosc VALUES(?,?,?,?) ON CONFLICT(konto) DO UPDATE SET poziom=excluded.poziom,waga=excluded.waga,od=excluded.od'),l=db.prepare('SELECT konto,rodzaj,od FROM czeslaw_alarmy').all().filter(x=>WAGA.includes(x.rodzaj)).sort((a,b)=>WAGA.indexOf(a.rodzaj)-WAGA.indexOf(b.rodzaj))
    for(const x of l)w.run(x.konto,x.rodzaj,WAGA.indexOf(x.rodzaj),x.od)
    db.exec('COMMIT')
    return l.length
  }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}finally{db.close()}
}
// Baza wróciła z kopii. Późniejszych alarmów w niej nie ma, więc każda osoba potwierdza raz, że nic się nie działo. Ochrona z poprzednich baz, gdy jeszcze są,
// przechodzi w całości i wtedy nie ma o co pytać.
export function ochronaPoKopii(plik,{od,poprzednia=null,zegar=Date.now}){
  const nowe=plikiOchrony(plik),stare=poprzednia&&plikiOchrony(poprzednia)
  // Tu już leży ochrona pracującego serwera. Żadna kopia jej nie cofa.
  if(existsSync(nowe.baza))return 'zostaje'
  rmSync(nowe.slad,{force:true})
  if(stare&&existsSync(stare.baza))try{
    const db=new DatabaseSync(stare.baza)
    try{db.prepare('VACUUM INTO ?').run(nowe.baza)}finally{db.close()}
    const z=slad(stare.slad),w=existsSync(stare.slad)?z.wczytaj():{wpisy:[],uszkodzone:false}
    z.zamknij()
    if(w&&!w.uszkodzone){
      const n=slad(nowe.slad)
      const komplet=n.przygotuj()&&w.wpisy.every(([k,m])=>n.dopisz(k,m))
      n.zamknij()
      if(komplet)return 'przeniesiona'
    }
  }catch{}
  rmSync(nowe.baza,{force:true})
  const z=zapasOchrony(plik,{zegar})
  try{if(!z.oznaczNiepewne(od))throw Error('Nie da się zapisać niepewności po odtworzeniu')}finally{z.zamknij()}
  return 'niepewna'
}
