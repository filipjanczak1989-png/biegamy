import generator from '../js/generator-planu.js'
import {studioOs} from './studio/index.mjs'
import {odcinek} from './odcinek.mjs'
import {bramka} from './bramka-fit.mjs'
import {terminy} from './terminy.mjs'
import {dziennikAktywnosci} from './dziennik-aktywnosci.mjs'
import {planZawodnika} from './plan-zawodnika.mjs'
import {rozmowaTreningu} from './rozmowa-treningu.mjs'
import {faktyOdznak} from './heritage/fakty-odznak.mjs'
import {jazdyZZegarka} from './heritage/jazdy.mjs'
import {samodzielny} from './samodzielny.mjs'
import {zawody} from './zawody.mjs'
import {konsultacje} from './konsultacje.mjs'
import {jadlospis} from './jadlospis.mjs'
import {warsztat} from './warsztat.mjs'
import {zespol} from './zespol-trenera.mjs'
import {teczka} from './teczka.mjs'
import {operacjePlanu,kalendarzOkresu} from './operacje-planu.mjs'
import {dziennikBolu} from './bol.mjs'
import {createRequire} from 'node:module'
import {ochrona} from './ochrona/polecenia.mjs'
import {retencja} from './ochrona/retencja.mjs'
import {straz as strazZdrowia,PAMIEC_DNI,PO_TERMINIE} from './ochrona/straz.mjs'
import {zapasOchrony} from './ochrona/zapas.mjs'
import {swiadekPlanow} from './swiadek-planow.mjs'
import {swiadekWpisow} from './swiadek-wpisow.mjs'
import {porownywarka} from './porownywarka.mjs'
import {profilSportowy} from './profil-sportowy.mjs'
import {analiza} from './analiza.mjs'
import {rozmowy} from './rozmowy.mjs'
import {ustawieniaPowiadomien,STALE} from './ustawienia-powiadomien.mjs'
import {push} from './push.mjs'
import {dziennikJedzenia} from './dziennik-jedzenia.mjs'
import {kuchnia,dniPosilkow,bilansPosilkow,dataPosilkow,posilki,sprawdzPosilek,przelicz} from './posilki.mjs'
import {dziennikMedali} from './los-medalu.mjs'
import {rozlicz} from './akcje.mjs'
import {historiaSerii} from './historia-serii.mjs'
import {celeBezDystansu,dawne} from './convergence/dawne.mjs'
import {DatabaseSync} from 'node:sqlite'
const wymagany=createRequire(import.meta.url)
import '../js/jedzenie-paliwo.mjs'
import '../js/odznaki-akcji.mjs'
import '../js/miasto.mjs'
import '../js/cegielki-logika.mjs'
const wymagaj=(ok,kod=400)=>{
  if(!ok)throw Object.assign(Error('Sprawdź dane dnia.'),{kod})
}

const zdania=['Czy możemy omówić ten tydzień?','Potrzebuję wyjaśnienia planu.','Zajrzyjmy razem do planu.','Dzięki za wiadomość.']
// zegarek: adapter zewnętrznego źródła treningów. Dostaje bazę i bramkę importów, a osłonę sesji dopiero od serwera.
// swiadek: {katalog,id} z genesis().swiadek, gdzie leży zapas ochrony po objawie.
// dopuszczona: decyzja gospodarza, czy organizacja może zatwierdzać FIT.
export function klub(plik=':memory:',{zegarek=null,biegZTelefonu=null,dopuszczona,telefon=null,swiadek=null,poTerminieOchrony='wraca',przedZgoda='widoczne',niepewnyPomiar='liczy'}={}){
  if(!PO_TERMINIE.includes(poTerminieOchrony))throw Object.assign(Error('poTerminieOchrony to wraca albo potwierdz'),{kod:503})
  // przedZgoda: trening sprzed obecnej zgody, zapisany po niej. „widoczne” albo „prywatne”. niepewnyPomiar: odznaki i akcja „liczy” albo „czeka” na wyjaśnienie. Obie nowe wartości czekają na decyzję Dyrektora.
  if(!['widoczne','prywatne'].includes(przedZgoda)||!['liczy','czeka'].includes(niepewnyPomiar))throw Object.assign(Error('przedZgoda to widoczne albo prywatne, a niepewnyPomiar to liczy albo czeka'),{kod:503})
  const db=new DatabaseSync(plik,{timeout:5000})
  let zapas=null,plany=null,wpisy=null
  try{
    const id=db.prepare('PRAGMA application_id').get().application_id
    const v=db.prepare('PRAGMA user_version').get().user_version
    if(!v&&!id&&!db.prepare('SELECT name FROM sqlite_master LIMIT 1').get()){
      db.exec(`BEGIN IMMEDIATE;
      CREATE TABLE zdarzenia(
        nr INTEGER PRIMARY KEY, org TEXT NOT NULL, konto TEXT NOT NULL,
        rodzaj TEXT NOT NULL, data TEXT NOT NULL, autor TEXT NOT NULL,
        klucz TEXT NOT NULL, wartosc INTEGER NOT NULL,
        UNIQUE(org,konto,autor,klucz)
      ) STRICT;
      CREATE INDEX zakres_dnia ON zdarzenia(org,konto,rodzaj,data,nr);
      PRAGMA application_id=0x424d4b31;
      PRAGMA user_version=1;
      COMMIT;`)
    }else wymagaj(id===0x424d4b31&&v===1,503)
    // Osobny dziennik gry. Tylko widok ma limit 30, klucze ponowień są trwałe.
    db.exec(`CREATE TABLE IF NOT EXISTS wyniki_world(
      wpis INTEGER PRIMARY KEY, org TEXT NOT NULL, konto TEXT NOT NULL,
      kanal TEXT NOT NULL, nr INTEGER NOT NULL CHECK(nr>0),
      zrodlo TEXT NOT NULL CHECK(zrodlo IN ('gra','symulacja')),
      metry INTEGER NOT NULL CHECK(metry BETWEEN 1 AND 800),
      punkty INTEGER NOT NULL CHECK(punkty BETWEEN 0 AND 100000),
      UNIQUE(org,konto,kanal,nr)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS gry_osoby ON wyniki_world(org,konto,wpis)`)
    const gry=db.prepare('SELECT zrodlo,metry,punkty FROM wyniki_world WHERE org=? AND konto=? ORDER BY wpis DESC LIMIT 30')
    const zapiszGre=db.prepare(`INSERT INTO wyniki_world(org,konto,kanal,nr,zrodlo,metry,punkty)
      SELECT ?,?,?,?,?,?,? WHERE ?=1 OR EXISTS(
        SELECT 1 FROM wyniki_world WHERE org=? AND konto=? AND kanal=? AND nr=?
      ) ON CONFLICT(org,konto,kanal,nr) DO NOTHING`)
    const takiSam=db.prepare(`SELECT 1 FROM wyniki_world WHERE org=? AND konto=? AND kanal=?
      AND nr=? AND zrodlo=? AND metry=? AND punkty=?`)
    const wyniki={
      ostatnie:(org,konto)=>gry.all(org,konto).reverse().map(w=>({...w})),
      zapisz(org,konto,{kanal,nr,zrodlo,metry,punkty}){
        const pola=[org,konto,kanal,nr,zrodlo,metry,punkty]
        const dodano=zapiszGre.run(...pola,nr,org,konto,kanal,nr-1)
        wymagaj(dodano.changes||takiSam.get(...pola),409)
      }
    }
    // Dotychczasowe wiadomości szablonowe nie mają treści prywatnej.
    db.exec('BEGIN IMMEDIATE')
    try{
      const pola=db.prepare('PRAGMA table_info(zdarzenia)').all().map(w=>w.name)
      if(!pola.includes('tresc'))db.exec('ALTER TABLE zdarzenia ADD COLUMN tresc TEXT')
      if(!pola.includes('watek'))db.exec('ALTER TABLE zdarzenia ADD COLUMN watek TEXT')
      // Chwila pierwszego zapisu posiłku, z zegara serwera. Wpisy sprzed tej kolumny jej nie mają i żadna późniejsza zmiana jej nie dopisuje.
      if(!pola.includes('zapisano'))db.exec('ALTER TABLE zdarzenia ADD COLUMN zapisano INTEGER')
      db.exec('COMMIT')
    }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
    const wiadomosc=db.prepare(`INSERT INTO zdarzenia(org,konto,rodzaj,data,autor,klucz,wartosc,tresc,watek)
      VALUES(?,?,'wiadomosc',?,?,?,-1,?,?) ON CONFLICT(org,konto,autor,klucz) DO NOTHING`)
    const wpis=db.prepare('INSERT INTO zdarzenia(org,konto,rodzaj,data,autor,klucz,wartosc,zapisano) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(org,konto,autor,klucz) DO NOTHING')
    const poprzedni=db.prepare('SELECT rodzaj,data,wartosc,tresc,watek FROM zdarzenia WHERE org=? AND konto=? AND autor=? AND klucz=?')
    const ostatnie=db.prepare(`SELECT nr,autor,klucz,data,wartosc,tresc,
      EXISTS (SELECT 1 FROM zdarzenia r WHERE r.org=z.org AND r.konto=z.konto
        AND r.autor=CASE WHEN z.autor=? THEN ? ELSE ? END AND r.klucz='czytam-'||z.nr AND r.rodzaj='przeczytano') AS odczyt
      FROM zdarzenia z WHERE org=? AND konto=? AND rodzaj='wiadomosc' AND autor IN (?,?)
      AND (watek IS NULL OR watek=?) AND nr<? ORDER BY nr DESC LIMIT 31`)
    // Liczniki patrzą na całą rozmowę, a nie na jej ostatnią stronę. Inaczej wiadomość trenera znikała z licznika po trzydziestu następnych, nadal nieprzeczytana.
    const ileNowych=db.prepare(`SELECT count(*) AS n FROM zdarzenia z WHERE org=? AND konto=? AND rodzaj='wiadomosc' AND autor=? AND (watek IS NULL OR watek=?) AND nr<?
      AND NOT EXISTS (SELECT 1 FROM zdarzenia r WHERE r.org=z.org AND r.konto=z.konto AND r.autor=? AND r.klucz='czytam-'||z.nr AND r.rodzaj='przeczytano')`)
    const ostatniaOd=db.prepare("SELECT data FROM zdarzenia WHERE org=? AND konto=? AND rodzaj='wiadomosc' AND autor=? AND (watek IS NULL OR watek=?) ORDER BY nr DESC LIMIT 1")
    const jedzenie=db.prepare("SELECT nr,wartosc,klucz,rodzaj,zapisano FROM zdarzenia WHERE org=? AND konto=? AND rodzaj IN ('posilek','porcja') AND data=? ORDER BY nr")
    const publikacje=db.prepare("SELECT nr,konto,wartosc,klucz FROM zdarzenia AS z WHERE org=? AND rodzaj='publikacja' AND data=? AND NOT EXISTS (SELECT 1 FROM zdarzenia w WHERE w.org=z.org AND w.konto=z.konto AND w.autor=z.autor AND w.klucz='cofnij-'||z.klucz) ORDER BY nr DESC")
    // Konto i wersja wynikają z aktywnej sesji. Klient nie podaje listy odznak.
    const historia=db.prepare("SELECT klucz,data FROM zdarzenia WHERE org=? AND konto=? AND rodzaj='medalProby' ORDER BY nr")
    const medal=dziennikMedali(db,wpis)
    const poprawki=db.prepare("SELECT klucz FROM zdarzenia WHERE org=? AND konto=? AND rodzaj='korektaImportu' ORDER BY nr")
    const korekty=(org,konto)=>poprawki.all(org,konto).map(w=>JSON.parse(w.klucz))
    async function ocenaImportu(stan){
      const {ocena}=await import('./odznaki.mjs')
      const logi=stan.wpisy.filter(w=>!w.wersja).map(w=>({...w,id:w.dostawca+'/'+w.id,typ:'Spokojny'}))
      return ocena(logi,Date.parse('2026-01-01T12:00Z'))
    }
    async function koryguj(p,s,q){
      const k=p.kontekst(s)
      wymagaj(k.rola==='zawodnik',403)
      const zakres=[k.org,k.konto]
      if(q?.id&&q.id!=='proba')return importy.popraw(p,s,q)
      const stan=p.wykonaj(s,'podgladKorekty',q)
      const komenda=structuredClone({id:'proba',...q})
      const ids=await ocenaImportu(stan)
      const data='2026-01-01'
      // Ponowna autoryzacja po oczekiwaniu. Oba zapisy mają jeden COMMIT.
      const nowe=medal.zapisz(zakres,'import',stan.wersja,data,ids,()=>{
        const teraz=p.kontekst(s)
        wymagaj(teraz.rewizja===k.rewizja&&teraz.org===k.org&&teraz.konto===k.konto&&teraz.rola===k.rola,409)
        wymagaj(p.wykonaj(s,'porownaj').wersja===komenda.wersja,409)
        const wynik=wpis.run(...zakres,'korektaImportu',data,'zawodnik',JSON.stringify(komenda),komenda.wersja,null)
        wymagaj(wynik.changes===1,409)
      })
      return {wersja:stan.wersja,nowe}
    }
    async function medale(p,s,q){
      const k=p.kontekst(s)
      wymagaj(k.rola==='zawodnik',403)
      wymagaj(q&&Object.getPrototypeOf(q)===Object.prototype)
      const stan=p.wykonaj(s,'porownaj')
      const zakres=[k.org,k.konto]
      const odczyt=()=>historia.all(k.org,k.konto).map(w=>({id:w.klucz.slice(6),dzien:w.data}))
      if(!Object.keys(q).length){
        // Rozstrzygnięcie pary i odznaki żyją w osobnych plikach. Po restarcie
        // doprowadź rozpoczętą ocenę do aktualnej rewizji przed pokazaniem wyniku.
        if(!stan.para&&stan.historia.length&&medal.zmiany(zakres).some(w=>w.zrodlo==='import')){
          const ids=await ocenaImportu(stan)
          wymagaj(p.wykonaj(s,'porownaj').wersja===stan.wersja,409)
          medal.zapisz(zakres,'import',stan.wersja,'2026-01-01',ids)
        }
        return {historia:odczyt(),nowe:[],zmiany:medal.zmiany(zakres),nieustalone:!!stan.para}
      }
      wymagaj(Object.keys(q).length===1&&Number.isSafeInteger(q.wersja))
      wymagaj(stan.wersja===q.wersja&&!stan.para&&stan.historia.length>0,409)
      const kandydaci=await ocenaImportu(stan)
      wymagaj(p.wykonaj(s,'porownaj').wersja===q.wersja,409)
      const nowe=medal.zapisz(zakres,'import',q.wersja,'2026-01-01',kandydaci)
      return {nowe,historia:odczyt(),zmiany:medal.zmiany(zakres)}
    }
    db.exec('CREATE TABLE IF NOT EXISTS prywatna_kuchnia(org TEXT,konto TEXT,dane TEXT NOT NULL,PRIMARY KEY(org,konto)) STRICT')
    const etykietyDnia=db.prepare("SELECT autor,klucz FROM zdarzenia WHERE org=? AND konto=? AND rodzaj='etykieta' AND data=?")
    // odKiedy: początek bieżącego okresu zakresu „żywienie”. Podaje go tylko odczyt trenera, a wpis bez chwili zapisu zostaje wtedy zakryty.
    function dzienJedzenia(org,konto,data,odKiedy=0){
      const dane=new Map(etykietyDnia.all(org,konto,data).map(w=>[w.autor,JSON.parse(w.klucz)]))
      return {data,...przelicz(jedzenie.all(org,konto,data).filter(w=>!odKiedy||w.zapisano>odKiedy).map(w=>{
        const wynik={nr:w.nr,pora:posilki[Math.floor(w.wartosc/10001)],kcal:w.wartosc%10001}
        if(w.rodzaj==='porcja'){
          wynik.etykieta=dane.get('etykieta/'+w.klucz)
          wymagaj(wynik.etykieta,503)
        }
        return wynik
      }))}
    }
    const podcast=odcinek(db)
    const kalendarz=terminy(db,(...args)=>importy.wycofaj(...args),(...args)=>importy.wlasny(...args),{zapisano:k=>plany?.zapisano(k)})
    const aktywnosci=dziennikAktywnosci(db)
    const dziennikRozmow=rozmowaTreningu(db,kalendarz,aktywnosci,()=>planOsoby)
    // Jedna straż treningu na serwer: Wiesław zapisuje w niej alarm, a kalendarz i wysyłka na zegarek pytają o niego tuż przed działaniem (RC XXXIV).
    // Bez Wiesława i bez dawnych alarmów w bazie nie powstają nawet jej tabele.
    let straznik=null
    // Obok bazy leży drugi egzemplarz jej stanu (ochrona/zapas.mjs): przeżywa zajętą bazę i powrót starszej kopii.
    zapas=plik===':memory:'||plik===''?null:zapasOchrony(plik,{gdzie:swiadek})
    // Plan, który wrócił ze starszej kopii, dostaje brakujące wersje, zanim ktokolwiek o niego zapyta (XXXVII-01).
    if(zapas&&swiadek){
      plany=swiadekPlanow(db,swiadek,{plik,poBolu:konto=>zapas.oznaczOsobe(konto)})
      plany.przywroc()
    }
    const planNiepewny=konto=>plany?.niepotwierdzony(konto)===true
    // Zegarek zapisuje sobie wstrzymanie w tej samej bazie. Gdy jest zajęta, człowiek nie może na to czekać: przed każdą wysyłką stan i tak jest sprawdzany.
    const bezCzekania=fn=>{
      const czekanie=Object.values(db.prepare('PRAGMA busy_timeout').get())[0]
      db.exec('PRAGMA busy_timeout=150')
      try{fn()}catch{}finally{db.exec('PRAGMA busy_timeout='+czekanie)}
    }
    const poBlokadzie=[],czuwanie=()=>straznik??=strazZdrowia({db,zapas,poTerminie:poTerminieOchrony,planNiepewny,poBlokadzie:konto=>{for(const f of poBlokadzie)bezCzekania(()=>f(konto))}})
    const bylyAlarmy=()=>!!db.prepare("SELECT 1 FROM sqlite_master WHERE name='czeslaw_alarmy'").get()
    const bywalo=konto=>straznik!==null||bylyAlarmy()||!!zapas?.wie(konto)||planNiepewny(konto),ochronaOsoby=ochrona(czuwanie,{bywalo})
    const treningWstrzymany=konto=>bywalo(konto)&&czuwanie().stan(konto)?.tryb==='blokada'
    const planOsoby=planZawodnika(db,{wstrzymany:treningWstrzymany,planNiepewny,bol:(...a)=>bole.trwajace(...a),terminy:kalendarz,rozmowy:()=>dziennikRozmow,czesci:(...a)=>teczkaOsob.cicho(a[0],a[1],'czesc',a[2])})
    const analizy=analiza(db,{plan:planOsoby,rozmowy:dziennikRozmow,starty:(...a)=>samemu.starty.widoczne(...a),teczka:(...a)=>teczkaOsob.cicho(...a),teczkaOsoby:(...a)=>teczkaOsob.teczkaOsoby(...a)})
    const bole=dziennikBolu(db,{zmieniono:konto=>plany?.bol(konto)})
    const szkice=warsztat(db,{terminy:kalendarz,plan:planOsoby}),grupaTrenera=zespol(db,{terminy:kalendarz,plan:planOsoby,rozmowy:dziennikRozmow,trener:szkice.trener,kluczOsoby:szkice.kluczOsoby,sygnalyFormy:analizy.sygnalyOsoby,starty:(...a)=>samemu.starty.widoczne(...a),przerwy:(...a)=>teczkaOsob.cicho(...a),bol:bole.stanOsoby,
      pisal(p,s,konto){
        const org=p.kontekst(s).org,strona=parySkrzynki(org,konto,p.rozmowa(s,konto))
        return ostatniaOd.get(org,konto,strona('trener'),p.odbiorcaOceny(s,konto))?.data??null
      }})
    const samemu=samodzielny(db,{terminy:kalendarz,plan:planOsoby,szkice,prognozy:analizy.prognozyOsoby,zmianaZawodow:w=>oZawodach.zmiana(w),dawneCele:celeBezDystansu(db)})
    const oZawodach=zawody(db,{terminy:kalendarz,plan:planOsoby,starty:samemu.starty,rekordy:analizy.rekordy})
    const teczkaOsob=teczka(db,{terminy:kalendarz,plan:planOsoby,starty:(p,s,cel)=>samemu.starty.widoczne(p,s,planOsoby.strona(p,s,cel))}),naraz=operacjePlanu(db,{terminy:kalendarz,plan:planOsoby,szkice})
    const okresKalendarza=kalendarzOkresu({plan:planOsoby,bloki:(...a)=>grupaTrenera.polecenia.blokiPlanu(...a),starty:samemu.starty.widoczne,teczka:teczkaOsob.cicho,zmiany:naraz.zmiany,dawne:kalendarz.dawne})
    const umowione=konsultacje(db)
    const importy=bramka(db,kalendarz,{dopuszczona})
    const ustawienia=ustawieniaPowiadomien(db),naTelefon=push(db,{port:telefon,wyciszona:(org,konto,k)=>ustawienia.wyciszona(org,konto,k)||!STALE.includes(k)&&teczkaOsob.cisza(org,konto)})
    // Dawne próby miały stałe pary. Ich wpisy pozostają w pierwotnej rozmowie.
    const parySkrzynki=(org,konto,rozmowca)=>{
      const pierwotna=(org==='bm'&&['demo','b2'].includes(konto)&&rozmowca==='demo')||(org==='klub'&&konto==='s1'&&rozmowca==='solo'),sufiks=pierwotna?'':':'+rozmowca
      return rola=>rola+sufiks
    }
    const noweW=(org,konto,autor,druga,watek,przed=Number.MAX_SAFE_INTEGER)=>ileNowych.get(org,konto,druga,watek,przed,autor).n
    const stronaSkrzynki=(org,konto,autor,druga,watek,przed=Number.MAX_SAFE_INTEGER)=>ostatnie.all(autor,druga,autor,org,konto,autor,druga,watek,przed)
    const rozmowyOsob=rozmowy(db,{wyslij:(p,s,q)=>wykonaj(p,s,'wiadomosc',q),poWiadomosci:naTelefon.zdarzenie,wyciszona:ustawienia.wyciszona,
      // Skrót rozmowy trener–zawodnik na listę rozmów, z tej samej skrzynki i z tym samym stanem odczytu.
      skrzynka(p,s,konto){
        const k=p.kontekst(s),strona=parySkrzynki(k.org,konto,p.rozmowa(s,konto)),autor=strona(k.rola),druga=strona(k.rola==='trener'?'zawodnik':'trener')
        const watek=p.odbiorcaOceny(s,konto),w=stronaSkrzynki(k.org,konto,autor,druga,watek)[0]
        return {nowe:noweW(k.org,konto,autor,druga,watek),ostatnia:w?{nr:w.nr,dzien:w.data,wlasna:w.autor===autor,tekst:(w.tresc??zdania[w.wartosc]).slice(0,80)}:null}
      }})
    const porownania=porownywarka(db,{plan:planOsoby,znajomi:rozmowyOsob.znajomi,rekordy:analizy.rekordy}),oSobie=profilSportowy(db,{plan:planOsoby,rekordy:analizy.rekordy,starty:samemu.starty.widoczne})
    function wykonaj(p,s,typ,q){
      if(typ==='odcinek')return podcast(p,s,q)
      const k=p.kontekst(s)
      const trener=k.rola==='trener'
      wymagaj(trener||k.rola==='zawodnik',403)
      wymagaj(q&&Object.getPrototypeOf(q)===Object.prototype)
      if(typ==='treningWizyty'){
        wymagaj(!trener,403)
        const zapis=Object.hasOwn(q,'krok')
        wymagaj(Object.keys(q).sort().join()===(zapis?'krok,start,zajecia':'start,zajecia'))
        const w=p.wykonaj(s,'mojeWizyty',{grafik:true}).wpisy.find(x=>x.zajecia===q.zajecia)
        wymagaj(w?.obecny&&Number.isSafeInteger(q.start)&&w.start===q.start,409)
        const zajecia=w.zajecia
        // Próba kontraktu w Convergence, do przyjęcia przez właściciela One. Termin z cyklu ma program swojego wzoru,
        // a własne zajęcia studia nie mają go wcale. Bez tego rozpoczęta wizyta zamykała klientowi cały ekran.
        const wzor=w.data?zajecia.slice(0,-w.data.length-1):zajecia
        if(!['rano','wieczor'].includes(wzor)){
          wymagaj(!zapis,409)
          return {etapy:[],cel:0,ile:0,koniec:w.koniec}
        }
        const autor='studio/'+zajecia+'/'+w.start
        const sql=db.prepare("SELECT COUNT(*) AS n FROM zdarzenia WHERE org=? AND konto=? AND autor=? AND rodzaj='ruchWizyty'")
        const odczyt=()=>sql.get(k.org,k.konto,autor).n
        // Każdy znacznik jest ręcznym potwierdzeniem. Nie zasila karnetu ani wyników sportowych.
        const etapy=wzor==='rano'?['wykrokRotacja','mostek']:['birdDog','deadBug']
        const cel=8
        const stan=()=>({etapy,cel,ile:odczyt(),koniec:w.koniec})
        if(!zapis)return stan()
        wymagaj(w.koniec===null,409)
        wymagaj(Number.isInteger(q.krok)&&q.krok>0&&q.krok<=etapy.length*cel)
        db.exec('BEGIN IMMEDIATE')
        try{
          const n=odczyt()
          wymagaj(q.krok<=n+1,409)
          if(q.krok===n+1){
            const data=new Date(w.start).toISOString().slice(0,10)
            db.prepare("INSERT INTO zdarzenia(org,konto,autor,rodzaj,data,klucz,wartosc) VALUES(?,?,?,'ruchWizyty',?,?,?)")
              .run(k.org,k.konto,autor,data,'krok/'+q.krok,q.krok)
          }
          const wynik=stan()
          db.exec('COMMIT')
          return wynik
        }catch(e){
          if(db.isTransaction)db.exec('ROLLBACK')
          throw e
        }
      }
      const konto=trener?q.cel:k.konto
      const stan=trener?p.wykonaj(s,'raportSerii',{cel:konto}):p.wykonaj(s,'seria')
      const a=trener?null:p.wykonaj(s,'wlasne')
      const org=k.org
      let autor=k.rola
      const pola=lista=>wymagaj(Object.keys(q).sort().join()===lista.concat(trener?['cel']:[]).sort().join())
      let rozmowca,watek
      let druga
      if(['skrzynka','wiadomosc','powiadomienia','przeczytano'].includes(typ)){
        rozmowca=p.rozmowa(s,konto)
        if(!rozmowca&&typ==='powiadomienia'){
          pola([])
          return {dostepne:false}
        }
        wymagaj(rozmowca!==null,403)
        watek=p.odbiorcaOceny(s,konto)
        wymagaj(typeof watek==='string',403)
        const strona=parySkrzynki(org,konto,rozmowca)
        druga=strona(trener?'zawodnik':'trener')
        autor=strona(autor)
      }
      const okno=()=>{
        if(!Object.hasOwn(q,'przed'))return Number.MAX_SAFE_INTEGER
        wymagaj(Number.isSafeInteger(q.przed)&&q.przed>0)
        return q.przed
      }
      const wiadomosci=()=>stronaSkrzynki(org,konto,autor,druga,watek,okno()).map(w=>({
        nr:w.nr,dzien:w.data,wlasna:w.autor===autor,tekst:w.tresc??zdania[w.wartosc],
        przeczytana:!!w.odczyt,nowa:w.autor===druga&&!w.odczyt,
        ...rozmowyOsob.zdjecieDla(org,w.autor===autor?k.konto:trener?konto:rozmowca,w.klucz)
      }))
      if(typ==='powiadomienia'){
        pola([])
        const info={dostepne:true,nowe:noweW(org,konto,autor,druga,watek)}
        if(!trener){
          const liczba=kalendarz.sygnaly(p,s)
          if(liczba)info.odpowiedzi=liczba
          const podTreningami=dziennikRozmow.noweOdpowiedzi(p,s)
          if(podTreningami)info.podTreningami=podTreningami
          const zmiany=kalendarz.powiadomienie(p,s)
          if(zmiany?.nieprzeczytane)info.biegi=zmiany
        }
        return info
      }
      if(typ==='przeczytano'){
        pola(Object.hasOwn(q,'przed')?['nr','przed']:['nr'])
        // Potwierdza tę wiadomość i wcześniejsze z tej samej strony, bo tylko je człowiek ma przed sobą. Starsze strony zostają nieprzeczytane.
        const strona=wiadomosci().slice(0,30),wpis=strona.find(w=>w.nr===q.nr&&!w.wlasna)
        wymagaj(wpis,409)
        const wynik=dodaj('czytam-'+q.nr,q.nr,wpis.dzien)
        for(const w of strona)if(w.nowa&&w.nr<q.nr)dodaj('czytam-'+w.nr,w.nr,w.dzien)
        return wynik
      }
      if(typ==='skrzynka'){
        pola(Object.hasOwn(q,'przed')?['przed']:[])
        const strona=wiadomosci()
        return {zdania,wiadomosci:strona.slice(0,30),...(strona.length>30?{przed:strona[29].nr,starszeNowe:noweW(org,konto,autor,druga,watek,strona[29].nr)}:{})}
      }
      if(typ==='wiadomosc'){
        if(Object.hasOwn(q,'tekst')){
          pola(['klucz','tekst'])
          wymagaj(typeof q.klucz==='string'&&/^[a-f0-9]{32}$/.test(q.klucz))
          wymagaj(typeof q.tekst==='string'&&q.tekst.length<=1000&&q.tekst.trim()&&!/[\u0000-\u0009\u000b-\u001f\u007f]/.test(q.tekst))
          const tekst=q.tekst.trim()
          const {changes}=wiadomosc.run(org,konto,stan.data,autor,q.klucz,tekst,watek)
          if(!changes){
            const w=poprzedni.get(org,konto,autor,q.klucz)
            wymagaj(w?.rodzaj==='wiadomosc'&&w.tresc===tekst&&w.watek===watek,409)
          }else naTelefon.zdarzenie(org,trener?konto:rozmowca,'trener')
          return {zapisano:true,powtorzenie:!changes}
        }
        pola(['klucz','wybor'])
        wymagaj(Number.isInteger(q.wybor)&&zdania[q.wybor])
        return dodaj(q.klucz,q.wybor,stan.data)
      }
      wymagaj(!trener,403)
      if(typ==='generator'){
        pola(['dystans','dataStartu','dniWTygodniu','tempo','km','bol','cel'])
        const {dystans,dataStartu,dniWTygodniu,tempo,km,bol,cel}=q
        wymagaj(['5k','10k','half','marathon'].includes(dystans)&&[3,4,5,6].includes(dniWTygodniu))
        wymagaj(typeof dataStartu==='string'&&/^20\d\d-\d\d-\d\d$/.test(dataStartu)&&Number.isFinite(Date.parse(dataStartu))&&new Date(dataStartu).toISOString().startsWith(dataStartu))
        wymagaj(Number.isInteger(tempo)&&tempo>=120&&tempo<=1200&&Number.isFinite(km)&&km>0&&km<=500)
        // Bez zgody na dane o zdrowiu ekran o ból nie pyta. Brak pytania to nie to samo co „nie boli”.
        wymagaj([null,0,1,2,3].includes(bol)&&(cel===null||Number.isInteger(cel)&&cel>0&&cel<=86400))
        return generator.uloz({today:stan.data,dystans,dataStartu,dniWTygodniu,poziom:{p10sec:tempo,objetoscTygodniowa:km},bol:bol?{poziom:bol}:null,celCzasowy:cel})
      }
      if(typ==='etykietaPorcji'){
        pola(['data','nr'])
        const data=dataPosilkow({data:q.data},stan.data)
        wymagaj(Number.isSafeInteger(q.nr))
        const w=jedzenie.all(org,konto,data).find(x=>x.nr===q.nr&&x.rodzaj==='porcja')
        wymagaj(w,404)
        const e=db.prepare("SELECT klucz FROM zdarzenia WHERE org=? AND konto=? AND rodzaj='etykieta' AND data=? AND autor=?").get(org,konto,data,'etykieta/'+w.klucz)
        wymagaj(e,503)
        const [gramy,kcal,bialko,tluszcz,wegle]=JSON.parse(e.klucz)
        return {gramy,kcal,bialko,tluszcz,wegle}
      }
      if(typ==='kuchnia'){
        db.exec('BEGIN IMMEDIATE')
        try{
          const w=db.prepare('SELECT dane FROM prywatna_kuchnia WHERE org=? AND konto=?').get(org,konto)
          const stanKuchni=w?JSON.parse(w.dane):undefined
          const wynik=kuchnia(stanKuchni,q,stan.data)
          if(Object.keys(q).length&&wynik!==stanKuchni){
            db.prepare('INSERT INTO prywatna_kuchnia VALUES(?,?,?) ON CONFLICT(org,konto) DO UPDATE SET dane=excluded.dane').run(org,konto,JSON.stringify(wynik))
          }
          db.exec('COMMIT')
          return wynik
        }catch(e){
          if(db.isTransaction)db.exec('ROLLBACK')
          throw e
        }
      }
      if(typ==='publikacja'||typ==='wycofaj'){
        pola(['dzien','tydzien','wersja'])
        wymagaj(q.tydzien===stan.tydzien&&q.wersja===stan.wersja,409)
        wymagaj(Number.isInteger(q.dzien)&&stan.serie[q.dzien]===16&&a.plan[q.dzien]==='Mobilność',409)
        const id='seria-'+stan.tydzien+'-'+q.dzien+'-'+stan.zlecenia[q.dzien]
        if(typ==='wycofaj'){
          wymagaj(poprzedni.get(org,konto,autor,id)?.rodzaj==='publikacja',409)
          return dodaj('cofnij-'+id,q.dzien,stan.tydzien)
        }
        wymagaj(!poprzedni.get(org,konto,autor,'cofnij-'+id),409)
        return dodaj(id,q.dzien,stan.tydzien)
      }
      if(['tablica','wpisyGrupy','reakcja','wsparcie'].includes(typ)){
        const akcja=typ==='reakcja'||typ==='wsparcie'
        pola(akcja?['nr']:[])
        const widoczne=p.potwierdzone(s)
        const lista=publikacje.all(org,stan.tydzien).filter(w=>widoczne.has(w.klucz+'|'+w.konto))
        const czy=(nr,co)=>!!poprzedni.get(org,konto,autor,co+'-'+nr)
        if(akcja){
          wymagaj(lista.some(w=>w.nr===q.nr&&w.konto!==konto),403)
          wymagaj(typ==='reakcja'||czy(q.nr,'reakcja'),409)
          const r=wpis.run(org,konto,typ,stan.tydzien,autor,typ+'-'+q.nr,q.nr,null)
          return {powtorzenie:!r.changes}
        }
        const moje=lista.filter(w=>w.konto===konto).map(w=>({moja:true,dzien:w.wartosc}))
        stan.serie.forEach((n,dzien)=>{
          const id='cofnij-seria-'+stan.tydzien+'-'+dzien+'-'+stan.zlecenia[dzien]
          if(n===16&&poprzedni.get(org,konto,autor,id))moje.push({moja:true,dzien,wycofany:true})
        })
        if(typ==='wpisyGrupy'){
          const licz=db.prepare("SELECT COUNT(*) AS n FROM zdarzenia WHERE org=? AND rodzaj=? AND wartosc=? AND data=?")
          const opis=({nr,konto:k,dzien,wartosc})=>{
            const moja=k===konto
            const ile=co=>licz.get(org,co,nr,stan.tydzien).n
            return {nr,moja,dzien:wartosc,reakcje:ile('reakcja'),mojaReakcja:czy(nr,'reakcja'),
              wsparcie:moja?ile('wsparcie'):Number(czy(nr,'wsparcie'))}
          }
          return [...moje.filter(w=>w.wycofany),...lista.filter(w=>w.konto===konto).map(opis),
            ...lista.filter(w=>w.konto!==konto).slice(0,30-moje.length).map(opis)]
        }
        return moje.concat(lista.filter(w=>w.konto!==konto).slice(0,30-moje.length)
          .map(w=>({moja:false,dzien:w.wartosc})))
      }
      if(typ==='probaAkcji'||typ==='zamknijProbe'){
        pola([])
        const id='proba-world-1'
        const zamknieta=poprzedni.get(org,konto,autor,id)
        if(zamknieta)return {stan:'archiwum',zrodlo:zamknieta.wartosc?'gra':'symulacja',zaliczono:false}
        const gra=p.wykonaj(s,'historiaGry').at(-1)
        if(!gra){
          wymagaj(typ==='probaAkcji',409)
          return {stan:'brak'}
        }
        // Stałe okno techniczne. Zmienna jest tylko próbka World z bieżącego konta.
        const utc=Date.parse('2026-01-01T10:00Z')
        const okno={start:'2026-01-01',koniec:'2026-01-01',limitM:100000,wystartowala:true}
        const wynik=rozlicz(okno,[{...gra,id:'world',wersja:1,typ:'Spokojny',ext:null,aktywna:true,utc}],utc)
        wymagaj(wynik.metry===0&&!wynik.nowe.length,409)
        const koniec=typ==='zamknijProbe'
        if(koniec)wpis.run(org,konto,typ,stan.data,autor,id,Number(gra.zrodlo==='gra'),null)
        return {stan:koniec?'archiwum':'ocena',zrodlo:gra.zrodlo,zaliczono:false}
      }
      if(typ==='porcja'){
        pola(['pora','klucz','data','gramy','kcal','bialko','tluszcz','wegle'])
        const {kcal:energia,etykieta:sklad}=sprawdzPosilek(typ,q,stan.data)
        db.exec('BEGIN IMMEDIATE')
        try{
          const r=dodaj(q.klucz,q.pora*10001+energia,stan.data)
          const autorEtykiety='etykieta/'+q.klucz
          const etykieta=JSON.stringify(sklad)
          if(r.powtorzenie){
            wymagaj(poprzedni.get(org,konto,autorEtykiety,etykieta),409)
          }else wpis.run(org,konto,'etykieta',stan.data,autorEtykiety,etykieta,1,null)
          db.exec('COMMIT')
          return r
        }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
      }
      if(typ==='posilek'){
        pola(['pora','kcal','klucz','data'])
        sprawdzPosilek(typ,q,stan.data)
        return dodaj(q.klucz,q.pora*10001+q.kcal,stan.data)
      }
      if(typ==='tydzienPosilkow'){
        const daty=dniPosilkow(q,stan.data)
        const dni=daty.map(data=>wykonaj(p,s,'posilkiDnia',{data}))
        return bilansPosilkow(daty,dni)
      }
      const archiwum=typ==='posilkiDnia'
      wymagaj(archiwum||typ==='dzien')
      pola(archiwum?['data']:[])
      const dataPosilku=archiwum?dataPosilkow(q,stan.data):stan.data
      const {data:dzienPosilkow,...podsumowanie}=dzienJedzenia(org,konto,dataPosilku)
      if(archiwum)return {data:dzienPosilkow,...podsumowanie}
      const paliwo=globalThis.BM_JEDZENIE_PALIWO
      // Wpis z konkretną datą zastępuje ogólną sugestię biegu, ale nie odwołuje mobilności.
      const biegowy=kalendarz.tydzien(p,s,stan.tydzien)
      const biegi=biegowy[stan.dzien]
      const typy=biegi.length?biegi.map(w=>w.typ):[a.plan[stan.dzien]].filter(Boolean)
      const kat=paliwo.kategoria(stan.data,typy.map(type=>({date:stan.data,type,status:'planned'})),[])
      const {id,opis,cel}=globalThis.BM_CEGIELKI.wyzwanieDnia(stan.data)
      return {tydzien:{biegowy,plan:a.plan,indeks:stan.dzien,serie:stan.serie,cel:a.cel,metry:a.metry,zgoda:a.zgoda,wersja:stan.wersja},
          wyzwanie:{id,opis,cel},data:stan.data,nazwa:a.nazwa,plan:a.plan[stan.dzien],posilki,...podsumowanie,
        wskazowka:paliwo.TEKSTY[kat],
        zasady:globalThis.BM_ODZNAKI_AKCJI.LISTA.filter(o=>o.id.startsWith('akcja-')).map(({id,name,desc})=>({id,name,desc})),
        akcja:globalThis.BM_MIASTO.ulicaZLicznika(null).status,
        doAkcji:false,wykonane:stan.serie.filter(n=>n===16).length,
        zaplanowane:a.plan.filter(t=>t==='Mobilność').length}
      function dodaj(klucz,wartosc,data){
        wymagaj(typeof klucz==='string'&&(typ==='publikacja'||typ==='wycofaj'||typ==='przeczytano'||/^[a-f0-9]{32}$/.test(klucz)))
        const wynik=wpis.run(org,konto,typ,data,autor,klucz,wartosc,typ==='posilek'||typ==='porcja'?Date.now():null)
        if(!wynik.changes){
          const w=poprzedni.get(org,konto,autor,klucz)
          wymagaj(w.rodzaj===typ&&w.wartosc===wartosc&&w.data===data,409)
        }
        return {zapisano:true,powtorzenie:!wynik.changes}
      }
    }
    // Kto wyłączył żarty albo woli krócej, ma tak samo przy lustrze i na maszynie w studiu. Studio dostaje dwie odpowiedzi „tak” albo „nie”, nic więcej.
    // Wiesław jest opcjonalny: jego pliki ładują się dopiero wtedy, gdy serwer go włączy. Bez niego One nie zna żadnego z nich.
    let sposobOsoby=()=>null
    const wieslaw=host=>{
      const silnik=wymagany('./czeslaw/silnik.mjs').czeslaw({db,straznik:czuwanie(),...host}),{preferencje}=wymagany('./czeslaw/preferencje.mjs'),{ustawienia:ustaw,sposob}=wymagany('./czeslaw/wieslaw.mjs'),zapisane=preferencje(db)
      sposobOsoby=(org,konto)=>sposob(ustaw(zapisane.aktualne({org,konto})))
      return silnik
    }
    // Treningi i wiadomości potwierdzone po tej kopii (RC XXXIX). Dopiero teraz, gdy moduły założyły już swoje tabele. Bez tego świadka One działa dalej, tylko starsza kopia ich nie odda.
    let wrociloWpisow=null
    if(plany)try{wpisy=swiadekWpisow(db,swiadek,{plik});wrociloWpisow=wpisy.przywroc()}catch(e){try{wpisy?.zamknij()}catch{};wpisy=null;wrociloWpisow={blad:e}}
    return {zasady:Object.freeze({przedZgoda,niepewnyPomiar}),czeslaw:wieslaw,sprzatajPamiec:retencja(db,{ochrona:()=>{if(straznik!==null||bylyAlarmy())return czuwanie().sprzataj();zapas?.sprzataj(PAMIEC_DNI);return 0}}),studioOs:studioOs(db,{terminy:kalendarz,sposobOsoby:(...a)=>sposobOsoby(...a)}),zegarek:zegarek&&(host=>zegarek({db,importy,aktywnosci,terminy:kalendarz,wstrzymany:treningWstrzymany,naBlokade:f=>poBlokadzie.push(f),...host})),biegZTelefonu:biegZTelefonu&&(host=>biegZTelefonu({db,importy,...host})),dawne:host=>dawne({db,importy,aktywnosci,terminy:kalendarz,starty:samemu.starty,...host}),importy,wyniki,wykonaj,medale,faktyOdznak:faktyOdznak(db),jazdy:jazdyZZegarka(db),koryguj,korekty,terminy:kalendarz,rozmowy:dziennikRozmow,plan:planOsoby,rozmowyOsob,ustawienia,konsultacje:umowione.wTygodniu,telefon:naTelefon.aktywne,trener:{...ochronaOsoby,...szkice.polecenia,...grupaTrenera.polecenia,...bole.polecenia,...porownania.polecenia,...oSobie.polecenia,...analizy.polecenia,...samemu.polecenia,...oZawodach.polecenia,...umowione.polecenia,...rozmowyOsob.polecenia,...ustawienia.polecenia,...naTelefon.polecenia,...dziennikJedzenia(db,{dzien:dzienJedzenia}).polecenia,...jadlospis(db).polecenia,...teczkaOsob.polecenia,...naraz.polecenia,kalendarzOkresu:okresKalendarza},aktywnosci,sesje:historiaSerii(db,wpis,medal),zamknij(){grupaTrenera.zamknij();straznik?.zamknij();plany?.zamknij();wpisy?.zamknij();zapas?.zamknij();db.close()},swiadekZalega:()=>!!plany?.zalega()||!!wpisy?.zalega(),wrociloWpisow}
  }catch(e){try{plany?.zamknij()}catch{}try{wpisy?.zamknij()}catch{}zapas?.zamknij();db.close();throw e}
}
