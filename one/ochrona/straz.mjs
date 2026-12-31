// Trwająca ostrożność po objawie: co jest otwarte, od kiedy i co to zamyka (RC XVII). Ten plik nie czyta zdań, nie zna modelu językowego ani pamięci rozmów
// i niczego z nich nie importuje. Dostaje gotowy poziom, a zamyka tylko świadome potwierdzenie konkretnego alarmu przez osobę, której dotyczy.
//
// Każdy rodzaj sprawy ma własny wiersz: konto, rodzaj i godzina, bez słów. Dzięki temu kolejność zgłoszeń nie ma znaczenia, a zgoda lekarza po bólu w klatce
// nie zamyka przy okazji kryzysu. Poziomy wstrzymują trening. Znaki to połówki nagłego stanu („krwawię”, „jestem w ciąży”), które razem znaczą więcej niż osobno.
const DOBA=86400000,CZEKANIE=150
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
// Bez db (próby jednostkowe) wszystko zostaje w pamięci.
// zapas: drugi plik z tym samym stanem i trzeci na zgłoszenia, których nie przyjął żaden (ochrona/zapas.mjs, J17-02). Alarm obowiązuje, gdy zna go choć jedno miejsce.
// Rozstrzyga chwila: sprawy, której w jednym miejscu brakuje, nie ma tylko wtedy, gdy zamknięto ją tam później, niż powstała. Dlatego każdy udany zapis
// niesie cały stan osoby, a nie samą zmianę.
// Gdy zapis się nie uda nigdzie, alarm obowiązuje z pamięci, a próby trwają co dwie sekundy, aż się uda.
// planNiepewny(osoba): plan w bazie może być starszy od tego, który osoba ostatnio widziała.
// poBlokadzie(osoba): sygnał dla reszty One, że trening właśnie wstrzymano. Bez poziomu i bez słów.
// poTerminie: co po 30 dniach, gdy informacja o sprawie znika (RC XXXVIII-01). „wraca”: plan wraca sam, tak było zawsze. „potwierdz”: rodzaj i godzina znikają
// tak samo, a trening stoi do jednego świadomego potwierdzenia. Wybór należy do Dyrektora, lekarza i prawnika (SPIS-1.4.7), kod niczego nie rozstrzyga.
export const PO_TERMINIE=Object.freeze(['wraca','potwierdz'])
export function straz({zegar=Date.now,ile=5000,db=null,zapas=null,poTerminie='wraca',poBlokadzie=()=>{},planNiepewny=()=>false}={}){
  // zamkniete: kiedy osoba ostatnio wyczyściła rozmowę albo zamknęła sprawę. Służy otwartym kartom: stara karta nie przywraca zapisu usuniętego na innym
  // urządzeniu, także po restarcie serwera (Astra I, LATE-RESTART). To sama godzina. Powstaje przy każdym czyszczeniu rozmowy, więc nie mówi, że był alarm.
  const pamiec=new Map(),zamkniete=new Map(),potwierdzany=poTerminie==='potwierdz'&&!!zapas
  const zamknieto=osoba=>{zamkniete.delete(osoba);zamkniete.set(osoba,zegar());while(zamkniete.size>ile)zamkniete.delete(zamkniete.keys().next().value)}
  // czeslaw_ostroznosc to tabela z 1.4.4. Trzyma najcięższą otwartą sprawę, żeby powrót do tamtego wydania nie zgubił alarmu.
  db?.exec(`CREATE TABLE IF NOT EXISTS czeslaw_ostroznosc(konto TEXT PRIMARY KEY,poziom TEXT NOT NULL,waga INTEGER NOT NULL,od INTEGER NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS czeslaw_alarmy(konto TEXT NOT NULL,rodzaj TEXT NOT NULL,od INTEGER NOT NULL,PRIMARY KEY(konto,rodzaj)) STRICT;
    CREATE TABLE IF NOT EXISTS czeslaw_wyczyszczono(konto TEXT PRIMARY KEY,kiedy INTEGER NOT NULL) STRICT`)
  // Wydanie sprzed osobnych spraw znało tylko najcięższą. To zapis, więc zajęta baza nie może zatrzymać startu.
  try{db?.exec('INSERT OR IGNORE INTO czeslaw_alarmy SELECT konto,poziom,od FROM czeslaw_ostroznosc')}catch{}
  const sql=db&&{czytaj:db.prepare('SELECT rodzaj,od FROM czeslaw_alarmy WHERE konto=?'),zapisz:db.prepare('INSERT INTO czeslaw_alarmy VALUES(?,?,?) ON CONFLICT(konto,rodzaj) DO UPDATE SET od=excluded.od'),
    usun:db.prepare('DELETE FROM czeslaw_alarmy WHERE konto=? AND rodzaj=?'),wszystko:db.prepare('DELETE FROM czeslaw_alarmy WHERE konto=?'),osoby:db.prepare('SELECT DISTINCT konto FROM czeslaw_alarmy'),
    czyste:db.prepare('INSERT INTO czeslaw_wyczyszczono VALUES(?,?) ON CONFLICT(konto) DO UPDATE SET kiedy=excluded.kiedy'),kiedy:db.prepare('SELECT kiedy FROM czeslaw_wyczyszczono WHERE konto=?'),
    bezSladu:db.prepare('DELETE FROM czeslaw_wyczyszczono WHERE konto=?'),dawno:db.prepare('DELETE FROM czeslaw_wyczyszczono WHERE kiedy<=?'),usunSkrot:db.prepare('DELETE FROM czeslaw_ostroznosc WHERE konto=?'),skrot:db.prepare('INSERT INTO czeslaw_ostroznosc VALUES(?,?,?,?)')}
  // Bez odczytu nie wiadomo, czy sprawy nie zamknięto, więc karta wtedy niczego nie przywraca. Sam nieczytelny dysk i tak wstrzymuje trening.
  const ostatnio=osoba=>{
    let p=zamkniete.get(osoba)??-1
    if(zapas){const z=zapas.czytaj(osoba);if(!z)return Infinity;p=Math.max(p,z.kiedy)}
    if(sql)try{p=Math.max(p,sql.kiedy.get(osoba)?.kiedy??-1)}catch{return Infinity}
    return p
  }
  const najciezszy=m=>WAGA.findLast(p=>m.has(p))??null
  const zDysku=osoba=>new Map(sql.czytaj.all(osoba).map(w=>[w.rodzaj,w.od]))
  // Zmiana i skrót razem albo wcale. Pierwsze polecenie jest zapisem, więc dwa procesy ustawiają się w kolejce.
  // Zajęta baza nie może zatrzymać całego serwera na pięć sekund przy każdym poleceniu: ktoś czeka na numer 112.
  function razem(osoba,zmien){
    const czekanie=Object.values(db.prepare('PRAGMA busy_timeout').get())[0]
    db.exec('PRAGMA busy_timeout='+Math.min(czekanie,CZEKANIE))
    try{return wBazie(osoba,zmien)}finally{db.exec('PRAGMA busy_timeout='+czekanie)}
  }
  function wBazie(osoba,zmien){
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
  // gdzie: które miejsca na dysku znają cały stan z pamięci. Jedno wystarcza, żeby alarm przeżył restart, ale dążymy do obu.
  const gdzie=new Map(),proby=new Map()
  let ponawianie=null
  const ponawiaj=()=>{
    if(ponawianie||!sql)return
    ponawianie=setInterval(()=>{for(const o of [...pamiec.keys()])naDysk(o);if(!pamiec.size){clearInterval(ponawianie);ponawianie=null}},2000)
    ponawianie.unref?.()
  }
  // Stan z wszystkich miejsc naraz. null: czegoś nie da się odczytać, a w pamięci nic nie ma. Brak odczytu to nie dowód, że wszystko w porządku.
  function zlacz(osoba){
    const p=pamiec.get(osoba),m=new Map()
    if(sql){
      let a=null,b=zapas?zapas.czytaj(osoba):null
      try{a={otwarte:zDysku(osoba),kiedy:sql.kiedy.get(osoba)?.kiedy??-1}}catch{}
      if((!a||zapas&&!b)&&![...p?.keys()??[]].some(r=>POZIOMY[r]==='blokada'))return null
      if(a)for(const [r,od] of a.otwarte)if(!b||b.otwarte.has(r)||od>b.kiedy)m.set(r,Math.max(od,b?.otwarte.get(r)??od))
      if(b)for(const [r,od] of b.otwarte)if(!a||a.otwarte.has(r)||od>a.kiedy)m.set(r,Math.max(od,m.get(r)??od))
    }
    for(const [r,od] of p??[])m.set(r,Math.max(od,m.get(r)??od))
    return m
  }
  const naDysk=(osoba,teraz=false)=>{
    if(!sql||!pamiec.has(osoba))return true
    // Po próbie, która czekała na zajęty plik, następna za chwilę, a nie przy każdym z kilku pytań o stan w tym samym poleceniu.
    if(!teraz&&performance.now()<(proby.get(osoba)??-Infinity))return false
    const od=performance.now(),m=zlacz(osoba)??pamiec.get(osoba),w={klub:false,zapas:false,slad:false}
    try{razem(osoba,()=>{for(const [r,od] of m)sql.zapisz.run(osoba,r,od)});w.klub=true}catch{}
    if(zapas)w.zapas=zapas.zapisz(osoba,m)
    if(zapas&&!w.klub&&!w.zapas)w.slad=zapas.odloz(osoba,m)
    if(w.klub&&(w.zapas||!zapas)){pamiec.delete(osoba);gdzie.delete(osoba);proby.delete(osoba);zapas?.odebrano(osoba);return true}
    gdzie.set(osoba,w)
    const czekal=performance.now()-od>40
    proby.set(osoba,performance.now()+(czekal?1000:0))
    ponawiaj()
    return false
  }
  // Zamknięcie, którego zapas jeszcze nie zna. Baza klubu już je ma, więc niczego to nie zmienia, dopóki ktoś jej nie cofnie.
  const doZamkniecia=new Map()
  let domykanie=null
  function dokoncz(){
    if(domykanie)return
    domykanie=setInterval(()=>{for(const [o,kiedy] of doZamkniecia){const m=zlacz(o);if(m&&zapas.zapisz(o,m,kiedy)&&zapas.odebrano(o))doZamkniecia.delete(o)};if(!doZamkniecia.size){clearInterval(domykanie);domykanie=null}},2000)
    domykanie.unref?.()
  }
  function otwarte(osoba){
    naDysk(osoba)
    const m=zlacz(osoba)
    if(!m)return null
    // Zegar cofnięty przed chwilę alarmu niczego nie zamyka.
    for(const [r,od] of m)if(!(dlugo(r)>zegar()-od)){m.delete(r);if(potwierdzany&&POZIOMY[r]==='blokada')zapas.zapamietajPowrot(osoba)}
    return m
  }
  function dodaj(osoba,rodzaje,od=zegar()){
    if(!rodzaje.length)return
    const m=new Map(pamiec.get(osoba))
    for(const r of rodzaje)m.set(r,od)
    pamiec.delete(osoba)
    pamiec.set(osoba,m)
    naDysk(osoba,true)
    if(rodzaje.some(r=>POZIOMY[r]==='blokada'))poBlokadzie(osoba)
    while(pamiec.size>ile)pamiec.delete(pamiec.keys().next().value)
  }
  const stan=osoba=>{
    const m=otwarte(osoba)
    if(!m)return {poziom:'nieznany',tryb:'blokada',swiezy:false,nr:null}
    const poziom=najciezszy(m)
    // Serwer zginął nagle albo wrócił z kopii: nie wiadomo, czy nie przepadło zgłoszenie. Trening stoi do jednego potwierdzenia, chyba że i tak stoi z pewnego powodu.
    if(zapas&&POZIOMY[poziom]!=='blokada'){const od=zapas.niepewny(osoba);if(od!==null)return {poziom:'niepewny',tryb:'blokada',swiezy:false,nr:'niepewny-'+Math.max(0,od),od}}
    if(potwierdzany&&POZIOMY[poziom]!=='blokada'&&zapas.czekaNaPowrot(osoba))return {poziom:'powrot',tryb:'blokada',swiezy:false,nr:'powrot-0'}
    // Po odtworzeniu danych nie wiadomo, czy plan w bazie jest ostatni (XXXVII-01). Tego nie rozstrzygnie osoba, tylko nowy zapis planu.
    if(POZIOMY[poziom]!=='blokada'&&planNiepewny(osoba))return {poziom:'plan',tryb:'blokada',swiezy:false,nr:null}
    return poziom&&{poziom,tryb:POZIOMY[poziom],swiezy:zegar()-m.get(poziom)<(SWIEZE[poziom]??0),nr:poziom+'-'+m.get(poziom)}
  }
  // Zgłoszenia, które przed restartem przyjął tylko trzeci plik. Sprawy zamkniętej potem nie przywracają.
  for(const [osoba,m] of zapas?.pozostawione??[]){
    const od=ostatnio(osoba),zostaje=new Map([...m].filter(([r,o])=>Object.hasOwn(POZIOMY,r)||r.startsWith('znak-')?od===Infinity||o>od:false))
    if(zostaje.size){pamiec.set(osoba,zostaje);naDysk(osoba,true)}else zapas.odebrano(osoba)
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
    utrwalona:osoba=>!sql||!pamiec.has(osoba)||Object.values(gdzie.get(osoba)??{}).some(Boolean),
    // Czy przyjęła go baza klubu. Gdy nie, dalsze odczyty i zapisy tej rozmowy też czekałyby na zajęty plik.
    wKlubie:osoba=>!sql||!pamiec.has(osoba)||gdzie.get(osoba)?.klub===true,
    rozmawia:osoba=>zapas?.rozmawia(osoba),
    // Przerwa w pracy serwera, o której osoba powinna usłyszeć przed planem, choć wtedy nie rozmawiała z Wiesławem.
    przerwa:osoba=>zapas?.przerwa(osoba)??null,
    // Potwierdzenie dotyczy alarmu o tym numerze. Jeśli w międzyczasie doszło coś nowego, na innym urządzeniu albo w innej karcie, niczego nie zamyka.
    // Nieudany zapis nie zdejmuje alarmu: inaczej wróciłby po restarcie, a człowiek myślałby, że sprawa jest załatwiona.
    wyjasnij(osoba,{nr,powod}){
      const s=stan(osoba)
      if(!s||s.nr===null||s.nr!==nr)return 'nieaktualne'
      if(s.poziom==='niepewny')return powod!=='nic'?'zly-powod':zapas.potwierdz(osoba)?'zamkniete':'nieudane'
      if(s.poziom==='powrot')return powod!=='wracam'?'zly-powod':zapas.wrocil(osoba)?'zamkniete':'nieudane'
      const rodzaje=ZAMYKA[s.poziom]?.[powod]
      if(!rodzaje)return 'zly-powod'
      if(!sql){
        const m=pamiec.get(osoba)
        for(const r of rodzaje)m?.delete(r)
        if(!m?.size)pamiec.delete(osoba)
        zamknieto(osoba)
        return 'zamkniete'
      }
      // Rozstrzyga baza klubu. Zapas dostaje to samo zaraz potem, a gdyby odmówił, godzina zamknięcia w bazie i tak jest późniejsza niż sprawa.
      const reszta=otwarte(osoba),teraz=Math.max(zegar(),...rodzaje.map(r=>reszta?.get(r)??0))
      if(!reszta)return 'nieudane'
      for(const r of rodzaje)reszta.delete(r)
      try{razem(osoba,()=>{for(const r of rodzaje)sql.usun.run(osoba,r);for(const [r,od] of reszta)sql.zapisz.run(osoba,r,od);sql.czyste.run(osoba,teraz)})}catch{return 'nieudane'}
      pamiec.delete(osoba)
      gdzie.delete(osoba)
      zamknieto(osoba)
      if(zapas&&!(zapas.zapisz(osoba,reszta,teraz)&&zapas.odebrano(osoba))){if(reszta.size)pamiec.set(osoba,reszta);doZamkniecia.set(osoba,teraz);dokoncz()}
      return 'zamkniete'
    },
    // Prawo do usunięcia danych: znika wszystko, co ta warstwa wie o osobie.
    // Usunięte konto nie zostawia nawet godziny.
    wymaz(osoba,{slad=true}={}){
      if(zapas&&!zapas.wymaz(osoba,{slad}))return false
      if(sql)try{razem(osoba,()=>{sql.wszystko.run(osoba);if(slad)sql.czyste.run(osoba,zegar());else sql.bezSladu.run(osoba)})}catch{return false}
      pamiec.delete(osoba)
      gdzie.delete(osoba)
      doZamkniecia.delete(osoba)
      zamknieto(osoba)
      return true
    },
    sprzataj(){
      if(!sql)return 0
      let n=0
      if(zapas){
        zapas.sprzataj(PAMIEC_DNI)
        if(potwierdzany)for(const konto of new Set([...zapas.osoby(),...sql.osoby.all().map(w=>w.konto)]))otwarte(konto)
        for(const konto of zapas.osoby()){const m=zapas.czytaj(konto)?.otwarte;if(m&&[...m].some(([r,od])=>!(dlugo(r)>zegar()-od)))zapas.zapisz(konto,new Map([...m].filter(([r,od])=>dlugo(r)>zegar()-od)))}
      }
      sql.dawno.run(zegar()-PAMIEC_DNI*DOBA)
      for(const {konto} of sql.osoby.all()){
        const stare=[...zDysku(konto)].filter(([r,od])=>!(dlugo(r)>zegar()-od))
        if(stare.length)n+=razem(konto,()=>stare.reduce((s,[r])=>s+Number(sql.usun.run(konto,r).changes),0))
      }
      return n
    },
    kopia:osoba=>sql?sql.czytaj.all(osoba).map(w=>({rodzaj:w.rodzaj,od:w.od})):[],
    // Ostatnia szansa przed zamknięciem serwera.
    zamknij(){for(const o of [...pamiec.keys()])naDysk(o,true);clearInterval(ponawianie);clearInterval(domykanie)}
  })
}
