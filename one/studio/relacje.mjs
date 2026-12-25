// Relacje z klientami: zapytania, próby, pierwsze 30 dni, opiekun, ankiety, polecenia i podpowiedzi kontaktu.
// Studio OS nigdy niczego nie wysyła. Podpowiedź to powód i szkic słów, a rozmowę prowadzi człowiek.
// Zdrowia, treningów i samopoczucia te reguły nie znają: widzą wizyty, karnety i to, co osoba sama powiedziała studiu.
import {randomBytes} from 'node:crypto'
import {wymagaj,pola,tekst,liczba,zListy,kluczOk,dzienOk,dodajDni,wPolsce,roznicaDni,numer} from './wspolne.mjs'

export const ETAPY=Object.freeze({nowy:'Nowe zapytanie',rozmowa:'Po rozmowie',umowiony:'Umówiona próba',proba:'Po próbie',oferta:'Dostał ofertę',klient:'Został klientem',nie:'Nie teraz'})
export const ZRODLA=Object.freeze({telefon:'Telefon',strona:'Strona',recepcja:'Wizyta w klubie',polecenie:'Polecenie',wydarzenie:'Wydarzenie',firma:'Firma',inne:'Inne'})
const KONTAKTY=['telefon','wiadomosc','spotkanie','oferta','notatka'],PRZECHOWANIE_DNI=365,PROG=5
const ZDROWIE=/\b(chor[oyau]|ci[aą]ż|kontuzj|operacj|lek[iaó]|nadci[sś]n|cukrzyc|depresj|diagnoz|rehabilit|b[oó]l\b|serc)/i
export function relacjeStudia(db,{zegar,dziennik,obiekt,karnety}){
  db.exec(`CREATE TABLE IF NOT EXISTS studio_leady(org TEXT NOT NULL,id TEXT NOT NULL,nazwa TEXT NOT NULL,kontakt TEXT NOT NULL,zrodlo TEXT NOT NULL,etap TEXT NOT NULL,opiekun TEXT,zgoda_kontakt INTEGER NOT NULL,zgoda_oferty INTEGER NOT NULL,konto TEXT,polecil TEXT,nastepny TEXT,powod TEXT,proba TEXT,utworzono INTEGER NOT NULL,zmieniono INTEGER NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_leady_wpisy(nr INTEGER PRIMARY KEY,org TEXT NOT NULL,lead TEXT NOT NULL,rodzaj TEXT NOT NULL,tekst TEXT NOT NULL,kto TEXT,czas INTEGER NOT NULL) STRICT;
  CREATE INDEX IF NOT EXISTS studio_leady_wpisy_leada ON studio_leady_wpisy(org,lead);
  CREATE TABLE IF NOT EXISTS studio_opiekunowie(org TEXT NOT NULL,konto TEXT NOT NULL,opiekun TEXT NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,konto)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_ankiety(org TEXT NOT NULL,id TEXT NOT NULL,pytanie TEXT NOT NULL,do TEXT NOT NULL,aktywna INTEGER NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_odpowiedzi(org TEXT NOT NULL,ankieta TEXT NOT NULL,konto TEXT NOT NULL,ocena INTEGER NOT NULL,uwaga TEXT NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,ankieta,konto)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_polecenia(org TEXT NOT NULL,konto TEXT NOT NULL,kod TEXT NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,konto)) STRICT;
  CREATE UNIQUE INDEX IF NOT EXISTS studio_polecenia_kod ON studio_polecenia(org,kod)`)
  const dzis=()=>wPolsce(zegar()).dzien
  const lead=(org,id)=>{const x=db.prepare('SELECT * FROM studio_leady WHERE org=? AND id=?').get(org,String(id));wymagaj(x,404);return x}
  // Zapytanie, z którego nic nie wyszło, znika samo po roku od ostatniej zmiany.
  function sprzataj(org){
    const stare=zegar()-PRZECHOWANIE_DNI*86400000
    db.prepare('DELETE FROM studio_leady_wpisy WHERE org=? AND lead IN (SELECT id FROM studio_leady WHERE org=? AND zmieniono<?)').run(org,org,stare)
    db.prepare('DELETE FROM studio_leady WHERE org=? AND zmieniono<?').run(org,stare)
  }
  const wpis=(k,id,rodzaj,t)=>db.prepare('INSERT INTO studio_leady_wpisy(org,lead,rodzaj,tekst,kto,czas) VALUES(?,?,?,?,?,?)').run(k.org,id,rodzaj,t,k.konto,zegar())
  const bezZdrowia=t=>{wymagaj(!ZDROWIE.test(t),400,'Nie zapisuj tu zdrowia. Takie rozmowy zostają między klientem a trenerem.');return t}
  const pracownikOk=(k,konto)=>wymagaj(k.port.konta().some(o=>o.konto===konto&&o.role.some(r=>['wlasciciel','pracownik','trener'].includes(r))),404)
  const widok=(k,x)=>({id:x.id,nazwa:x.nazwa,kontakt:x.kontakt,zrodlo:x.zrodlo,etap:x.etap,opiekun:x.opiekun?k.port.nazwaKonta(x.opiekun):null,zgodaKontakt:!!x.zgoda_kontakt,zgodaOferty:!!x.zgoda_oferty,konto:x.konto,zPolecenia:!!x.polecil,nastepny:x.nastepny,powod:x.powod,proba:x.proba,utworzono:x.utworzono,zmieniono:x.zmieniono,wersja:x.wersja})
  const wszedzie=k=>({...k,miejsca:obiekt.lokalizacje(k.org).map(l=>l.id)})
  function wizyty(k){
    const m=new Map()
    for(const w of karnety.wejsciaDnia(wszedzie(k),'2000-01-01',dzis())){const l=m.get(w.konto)??[];l.push(w.dzien);m.set(w.konto,l)}
    for(const l of m.values())l.sort()
    return m
  }
  // Początek to pierwszy karnet albo pierwsza wizyta, cokolwiek było wcześniej.
  function poczatki(k,w=wizyty(k)){
    const m=new Map()
    for(const x of karnety.wszystkieKarnety(k.org))if(!x.anulowany&&(!m.has(x.konto)||x.od<m.get(x.konto)))m.set(x.konto,x.od)
    for(const [konto,l] of w)if(!m.has(konto)||l[0]<m.get(konto))m.set(konto,l[0])
    return m
  }
  function pierwszeDni(k){
    const w=wizyty(k),p=poczatki(k,w),d=dzis(),zapisani=new Set(k.port.zajecia().filter(z=>z.data>=d&&!z.odwolany).flatMap(z=>z.lista))
    return k.port.klienci().filter(o=>p.has(o.id)&&p.get(o.id)<=d&&roznicaDni(p.get(o.id),d)<30).map(o=>{
      const dzien=roznicaDni(p.get(o.id),d)+1,ile=(w.get(o.id)??[]).length,zapisany=zapisani.has(o.id)
      const kroki=[['wizyta','Pierwsza wizyta',ile>0],['druga','Druga wizyta w dwa tygodnie',ile>1],['zapis','Ma coś w kalendarzu',zapisany],['rytm','Cztery wizyty w miesiącu',ile>3]].map(([id,nazwa,gotowe])=>({id,nazwa,gotowe}))
      return {konto:o.id,nazwa:o.nazwa,dzien,wizyt:ile,kroki,uwaga:!ile&&dzien>5||ile===1&&dzien>14&&!zapisany}
    }).sort((a,b)=>Number(b.uwaga)-Number(a.uwaga)||a.dzien-b.dzien)
  }
  // Powód, dowód i szkic. Bez zgody na opiekę osoba nie pojawia się na liście w ogóle.
  function podpowiedzi(k,{wygasajace,opieka}){
    const d=dzis(),l=[],nie=new Set(k.port.klienci().filter(o=>!obiekt.karta(k.org,o.id).opieka).map(o=>o.id)),imie=n=>n.split(' ')[0]
    const ost=new Map(db.prepare('SELECT konto,MAX(czas) AS czas FROM studio_kontakty WHERE org=? GROUP BY konto').all(k.org).map(x=>[x.konto,x.czas]))
    const dodaj=(o,rodzaj,powod,szkic)=>{if(!nie.has(o.konto)&&!(zegar()-(ost.get(o.konto)??0)<7*86400000)&&!l.some(x=>x.konto===o.konto))l.push({konto:o.konto,nazwa:o.nazwa,rodzaj,powod,szkic})}
    for(const o of pierwszeDni(k).filter(o=>o.uwaga))dodaj(o,'pierwsze-dni','Dzień '+o.dzien+' z trzydziestu, wizyt: '+o.wizyt,'Dzień dobry, '+imie(o.nazwa)+'. Jak wrażenia po starcie? Chętnie pokażemy studio i pomożemy wybrać spokojną porę.')
    for(const o of wygasajace.filter(o=>!o.nastepny))dodaj(o,'koniec-karnetu',o.karnet+' do '+o.do,'Dzień dobry, '+imie(o.nazwa)+'. Karnet kończy się '+o.do+'. Czy przygotować następny taki sam, czy porozmawiamy o innym?')
    for(const o of opieka)dodaj(o,'przerwa','Zwykle co '+o.rytm+' dni, teraz '+o.bezWizyty,'Dzień dobry, '+imie(o.nazwa)+'. Dawno się nie widzieliśmy. Miejsce na zajęciach czeka, gdy tylko będzie pora.')
    for(const o of niewykorzystane(k))dodaj(o,'pakiet','Zostało '+o.zostalo+' z '+o.wejscia+' wejść, ważne do '+o.do,'Dzień dobry, '+imie(o.nazwa)+'. W pakiecie czeka jeszcze '+o.zostalo+' wejść do '+o.do+'. Pomóc znaleźć termin?')
    return l.slice(0,40)
  }
  // Pakiet, z którego w tym tempie nie da się skorzystać do końca ważności.
  function niewykorzystane(k){
    const nazwy=new Map(k.port.klienci().map(x=>[x.id,x.nazwa])),d=dzis()
    return karnety.wszystkieKarnety(k.org).filter(w=>w.wejscia!==null&&!w.anulowany&&nazwy.has(w.konto)).map(w=>({w,o:karnety.opisKarnetu(k,w)})).filter(({o})=>o.stan==='czynny'&&o.zostalo>1).map(({w,o})=>{
      const minelo=Math.max(1,roznicaDni(o.od,d)),zostaloDni=roznicaDni(d,o.do)
      return {konto:w.konto,nazwa:nazwy.get(w.konto),karnet:o.nazwa,do:o.do,wejscia:o.wejscia,zostalo:o.zostalo,czas:minelo/(minelo+zostaloDni),zostaloDni}
    }).filter(x=>x.czas>.5&&x.zostalo/x.wejscia>.5).sort((a,b)=>a.zostaloDni-b.zostaloDni)
  }
  function lejek(k,od,koniec){
    sprzataj(k.org)
    const l=db.prepare('SELECT * FROM studio_leady WHERE org=?').all(k.org).filter(x=>{const d=wPolsce(x.utworzono).dzien;return d>=od&&d<=koniec}),k2=l.filter(x=>x.etap==='klient').length,proby=l.filter(x=>x.proba).length
    return {zapytan:l.length,etapy:Object.entries(ETAPY).map(([id,nazwa])=>({id,nazwa,ile:l.filter(x=>x.etap===id).length})),zrodla:Object.entries(ZRODLA).map(([id,nazwa])=>({nazwa,ile:l.filter(x=>x.zrodlo===id).length,klientow:l.filter(x=>x.zrodlo===id&&x.etap==='klient').length})).filter(x=>x.ile),
      prob:proby,konwersja:l.length?Math.round(100*k2/l.length):null,poProbie:proby?Math.round(100*l.filter(x=>x.proba&&x.etap==='klient').length/proby):null}
  }
  const polecenia={
    leady:['WMR','relacje',(k,q)=>{pola(q);sprzataj(k.org);return db.prepare('SELECT * FROM studio_leady WHERE org=? ORDER BY zmieniono DESC LIMIT 500').all(k.org).map(x=>widok(k,x))}],
    lead:['WMR','relacje',(k,q)=>{pola(q,'id');const x=lead(k.org,q.id);return {...widok(k,x),wpisy:db.prepare('SELECT * FROM studio_leady_wpisy WHERE org=? AND lead=? ORDER BY nr DESC').all(k.org,x.id).map(w=>({nr:w.nr,rodzaj:w.rodzaj,tekst:w.tekst,czas:w.czas,kto:w.kto?k.port.nazwaKonta(w.kto):null}))}}],
    zapiszLead:['WMR','relacje',(k,q)=>{
      pola(q,'klucz nazwa kontakt zrodlo zgodaKontakt zgodaOferty','wersja nastepny kod')
      const id=kluczOk(q.klucz),nazwa=tekst(q.nazwa,80,2),kontakt=tekst(q.kontakt,120,0),x=db.prepare('SELECT * FROM studio_leady WHERE org=? AND id=?').get(k.org,id),t=zegar(),nast=q.nastepny??null
      zListy(q.zrodlo,Object.keys(ZRODLA));wymagaj([q.zgodaKontakt,q.zgodaOferty].every(z=>typeof z==='boolean'));if(nast!==null)dzienOk(nast)
      // Bez zgody na kontakt zapisujemy zapytanie, ale nie numer ani adres.
      wymagaj(q.zgodaKontakt||!kontakt,400,'Bez zgody na kontakt nie zapisuj numeru ani adresu.')
      const polecil=q.kod===undefined?x?.polecil??null:db.prepare('SELECT konto FROM studio_polecenia WHERE org=? AND kod=?').get(k.org,tekst(q.kod,12).toUpperCase())?.konto??null
      wymagaj(q.kod===undefined||polecil,404,'Nie ma takiego kodu polecenia.')
      const w=x?obiekt.wersja(x.wersja,q):1
      db.prepare('INSERT OR REPLACE INTO studio_leady VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(k.org,id,nazwa,kontakt,q.zrodlo,x?.etap??'nowy',x?.opiekun??k.konto,Number(q.zgodaKontakt),Number(q.zgodaOferty),x?.konto??null,polecil,nast,x?.powod??null,x?.proba??null,x?.utworzono??t,t,w)
      if(!x)dziennik(k,'zapytanie.nowe',id)
      return {id}
    }],
    etapLeada:['WMR','relacje',(k,q)=>{
      pola(q,'id wersja etap','powod konto proba')
      const x=lead(k.org,q.id),etap=zListy(q.etap,Object.keys(ETAPY)),w=obiekt.wersja(x.wersja,q)
      if(q.konto!==undefined)karnety.klientOk(k,q.konto)
      wymagaj(etap!=='nie'||q.powod!==undefined,400,'Zapisz krótko, dlaczego.')
      const proba=etap==='proba'?x.proba??dzis():q.proba!==undefined?dzienOk(q.proba):x.proba
      db.prepare('UPDATE studio_leady SET etap=?,powod=?,konto=?,proba=?,zmieniono=?,wersja=? WHERE org=? AND id=?').run(etap,q.powod===undefined?x.powod:bezZdrowia(tekst(q.powod,160,2)),q.konto??x.konto,proba,zegar(),w,k.org,x.id)
      wpis(k,x.id,'etap',ETAPY[etap])
      return true
    }],
    wpisLeada:['WMR','relacje',(k,q)=>{
      pola(q,'id rodzaj tekst','nastepny')
      const x=lead(k.org,q.id)
      wpis(k,x.id,zListy(q.rodzaj,KONTAKTY),bezZdrowia(tekst(q.tekst,400,2)))
      db.prepare('UPDATE studio_leady SET nastepny=?,zmieniono=?,wersja=wersja+1 WHERE org=? AND id=?').run(q.nastepny===undefined||q.nastepny===null?null:dzienOk(q.nastepny),zegar(),k.org,x.id)
      return true
    }],
    usunLead:['WMR','relacje',(k,q)=>{pola(q,'id');const x=lead(k.org,q.id);obiekt.transakcja(()=>{db.prepare('DELETE FROM studio_leady_wpisy WHERE org=? AND lead=?').run(k.org,x.id);db.prepare('DELETE FROM studio_leady WHERE org=? AND id=?').run(k.org,x.id)});dziennik(k,'zapytanie.usuniete','');return true}],
    lejek:['WM','relacje',(k,q)=>{pola(q,'od do');return lejek(k,dzienOk(q.od),dzienOk(q.do))}],
    pierwszeDni:['WMR','relacje',(k,q)=>{pola(q);return pierwszeDni(k)}],
    podpowiedziKontaktu:['WMR','relacje',(k,q)=>{pola(q);return {nieWysylamy:true,lista:podpowiedzi(k,k.zrodla())}}],
    przypiszOpiekuna:['WM','relacje',(k,q)=>{
      pola(q,'konto opiekun')
      karnety.klientOk(k,q.konto)
      if(q.opiekun===null)db.prepare('DELETE FROM studio_opiekunowie WHERE org=? AND konto=?').run(k.org,q.konto)
      else{pracownikOk(k,q.opiekun);wymagaj(k.funkcjaOsoby(q.opiekun)!=='instruktor',409,'Instruktor prowadzi zajęcia. Opiekunem zostaje trener albo obsługa.');db.prepare('INSERT OR REPLACE INTO studio_opiekunowie VALUES(?,?,?,?)').run(k.org,q.konto,q.opiekun,zegar())}
      dziennik(k,'opiekun',q.konto)
      return true
    }],
    podopieczniStudia:['WMRT','relacje',(k,q)=>{
      pola(q)
      const nazwy=new Map(k.port.klienci().map(x=>[x.id,x.nazwa])),w=wizyty(k)
      return db.prepare('SELECT * FROM studio_opiekunowie WHERE org=? ORDER BY czas').all(k.org).filter(x=>nazwy.has(x.konto)&&(k.kim!=='T'||x.opiekun===k.konto)).map(x=>({konto:x.konto,nazwa:nazwy.get(x.konto),opiekun:k.port.nazwaKonta(x.opiekun),wizyt28:(w.get(x.konto)??[]).filter(d=>d>=dodajDni(dzis(),-27)).length,ostatnio:(w.get(x.konto)??[]).at(-1)??null}))
    }],
    ankiety:['WMZ','relacje',(k,q)=>{
      pola(q)
      const l=db.prepare('SELECT * FROM studio_ankiety WHERE org=? ORDER BY czas DESC LIMIT 30').all(k.org)
      if(k.kim==='Z')return l.filter(a=>a.aktywna&&a.do>=dzis()).map(a=>({id:a.id,pytanie:a.pytanie,do:a.do,moja:db.prepare('SELECT ocena,uwaga FROM studio_odpowiedzi WHERE org=? AND ankieta=? AND konto=?').get(k.org,a.id,k.konto)??null}))
      return l.map(a=>{
        const o=db.prepare('SELECT ocena,uwaga FROM studio_odpowiedzi WHERE org=? AND ankieta=? ORDER BY ocena,uwaga').all(k.org,a.id),dosc=o.length>=PROG
        // Poniżej pięciu odpowiedzi wynik wskazywałby osobę. Uwagi wracają bez nazwiska i bez kolejności zgłoszeń.
        return {id:a.id,pytanie:a.pytanie,do:a.do,aktywna:!!a.aktywna,odpowiedzi:o.length,srednia:dosc?Math.round(10*o.reduce((n,x)=>n+x.ocena,0)/o.length)/10:null,poleca:dosc?Math.round(100*(o.filter(x=>x.ocena>=9).length-o.filter(x=>x.ocena<=6).length)/o.length):null,uwagi:dosc?o.map(x=>x.uwaga).filter(Boolean):[]}
      })
    }],
    zapiszAnkiete:['WM','relacje',(k,q)=>{
      pola(q,'klucz pytanie do','aktywna')
      const id=kluczOk(q.klucz),x=db.prepare('SELECT * FROM studio_ankiety WHERE org=? AND id=?').get(k.org,id)
      wymagaj(q.aktywna===undefined||typeof q.aktywna==='boolean')
      if(x){wymagaj(x.pytanie===q.pytanie,409,'Pytania nie zmienia się po zebraniu odpowiedzi.');db.prepare('UPDATE studio_ankiety SET do=?,aktywna=? WHERE org=? AND id=?').run(dzienOk(q.do),Number(q.aktywna!==false),k.org,id)}
      else db.prepare('INSERT INTO studio_ankiety VALUES(?,?,?,?,1,?)').run(k.org,id,bezZdrowia(tekst(q.pytanie,160,5)),dzienOk(q.do),zegar())
      return {id}
    }],
    odpowiedzAnkieta:['Z','relacje',(k,q)=>{
      pola(q,'id ocena','uwaga')
      const a=db.prepare('SELECT * FROM studio_ankiety WHERE org=? AND id=? AND aktywna=1').get(k.org,String(q.id))
      wymagaj(a&&a.do>=dzis(),404)
      db.prepare('INSERT OR REPLACE INTO studio_odpowiedzi VALUES(?,?,?,?,?,?)').run(k.org,a.id,k.konto,liczba(q.ocena,0,10),tekst(q.uwaga??'',300,0),zegar())
      return true
    }],
    mojePolecenie:['Z','relacje',(k,q)=>{
      pola(q)
      karnety.klientOk(k,k.konto)
      let x=db.prepare('SELECT * FROM studio_polecenia WHERE org=? AND konto=?').get(k.org,k.konto)
      if(!x){db.prepare('INSERT INTO studio_polecenia VALUES(?,?,?,?)').run(k.org,k.konto,'P'+randomBytes(4).toString('hex').toUpperCase(),zegar());x=db.prepare('SELECT * FROM studio_polecenia WHERE org=? AND konto=?').get(k.org,k.konto)}
      return {kod:x.kod,poleconych:db.prepare('SELECT COUNT(*) AS n FROM studio_leady WHERE org=? AND polecil=?').get(k.org,k.konto).n}
    }]
  }
  return {polecenia,lejek,poczatki,wizyty,niewykorzystane,numer,opiekun:(org,konto)=>db.prepare('SELECT opiekun FROM studio_opiekunowie WHERE org=? AND konto=?').get(org,konto)?.opiekun??null,ETAPY}
}
