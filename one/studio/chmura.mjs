// Business Cloud: operator widzi organizacje, pakiety, limity, wersje, wdrożenia i zgłoszenia. Osób nie widzi nigdy.
// Cen tu nie ma i nic się nie sprzedaje. Dostęp wsparcia otwiera właściciel, na czas, a każde spojrzenie zostawia ślad.
import {wymagaj,pola,tekst,liczba,zListy,kluczOk,dzienOk,wPolsce,roznicaDni} from './wspolne.mjs'
import {WERSJA} from './kontrakt.mjs'

export const WYDANIE='studio-os-3'
const ETAPY=['rozmowa','umowa','konfiguracja','szkolenie','dzialajace','wstrzymane'],BILETY=['nowy','w toku','czeka na klub','zamkniety'],GRANICE=['stanowisk','lokalizacji','urzadzen','klientow']
export function chmuraStudia(db,{zegar,dziennik,obiekt,karnety,urzadzenia,produkt}){
  db.exec(`CREATE TABLE IF NOT EXISTS studio_granice(pakiet TEXT PRIMARY KEY,stanowisk INTEGER,lokalizacji INTEGER,urzadzen INTEGER,klientow INTEGER,proba_dni INTEGER NOT NULL,wersja INTEGER NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS studio_abonamenty(org TEXT PRIMARY KEY,stan TEXT NOT NULL,od TEXT NOT NULL,do TEXT,etap TEXT NOT NULL,uwaga TEXT NOT NULL,wersja INTEGER NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS studio_bilety(org TEXT NOT NULL,id TEXT NOT NULL,tytul TEXT NOT NULL,pilnosc TEXT NOT NULL,stan TEXT NOT NULL,zglosil TEXT,czas INTEGER NOT NULL,zmieniono INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_bilety_wpisy(nr INTEGER PRIMARY KEY,org TEXT NOT NULL,bilet TEXT NOT NULL,strona TEXT NOT NULL,tekst TEXT NOT NULL,kto TEXT,czas INTEGER NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS studio_dostep(org TEXT NOT NULL,id TEXT NOT NULL,powod TEXT NOT NULL,minuty INTEGER NOT NULL,stan TEXT NOT NULL,poprosil TEXT,decyzja TEXT,czas INTEGER NOT NULL,do INTEGER,PRIMARY KEY(org,id)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_dostep_slad(nr INTEGER PRIMARY KEY,org TEXT NOT NULL,dostep TEXT NOT NULL,co TEXT NOT NULL,czas INTEGER NOT NULL) STRICT`)
  const START={trainer:[4,1,4,60],studio:[15,1,15,300],gym:[60,2,40,1500],smart:[120,3,150,3000],arena:[120,3,200,3000],enterprise:[null,null,null,null]}
  for(const [id,g] of Object.entries(START))db.prepare('INSERT OR IGNORE INTO studio_granice VALUES(?,?,?,?,?,30,1)').run(id,...g)
  const dzis=()=>wPolsce(zegar()).dzien,granice=p=>db.prepare('SELECT * FROM studio_granice WHERE pakiet=?').get(p),abon=org=>db.prepare('SELECT * FROM studio_abonamenty WHERE org=?').get(org)
  const uzycie=org=>({stanowisk:obiekt.stanowiska(org).filter(s=>!s.wycofane).length,lokalizacji:obiekt.lokalizacje(org).filter(l=>!l.zamknieta).length,urzadzen:urzadzenia.wszystkie(org).length})
  // Przekroczenie nie wyłącza niczego, co już działa. Zatrzymuje tylko dodanie następnej rzeczy.
  function zmiesci(k,co){
    const g=granice(produkt.pakietOrg(k.org).id)?.[co]
    wymagaj(g===null||g===undefined||uzycie(k.org)[co]<g,409,'Pakiet obejmuje najwyżej '+g+' ('+co+'). Istniejące działają dalej.')
  }
  const orgOk=(k,id)=>{const o=k.port.organizacje().find(x=>x.id===id);wymagaj(o,404);return o}
  const wpisy=(org,b)=>db.prepare('SELECT * FROM studio_bilety_wpisy WHERE org=? AND bilet=? ORDER BY nr').all(org,b).map(w=>({strona:w.strona,tekst:w.tekst,czas:w.czas}))
  const bilet=(org,id)=>{const b=db.prepare('SELECT * FROM studio_bilety WHERE org=? AND id=?').get(org,String(id));wymagaj(b,404);return b}
  const zmienBilet=(b,stan)=>db.prepare('UPDATE studio_bilety SET stan=?,zmieniono=? WHERE org=? AND id=?').run(stan,zegar(),b.org,b.id)
  const slad=(org,id,co)=>db.prepare('INSERT INTO studio_dostep_slad(org,dostep,co,czas) VALUES(?,?,?,?)').run(org,id,co,zegar())
  const widokDostepu=x=>({id:x.id,powod:x.powod,minuty:x.minuty,stan:x.stan==='otwarty'&&x.do<=zegar()?'zakonczony':x.stan,czas:x.czas,do:x.do,slad:db.prepare('SELECT co,czas FROM studio_dostep_slad WHERE org=? AND dostep=? ORDER BY nr').all(x.org,x.id)})
  const polecenia={
    chmura:['O',null,(k,q)=>{
      pola(q)
      const l=k.port.organizacje()
      return {wydanie:WYDANIE,kontraktUrzadzen:WERSJA,granice:db.prepare('SELECT * FROM studio_granice').all(),organizacje:l.map(o=>{
        const a=abon(o.id),p=produkt.pakietOrg(o.id),u=uzycie(o.id),ur=urzadzenia.wszystkie(o.id),g=granice(p.id)
        return {id:o.id,nazwa:o.nazwa,pakiet:p.id,nazwaPakietu:p.nazwa,...u,klientow:o.zuzycie?.klienci??null,granice:g?Object.fromEntries(GRANICE.map(x=>[x,g[x]])):null,przekroczone:g?Object.keys(u).filter(x=>g[x]!==null&&u[x]>g[x]):[],sparowanych:ur.filter(x=>x.zeton).length,naLinii:ur.filter(x=>urzadzenia.stanUrzadzenia(x)).length,
          abonament:a?{stan:a.stan,od:a.od,do:a.do,etap:a.etap,uwaga:a.uwaga,wersja:a.wersja,dniProby:a.stan==='proba'&&a.do?roznicaDni(dzis(),a.do):null}:null,biletow:db.prepare("SELECT COUNT(*) AS n FROM studio_bilety WHERE org=? AND stan<>'zamkniety'").get(o.id).n,domena:db.prepare('SELECT domena FROM studio_witryna WHERE org=?').get(o.id)?.domena??null}
      })}
    }],
    zapiszGranice:['O',null,(k,q)=>{
      pola(q,'pakiet probaDni wersja '+GRANICE.join(' '))
      wymagaj(db.prepare('SELECT 1 FROM studio_pakiety WHERE id=?').get(String(q.pakiet)),404)
      const g=GRANICE.map(x=>q[x]===null?null:liczba(q[x],1,1e6))
      db.prepare('INSERT OR REPLACE INTO studio_granice VALUES(?,?,?,?,?,?,?)').run(q.pakiet,...g,liczba(q.probaDni,0,365),obiekt.wersja(granice(q.pakiet)?.wersja??0,q))
      dziennik(k,'granice.pakietu',q.pakiet)
      return true
    }],
    // Stan umowy klubu z platformą. Zapis porządkowy: niczego nie nalicza i niczego sam nie wyłącza.
    zapiszAbonament:['O',null,(k,q)=>{
      pola(q,'org stan od etap uwaga wersja','do')
      orgOk(k,q.org)
      const koniec=q.do===undefined||q.do===null?null:dzienOk(q.do)
      wymagaj(!koniec||koniec>=dzienOk(q.od))
      db.prepare('INSERT OR REPLACE INTO studio_abonamenty VALUES(?,?,?,?,?,?,?)').run(q.org,zListy(q.stan,['proba','czynny','wstrzymany','zakonczony']),dzienOk(q.od),koniec,zListy(q.etap,ETAPY),tekst(q.uwaga,300,0),obiekt.wersja(abon(q.org)?.wersja??0,q))
      dziennik(k,'abonament',q.org)
      return true
    }],
    zgloszeniaPlatformy:['O',null,(k,q)=>{
      pola(q)
      const n=new Map(k.port.organizacje().map(o=>[o.id,o.nazwa]))
      return db.prepare('SELECT * FROM studio_bilety ORDER BY zmieniono DESC LIMIT 200').all().map(b=>({org:b.org,nazwa:n.get(b.org)??'Dawna organizacja',id:b.id,tytul:b.tytul,pilnosc:b.pilnosc,stan:b.stan,czas:b.czas,wpisy:wpisy(b.org,b.id)}))
    }],
    odpowiedzNaBilet:['O',null,(k,q)=>{
      pola(q,'org id tekst stan')
      const b=bilet(q.org,q.id)
      db.prepare('INSERT INTO studio_bilety_wpisy(org,bilet,strona,tekst,kto,czas) VALUES(?,?,?,?,?,?)').run(b.org,b.id,'platforma',tekst(q.tekst,1000,2),k.konto,zegar())
      zmienBilet(b,zListy(q.stan,BILETY))
      return true
    }],
    mojeBilety:['WMA',null,(k,q)=>{pola(q);return db.prepare('SELECT * FROM studio_bilety WHERE org=? ORDER BY zmieniono DESC LIMIT 60').all(k.org).map(b=>({id:b.id,tytul:b.tytul,pilnosc:b.pilnosc,stan:b.stan,czas:b.czas,wpisy:wpisy(k.org,b.id)}))}],
    zglosDoPlatformy:['WMA',null,(k,q)=>{
      pola(q,'klucz tytul tekst pilnosc')
      const id=kluczOk(q.klucz)
      if(db.prepare('SELECT 1 FROM studio_bilety WHERE org=? AND id=?').get(k.org,id))return {id}
      // Zgłoszenie czyta ktoś spoza klubu, więc nazwisko klienta nie może tam trafić.
      const t=tekst(q.tytul,120,3),tresc=tekst(q.tekst,1000,3),male=(t+' '+tresc).toLocaleLowerCase('pl')
      wymagaj(!k.port.klienci().some(o=>o.nazwa.length>4&&male.includes(o.nazwa.toLocaleLowerCase('pl'))),400,'Opisz sprawę bez nazwisk klientów. To zgłoszenie czyta platforma.')
      obiekt.transakcja(()=>{
        db.prepare("INSERT INTO studio_bilety VALUES(?,?,?,?,'nowy',?,?,?)").run(k.org,id,t,zListy(q.pilnosc,['niska','zwykla','pilna']),k.konto,zegar(),zegar())
        db.prepare('INSERT INTO studio_bilety_wpisy(org,bilet,strona,tekst,kto,czas) VALUES(?,?,?,?,?,?)').run(k.org,id,'klub',tresc,k.konto,zegar())
      })
      dziennik(k,'zgloszenie.platforma','')
      return {id}
    }],
    poprosODostep:['O',null,(k,q)=>{
      pola(q,'klucz org powod minuty')
      orgOk(k,q.org)
      wymagaj(!db.prepare("SELECT 1 FROM studio_dostep WHERE org=? AND (stan='czeka' OR stan='otwarty' AND do>?)").get(q.org,zegar()),409,'Prośba do tego klubu już czeka albo dostęp jest otwarty.')
      db.prepare("INSERT INTO studio_dostep VALUES(?,?,?,?,'czeka',?,NULL,?,NULL)").run(q.org,kluczOk(q.klucz),tekst(q.powod,200,5),liczba(q.minuty,15,240),k.konto,zegar())
      dziennik({...k,org:q.org},'wsparcie.prosba','')
      return {id:q.klucz}
    }],
    dostepWsparcia:['W',null,(k,q)=>{pola(q);return db.prepare('SELECT * FROM studio_dostep WHERE org=? ORDER BY czas DESC LIMIT 30').all(k.org).map(widokDostepu)}],
    decyzjaODostepie:['W',null,(k,q)=>{
      pola(q,'id zgoda')
      wymagaj(typeof q.zgoda==='boolean')
      const x=db.prepare('SELECT * FROM studio_dostep WHERE org=? AND id=?').get(k.org,String(q.id))
      wymagaj(x,404)
      // Zgodę można cofnąć w każdej chwili. Drugi raz otworzyć się nie da, potrzebna jest nowa prośba.
      wymagaj(x.stan==='czeka'||x.stan==='otwarty'&&!q.zgoda,409)
      db.prepare('UPDATE studio_dostep SET stan=?,decyzja=?,do=? WHERE org=? AND id=?').run(q.zgoda?'otwarty':x.stan==='czeka'?'odmowa':'cofniety',k.konto,q.zgoda?zegar()+x.minuty*60000:x.do,k.org,x.id)
      dziennik(k,q.zgoda?'wsparcie.zgoda':'wsparcie.odmowa','')
      return true
    }],
    mojeDostepy:['O',null,(k,q)=>{pola(q);const n=new Map(k.port.organizacje().map(o=>[o.id,o.nazwa]));return db.prepare('SELECT * FROM studio_dostep ORDER BY czas DESC LIMIT 60').all().map(x=>({org:x.org,nazwa:n.get(x.org)??'Dawna organizacja',...widokDostepu(x)}))}],
    // Zakres jest stały: konfiguracja i urządzenia. Klientów, personelu i pieniędzy nie ma tu nawet na zgodę właściciela.
    podgladWsparcia:['O',null,(k,q)=>{
      pola(q,'org id')
      const x=db.prepare("SELECT * FROM studio_dostep WHERE org=? AND id=? AND stan='otwarty' AND do>?").get(String(q.org),String(q.id),zegar())
      wymagaj(x,403,'Ten dostęp nie jest otwarty.')
      slad(x.org,x.id,'konfiguracja i urządzenia')
      return {do:x.do,lokalizacje:obiekt.lokalizacje(x.org).map(l=>({nazwa:l.nazwa,otwarte:l.otwarte,zamknieta:l.zamknieta})),stanowiska:obiekt.stanowiska(x.org).filter(s=>!s.wycofane).map(s=>({id:s.id,nazwa:s.nazwa,rodzaj:s.rodzaj,wylaczone:obiekt.wylaczone(x.org).has(s.id)})),oferta:karnety.produkty(x.org).map(p=>({nazwa:p.nazwa,typ:p.typ,dni:p.dni,wejscia:p.wejscia,aktywny:!!p.aktywny})),ustawienia:karnety.ustawienia(x.org),funkcje:produkt.funkcje(x.org),
        urzadzenia:urzadzenia.wszystkie(x.org).map(u=>({nazwa:u.nazwa,rola:u.rola,sparowane:!!u.zeton,polaczone:!!urzadzenia.stanUrzadzenia(u)}))}
    }]
  }
  return {polecenia,zmiesci,granice,uzycie}
}
