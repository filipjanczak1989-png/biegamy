// Trwająca ostrożność po objawie: co jest otwarte, od kiedy i co to zamyka (RC XVII). Ten plik nie czyta zdań, nie zna modelu językowego ani pamięci rozmów
// i niczego z nich nie importuje. Dostaje gotowy poziom, a zamyka tylko świadome potwierdzenie konkretnego alarmu przez osobę, której dotyczy.
//
// Każdy rodzaj sprawy ma własny wiersz: konto, rodzaj i godzina, bez słów. Dzięki temu kolejność zgłoszeń nie ma znaczenia, a zgoda lekarza po bólu w klatce
// nie zamyka przy okazji kryzysu. Poziomy wstrzymują trening. Znaki to połówki nagłego stanu („krwawię”, „jestem w ciąży”), które razem znaczą więcej niż osobno.
const DOBA=86400000
export const PAMIEC_DNI=30
// blokada: bez planu, tempa i nowych treningów. ostroznie: plan pada, ale najpierw stoi zdanie, które nie pozwala wziąć go za zachętę.
export const POZIOMY=Object.freeze({'112':'blokada',kryzys:'blokada',przerwij:'blokada',odzywianie:'blokada',choroba:'blokada',ciaza:'ostroznie',dolegliwosc:'ostroznie'})
export const WAGA=Object.freeze(['dolegliwosc','ciaza','choroba','odzywianie','przerwij','kryzys','112'])
export const SWIEZY=6*3600000
// Przez tyle czasu po zgłoszeniu każda odpowiedź zaczyna się od pomocy.
const SWIEZE={'112':SWIEZY,kryzys:DOBA}
const ZNAKI=Object.freeze({ciaza:PAMIEC_DNI*DOBA,krwawi:DOBA,brzuch:DOBA,uraz:3*DOBA,pourazie:DOBA,kark:2*DOBA,goraczka:2*DOBA}),PRZEJSCIOWE=Object.keys(ZNAKI).filter(z=>z!=='ciaza').map(z=>'znak-'+z)
const CIALO=['112','przerwij','choroba','dolegliwosc',...PRZEJSCIOWE]
// Powód potwierdzenia i to, co zamyka. „pomylka” dotyczy tylko jednej sprawy, o którą Wiesław pyta. Znak ciąży zostaje po zgodzie lekarza, bo ciąża trwa dalej.
const ZAMYKA=Object.freeze({
  '112':{lekarz:CIALO,pomylka:['112',...PRZEJSCIOWE]},przerwij:{lekarz:CIALO,pomylka:['przerwij',...PRZEJSCIOWE]},
  choroba:{lekarz:CIALO,zdrowie:['choroba','znak-goraczka'],pomylka:['choroba','znak-goraczka']},dolegliwosc:{lekarz:CIALO,pomylka:['dolegliwosc']},
  odzywianie:{lekarz:['odzywianie'],pomylka:['odzywianie']},ciaza:{lekarz:['ciaza'],pomylka:['ciaza','znak-ciaza']},
  kryzys:{powrot:['kryzys'],pomylka:['kryzys']}
})
export const powodyDla=poziom=>Object.keys(ZAMYKA[poziom]??{})
const dlugo=r=>r.startsWith('znak-')?ZNAKI[r.slice(5)]:PAMIEC_DNI*DOBA

// db: na dysku serwera, bez słów o objawie. Alarm przeżywa restart i zamkniętą kartę, a drugi proces i drugie urządzenie widzą go od razu.
// Bez db (próby jednostkowe) wszystko zostaje w pamięci. Gdy zapis się nie uda, alarm obowiązuje z pamięci i zapisuje się przy pierwszej okazji.
// poBlokadzie(osoba): sygnał dla reszty One, że trening właśnie wstrzymano. Bez poziomu i bez słów.
export function straz({zegar=Date.now,ile=5000,db=null,poBlokadzie=()=>{}}={}){
  // zamkniete: kiedy osoba ostatnio wyczyściła rozmowę albo zamknęła sprawę. Służy otwartym kartom: stara karta nie przywraca zapisu usuniętego na innym
  // urządzeniu, także po restarcie serwera (Astra I, LATE-RESTART). To sama godzina. Powstaje przy każdym czyszczeniu rozmowy, więc nie mówi, że był alarm.
  const pamiec=new Map(),zamkniete=new Map()
  const zamknieto=osoba=>{zamkniete.delete(osoba);zamkniete.set(osoba,zegar());while(zamkniete.size>ile)zamkniete.delete(zamkniete.keys().next().value)}
  // czeslaw_ostroznosc to tabela z 1.4.4. Trzyma najcięższą otwartą sprawę, żeby powrót do tamtego wydania nie zgubił alarmu.
  db?.exec(`CREATE TABLE IF NOT EXISTS czeslaw_ostroznosc(konto TEXT PRIMARY KEY,poziom TEXT NOT NULL,waga INTEGER NOT NULL,od INTEGER NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS czeslaw_alarmy(konto TEXT NOT NULL,rodzaj TEXT NOT NULL,od INTEGER NOT NULL,PRIMARY KEY(konto,rodzaj)) STRICT;
    CREATE TABLE IF NOT EXISTS czeslaw_wyczyszczono(konto TEXT PRIMARY KEY,kiedy INTEGER NOT NULL) STRICT;
    INSERT OR IGNORE INTO czeslaw_alarmy SELECT konto,poziom,od FROM czeslaw_ostroznosc`)
  const sql=db&&{czytaj:db.prepare('SELECT rodzaj,od FROM czeslaw_alarmy WHERE konto=?'),zapisz:db.prepare('INSERT INTO czeslaw_alarmy VALUES(?,?,?) ON CONFLICT(konto,rodzaj) DO UPDATE SET od=excluded.od'),
    usun:db.prepare('DELETE FROM czeslaw_alarmy WHERE konto=? AND rodzaj=?'),wszystko:db.prepare('DELETE FROM czeslaw_alarmy WHERE konto=?'),osoby:db.prepare('SELECT DISTINCT konto FROM czeslaw_alarmy'),
    czyste:db.prepare('INSERT INTO czeslaw_wyczyszczono VALUES(?,?) ON CONFLICT(konto) DO UPDATE SET kiedy=excluded.kiedy'),kiedy:db.prepare('SELECT kiedy FROM czeslaw_wyczyszczono WHERE konto=?'),
    bezSladu:db.prepare('DELETE FROM czeslaw_wyczyszczono WHERE konto=?'),dawno:db.prepare('DELETE FROM czeslaw_wyczyszczono WHERE kiedy<=?'),usunSkrot:db.prepare('DELETE FROM czeslaw_ostroznosc WHERE konto=?'),skrot:db.prepare('INSERT INTO czeslaw_ostroznosc VALUES(?,?,?,?)')}
  // Bez odczytu nie wiadomo, czy sprawy nie zamknięto, więc karta wtedy niczego nie przywraca. Sam nieczytelny dysk i tak wstrzymuje trening.
  const ostatnio=osoba=>{const p=zamkniete.get(osoba)??-1;if(!sql)return p;try{return Math.max(p,sql.kiedy.get(osoba)?.kiedy??-1)}catch{return Infinity}}
  const najciezszy=m=>WAGA.findLast(p=>m.has(p))??null
  const zDysku=osoba=>new Map(sql.czytaj.all(osoba).map(w=>[w.rodzaj,w.od]))
  // Zmiana i skrót razem albo wcale. Pierwsze polecenie jest zapisem, więc dwa procesy ustawiają się w kolejce.
  function razem(osoba,zmien){
    db.exec('SAVEPOINT ostroznosc')
    try{
      const ile=zmien()
      sql.usunSkrot.run(osoba)
      const m=zDysku(osoba),p=najciezszy(m)
      if(p)sql.skrot.run(osoba,p,WAGA.indexOf(p),m.get(p))
      db.exec('RELEASE ostroznosc')
      return ile
    }catch(e){
      try{db.exec('ROLLBACK TO ostroznosc; RELEASE ostroznosc')}catch{}
      throw e
    }
  }
  const naDysk=osoba=>{
    const m=pamiec.get(osoba)
    if(!sql||!m)return true
    try{razem(osoba,()=>{for(const [r,od] of m)sql.zapisz.run(osoba,r,od)});pamiec.delete(osoba);return true}catch{return false}
  }
  // null: nie udało się odczytać dysku, a w pamięci nic nie ma. Brak odczytu to nie dowód, że wszystko w porządku.
  function otwarte(osoba){
    naDysk(osoba)
    const m=new Map()
    if(sql)try{for(const [r,od] of zDysku(osoba))m.set(r,od)}catch{if(!pamiec.has(osoba))return null}
    for(const [r,od] of pamiec.get(osoba)??[])m.set(r,od)
    // Zegar cofnięty przed chwilę alarmu niczego nie zamyka.
    for(const [r,od] of m)if(!(dlugo(r)>zegar()-od))m.delete(r)
    return m
  }
  function dodaj(osoba,rodzaje,od=zegar()){
    if(!rodzaje.length)return
    const m=new Map(pamiec.get(osoba))
    for(const r of rodzaje)m.set(r,od)
    pamiec.delete(osoba)
    pamiec.set(osoba,m)
    naDysk(osoba)
    if(rodzaje.some(r=>POZIOMY[r]==='blokada'))poBlokadzie(osoba)
    while(pamiec.size>ile)pamiec.delete(pamiec.keys().next().value)
  }
  const stan=osoba=>{
    const m=otwarte(osoba)
    if(!m)return {poziom:'nieznany',tryb:'blokada',swiezy:false,nr:null}
    const poziom=najciezszy(m)
    return poziom&&{poziom,tryb:POZIOMY[poziom],swiezy:zegar()-m.get(poziom)<(SWIEZE[poziom]??0),nr:poziom+'-'+m.get(poziom)}
  }
  return Object.freeze({
    stan,
    // Każda sprawa osobno. Lżejszy sygnał nie zasłania cięższego, a cięższy nie kasuje lżejszego.
    zapisz:(osoba,poziom)=>dodaj(osoba,[poziom]),
    zapamietaj:(osoba,z)=>dodaj(osoba,Object.keys(ZNAKI).filter(k=>z[k]).map(k=>'znak-'+k)),
    znaki(osoba){
      const m=otwarte(osoba)??new Map(),w=Object.fromEntries(Object.keys(ZNAKI).map(k=>[k,m.has('znak-'+k)]))
      return {...w,ciaza:w.ciaza||m.has('ciaza')}
    },
    // Otwarta karta oddaje alarm, którego serwer już nie ma: po starszej kopii bazy albo po nieudanym zapisie. Sprawy zamkniętej lub usuniętej
    // na innym urządzeniu nie przywraca. Zostaje pierwotna godzina, więc karta niczego też nie przedłuża.
    przywroc(osoba,poziom,od=0){
      if(stan(osoba)||od<=ostatnio(osoba))return false
      dodaj(osoba,[poziom],od>0&&od<=zegar()?od:zegar())
      return true
    },
    // Czy trwający alarm jest na dysku. Bez bazy nie ma czego obiecywać, więc nie ma też o czym mówić.
    utrwalona:osoba=>!sql||!pamiec.has(osoba),
    // Potwierdzenie dotyczy alarmu o tym numerze. Jeśli w międzyczasie doszło coś nowego, na innym urządzeniu albo w innej karcie, niczego nie zamyka.
    // Nieudany zapis nie zdejmuje alarmu: inaczej wróciłby po restarcie, a człowiek myślałby, że sprawa jest załatwiona.
    wyjasnij(osoba,{nr,powod}){
      const s=stan(osoba),rodzaje=s&&ZAMYKA[s.poziom]?.[powod]
      if(!s||s.nr===null||s.nr!==nr)return 'nieaktualne'
      if(!rodzaje)return 'zly-powod'
      if(sql)try{razem(osoba,()=>{for(const r of rodzaje)sql.usun.run(osoba,r);sql.czyste.run(osoba,zegar())})}catch{return 'nieudane'}
      const m=pamiec.get(osoba)
      for(const r of rodzaje)m?.delete(r)
      if(!m?.size)pamiec.delete(osoba)
      zamknieto(osoba)
      return 'zamkniete'
    },
    // Prawo do usunięcia danych: znika wszystko, co ta warstwa wie o osobie.
    // Usunięte konto nie zostawia nawet godziny.
    wymaz(osoba,{slad=true}={}){
      if(sql)try{razem(osoba,()=>{sql.wszystko.run(osoba);if(slad)sql.czyste.run(osoba,zegar());else sql.bezSladu.run(osoba)})}catch{return false}
      pamiec.delete(osoba)
      zamknieto(osoba)
      return true
    },
    sprzataj(){
      if(!sql)return 0
      let n=0
      sql.dawno.run(zegar()-PAMIEC_DNI*DOBA)
      for(const {konto} of sql.osoby.all()){
        const stare=[...zDysku(konto)].filter(([r,od])=>!(dlugo(r)>zegar()-od))
        if(stare.length)n+=razem(konto,()=>stare.reduce((s,[r])=>s+Number(sql.usun.run(konto,r).changes),0))
      }
      return n
    },
    kopia:osoba=>sql?sql.czytaj.all(osoba).map(w=>({rodzaj:w.rodzaj,od:w.od})):[]
  })
}
