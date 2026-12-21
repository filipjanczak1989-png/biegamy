import {DatabaseSync} from 'node:sqlite'
import {randomBytes} from 'node:crypto'
import {dziennik,wymagaj,blad,skrot,kanon,idKonta,idOrg,nazwa,etykieta,ROLE,ZAKRESY,PLATFORMA,SCHEMAT,DECYZJE,BRAMKI,TRYBY} from './zdarzenia.mjs'

// Wspólna tożsamość One. Każda zmiana to: sprawdzenie uprawnień, zdarzenie w dzienniku
// i projekcja, w jednej transakcji. Projekcje są wyłącznie funkcją dziennika.
export const SYSTEM=Symbol('system')
const ID_BAZY=0x424d4731
const WERSJA=4
export const WAZNOSC_ZAPROSZENIA=14*86400000
const LIMIT_ORGANIZACJI=5
const ZARZADCY=['wlasciciel','administrator']
const UPRZYWILEJOWANE=['wlasciciel','administrator','operator']

const zdolnosci={
  zawodnik:['wlasne.czytaj','wlasne.pisz','zgoda.zarzadzaj','import.zatwierdz'],
  trener:['podopieczny.czytaj','podopieczny.plan'],
  wlasciciel:['org.zarzadzaj','czlonkostwo.zarzadzaj','relacja.zarzadzaj','studio.obsluga','studio.klienci'],
  pracownik:['studio.obsluga','studio.klienci'],
  administrator:['org.konfiguruj','czlonkostwo.zarzadzaj','relacja.zarzadzaj'],
  klub:['wydarzenia.czytaj'],
  operator:['platforma.zarzadzaj']
}
export const AKCJE=Object.freeze([...new Set(Object.values(zdolnosci).flat())])
const zakresAkcji={'podopieczny.plan':'plan'}
// Akcje, które poza rolą wymagają dopuszczenia całej organizacji.
const bramkaAkcji={'import.zatwierdz':'import-fit'}

export function genesis(plik=':memory:',{zegar=Date.now,punkt=()=>{}}={}){
  const db=new DatabaseSync(plik)
  try{
    db.exec('PRAGMA synchronous=FULL; PRAGMA busy_timeout=1000; PRAGMA foreign_keys=ON')
    const id=db.prepare('PRAGMA application_id').get().application_id
    const wersja=db.prepare('PRAGMA user_version').get().user_version
    const pusta=!db.prepare('SELECT name FROM sqlite_master LIMIT 1').get()
    wymagaj(pusta&&!id&&!wersja||id===ID_BAZY&&[1,2,3,WERSJA].includes(wersja),503,'Nieznana baza Genesis')
    if(wersja!==WERSJA){
      db.exec('BEGIN IMMEDIATE')
      try{
        if(pusta)schemat(db)
        // Wersja 2 dodaje rejestr decyzji migracyjnych, wersja 3 zaproszenia i powiązania z dostawcą
        // logowania, wersja 4 dopuszczenia organizacji do bramek. Żadna nie nadaje nikomu dostępu.
        if(wersja<2)db.exec('CREATE TABLE g_decyzje(zrodlo TEXT NOT NULL,klucz TEXT NOT NULL,decyzja TEXT NOT NULL,powod TEXT NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(zrodlo,klucz)) STRICT')
        if(wersja<3)db.exec(`CREATE TABLE g_zaproszenia(org TEXT NOT NULL,konto TEXT NOT NULL,rola TEXT NOT NULL,stan TEXT NOT NULL,autor TEXT NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,konto,rola)) STRICT;
          CREATE TABLE g_powiazania(dostawca TEXT NOT NULL,odcisk TEXT NOT NULL,konto TEXT NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(dostawca,odcisk)) STRICT`)
        db.exec(`CREATE TABLE g_dopuszczenia(org TEXT NOT NULL,bramka TEXT NOT NULL,stan TEXT NOT NULL,tryb TEXT NOT NULL,powod TEXT NOT NULL,wersja INTEGER NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,bramka)) STRICT;
          PRAGMA application_id=${ID_BAZY}; PRAGMA user_version=${WERSJA}; COMMIT`)
      }catch(e){db.exec('ROLLBACK');throw e}
    }
  }catch(e){db.close();throw e}
  const log=dziennik(db)
  const q=sql=>db.prepare(sql)
  const s={
    konto:q('SELECT * FROM g_konta WHERE id=?'),
    org:q('SELECT * FROM g_organizacje WHERE id=?'),
    rola:q('SELECT * FROM g_czlonkostwa WHERE org=? AND konto=? AND rola=?'),
    roleKonta:q("SELECT org,rola FROM g_czlonkostwa WHERE konto=? AND stan='aktywne' ORDER BY org,rola"),
    roleWOrg:q("SELECT rola FROM g_czlonkostwa WHERE org=? AND konto=? AND stan='aktywne' ORDER BY rola"),
    wlasciciele:q("SELECT count(*) n FROM g_czlonkostwa WHERE org=? AND rola='wlasciciel' AND stan='aktywne'"),
    relacja:q('SELECT * FROM g_relacje WHERE org=? AND zawodnik=? AND trener=?'),
    relacjeZawodnika:q("SELECT trener FROM g_relacje WHERE org=? AND zawodnik=? AND stan='aktywna' ORDER BY trener"),
    relacjeTrenera:q("SELECT zawodnik FROM g_relacje WHERE org=? AND trener=? AND stan='aktywna' ORDER BY zawodnik"),
    zgoda:q('SELECT * FROM g_zgody WHERE org=? AND zawodnik=? AND odbiorca=? AND zakres=? ORDER BY wersja DESC LIMIT 1'),
    zgodyPary:q('SELECT * FROM g_zgody z WHERE org=? AND zawodnik=? AND odbiorca=? AND wersja=(SELECT max(wersja) FROM g_zgody WHERE org=z.org AND zawodnik=z.zawodnik AND odbiorca=z.odbiorca AND zakres=z.zakres) ORDER BY zakres'),
    historiaZgod:q('SELECT odbiorca,zakres,wersja,stan,czas,tekst FROM g_zgody WHERE org=? AND zawodnik=? ORDER BY odbiorca,zakres,wersja')
  }
  const aktywne=(org,konto,rola)=>s.rola.get(org,konto,rola)?.stan==='aktywne'
  const maRole=(org,konto,role)=>role.some(r=>aktywne(org,konto,r))
  const operator=konto=>aktywne(PLATFORMA,konto,'operator')
  const czynne=konto=>s.konto.get(konto)?.stan==='aktywne'

  function zastosuj(z){
    const {typ,org,podmiot,czas,dane}=z
    const rewizja=(...konta)=>{for(const k of new Set(konta))q('UPDATE g_konta SET rewizja=rewizja+1 WHERE id=?').run(k)}
    if(typ==='konto.utworzone')q('INSERT INTO g_konta VALUES(?,?,?,0)').run(podmiot,dane.nazwa,'aktywne')
    else if(typ==='konto.zmienione')q('UPDATE g_konta SET nazwa=? WHERE id=?').run(dane.nazwa,podmiot)
    else if(typ==='konto.zawieszone'||typ==='konto.przywrocone'){
      q('UPDATE g_konta SET stan=? WHERE id=?').run(typ==='konto.zawieszone'?'zawieszone':'aktywne',podmiot)
      rewizja(podmiot)
    }
    else if(typ==='organizacja.utworzona')q('INSERT INTO g_organizacje VALUES(?,?,?)').run(org,dane.nazwa,'aktywna')
    else if(typ==='organizacja.zmieniona')q('UPDATE g_organizacje SET nazwa=? WHERE id=?').run(dane.nazwa,org)
    else if(typ==='konto.powiazane')q('INSERT INTO g_powiazania VALUES(?,?,?,?)').run(dane.dostawca,dane.odcisk,podmiot,czas)
    else if(typ==='dopuszczenie.nadane'){
      q(`INSERT INTO g_dopuszczenia VALUES(?,?,'aktywne',?,?,1,?) ON CONFLICT(org,bramka)
        DO UPDATE SET stan='aktywne',tryb=excluded.tryb,powod=excluded.powod,wersja=wersja+1,czas=excluded.czas`)
        .run(org,dane.bramka,dane.tryb,dane.powod,czas)
    }
    else if(typ==='dopuszczenie.cofniete')q("UPDATE g_dopuszczenia SET stan='cofniete',powod=?,wersja=wersja+1,czas=? WHERE org=? AND bramka=?").run(dane.powod,czas,org,dane.bramka)
    else if(typ.startsWith('zaproszenie.')){
      const stan={wyslane:'oczekuje',przyjete:'przyjete',odrzucone:'odrzucone',cofniete:'cofniete'}[typ.split('.')[1]]
      q(`INSERT INTO g_zaproszenia VALUES(?,?,?,?,?,?) ON CONFLICT(org,konto,rola)
        DO UPDATE SET stan=excluded.stan,autor=CASE WHEN excluded.stan='oczekuje' THEN excluded.autor ELSE autor END,czas=excluded.czas`)
        .run(org,podmiot,dane.rola,stan,z.autor,czas)
    }
    else if(typ.startsWith('czlonkostwo.')){
      const stan=typ==='czlonkostwo.nadane'?'aktywne':'odebrane'
      q(`INSERT INTO g_czlonkostwa VALUES(?,?,?,?,1,?) ON CONFLICT(org,konto,rola)
        DO UPDATE SET stan=excluded.stan,wersja=wersja+1,czas=excluded.czas`).run(org,podmiot,dane.rola,stan,czas)
      rewizja(podmiot)
    }
    else if(typ.startsWith('relacja.')){
      const stan=typ==='relacja.utworzona'?'aktywna':'zakonczona'
      q(`INSERT INTO g_relacje VALUES(?,?,?,?,1,?) ON CONFLICT(org,zawodnik,trener)
        DO UPDATE SET stan=excluded.stan,wersja=wersja+1,czas=excluded.czas`).run(org,podmiot,dane.trener,stan,czas)
      rewizja(podmiot,dane.trener)
    }
    else if(typ.startsWith('zgoda.')){
      const udzielona=typ==='zgoda.udzielona'
      const tekst=udzielona?dane.tekst:s.zgoda.get(org,podmiot,dane.odbiorca,dane.zakres).tekst
      q('INSERT INTO g_zgody VALUES(?,?,?,?,?,?,?,?)').run(org,podmiot,dane.odbiorca,dane.zakres,dane.wersja,
        udzielona?'udzielona':'cofnieta',czas,tekst)
      rewizja(podmiot,dane.odbiorca)
    }
    else if(typ==='migracja.rekord')q('INSERT INTO g_migracje VALUES(?,?,?,?)').run(dane.zrodlo,dane.klucz,dane.skrot,czas)
    else if(typ==='migracja.korekta')q('UPDATE g_migracje SET skrot=?,czas=? WHERE zrodlo=? AND klucz=?').run(dane.skrot,czas,dane.zrodlo,dane.klucz)
    else if(typ==='migracja.decyzja')q('INSERT INTO g_decyzje VALUES(?,?,?,?,?)').run(dane.zrodlo,dane.klucz,dane.decyzja,dane.powod,czas)
  }

  let wTransakcji=false
  function transakcja(fn){
    if(wTransakcji)return fn()
    db.exec('BEGIN IMMEDIATE')
    wTransakcji=true
    try{
      const w=fn()
      punkt('przed-commit')
      db.exec('COMMIT')
      return w
    }catch(e){db.exec('ROLLBACK');throw e}
    finally{wTransakcji=false}
  }
  const autorId=a=>a===SYSTEM?'system':a
  // Operacja o tym samym kluczu i tej samej treści jest obojętna. Inna treść to 409.
  function operacja(autor,klucz,opis,fn){
    wymagaj(klucz===undefined||typeof klucz==='string'&&/^[a-zA-Z0-9_.:-]{1,96}$/.test(klucz))
    return transakcja(()=>{
      wymagaj(autor===SYSTEM||idKonta(autor)&&czynne(autor),403,'Autor niedostępny')
      const kto=autorId(autor)
      const zadanie=klucz===undefined?null:skrot(kanon(opis))
      const id=nr=>klucz===undefined?randomBytes(32).toString('hex'):skrot(kto+'\n'+klucz+'\n'+nr)
      if(klucz!==undefined){
        const stare=log.zadanie(id(0))
        if(stare!==undefined){
          wymagaj(stare===zadanie,409,'Klucz użyty dla innej operacji')
          return {powtorzenie:true,zdarzenia:0}
        }
      }
      let nr=0
      fn((typ,org,podmiot,dane)=>{
        zastosuj(log.dopisz({id:id(nr++),typ,schemat:SCHEMAT,org,podmiot,autor:kto,czas:zegar(),dane,zadanie}))
        punkt(typ)
      })
      wymagaj(nr>0,500)
      return {powtorzenie:false,zdarzenia:nr}
    })
  }
  const regula=wymagaj
  const dopuszczenie=(org,bramka)=>db.prepare('SELECT stan,tryb FROM g_dopuszczenia WHERE org=? AND bramka=?').get(org,bramka)

  function zarzadca(autor,org,rola){
    if(autor===SYSTEM||operator(autor))return
    regula(rola!=='operator'&&org!==PLATFORMA,403,'Rola platformy')
    if(aktywne(org,autor,'wlasciciel'))return
    regula(aktywne(org,autor,'administrator')&&!UPRZYWILEJOWANE.includes(rola),403,'Brak uprawnień do roli')
  }
  function zaproszenie(org,konto,rola){
    const z=db.prepare('SELECT stan,czas FROM g_zaproszenia WHERE org=? AND konto=? AND rola=?').get(org,konto,rola)
    return z&&{stan:z.stan==='oczekuje'&&z.czas+WAZNOSC_ZAPROSZENIA<=zegar()?'wygaslo':z.stan}
  }
  function odciskPodmiotu(dostawca,podmiot){
    wymagaj(nazwa(dostawca)&&typeof podmiot==='string'&&podmiot.length>0&&podmiot.length<=200)
    return skrot('podmiot\n'+dostawca+'\n'+podmiot)
  }
  const powiazanie=(dostawca,podmiot)=>db.prepare('SELECT konto FROM g_powiazania WHERE dostawca=? AND odcisk=?').get(dostawca,odciskPodmiotu(dostawca,podmiot))
  function cofnijZgody(emituj,org,zawodnik,odbiorca,powod){
    for(const z of s.zgodyPary.all(org,zawodnik,odbiorca))if(z.stan==='udzielona'){
      emituj('zgoda.cofnieta',org,zawodnik,{odbiorca,zakres:z.zakres,wersja:z.wersja+1,powod})
    }
  }
  function zakonczRelacje(emituj,org,zawodnik,trener,powod){
    cofnijZgody(emituj,org,zawodnik,trener,powod)
    emituj('relacja.zakonczona',org,zawodnik,{trener,powod})
  }

  const api={
    utworzKonto(autor,q,klucz){
      const {id,nazwa:n}=q??{}
      return operacja(autor,klucz,['utworzKonto',q],emituj=>{
        regula(autor===SYSTEM||operator(autor),403)
        wymagaj(idKonta(id))
        regula(!s.konto.get(id),409,'Konto istnieje')
        emituj('konto.utworzone',null,id,{nazwa:etykieta(n,48)})
      })
    },
    zmienKonto(autor,q,klucz){
      const {id,nazwa:n}=q??{}
      return operacja(autor,klucz,['zmienKonto',q],emituj=>{
        regula(autor===id||autor===SYSTEM||operator(autor),403)
        regula(s.konto.get(id),404)
        emituj('konto.zmienione',null,id,{nazwa:etykieta(n,48)})
      })
    },
    zawiesKonto(autor,q,klucz){
      const {id,powod}=q??{}
      return operacja(autor,klucz,['zawiesKonto',q],emituj=>{
        regula(autor===SYSTEM||operator(autor)&&autor!==id,403)
        regula(s.konto.get(id)?.stan==='aktywne',409)
        emituj('konto.zawieszone',null,id,{powod:etykieta(powod,200)})
      })
    },
    przywrocKonto(autor,q,klucz){
      const {id}=q??{}
      return operacja(autor,klucz,['przywrocKonto',q],emituj=>{
        regula(autor===SYSTEM||operator(autor),403)
        regula(s.konto.get(id)?.stan==='zawieszone',409)
        emituj('konto.przywrocone',null,id,{})
      })
    },
    // Założyciel zostaje pierwszym właścicielem w tej samej transakcji.
    utworzOrganizacje(autor,q,klucz){
      const {id,nazwa:n,wlasciciel}=q??{}
      return operacja(autor,klucz,['utworzOrganizacje',q],emituj=>{
        regula(autor===SYSTEM||operator(autor),403)
        wymagaj(idOrg(id)&&id!==PLATFORMA&&idKonta(wlasciciel))
        regula(!s.org.get(id),409,'Organizacja istnieje')
        regula(czynne(wlasciciel),404,'Brak konta właściciela')
        emituj('organizacja.utworzona',id,id,{nazwa:etykieta(n)})
        emituj('czlonkostwo.nadane',id,wlasciciel,{rola:'wlasciciel'})
      })
    },
    // Świadoma decyzja użytkownika: zakłada własną organizację i zostaje jej właścicielem.
    // Rola trenera tylko na wyraźne życzenie. Właściciel nie dostaje wglądu w dane zawodników.
    zalozOrganizacje(autor,q,klucz){
      const {id,nazwa:n,trener=false}=q??{}
      return operacja(autor,klucz,['zalozOrganizacje',q],emituj=>{
        wymagaj(autor!==SYSTEM,403)
        wymagaj(idOrg(id)&&id!==PLATFORMA&&typeof trener==='boolean'&&Object.keys(q).every(k=>['id','nazwa','trener'].includes(k)))
        regula(!s.org.get(id),409,'Organizacja istnieje')
        regula(db.prepare("SELECT count(*) n FROM g_czlonkostwa WHERE konto=? AND rola='wlasciciel' AND stan='aktywne'").get(autor).n<LIMIT_ORGANIZACJI,429,'Limit organizacji na konto')
        emituj('organizacja.utworzona',id,id,{nazwa:etykieta(n)})
        emituj('czlonkostwo.nadane',id,autor,{rola:'wlasciciel'})
        if(trener)emituj('czlonkostwo.nadane',id,autor,{rola:'trener'})
      })
    },
    // Odejście z organizacji: wszystkie role konta naraz, z zamknięciem relacji i zgód.
    opuscOrganizacje(autor,q,klucz){
      const {org,powod='odejście z organizacji'}=q??{}
      return operacja(autor,klucz,['opuscOrganizacje',q],emituj=>{
        wymagaj(autor!==SYSTEM&&idOrg(org)&&org!==PLATFORMA)
        const role=s.roleWOrg.all(org,autor).map(r=>r.rola)
        regula(role.length>0,404,'Brak członkostwa')
        regula(!role.includes('wlasciciel')||s.wlasciciele.get(org).n>1,409,'Ostatni właściciel')
        const p=etykieta(powod,200)
        for(const r of s.relacjeZawodnika.all(org,autor))zakonczRelacje(emituj,org,autor,r.trener,p)
        for(const r of s.relacjeTrenera.all(org,autor))zakonczRelacje(emituj,org,r.zawodnik,autor,p)
        for(const rola of role)emituj('czlonkostwo.odebrane',org,autor,{rola,powod:p})
      })
    },
    // Zmiana trenera w jednej transakcji: stare zgody wygasają, nowych nikt nie dziedziczy.
    zmienTrenera(autor,q,klucz){
      const {org,zawodnik,z,na}=q??{}
      return operacja(autor,klucz,['zmienTrenera',q],emituj=>{
        wymagaj(idOrg(org)&&idKonta(zawodnik)&&idKonta(z)&&idKonta(na)&&z!==na)
        regula(autor===SYSTEM||operator(autor)||maRole(org,autor,ZARZADCY),403)
        regula(s.relacja.get(org,zawodnik,z)?.stan==='aktywna',404)
        regula(aktywne(org,na,'trener'),409,'Nowy trener bez roli w organizacji')
        regula(s.relacja.get(org,zawodnik,na)?.stan!=='aktywna',409,'Relacja istnieje')
        zakonczRelacje(emituj,org,zawodnik,z,'zmiana trenera')
        emituj('relacja.utworzona',org,zawodnik,{trener:na})
      })
    },
    zmienOrganizacje(autor,q,klucz){
      const {org,nazwa:n}=q??{}
      return operacja(autor,klucz,['zmienOrganizacje',q],emituj=>{
        wymagaj(idOrg(org)&&org!==PLATFORMA)
        regula(autor===SYSTEM||operator(autor)||aktywne(org,autor,'wlasciciel'),403)
        regula(s.org.get(org),404)
        emituj('organizacja.zmieniona',org,org,{nazwa:etykieta(n)})
      })
    },
    // Dopuszczenie organizacji do bramki. Jawna decyzja operatora platformy z powodem i historią.
    // Nie wynika z pakietu, z założenia organizacji ani z roli właściciela. Operator nie dopuszcza
    // organizacji, do której sam należy.
    dopusc(autor,q,klucz){
      const {org,bramka,tryb,powod}=q??{}
      return operacja(autor,klucz,['dopusc',q],emituj=>{
        regula(autor===SYSTEM||operator(autor),403,'Dopuszcza wyłącznie operator platformy')
        wymagaj(idOrg(org)&&org!==PLATFORMA&&BRAMKI.includes(bramka)&&TRYBY.includes(tryb)&&Object.keys(q).length===4)
        regula(autor===SYSTEM||!s.roleWOrg.all(org,autor).length,403,'Operator nie dopuszcza własnej organizacji')
        regula(s.org.get(org)?.stan==='aktywna',404,'Nie znaleziono organizacji')
        regula(dopuszczenie(org,bramka)?.stan!=='aktywne',409,'Organizacja już dopuszczona')
        emituj('dopuszczenie.nadane',org,org,{bramka,tryb,powod:etykieta(powod,200)})
      })
    },
    // Zawęzić dostęp może także właściciel organizacji.
    cofnijDopuszczenie(autor,q,klucz){
      const {org,bramka,powod}=q??{}
      return operacja(autor,klucz,['cofnijDopuszczenie',q],emituj=>{
        wymagaj(idOrg(org)&&BRAMKI.includes(bramka)&&Object.keys(q).length===3)
        regula(autor===SYSTEM||operator(autor)||aktywne(org,autor,'wlasciciel'),403)
        regula(dopuszczenie(org,bramka)?.stan==='aktywne',409,'Brak dopuszczenia')
        emituj('dopuszczenie.cofniete',org,org,{bramka,powod:etykieta(powod,200)})
      })
    },
    dopuszczenia(autor,org){
      wymagaj(autor===SYSTEM||czynne(autor)&&(operator(autor)||maRole(org,autor,ZARZADCY)),403)
      return db.prepare('SELECT bramka,stan,tryb,powod,wersja,czas FROM g_dopuszczenia WHERE org=? ORDER BY bramka').all(org).map(r=>({...r}))
    },
    // Zaproszenie: rola powstaje dopiero po zgodzie zapraszanego. Nadanie bez zgody zostaje
    // dla operatora, migracji i zarządców tam, gdzie konto już jest członkiem.
    zapros(autor,q,klucz){
      const {org,konto,rola}=q??{}
      return operacja(autor,klucz,['zapros',q],emituj=>{
        wymagaj(idOrg(org)&&org!==PLATFORMA&&idKonta(konto)&&ROLE.includes(rola)&&rola!=='operator'&&autor!==SYSTEM)
        zarzadca(autor,org,rola)
        regula(s.org.get(org)&&czynne(konto),404,'Nie znaleziono konta')
        regula(!aktywne(org,konto,rola),409,'Rola już nadana')
        regula(zaproszenie(org,konto,rola)?.stan!=='oczekuje',409,'Zaproszenie już czeka')
        emituj('zaproszenie.wyslane',org,konto,{rola})
      })
    },
    odpowiedzNaZaproszenie(autor,q,klucz){
      const {org,rola,tak}=q??{}
      return operacja(autor,klucz,['odpowiedzNaZaproszenie',q],emituj=>{
        wymagaj(idOrg(org)&&ROLE.includes(rola)&&typeof tak==='boolean'&&autor!==SYSTEM)
        regula(zaproszenie(org,autor,rola)?.stan==='oczekuje',404,'Brak ważnego zaproszenia')
        if(!tak)return emituj('zaproszenie.odrzucone',org,autor,{rola})
        regula(!aktywne(org,autor,rola),409)
        emituj('zaproszenie.przyjete',org,autor,{rola})
        emituj('czlonkostwo.nadane',org,autor,{rola})
      })
    },
    cofnijZaproszenie(autor,q,klucz){
      const {org,konto,rola}=q??{}
      return operacja(autor,klucz,['cofnijZaproszenie',q],emituj=>{
        wymagaj(idOrg(org)&&idKonta(konto)&&ROLE.includes(rola))
        zarzadca(autor,org,rola)
        regula(zaproszenie(org,konto,rola)?.stan==='oczekuje',404)
        emituj('zaproszenie.cofniete',org,konto,{rola})
      })
    },
    zaproszeniaKonta(konto){
      wymagaj(idKonta(konto)&&czynne(konto),403)
      return db.prepare("SELECT org,rola,autor,czas FROM g_zaproszenia WHERE konto=? AND stan='oczekuje' ORDER BY czas,org,rola").all(konto)
        .filter(z=>z.czas+WAZNOSC_ZAPROSZENIA>zegar()).map(z=>({...z,organizacja:s.org.get(z.org).nazwa,wygasa:z.czas+WAZNOSC_ZAPROSZENIA}))
    },
    zaproszeniaOrganizacji(autor,org){
      wymagaj(autor===SYSTEM||czynne(autor)&&(operator(autor)||maRole(org,autor,ZARZADCY)),403)
      return db.prepare('SELECT konto,rola,stan,autor,czas FROM g_zaproszenia WHERE org=? ORDER BY czas DESC,konto,rola LIMIT 200').all(org)
        .map(z=>({...z,stan:z.stan==='oczekuje'&&z.czas+WAZNOSC_ZAPROSZENIA<=zegar()?'wygaslo':z.stan}))
    },
    // Powiązanie konta z podmiotem dostawcy uwierzytelnienia. Przechowujemy wyłącznie skrót
    // identyfikatora podmiotu. Jedno powiązanie na podmiot, bez przepinania.
    powiazKonto(autor,q,klucz){
      const {konto,dostawca,podmiot}=q??{}
      return operacja(autor,klucz,['powiazKonto',{konto,dostawca,odcisk:odciskPodmiotu(dostawca,podmiot)}],emituj=>{
        regula(autor===SYSTEM||operator(autor),403)
        regula(s.konto.get(konto),404)
        regula(!powiazanie(dostawca,podmiot),409,'Podmiot już powiązany')
        emituj('konto.powiazane',null,konto,{dostawca,odcisk:odciskPodmiotu(dostawca,podmiot)})
      })
    },
    // Pierwsze wejście uwierzytelnionego podmiotu: konto i powiązanie w jednej transakcji.
    zarejestruj(autor,q,klucz){
      const {id,nazwa:n,dostawca,podmiot}=q??{}
      return operacja(autor,klucz,['zarejestruj',{id,nazwa:n,dostawca,odcisk:odciskPodmiotu(dostawca,podmiot)}],emituj=>{
        wymagaj(autor===SYSTEM,403)
        wymagaj(idKonta(id))
        regula(!s.konto.get(id),409,'Identyfikator zajęty')
        regula(!powiazanie(dostawca,podmiot),409,'Podmiot już powiązany')
        emituj('konto.utworzone',null,id,{nazwa:etykieta(n,48)})
        emituj('konto.powiazane',null,id,{dostawca,odcisk:odciskPodmiotu(dostawca,podmiot)})
      })
    },
    kontoPodmiotu(dostawca,podmiot){
      const p=powiazanie(dostawca,podmiot)
      return p&&czynne(p.konto)?p.konto:null
    },
    nadajRole(autor,q,klucz){
      const {org,konto,rola}=q??{}
      return operacja(autor,klucz,['nadajRole',q],emituj=>{
        wymagaj(idOrg(org)&&idKonta(konto)&&ROLE.includes(rola))
        wymagaj(rola==='operator'===(org===PLATFORMA),400,'Rola poza zakresem organizacji')
        zarzadca(autor,org,rola)
        regula(s.org.get(org)&&czynne(konto),404)
        regula(!aktywne(org,konto,rola),409,'Rola już nadana')
        emituj('czlonkostwo.nadane',org,konto,{rola})
      })
    },
    // Utrata roli zamyka zależne relacje i zgody. Historia pozostaje w dzienniku.
    odbierzRole(autor,q,klucz){
      const {org,konto,rola,powod}=q??{}
      return operacja(autor,klucz,['odbierzRole',q],emituj=>{
        wymagaj(idOrg(org)&&idKonta(konto)&&ROLE.includes(rola))
        if(autor!==konto)zarzadca(autor,org,rola)
        regula(aktywne(org,konto,rola),404,'Brak aktywnej roli')
        regula(rola!=='wlasciciel'||s.wlasciciele.get(org).n>1,409,'Ostatni właściciel')
        regula(rola!=='operator'||db.prepare("SELECT count(*) n FROM g_czlonkostwa WHERE org=? AND rola='operator' AND stan='aktywne'").get(PLATFORMA).n>1,409,'Ostatni operator')
        const p=etykieta(powod,200)
        {
          if(rola==='zawodnik')for(const r of s.relacjeZawodnika.all(org,konto))zakonczRelacje(emituj,org,konto,r.trener,'utrata roli zawodnika')
          if(rola==='trener')for(const r of s.relacjeTrenera.all(org,konto))zakonczRelacje(emituj,org,r.zawodnik,konto,'utrata roli trenera')
        }
        emituj('czlonkostwo.odebrane',org,konto,{rola,powod:p})
      })
    },
    polaczZTrenerem(autor,q,klucz){
      const {org,zawodnik,trener}=q??{}
      return operacja(autor,klucz,['polaczZTrenerem',q],emituj=>{
        wymagaj(idOrg(org)&&idKonta(zawodnik)&&idKonta(trener))
        regula(autor===SYSTEM||operator(autor)||maRole(org,autor,ZARZADCY),403)
        regula(aktywne(org,zawodnik,'zawodnik')&&aktywne(org,trener,'trener'),409,'Wymagane role zawodnika i trenera w tej organizacji')
        regula(s.relacja.get(org,zawodnik,trener)?.stan!=='aktywna',409,'Relacja istnieje')
        emituj('relacja.utworzona',org,zawodnik,{trener})
      })
    },
    rozlaczZTrenerem(autor,q,klucz){
      const {org,zawodnik,trener,powod}=q??{}
      return operacja(autor,klucz,['rozlaczZTrenerem',q],emituj=>{
        wymagaj(idOrg(org)&&idKonta(zawodnik)&&idKonta(trener))
        regula(autor===SYSTEM||autor===zawodnik||autor===trener||operator(autor)||maRole(org,autor,ZARZADCY),403)
        regula(s.relacja.get(org,zawodnik,trener)?.stan==='aktywna',404)
        const p=etykieta(powod,200)
        zakonczRelacje(emituj,org,zawodnik,trener,p)
      })
    },
    // Zgody udziela wyłącznie zawodnik. Nikt nie robi tego w jego imieniu.
    udzielZgody(autor,q,klucz){
      const {org,odbiorca,zakresy,tekst}=q??{}
      return operacja(autor,klucz,['udzielZgody',q],emituj=>{
        wymagaj(idOrg(org)&&idKonta(odbiorca)&&nazwa(tekst)&&Array.isArray(zakresy)&&zakresy.length>0&&
          new Set(zakresy).size===zakresy.length&&zakresy.every(z=>ZAKRESY.includes(z)))
        regula(autor!==SYSTEM&&s.relacja.get(org,autor,odbiorca)?.stan==='aktywna',403,'Brak aktywnej relacji')
        for(const zakres of [...zakresy].sort()){
          const p=s.zgoda.get(org,autor,odbiorca,zakres)
          regula(p?.stan!=='udzielona'||p.tekst!==tekst,409,'Zgoda już obowiązuje')
          emituj('zgoda.udzielona',org,autor,{odbiorca,zakres,wersja:(p?.wersja??0)+1,tekst})
        }
      })
    },
    cofnijZgody(autor,q,klucz){
      const {org,odbiorca,zakresy,powod='decyzja zawodnika'}=q??{}
      return operacja(autor,klucz,['cofnijZgody',q],emituj=>{
        wymagaj(idOrg(org)&&idKonta(odbiorca)&&Array.isArray(zakresy)&&zakresy.length>0&&
          new Set(zakresy).size===zakresy.length&&zakresy.every(z=>ZAKRESY.includes(z)))
        regula(autor!==SYSTEM,403)
        const p=etykieta(powod,200)
        for(const zakres of [...zakresy].sort()){
          const z=s.zgoda.get(org,autor,odbiorca,zakres)
          regula(z?.stan==='udzielona',404,'Brak obowiązującej zgody')
          emituj('zgoda.cofnieta',org,autor,{odbiorca,zakres,wersja:(z?.wersja??0)+1,powod:p})
        }
      })
    },

    // Odczyty. Rewizja rośnie przy każdej zmianie dostępu konta. Sesja One wiąże się z nią przy logowaniu.
    kontekst(konto){
      const k=s.konto.get(konto)
      wymagaj(k,404)
      return {konto:k.id,nazwa:k.nazwa,stan:k.stan,rewizja:k.rewizja,role:k.stan==='aktywne'?s.roleKonta.all(konto).map(r=>({...r})):[]}
    },
    organizacja(id){
      const o=s.org.get(id)
      wymagaj(o,404)
      return {...o}
    },
    czlonkowie(autor,org){
      wymagaj(autor===SYSTEM||czynne(autor)&&(operator(autor)||maRole(org,autor,ZARZADCY)),403)
      return db.prepare("SELECT konto,rola,wersja,czas FROM g_czlonkostwa WHERE org=? AND stan='aktywne' ORDER BY konto,rola").all(org).map(r=>({...r}))
    },
    historiaCzlonkostwa(autor,{org,konto}){
      wymagaj(autor===SYSTEM||czynne(autor)&&(autor===konto||operator(autor)||maRole(org,autor,ZARZADCY)),403)
      return log.czytaj({org,podmiot:konto,limit:5000}).filter(z=>z.typ.startsWith('czlonkostwo.'))
        .map(z=>({nr:z.nr,typ:z.typ,rola:z.dane.rola,powod:z.dane.powod??null,autor:z.autor,czas:z.czas}))
    },
    zgody(autor,{org,zawodnik}){
      wymagaj(autor===SYSTEM||czynne(autor)&&autor===zawodnik,403)
      return s.historiaZgod.all(org,zawodnik).map(r=>({...r}))
    },
    // Zdarzenia tożsamości dla skrzynki One. Odbiorcą jest podmiot zdarzenia albo trener,
    // którego ono dotyczy. Własne działania nie są powiadomieniami. Identyfikator jest stały.
    powiadomienia(konto,org){
      wymagaj(idKonta(konto)&&idOrg(org))
      if(!czynne(konto)||!s.roleWOrg.all(org,konto).length)return []
      const opis={'czlonkostwo.nadane':'Nadano rolę w organizacji','czlonkostwo.odebrane':'Odebrano rolę w organizacji',
        'relacja.utworzona':'Przypisano trenera','zaproszenie.cofniete':'Cofnięto zaproszenie','relacja.zakonczona':'Zakończono współpracę z trenerem',
        'zgoda.cofnieta':'Zgoda cofnięta przez korektę'}
      const dlaZarzadcy={'zaproszenie.przyjete':'Zaproszenie przyjęte','zaproszenie.odrzucone':'Zaproszenie odrzucone',
        'dopuszczenie.nadane':'Organizacja dopuszczona do zatwierdzania FIT','dopuszczenie.cofniete':'Cofnięto dopuszczenie do zatwierdzania FIT'}
      const zarzadza=maRole(org,konto,ZARZADCY)
      const dlaTrenera={'relacja.utworzona':'Nowy podopieczny','relacja.zakonczona':'Podopieczny zakończył współpracę',
        'zgoda.udzielona':'Zawodnik udzielił zgody','zgoda.cofnieta':'Zawodnik cofnął zgodę'}
      const lista=[]
      for(const z of db.prepare('SELECT id,typ,podmiot,autor,czas,dane FROM g_zdarzenia WHERE org=? ORDER BY nr DESC LIMIT 400').all(org)){
        if(z.autor===konto)continue
        const dane=JSON.parse(z.dane)
        if(z.podmiot===konto&&opis[z.typ]&&(z.typ!=='zgoda.cofnieta'||z.autor==='system'))lista.push({nr:z.id,typ:opis[z.typ],czas:z.czas})
        else if((dane.trener===konto||dane.odbiorca===konto)&&dlaTrenera[z.typ])lista.push({nr:z.id,typ:dlaTrenera[z.typ],czas:z.czas})
        else if(zarzadza&&dlaZarzadcy[z.typ])lista.push({nr:z.id,typ:dlaZarzadcy[z.typ],czas:z.czas})
        if(lista.length===50)break
      }
      return lista
    },
    spis(autor){
      wymagaj(autor===SYSTEM,403)
      return {konta:db.prepare('SELECT id FROM g_konta ORDER BY id').all().map(x=>x.id),
        organizacje:db.prepare('SELECT id FROM g_organizacje WHERE id<>? ORDER BY id').all(PLATFORMA).map(x=>x.id)}
    },
    trenerzy(autor,{org,zawodnik}){
      wymagaj(autor===SYSTEM||czynne(autor)&&(autor===zawodnik||operator(autor)||maRole(org,autor,ZARZADCY)),403)
      return s.relacjeZawodnika.all(org,zawodnik).map(r=>r.trener)
    },
    podopieczni(trener,org,zakres){
      wymagaj(ZAKRESY.includes(zakres))
      if(!czynne(trener)||!aktywne(org,trener,'trener'))return []
      return s.relacjeTrenera.all(org,trener).map(r=>r.zawodnik)
        .filter(z=>czynne(z)&&aktywne(org,z,'zawodnik')&&s.zgoda.get(org,z,trener,zakres)?.stan==='udzielona')
    },
    // Jedyna decyzja o dostępie. Rozstrzyga wyłącznie w ramach wskazanej aktywnej roli:
    // konto z rolą trenera i zawodnika nie łączy uprawnień obu ról w jednej sesji.
    // Rola zarządcza nie daje wglądu w dane zawodnika.
    moze({konto,org,rola,akcja,cel,zakres}){
      const nie=powod=>({ok:false,powod})
      if(!idKonta(konto)||!idOrg(org)||!AKCJE.includes(akcja))return nie('poza kontraktem')
      if(!ROLE.includes(rola))return nie('brak aktywnej roli')
      if(!czynne(konto))return nie('konto niedostępne')
      if(s.org.get(org)?.stan!=='aktywna'&&org!==PLATFORMA)return nie('brak organizacji')
      if(!aktywne(org,konto,rola))return nie('brak roli')
      if(!zdolnosci[rola].includes(akcja))return nie('rola bez tej zdolności')
      if(akcja.startsWith('wlasne.')||akcja==='zgoda.zarzadzaj'){
        return cel===undefined||cel===konto?{ok:true,powod:'wlasne'}:nie('cudze dane')
      }
      if(Object.hasOwn(bramkaAkcji,akcja)){
        if(cel!==konto)return nie('cudze dane')
        const d=dopuszczenie(org,bramkaAkcji[akcja])
        return d?.stan==='aktywne'&&TRYBY.includes(d.tryb)?{ok:true,powod:'dopuszczenie organizacji'}:nie('organizacja bez dopuszczenia')
      }
      if(akcja.startsWith('podopieczny.')){
        const z=zakresAkcji[akcja]??zakres
        if(!idKonta(cel)||!ZAKRESY.includes(z))return nie('poza kontraktem')
        if(!czynne(cel)||!aktywne(org,cel,'zawodnik'))return nie('zawodnik niedostępny')
        if(s.relacja.get(org,cel,konto)?.stan!=='aktywna')return nie('brak relacji')
        if(s.zgoda.get(org,cel,konto,z)?.stan!=='udzielona')return nie('brak zgody')
        return {ok:true,powod:'relacja i zgoda'}
      }
      return {ok:true,powod:'rola'}
    },
    zdolnosciRoli:rola=>[...(zdolnosci[Object.hasOwn(zdolnosci,rola)?rola:'']??[])],

    zdarzenia:log.czytaj,
    sprawdz:log.sprawdzLancuch,
    stan:log.stan,
    migawka,
    // Projekcje odtworzone z samego dziennika muszą być identyczne z bieżącymi.
    odtworz(){
      return transakcja(()=>{
        const przed=migawka()
        for(const t of TABELE.toReversed())db.exec('DELETE FROM '+t)
        for(const z of log.wszystkie())zastosuj(z)
        const po=migawka()
        wymagaj(przed===po,500,'Projekcja niezgodna z dziennikiem')
        return {zdarzenia:log.stan().nr,skrot:skrot(po)}
      })
    },
    // Numer ostatniego zdarzenia. Tani znacznik zmiany dla modułów, które trzymają widok tożsamości w pamięci.
    glowa(){return log.stan().nr},
    zamknij(){db.close()},
    // Wyłącznie dla próbnej migracji uruchamianej przez serwer.
    razem(autor,fn){
      wymagaj(autor===SYSTEM,403)
      return transakcja(fn)
    },
    odnotujMigracje(autor,q,klucz){
      const {zrodlo,klucz:rekord,skrot:odcisk}=q??{}
      return operacja(autor,klucz,['odnotujMigracje',q],emituj=>{
        wymagaj(autor===SYSTEM,403)
        wymagaj(!api.migracja(zrodlo,rekord),409,'Rekord już przeniesiony')
        emituj('migracja.rekord',null,'system',{zrodlo,klucz:rekord,skrot:odcisk})
      })
    },
    przeniesZgode(autor,q,klucz){
      const {org,zawodnik,odbiorca,zakresy,tekst}=q??{}
      return operacja(autor,klucz,['przeniesZgode',q],emituj=>{
        wymagaj(autor===SYSTEM,403)
        wymagaj(idOrg(org)&&idKonta(zawodnik)&&idKonta(odbiorca)&&nazwa(tekst)&&Array.isArray(zakresy)&&zakresy.length>0&&
          new Set(zakresy).size===zakresy.length&&zakresy.every(z=>ZAKRESY.includes(z)))
        wymagaj(s.relacja.get(org,zawodnik,odbiorca)?.stan==='aktywna',409,'Brak aktywnej relacji')
        for(const zakres of [...zakresy].sort()){
          wymagaj(!s.zgoda.get(org,zawodnik,odbiorca,zakres),409,'Zgoda ma już historię')
          emituj('zgoda.udzielona',org,zawodnik,{odbiorca,zakres,wersja:1,tekst})
        }
      })
    },
    // Korekta migracji: wyłącznie cofa zgodę, której bieżąca wersja pochodzi z migracji
    // (wskazany tekst). Nigdy niczego nie udziela. Historia wersji zostaje.
    skorygujZgode(autor,q,klucz){
      const {org,zawodnik,odbiorca,zakres,tekst,powod}=q??{}
      return operacja(autor,klucz,['skorygujZgode',q],emituj=>{
        wymagaj(autor===SYSTEM,403)
        wymagaj(idOrg(org)&&idKonta(zawodnik)&&idKonta(odbiorca)&&ZAKRESY.includes(zakres)&&nazwa(tekst))
        const z=s.zgoda.get(org,zawodnik,odbiorca,zakres)
        wymagaj(z?.stan==='udzielona'&&z.tekst===tekst,409,'Zgoda nie pochodzi z korygowanej migracji')
        emituj('zgoda.cofnieta',org,zawodnik,{odbiorca,zakres,wersja:z.wersja+1,powod:etykieta(powod,200)})
      })
    },
    poprawMigracje(autor,q,klucz){
      const {zrodlo,klucz:rekord,skrot:odcisk,powod}=q??{}
      return operacja(autor,klucz,['poprawMigracje',q],emituj=>{
        wymagaj(autor===SYSTEM,403)
        const stary=api.migracja(zrodlo,rekord)
        wymagaj(stary&&stary!==odcisk,409,'Brak rekordu do korekty')
        emituj('migracja.korekta',null,'system',{zrodlo,klucz:rekord,skrot:odcisk,powod})
      })
    },
    odnotujDecyzje(autor,q,klucz){
      const {zrodlo,klucz:rekord,decyzja,powod}=q??{}
      return operacja(autor,klucz,['odnotujDecyzje',q],emituj=>{
        wymagaj(autor===SYSTEM,403)
        wymagaj(!db.prepare('SELECT 1 FROM g_decyzje WHERE zrodlo=? AND klucz=?').get(zrodlo,rekord),409,'Decyzja już zapisana')
        emituj('migracja.decyzja',null,'system',{zrodlo,klucz:rekord,decyzja,powod})
      })
    },
    decyzjeMigracji(autor){
      wymagaj(autor===SYSTEM||czynne(autor)&&operator(autor),403)
      return db.prepare('SELECT zrodlo,klucz,decyzja,powod,czas FROM g_decyzje ORDER BY zrodlo,klucz').all().map(r=>({...r}))
    },
    // Zakresy, których migracja nie przeniosła, bo pierwotna zgoda ich nie dokumentowała.
    doPotwierdzenia(autor,{org}){
      wymagaj(autor!==SYSTEM&&czynne(autor),403)
      return db.prepare("SELECT klucz FROM g_decyzje WHERE decyzja='wymaga-potwierdzenia' AND klucz LIKE ? ORDER BY klucz").all('zgoda/'+org+'/'+autor+'/%')
        .map(r=>r.klucz.split('/')).filter(c=>c.length===5&&c[1]===org&&c[2]===autor)
        .map(([,,,odbiorca,zakres])=>({odbiorca,zakres}))
        .filter(x=>s.relacja.get(org,autor,x.odbiorca)?.stan==='aktywna'&&!s.zgoda.get(org,autor,x.odbiorca,x.zakres))
    },
    migracja:(zrodlo,klucz)=>db.prepare('SELECT skrot FROM g_migracje WHERE zrodlo=? AND klucz=?').get(zrodlo,klucz)?.skrot??null
  }
  function migawka(){
    return JSON.stringify(TABELE.map(t=>db.prepare('SELECT * FROM '+t+' ORDER BY '+PORZADEK[t]).all()))
  }
  if(!s.org.get(PLATFORMA)){
    transakcja(()=>{
      const z=log.dopisz({id:skrot('genesis:platforma'),typ:'organizacja.utworzona',schemat:SCHEMAT,org:PLATFORMA,
        podmiot:PLATFORMA,autor:'system',czas:zegar(),dane:{nazwa:'Platforma BiegaMy'},zadanie:null})
      if(z)zastosuj(z)
    })
  }
  return api
}
const PORZADEK={g_konta:'id',g_organizacje:'id',g_czlonkostwa:'org,konto,rola',g_relacje:'org,zawodnik,trener',
  g_zgody:'org,zawodnik,odbiorca,zakres,wersja',g_migracje:'zrodlo,klucz',g_decyzje:'zrodlo,klucz',g_zaproszenia:'org,konto,rola',g_powiazania:'dostawca,odcisk',g_dopuszczenia:'org,bramka'}
const TABELE=Object.keys(PORZADEK)
function schemat(db){
  db.exec(`
    CREATE TABLE g_konta(id TEXT PRIMARY KEY,nazwa TEXT NOT NULL,stan TEXT NOT NULL CHECK(stan IN('aktywne','zawieszone')),rewizja INTEGER NOT NULL) STRICT;
    CREATE TABLE g_organizacje(id TEXT PRIMARY KEY,nazwa TEXT NOT NULL,stan TEXT NOT NULL) STRICT;
    CREATE TABLE g_czlonkostwa(org TEXT NOT NULL REFERENCES g_organizacje(id),konto TEXT NOT NULL REFERENCES g_konta(id),rola TEXT NOT NULL,
      stan TEXT NOT NULL CHECK(stan IN('aktywne','odebrane')),wersja INTEGER NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,konto,rola)) STRICT;
    CREATE TABLE g_relacje(org TEXT NOT NULL REFERENCES g_organizacje(id),zawodnik TEXT NOT NULL REFERENCES g_konta(id),trener TEXT NOT NULL REFERENCES g_konta(id),
      stan TEXT NOT NULL CHECK(stan IN('aktywna','zakonczona')),wersja INTEGER NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,zawodnik,trener)) STRICT;
    CREATE TABLE g_zgody(org TEXT NOT NULL,zawodnik TEXT NOT NULL,odbiorca TEXT NOT NULL,zakres TEXT NOT NULL,wersja INTEGER NOT NULL,
      stan TEXT NOT NULL CHECK(stan IN('udzielona','cofnieta')),czas INTEGER NOT NULL,tekst TEXT NOT NULL,
      PRIMARY KEY(org,zawodnik,odbiorca,zakres,wersja),FOREIGN KEY(org,zawodnik,odbiorca) REFERENCES g_relacje(org,zawodnik,trener)) STRICT;
    CREATE TABLE g_migracje(zrodlo TEXT NOT NULL,klucz TEXT NOT NULL,skrot TEXT NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(zrodlo,klucz)) STRICT;`)
}
export {ROLE,ZAKRESY,PLATFORMA,DECYZJE,BRAMKI,TRYBY,blad}
