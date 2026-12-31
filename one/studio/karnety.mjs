// Karnety, rezerwacje stanowisk, odprawa kodem QR i kalendarz zajęć.
// Rezerwacje zajęć, kolejki i obecności zapisuje wyłącznie dziennik wizyt One (k.port). Tutaj leży to, czego dziennik nie zna:
// kto ma jaki karnet, kto prowadzi zajęcia, rezerwacje stanowisk i wejścia bez zajęć.
// Płatności nie istnieją. Cena w ofercie jest opisem, nikt niczego nie nalicza.
import {randomInt} from 'node:crypto'
import {wymagaj,pola,tekst,liczba,zListy,kluczOk,dzienOk,dodajDni,naMinuty,naGodzine,nachodza,numer,zJson,wPolsce,roznicaDni,K32,poPolsku} from './wspolne.mjs'

const TYPY=['czasowy','wejsciowy','pakiet'],OBEJMUJE=['wszystko','grupowe','indywidualne','sala']
const KOD_MS=90000,ODPRAWA_MS=300000
export const USTAWIENIA=Object.freeze({odprawaPrzed:60,odprawaPo:30,stanowiskoMinut:60,rezerwacjiNaDzien:2,horyzontDni:14,progSpokoju:40})
const GRANICE={odprawaPrzed:[5,240],odprawaPo:[0,120],stanowiskoMinut:[15,180],rezerwacjiNaDzien:[0,6],horyzontDni:[1,60],progSpokoju:[10,90]}

export function karnetyStudia(db,{zegar,dziennik,obiekt,komunikat}){
  db.exec(`CREATE TABLE IF NOT EXISTS studio_produkty(org TEXT NOT NULL,id TEXT NOT NULL,nazwa TEXT NOT NULL,typ TEXT NOT NULL,dni INTEGER NOT NULL,wejscia INTEGER,obejmuje TEXT NOT NULL,lokalizacje TEXT,cena INTEGER,opis TEXT NOT NULL,aktywny INTEGER NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_karnety(org TEXT NOT NULL,id TEXT NOT NULL,konto TEXT NOT NULL,produkt TEXT NOT NULL,nazwa TEXT NOT NULL,typ TEXT NOT NULL,obejmuje TEXT NOT NULL,lokalizacje TEXT,od TEXT NOT NULL,do TEXT NOT NULL,wejscia INTEGER,
    pauza_od TEXT,pauza_do TEXT,anulowany INTEGER NOT NULL,wydal TEXT,czas INTEGER NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE INDEX IF NOT EXISTS studio_karnety_osoby ON studio_karnety(org,konto,do);
  CREATE TABLE IF NOT EXISTS studio_zajecia(org TEXT NOT NULL,zajecia TEXT NOT NULL,rodzaj TEXT NOT NULL,prowadzacy TEXT,sala TEXT,minuty INTEGER NOT NULL,scenariusz TEXT,opis TEXT NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,zajecia)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_rezerwacje(org TEXT NOT NULL,id TEXT NOT NULL,stanowisko TEXT NOT NULL,konto TEXT NOT NULL,dzien TEXT NOT NULL,od INTEGER NOT NULL,do INTEGER NOT NULL,stan TEXT NOT NULL,karnet TEXT,czas INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE INDEX IF NOT EXISTS studio_rezerwacje_dnia ON studio_rezerwacje(org,dzien,stanowisko);
  CREATE TABLE IF NOT EXISTS studio_wejscia(nr INTEGER PRIMARY KEY,org TEXT NOT NULL,konto TEXT NOT NULL,lokalizacja TEXT NOT NULL,czas INTEGER NOT NULL,dzien TEXT NOT NULL,rodzaj TEXT NOT NULL,cel TEXT,karnet TEXT,sposob TEXT NOT NULL,cofniete INTEGER NOT NULL) STRICT;
  CREATE INDEX IF NOT EXISTS studio_wejscia_dnia ON studio_wejscia(org,dzien);
  CREATE INDEX IF NOT EXISTS studio_wejscia_osoby ON studio_wejscia(org,konto,dzien,cofniete,lokalizacja);
  CREATE INDEX IF NOT EXISTS studio_wejscia_karnetu ON studio_wejscia(org,karnet);
  CREATE INDEX IF NOT EXISTS studio_rezerwacje_karnetu ON studio_rezerwacje(org,karnet);
  CREATE TABLE IF NOT EXISTS studio_ustawienia(org TEXT PRIMARY KEY,dane TEXT NOT NULL,wersja INTEGER NOT NULL) STRICT`)
  const pyt={
    produkty:db.prepare('SELECT * FROM studio_produkty WHERE org=? ORDER BY aktywny DESC,nazwa'),
    karnety:db.prepare('SELECT * FROM studio_karnety WHERE org=? AND konto=? ORDER BY do DESC,czas DESC'),
    wszystkie:db.prepare('SELECT * FROM studio_karnety WHERE org=? ORDER BY do'),
    karnet:db.prepare('SELECT * FROM studio_karnety WHERE org=? AND id=?'),
    meta:db.prepare('SELECT * FROM studio_zajecia WHERE org=? AND zajecia=?'),
    metaOrg:db.prepare('SELECT * FROM studio_zajecia WHERE org=?'),
    rez:db.prepare("SELECT * FROM studio_rezerwacje WHERE org=? AND dzien BETWEEN ? AND ? AND stan<>'przepadla' ORDER BY dzien,od"),
    wejscia:db.prepare('SELECT * FROM studio_wejscia WHERE org=? AND dzien BETWEEN ? AND ? ORDER BY nr'),
    wejsciaOsoby:db.prepare('SELECT * FROM studio_wejscia WHERE org=? AND konto=? AND dzien BETWEEN ? AND ? ORDER BY nr'),
    uzyteTu:db.prepare('SELECT COUNT(*) AS n FROM studio_wejscia WHERE org=? AND karnet=? AND cofniete=0'),
    czekaTu:db.prepare("SELECT COUNT(*) AS n FROM studio_rezerwacje WHERE org=? AND karnet=? AND stan='rezerwacja' AND dzien>=?"),
    ustawienia:db.prepare('SELECT * FROM studio_ustawienia WHERE org=?')
  }
  const teraz=()=>wPolsce(zegar()),dzis=()=>teraz().dzien
  // Dopowiadają to kasa (godziny i dni karnetu) i bramka (limit osób). Bez nich obowiązują same daty i wejścia.
  const straz={pomocnik:true,karnet:()=>null,wejscie:()=>null,rezerwacja:()=>{},zwolniono:()=>{}}
  const ustawienia=org=>({...USTAWIENIA,...zJson(pyt.ustawienia.get(org)?.dane,{})})
  // Zawieszenie wydłuża karnet o tyle dni, ile trwało.
  const koniec=w=>w.pauza_od?dodajDni(w.do,roznicaDni(w.pauza_od,w.pauza_do)+1):w.do
  const czynny=(w,dzien)=>!w.anulowany&&w.od<=dzien&&dzien<=koniec(w)&&!(w.pauza_od&&w.pauza_od<=dzien&&dzien<=w.pauza_do)
  const zuzycie=(org,w,zDziennika)=>zDziennika.obecnosci+zDziennika.rezerwacje+pyt.uzyteTu.get(org,w.id).n+pyt.czekaTu.get(org,w.id,dzis()).n
  const opisKarnetu=(k,w)=>{
    const u=k.port.uzycieKarnetu(w.id),uzyte=u.obecnosci+pyt.uzyteTu.get(k.org,w.id).n,czeka=u.rezerwacje+pyt.czekaTu.get(k.org,w.id,dzis()).n,d=dzis()
    const stan=w.anulowany?'anulowany':w.pauza_od&&w.pauza_od<=d&&d<=w.pauza_do?'zawieszony':koniec(w)<d?'zakonczony':w.od>d?'przyszly':w.wejscia!==null&&uzyte>=w.wejscia?'wykorzystany':'czynny'
    return {id:w.id,nazwa:w.nazwa,typ:w.typ,obejmuje:w.obejmuje,lokalizacje:zJson(w.lokalizacje),od:w.od,do:koniec(w),wejscia:w.wejscia,uzyte,czeka,zostalo:w.wejscia===null?null:Math.max(0,w.wejscia-uzyte-czeka),stan,pauza:w.pauza_od?[w.pauza_od,w.pauza_do]:null,wersja:w.wersja}
  }
  // Karnet kończący się najwcześniej idzie pierwszy. Zarezerwowany zostaje przy swojej rezerwacji, dopóki jest ważny.
  function wybierz(org,konto,{dzien,miejsce,rodzaj,zarezerwowany,minuta},licz){
    const pasuje=w=>czynny(w,dzien)&&(w.obejmuje==='wszystko'||w.obejmuje===rodzaj)&&(!w.lokalizacje||JSON.parse(w.lokalizacje).includes(miejsce))&&!straz.karnet(org,w,{dzien,minuta})&&
      (w.wejscia===null||zuzycie(org,w,licz(w.id))<w.wejscia)
    const l=pyt.karnety.all(org,konto).filter(pasuje).sort((a,b)=>Number(b.id===zarezerwowany)-Number(a.id===zarezerwowany)||koniec(a).localeCompare(koniec(b))||a.czas-b.czas)
    return l[0]??null
  }
  // Pytanie zadawane przez dziennik wizyt One przy każdej rezerwacji i obecności.
  function pokrycie({org,konto,data,miejsce,wzor,zarezerwowany,godzina},licz){
    return wybierz(org,konto,{dzien:data,miejsce,rodzaj:metaZajec(org,wzor+'-'+data,wzor).rodzaj,zarezerwowany,minuta:godzina&&naMinuty(godzina)},licz)?.id
  }
  function metaZajec(org,termin,wzor){
    const t=pyt.meta.get(org,termin),w=wzor===undefined?null:pyt.meta.get(org,wzor),x=t??w
    return x?{rodzaj:x.rodzaj,prowadzacy:x.prowadzacy,sala:x.sala,minuty:x.minuty,scenariusz:x.scenariusz,opis:x.opis,zastepstwo:!!t&&!!w&&t.prowadzacy!==w.prowadzacy,wersja:x.wersja}:{rodzaj:'grupowe',prowadzacy:null,sala:null,minuty:60,scenariusz:null,opis:'',zastepstwo:false,wersja:0}
  }
  const wzorZ=z=>z.data?z.id.slice(0,-11):z.id
  function termin(k,z){
    const m=metaZajec(k.org,z.id,wzorZ(z)),od=naMinuty(z.godzina)
    return {id:z.id,wzor:wzorZ(z),nazwa:z.nazwa,data:z.data??null,godzina:z.godzina,od,do:Math.min(1440,od+m.minuty),miejsce:z.miejsce,limit:z.limit,zapisani:z.lista.length,wolne:z.limit-z.lista.length,kolejka:z.kolejka?.length??0,obecni:z.obecni.length,odwolany:!!z.odwolany,...m,
      prowadzi:m.prowadzacy==='czeslaw'?(straz.pomocnik?'Wiesław':'Prowadzenie z ekranu'):m.prowadzacy?k.port.nazwaKonta(m.prowadzacy):null}
  }
  const terminyDni=(k,od,koniecDni)=>k.port.zajecia().filter(z=>z.data&&z.data>=od&&z.data<=koniecDni&&k.miejsca.includes(z.miejsce)).map(z=>({z,t:termin(k,z)})).sort((a,b)=>a.t.data.localeCompare(b.t.data)||a.t.od-b.t.od||a.t.id.localeCompare(b.t.id))
  function znajdzTermin(k,id){
    const z=k.port.zajecia().find(x=>x.id===id)
    wymagaj(z&&z.data,404)
    wymagaj(k.miejsca.includes(z.miejsce),403)
    return z
  }
  // Zajęcia w sali zajmują jej stanowiska.
  function zajeteStanowisko(k,st,dzien,okno){
    const r=pyt.rez.all(k.org,dzien,dzien).find(x=>x.stanowisko===st.id&&x.stan!=='odwolana'&&nachodza(x,okno))
    if(r)return 'Zarezerwowane '+naGodzine(r.od)+'–'+naGodzine(r.do)
    const z=terminyDni({...k,miejsca:[st.lokalizacja]},dzien,dzien).find(({t})=>!t.odwolany&&t.sala&&t.sala===st.sala&&nachodza(t,okno))
    return z?'Zajęcia w sali: '+z.t.nazwa:null
  }
  function rezerwacjaMozliwa(k,st,dzien,okno){
    const lok=obiekt.lokalizacje(k.org).find(l=>l.id===st.lokalizacja),g=obiekt.otwarteW(k.org,st.lokalizacja,dzien)
    if(st.wycofane||!lok||lok.zamknieta||!g||okno.od<g[0]||okno.do>g[1])return 'Obiekt jest wtedy zamknięty'
    return obiekt.wylaczone(k.org).get(st.id)??zajeteStanowisko(k,st,dzien,okno)
  }
  const klientOk=(k,konto)=>{const x=k.port.klienci().find(o=>o.id===konto);wymagaj(x,404);return x}
  // Kody żyją w pamięci procesu. Restart je unieważnia, a telefon sam pyta o następny.
  const kody=new Map(),odprawy=new Map()
  const sprzataj=()=>{const t=zegar();for(const m of [kody,odprawy])for(const [id,x] of m)if(x.do<=t)m.delete(id)}

  const polecenia={
    oferta:['WMRZ',null,k=>pyt.produkty.all(k.org).filter(x=>x.aktywny||k.kim==='W'||k.kim==='M').map(({org,...x})=>({...x,aktywny:!!x.aktywny,lokalizacje:zJson(x.lokalizacje)}))],
    produkt:['WM',null,(k,q)=>{
      pola(q,'nazwa rodzaj dni obejmuje','id wersja wejscia lokalizacje cena opis aktywny')
      const typ=zListy(q.rodzaj,TYPY),lista=pyt.produkty.all(k.org),nazwa=tekst(q.nazwa,60)
      const wejscia=typ==='czasowy'?null:liczba(q.wejscia,1,1000),obejmuje=zListy(q.obejmuje,OBEJMUJE)
      wymagaj(typ!=='pakiet'||obejmuje==='indywidualne',400,'Pakiet treningowy obejmuje treningi indywidualne.')
      const lok=q.lokalizacje??null
      if(lok!==null){const ids=obiekt.lokalizacje(k.org).map(l=>l.id);wymagaj(Array.isArray(lok)&&lok.length&&lok.every(l=>ids.includes(l)))}
      const cena=q.cena===undefined||q.cena===null?null:liczba(q.cena,0,10000000)
      wymagaj(!lista.some(x=>x.nazwa===nazwa&&x.id!==q.id&&x.aktywny),409,'Taka pozycja jest już w ofercie.')
      const stary=q.id===undefined?null:obiekt.znajdz(lista,q.id),id=stary?.id??obiekt.nowyId(lista,nazwa),w=stary?obiekt.wersja(stary.wersja,q):1
      wymagaj(stary||lista.length<200,409)
      db.prepare('INSERT OR REPLACE INTO studio_produkty VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run(k.org,id,nazwa,typ,liczba(q.dni,1,1100),wejscia,obejmuje,lok&&JSON.stringify(lok),cena,tekst(q.opis??'',200,0),Number(q.aktywny!==false),w)
      dziennik(k,'oferta',id)
      return {id}
    }],
    wydajKarnet:['WMR',null,(k,q)=>{
      pola(q,'klucz konto produkt','od')
      const id=kluczOk(q.klucz),x=obiekt.znajdz(pyt.produkty.all(k.org),q.produkt),od=dzienOk(q.od??dzis()),jest=pyt.karnet.get(k.org,id)
      klientOk(k,q.konto)
      if(jest){wymagaj(jest.konto===q.konto&&jest.produkt===x.id,409);return opisKarnetu(k,jest)}
      wymagaj(x.aktywny,409)
      wymagaj(Math.abs(roznicaDni(dzis(),od))<=366,400,'Początek karnetu może być najwyżej rok od dziś.')
      // Zakończone i anulowane karnety zostają w historii klienta.
      db.prepare('INSERT INTO studio_karnety VALUES(?,?,?,?,?,?,?,?,?,?,?,NULL,NULL,0,?,?,1)').run(k.org,id,q.konto,x.id,x.nazwa,x.typ,x.obejmuje,x.lokalizacje,od,dodajDni(od,x.dni-1),x.wejscia,k.konto,zegar())
      dziennik(k,'karnet.wydany',q.konto)
      komunikat(k.org,q.konto,'karnet','Masz nowy karnet: '+x.nazwa+', ważny od '+poPolsku(od)+' do '+poPolsku(dodajDni(od,x.dni-1))+'.')
      return opisKarnetu(k,pyt.karnet.get(k.org,id))
    }],
    zawiesKarnet:['WMR',null,(k,q)=>{
      pola(q,'id wersja od do')
      const w=pyt.karnet.get(k.org,String(q.id))
      wymagaj(w,404)
      wymagaj(!w.anulowany&&!w.pauza_od,409,'Karnet był już zawieszany.')
      wymagaj(dzienOk(q.od)>=dzis()&&dzienOk(q.do)>=q.od&&q.od>=w.od&&q.od<=w.do&&roznicaDni(q.od,q.do)<90,400,'Zawieszenie trwa najwyżej 90 dni i mieści się w okresie karnetu.')
      wymagaj(!k.port.zajecia().some(z=>z.karnety[w.konto]===w.id&&z.data>=q.od&&z.data<=q.do&&!z.odwolany&&z.lista.includes(w.konto)),409,'W tym czasie są rezerwacje na ten karnet.')
      db.prepare('UPDATE studio_karnety SET pauza_od=?,pauza_do=?,wersja=? WHERE org=? AND id=?').run(q.od,q.do,obiekt.wersja(w.wersja,q),k.org,w.id)
      dziennik(k,'karnet.zawieszony',w.konto)
      return opisKarnetu(k,pyt.karnet.get(k.org,w.id))
    }],
    anulujKarnet:['WM',null,(k,q)=>{
      pola(q,'id wersja')
      const w=pyt.karnet.get(k.org,String(q.id))
      wymagaj(w,404)
      const u=k.port.uzycieKarnetu(w.id)
      wymagaj(!u.rezerwacje&&!pyt.czekaTu.get(k.org,w.id,dzis()).n,409,'Najpierw zwolnij rezerwacje zrobione na ten karnet.')
      db.prepare('UPDATE studio_karnety SET anulowany=1,wersja=? WHERE org=? AND id=?').run(obiekt.wersja(w.wersja,q),k.org,w.id)
      dziennik(k,'karnet.anulowany',w.konto)
      return true
    }],
    kalendarz:['WMRTZ',null,(k,q)=>{
      pola(q,'od do')
      wymagaj(roznicaDni(dzienOk(q.od),dzienOk(q.do))>=0&&roznicaDni(q.od,q.do)<=42)
      return terminyDni(k,q.od,q.do).map(({z,t})=>{
        const {prowadzacy,...w}=t
        if(k.kim==='Z'){
          const ja={zapisany:z.lista.includes(k.konto),obecny:z.obecni.includes(k.konto),pozycja:(z.kolejka?.indexOf(k.konto)??-1)+1,cykl:z.cykle[k.konto]??0}
          return {...w,...ja,karnet:!ja.zapisany&&!t.odwolany&&z.data>=dzis()?!!wybierz(k.org,k.konto,{dzien:z.data,miejsce:z.miejsce,rodzaj:t.rodzaj,minuta:t.od},k.port.uzycieKarnetu):undefined}
        }
        return {...w,moje:t.prowadzacy===k.konto,...(k.kim==='T'?{}:{prowadzacy})}
      })
    }],
    // Nazwiska uczestników: obsługa oraz trener, który prowadzi te zajęcia.
    uczestnicy:['WMRT',null,(k,q)=>{
      pola(q,'zajecia')
      const z=znajdzTermin(k,q.zajecia),t=termin(k,z)
      wymagaj(k.kim!=='T'||t.prowadzacy===k.konto,403)
      const nazwy=new Map(k.port.klienci().map(x=>[x.id,x.nazwa])),osoba=id=>({konto:id,nazwa:nazwy.get(id)??'Dawny klient'})
      const pierwszy=id=>!k.port.zajecia().some(x=>x.id!==z.id&&x.obecni.includes(id))&&!pyt.wejscia.all(k.org,'2000-01-01','2100-01-01').some(w=>w.konto===id&&!w.cofniete)
      return {...t,...(k.kim==='T'?{}:{cykle:{...z.cykle}}),lista:z.lista.map(id=>({...osoba(id),obecny:z.obecni.includes(id),cykl:z.cykle[id]??0,pierwszyRaz:!z.obecni.includes(id)&&pierwszy(id)})),oczekujacy:(z.kolejka??[]).map(id=>({...osoba(id),cykl:z.cykle[id]??0}))}
    }],
    zaplanuj:['WM',null,(k,q)=>{
      pola(q,'nazwa godzina miejsce limit rodzaj minuty od tygodnie','wyjatki prowadzacy sala scenariusz opis')
      obiekt.moja(k,q.miejsce)
      const m=sprawdzMeta(k,q,q.miejsce)
      wymagaj(m.rodzaj!=='indywidualne'||q.limit<=2,400,'Trening indywidualny ma jedno albo dwa miejsca.')
      const kolizja=Array.from({length:liczba(q.tygodnie,1,12)},(_,i)=>dodajDni(dzienOk(q.od),7*i)).filter(d=>!(q.wyjatki??[]).includes(d)).map(d=>kolizjaTerminu(k,d,naMinuty(q.godzina),m,q.miejsce)).find(Boolean)
      wymagaj(!kolizja,409,kolizja)
      const wzorce=k.port.zajecia().filter(z=>!z.data)
      const stary=wzorce.find(z=>z.nazwa===q.nazwa&&z.godzina===q.godzina&&z.miejsce===q.miejsce&&z.limit===q.limit)
      const wzor=stary?.id??k.port.grafik('noweZajecia',{nazwa:q.nazwa,godzina:q.godzina,miejsce:q.miejsce,limit:q.limit}).zajecia
      let dodano
      try{dodano=k.port.grafik('cyklGrafiku',{wzor,od:q.od,tygodnie:q.tygodnie,wyjatki:q.wyjatki??[]}).dodano}
      catch(e){if(!stary)k.port.grafik('usunZajecia',{zajecia:wzor});throw e}
      zapiszMeta(k.org,wzor,m)
      dziennik(k,'zajecia.zaplanowane',wzor)
      return {wzor,dodano}
    }],
    // Zmiana całego cyklu (wzór) albo jednego terminu, na przykład zastępstwo.
    opisZajec:['WM',null,(k,q)=>{
      pola(q,'zajecia rodzaj minuty wersja','prowadzacy sala scenariusz opis')
      const z=k.port.zajecia().find(x=>x.id===q.zajecia)
      wymagaj(z,404)
      obiekt.moja(k,z.miejsce)
      const m=sprawdzMeta(k,q,z.miejsce),stara=pyt.meta.get(k.org,z.id)?.wersja??0
      wymagaj(q.wersja===stara||q.wersja===metaZajec(k.org,z.id,wzorZ(z)).wersja,409)
      if(z.data){
        wymagaj(z.data>=dzis()&&!z.odwolany,409)
        const kol=kolizjaTerminu(k,z.data,naMinuty(z.godzina),m,z.miejsce,z.id)
        wymagaj(!kol,409,kol)
        const przed=metaZajec(k.org,z.id,wzorZ(z)).prowadzacy
        if(przed!==m.prowadzacy)for(const id of z.lista)komunikat(k.org,id,'zmiana','Zmiana prowadzącego: '+z.nazwa+', '+z.data+' '+z.godzina+'.')
      }
      zapiszMeta(k.org,z.id,m)
      return true
    }],
    odwolajZajecia:['WM',null,(k,q)=>{
      pola(q,'zajecia powod')
      const powod=tekst(q.powod,160,3),z=znajdzTermin(k,q.zajecia),{zapisani,oczekujacy}=k.port.odwolaj(z.id)
      for(const konto of new Set([...zapisani,...oczekujacy]))komunikat(k.org,konto,'odwolane','Odwołane: '+z.nazwa+', '+z.data+' '+z.godzina+'. '+powod,z.id)
      dziennik(k,'zajecia.odwolane',z.id)
      return {powiadomiono:zapisani.length+oczekujacy.length}
    }],
    rezerwujDla:['WMR',null,(k,q)=>{pola(q,'zajecia konto cykl');znajdzTermin(k,q.zajecia);klientOk(k,q.konto);return k.port.wizyta('rezerwuj',q.konto,q.zajecia,{cykl:q.cykl})}],
    zwolnijDla:['WMR',null,(k,q)=>{pola(q,'zajecia konto cykl');znajdzTermin(k,q.zajecia);klientOk(k,q.konto);return k.port.wizyta('zwolnij',q.konto,q.zajecia,{cykl:q.cykl})}],
    // Trener potwierdza obecność na swoich zajęciach, gdy recepcji nie ma.
    obecnosc:['WMRT',null,(k,q)=>{
      pola(q,'zajecia konto')
      const z=znajdzTermin(k,q.zajecia)
      wymagaj(k.kim!=='T'||metaZajec(k.org,z.id,wzorZ(z)).prowadzacy===k.konto,403)
      return wpusc(k,q.konto,z,'recepcja')
    }],
    stanowiskaDnia:['WMRAZ',null,(k,q)=>{
      pola(q,'dzien')
      const d=dzienOk(q.dzien),wyl=obiekt.wylaczone(k.org),r=pyt.rez.all(k.org,d,d).filter(x=>x.stan!=='odwolana'),zaj=terminyDni(k,d,d).filter(({t})=>!t.odwolany&&t.sala)
      const nazwy=new Map(k.kim==='Z'||k.kim==='A'?[]:k.port.klienci().map(x=>[x.id,x.nazwa]))
      return obiekt.stanowiska(k.org).filter(s=>!s.wycofane&&k.miejsca.includes(s.lokalizacja)).map(s=>({id:s.id,nazwa:s.nazwa,rodzaj:s.rodzaj,lokalizacja:s.lokalizacja,sala:s.sala,niedostepne:wyl.get(s.id)??null,otwarte:obiekt.otwarteW(k.org,s.lokalizacja,d),
        zajete:[...r.filter(x=>x.stanowisko===s.id).map(x=>({id:x.konto===k.konto||['W','M','R'].includes(k.kim)?x.id:undefined,od:x.od,do:x.do,moja:x.konto===k.konto,stan:x.stan,...(nazwy.size?{kto:nazwy.get(x.konto)??'Dawny klient'}:{})})),
          ...zaj.filter(({t})=>t.sala===s.sala).map(({t})=>({od:t.od,do:t.do,zajecia:t.nazwa}))].sort((a,b)=>a.od-b.od)}))
    }],
    zarezerwujStanowisko:['WMRZ',null,(k,q)=>{
      pola(q,'klucz stanowisko dzien od minuty','konto')
      const id=kluczOk(q.klucz),konto=k.kim==='Z'?k.konto:q.konto,u=ustawienia(k.org),t=teraz()
      wymagaj(k.kim!=='Z'||q.konto===undefined,403)
      klientOk(k,konto)
      const st=obiekt.znajdz(obiekt.stanowiska(k.org),q.stanowisko),od=naMinuty(q.od),okno={od,do:od+liczba(q.minuty,15,u.stanowiskoMinut)}
      wymagaj(k.miejsca.includes(st.lokalizacja),403)
      wymagaj(od%15===0&&q.minuty%15===0,400,'Rezerwacja zaczyna się co kwadrans.')
      return obiekt.transakcja(()=>{
        const juz=db.prepare('SELECT * FROM studio_rezerwacje WHERE org=? AND id=?').get(k.org,id)
        if(juz){wymagaj(juz.konto===konto&&juz.stanowisko===st.id,409);return {id}}
        wymagaj(dzienOk(q.dzien)>=t.dzien&&roznicaDni(t.dzien,q.dzien)<=u.horyzontDni&&(q.dzien>t.dzien||okno.do>t.minuta),409,'Ten termin jest poza zakresem rezerwacji.')
        straz.rezerwacja(k)
        const powod=rezerwacjaMozliwa(k,st,q.dzien,okno)
        wymagaj(!powod,409,powod)
        const moje=pyt.rez.all(k.org,q.dzien,q.dzien).filter(x=>x.konto===konto&&x.stan!=='odwolana')
        wymagaj(moje.length<u.rezerwacjiNaDzien||k.kim!=='Z',409,'Limit rezerwacji na ten dzień jest wykorzystany.')
        wymagaj(!moje.some(x=>nachodza(x,okno)),409,'Masz już rezerwację w tym czasie.')
        const karnet=wybierz(k.org,konto,{dzien:q.dzien,miejsce:st.lokalizacja,rodzaj:'sala',minuta:od},k.port.uzycieKarnetu),kl=klientOk(k,konto)
        wymagaj(karnet||kl.wejscia>0,409,'Brak karnetu na ten dzień.')
        db.prepare("INSERT INTO studio_rezerwacje VALUES(?,?,?,?,?,?,?,'rezerwacja',?,?)").run(k.org,id,st.id,konto,q.dzien,okno.od,okno.do,karnet?.id??null,zegar())
        return {id}
      })
    }],
    odwolajStanowisko:['WMRZ',null,(k,q)=>{
      pola(q,'id')
      const r=db.prepare('SELECT * FROM studio_rezerwacje WHERE org=? AND id=?').get(k.org,String(q.id))
      wymagaj(r&&(k.kim!=='Z'||r.konto===k.konto),404)
      wymagaj(r.stan==='rezerwacja',409)
      db.prepare("UPDATE studio_rezerwacje SET stan='odwolana' WHERE org=? AND id=?").run(k.org,r.id)
      straz.zwolniono(k,r)
      return true
    }],
    // Kod na telefon zawodnika. Ważny półtorej minuty i raz.
    mojKod:['Z',null,(k,q)=>{
      pola(q)
      sprzataj()
      klientOk(k,k.konto)
      for(const [id,x] of kody)if(x.konto===k.konto&&x.org===k.org)kody.delete(id)
      let cyfry
      do cyfry=String(randomInt(0,1e8)).padStart(8,'0');while(kody.has(k.org+'/'+cyfry))
      kody.set(k.org+'/'+cyfry,{org:k.org,konto:k.konto,do:zegar()+KOD_MS})
      return {kod:'BMS1-'+cyfry,sekundy:KOD_MS/1000}
    }],
    odprawa:['WMR',null,(k,q)=>{
      pola(q,'miejsce','kod konto')
      obiekt.moja(k,q.miejsce)
      wymagaj((q.kod===undefined)!==(q.konto===undefined))
      return karta(k,q.kod===undefined?klientOk(k,q.konto).id:zKodu(k.org,q.kod),q.miejsce,q.kod===undefined?'recepcja':'qr')
    }],
    wpusc:['WMR',null,(k,q)=>{
      pola(q,'odprawa','zajecia rezerwacja')
      return zOdprawy(k,q)
    }],
    cofnijWejscie:['WMR',null,(k,q)=>{
      pola(q,'nr')
      const w=db.prepare('SELECT * FROM studio_wejscia WHERE org=? AND nr=?').get(k.org,liczba(q.nr,1,Number.MAX_SAFE_INTEGER))
      wymagaj(w&&k.miejsca.includes(w.lokalizacja),404)
      wymagaj(!w.cofniete&&w.dzien===dzis(),409,'Wejście można cofnąć tylko tego samego dnia.')
      if(!w.karnet){
        const kl=klientOk(k,w.konto)
        k.port.grafik('przyznajWejscia',{klient:w.konto,ile:1,wejscia:kl.wejscia})
      }
      obiekt.transakcja(()=>{
        db.prepare('UPDATE studio_wejscia SET cofniete=1 WHERE nr=?').run(w.nr)
        odczytane.delete(k.port)
        if(w.rodzaj==='stanowisko')db.prepare("UPDATE studio_rezerwacje SET stan='rezerwacja' WHERE org=? AND id=? AND stan='obecny'").run(k.org,w.cel)
      })
      dziennik(k,'wejscie.cofniete',w.konto)
      return true
    }],
    rejestr:['WMR',null,(k,q)=>{
      pola(q,'dzien')
      const d=dzienOk(q.dzien),nazwy=new Map(k.port.klienci().map(x=>[x.id,x.nazwa]))
      return wejsciaDnia(k,d,d).map(w=>({...w,nazwa:nazwy.get(w.konto)??'Dawny klient'})).sort((a,b)=>b.czas-a.czas)
    }],
    ustawienia:['WM',null,k=>({...ustawienia(k.org),wersja:pyt.ustawienia.get(k.org)?.wersja??0})],
    zapiszUstawienia:['W',null,(k,q)=>{
      pola(q,'wersja '+Object.keys(USTAWIENIA).join(' '))
      const {wersja,...u}=q
      for(const [n,[a,b]] of Object.entries(GRANICE))liczba(u[n],a,b)
      const w=obiekt.wersja(pyt.ustawienia.get(k.org)?.wersja??0,q)
      db.prepare('INSERT OR REPLACE INTO studio_ustawienia VALUES(?,?,?)').run(k.org,JSON.stringify(u),w)
      dziennik(k,'ustawienia','')
      return true
    }]
  }
  function sprawdzMeta(k,q,miejsce){
    const prowadzacy=q.prowadzacy??null,sala=q.sala??null
    if(prowadzacy!==null&&prowadzacy!=='czeslaw')wymagaj(k.port.konta().some(o=>o.konto===prowadzacy&&o.role.some(r=>['trener','wlasciciel','pracownik'].includes(r))),403)
    if(sala!==null)wymagaj(obiekt.sale(k.org).some(s=>s.id===sala&&s.lokalizacja===miejsce&&!s.zamknieta))
    const scenariusz=q.scenariusz??null
    if(scenariusz!==null)wymagaj(k.scenariusz(scenariusz),404)
    return {rodzaj:zListy(q.rodzaj,['grupowe','indywidualne']),prowadzacy,sala,minuty:liczba(q.minuty,15,240),scenariusz,opis:tekst(q.opis??'',200,0)}
  }
  function zapiszMeta(org,id,m){
    db.prepare('INSERT OR REPLACE INTO studio_zajecia VALUES(?,?,?,?,?,?,?,?,?)').run(org,id,m.rodzaj,m.prowadzacy,m.sala,m.minuty,m.scenariusz,m.opis,(pyt.meta.get(org,id)?.wersja??0)+1)
  }
  function kolizjaTerminu(k,dzien,od,m,miejsce,poza){
    const okno={od,do:od+m.minuty},inne=terminyDni({...k,miejsca:obiekt.lokalizacje(k.org).map(l=>l.id)},dzien,dzien).filter(({t})=>!t.odwolany&&t.id!==poza&&nachodza(t,okno))
    const g=obiekt.otwarteW(k.org,miejsce,dzien)
    if(!g||okno.od<g[0]||okno.do>g[1])return 'Obiekt jest zamknięty: '+dzien+' '+naGodzine(od)
    if(m.sala&&inne.some(({t})=>t.sala===m.sala))return 'Sala jest zajęta: '+dzien
    if(m.prowadzacy&&m.prowadzacy!=='czeslaw'&&inne.some(({t})=>t.prowadzacy===m.prowadzacy))return 'Prowadzący ma wtedy inne zajęcia: '+dzien
    if(m.sala&&pyt.rez.all(k.org,dzien,dzien).some(r=>r.stan==='rezerwacja'&&nachodza(r,okno)&&obiekt.stanowiska(k.org).some(s=>s.id===r.stanowisko&&s.sala===m.sala)))return 'W tej sali są rezerwacje stanowisk: '+dzien
    return null
  }
  // Rejestr łączy obecności z dziennika One z wejściami bez zajęć. Obecność na zajęciach nie jest zapisana drugi raz.
  // Jedno polecenie potrafi zapytać o ten sam okres kilka razy, a raport czyta ich dziesiątki tysięcy. Zapis wejścia unieważnia odczyt.
  const odczytane=new WeakMap()
  function wejsciaDnia(k,od,koniecDni,konto=null){
    const klucz=[od,koniecDni,konto,...k.miejsca].join('|'),m=odczytane.get(k.port)??new Map()
    odczytane.set(k.port,m)
    if(!m.has(klucz))m.set(klucz,policzWejscia(k,od,koniecDni,konto))
    return m.get(klucz)
  }
  // Kto był w okresie i kiedy ostatnio. Liczy baza, bo lista klientów i retencja nie potrzebują każdego wejścia osobno.
  function ostatnieWizyty(k,od,koniecDni){
    const zaj=new Map(k.port.zajecia().map(z=>[z.id,z.miejsce])),m=new Map(db.prepare('SELECT konto,MAX(dzien) AS dzien FROM studio_wejscia WHERE org=? AND dzien BETWEEN ? AND ? AND cofniete=0 AND lokalizacja IN (SELECT value FROM json_each(?)) GROUP BY konto').all(k.org,od,koniecDni,JSON.stringify(k.miejsca)).map(x=>[x.konto,x.dzien]))
    for(const w of k.port.wizyty())if(w.typ==='obecnosc'&&k.miejsca.includes(zaj.get(w.zajecia))){const d=wPolsce(w.czas).dzien;if(d>=od&&d<=koniecDni&&d>(m.get(w.klient)??''))m.set(w.klient,d)}
    return m
  }
  // Dni wizyt każdej osoby, od najstarszej, bez szczegółów wejścia. Grupuje baza: cała historia klubu to wtedy tysiąc wierszy, a nie dziesiątki tysięcy.
  function dniWizyt(k,koniecDni){
    const klucz=['dni',koniecDni,...k.miejsca].join('|'),pam=odczytane.get(k.port)??new Map()
    odczytane.set(k.port,pam)
    if(pam.has(klucz))return pam.get(klucz)
    const zaj=new Map(k.port.zajecia().map(z=>[z.id,z.miejsce])),m=new Map()
    for(const x of db.prepare('SELECT konto,group_concat(dzien) AS dni FROM studio_wejscia WHERE org=? AND dzien<=? AND cofniete=0 AND lokalizacja IN (SELECT value FROM json_each(?)) GROUP BY konto').all(k.org,koniecDni,JSON.stringify(k.miejsca)))m.set(x.konto,x.dni.split(','))
    for(const w of k.port.wizyty())if(w.typ==='obecnosc'&&k.miejsca.includes(zaj.get(w.zajecia))){
      const d=wPolsce(w.czas).dzien
      if(d>koniecDni)continue
      if(m.has(w.klient))m.get(w.klient).push(d);else m.set(w.klient,[d])
    }
    for(const l of m.values())l.sort()
    pam.set(klucz,m)
    return m
  }
  function policzWejscia(k,od,koniecDni,konto){
    const zaj=new Map(k.port.zajecia().map(z=>[z.id,z]))
    return [...k.port.wizyty().filter(w=>w.typ==='obecnosc'&&(konto===null||w.klient===konto)).map(w=>({w,d:wPolsce(w.czas).dzien})).filter(({w,d})=>d>=od&&d<=koniecDni&&k.miejsca.includes(zaj.get(w.zajecia)?.miejsce)).map(({w,d})=>({konto:w.klient,czas:w.czas,dzien:d,rodzaj:'zajecia',cel:w.zajecia,opis:zaj.get(w.zajecia).nazwa,lokalizacja:zaj.get(w.zajecia).miejsce,sposob:'dziennik',karnet:!!w.karnet})),
      ...(konto===null?pyt.wejscia.all(k.org,od,koniecDni):pyt.wejsciaOsoby.all(k.org,konto,od,koniecDni)).filter(w=>!w.cofniete&&k.miejsca.includes(w.lokalizacja)).map(w=>({nr:w.nr,konto:w.konto,czas:w.czas,dzien:w.dzien,rodzaj:w.rodzaj,cel:w.cel,opis:w.rodzaj==='wolne'?'Wejście na salę':'Rezerwacja stanowiska',lokalizacja:w.lokalizacja,sposob:w.sposob,karnet:!!w.karnet}))]
  }
  function zKodu(org,kod){
    sprzataj()
    wymagaj(typeof kod==='string'&&/^(BMS1-)?\d{8}$/.test(kod.trim()),400,'To nie jest kod wejścia.')
    const klucz=org+'/'+kod.trim().slice(-8),x=kody.get(klucz)
    wymagaj(x,404,'Kod wygasł albo był już użyty.')
    kody.delete(klucz)
    return x.konto
  }
  // Karta odprawy mówi, co ta osoba może teraz zrobić. Zaczyna się od zajęć w oknie odprawy.
  function karta(k,konto,miejsce,sposob){
    const t=teraz(),u=ustawienia(k.org),kl=klientOk(k,konto),dzisiaj=terminyDni({...k,miejsca:[miejsce]},t.dzien,t.dzien).filter(({z,t:x})=>!x.odwolany&&z.lista.includes(konto))
    const zajecia=dzisiaj.map(({z,t:x})=>({id:x.id,nazwa:x.nazwa,godzina:x.godzina,obecny:z.obecni.includes(konto),teraz:!z.obecni.includes(konto)&&t.minuta>=x.od-u.odprawaPrzed&&t.minuta<=x.do+u.odprawaPo}))
    const rezerwacje=pyt.rez.all(k.org,t.dzien,t.dzien).filter(r=>r.konto===konto&&r.stan==='rezerwacja').map(r=>({id:r.id,stanowisko:obiekt.stanowiska(k.org).find(s=>s.id===r.stanowisko),od:naGodzine(r.od),do:naGodzine(r.do),teraz:t.minuta>=r.od-u.odprawaPrzed&&t.minuta<=r.do})).filter(r=>r.stanowisko?.lokalizacja===miejsce).map(r=>({...r,stanowisko:r.stanowisko.nazwa}))
    const wolne=wybierz(k.org,konto,{dzien:t.dzien,miejsce,rodzaj:'sala',minuta:t.minuta},k.port.uzycieKarnetu),bylJuz=pyt.wejscia.all(k.org,t.dzien,t.dzien).some(w=>w.konto===konto&&w.lokalizacja===miejsce&&!w.cofniete)
    const odprawa=numer()
    odprawy.set(odprawa,{org:k.org,konto,miejsce,sposob,do:zegar()+ODPRAWA_MS})
    return {odprawa,nazwa:kl.nazwa,sposob,zajecia,rezerwacje,wolne:!!wolne||kl.wejscia>0,karnet:wolne?opisKarnetu(k,wolne):null,wejscia:kl.wejscia,bylJuz}
  }
  function wpusc(k,konto,z,sposob,rez=null,miejsce=null){
    const stop=straz.wejscie(k,konto,miejsce??z.miejsce)
    wymagaj(!stop,409,stop??undefined)
    if(z){
      klientOk(k,konto)
      k.port.wizyta('obecnosc',konto,z.id)
      return {wszedl:true,rodzaj:'zajecia',nazwa:z.nazwa}
    }
    const d=dzis(),kl=klientOk(k,konto),karnet=rez?.karnet?pyt.karnet.get(k.org,rez.karnet):null
    const wazny=karnet&&czynny(karnet,d)?karnet:wybierz(k.org,konto,{dzien:d,miejsce,rodzaj:'sala',minuta:teraz().minuta},k.port.uzycieKarnetu)
    wymagaj(wazny||kl.wejscia>0,409,'Brak ważnego karnetu.')
    // Wejście przyznane w recepcji odlicza dziennik One.
    if(!wazny)k.port.grafik('przyznajWejscia',{klient:konto,ile:-1,wejscia:kl.wejscia})
    return obiekt.transakcja(()=>{
      if(rez)wymagaj(db.prepare("UPDATE studio_rezerwacje SET stan='obecny' WHERE org=? AND id=? AND stan='rezerwacja'").run(k.org,rez.id).changes===1,409)
      odczytane.delete(k.port)
      db.prepare('INSERT INTO studio_wejscia(org,konto,lokalizacja,czas,dzien,rodzaj,cel,karnet,sposob,cofniete) VALUES(?,?,?,?,?,?,?,?,?,0)').run(k.org,konto,miejsce,zegar(),d,rez?'stanowisko':'wolne',rez?.id??null,wazny?.id??null,sposob)
      return {wszedl:true,rodzaj:rez?'stanowisko':'wolne',nazwa:rez?'Rezerwacja stanowiska':'Wejście na salę'}
    })
  }
  function zOdprawy(k,q){
    sprzataj()
    const o=odprawy.get(q.odprawa)
    wymagaj(o&&o.org===k.org,404,'Odprawa wygasła. Zeskanuj kod jeszcze raz.')
    wymagaj(k.miejsca.includes(o.miejsce),403)
    wymagaj(q.zajecia===undefined||q.rezerwacja===undefined)
    let z=null,rez=null
    if(q.zajecia!==undefined){
      z=znajdzTermin(k,q.zajecia)
      wymagaj(z.miejsce===o.miejsce&&z.lista.includes(o.konto),409)
    }else if(q.rezerwacja!==undefined){
      rez=pyt.rez.all(k.org,dzis(),dzis()).find(r=>r.id===q.rezerwacja&&r.konto===o.konto&&r.stan==='rezerwacja')
      wymagaj(rez,404)
    }
    const w=wpusc(k,o.konto,z,o.sposob,rez,o.miejsce)
    odprawy.delete(q.odprawa)
    return w
  }
  // Wejście z kartki, spisane podczas awarii. Zajęcia mają swój dziennik, więc tu trafia tylko wejście na salę.
  function zalegle(k,{klucz,konto,czas},miejsce){
    klientOk(k,konto)
    const t=wPolsce(czas),cel='zalegle-'+klucz
    if(db.prepare('SELECT 1 FROM studio_wejscia WHERE org=? AND cel=?').get(k.org,cel))return {zapisano:true}
    wymagaj(!pyt.wejscia.all(k.org,t.dzien,t.dzien).some(w=>w.konto===konto&&w.lokalizacja===miejsce&&!w.cofniete),409,'To wejście jest już w rejestrze.')
    const w=wybierz(k.org,konto,{dzien:t.dzien,miejsce,rodzaj:'sala',minuta:t.minuta},k.port.uzycieKarnetu)
    wymagaj(w,409,'Tego dnia nie było ważnego karnetu.')
    odczytane.delete(k.port)
    db.prepare("INSERT INTO studio_wejscia(org,konto,lokalizacja,czas,dzien,rodzaj,cel,karnet,sposob,cofniete) VALUES(?,?,?,?,?,'wolne',?,?,'po-awarii',0)").run(k.org,konto,miejsce,czas,t.dzien,cel,w.id)
    dziennik(k,'wejscie.zalegle',konto)
    return {zapisano:true}
  }
  return {polecenia,pokrycie,straz,zalegle,odprawaOsoby:karta,osobaOdprawy:id=>odprawy.get(id)?.konto,ustawienia,opisKarnetu,karnety:(org,konto)=>pyt.karnety.all(org,konto),wszystkieKarnety:org=>pyt.wszystkie.all(org),produkty:org=>pyt.produkty.all(org),koniec,czynny,wybierz,termin,terminyDni,znajdzTermin,metaZajec,wzorZ,
    // Kto stracił rolę albo dostęp, oddaje przyszłe stanowiska. Woła to One w tej samej chwili, w której oddaje jego miejsca na zajęciach
    // (platforma.mjs, zwolnijMiejsca). To, co się odbyło, zostaje.
    oddajStanowiska(org,klienci){
      const d=dzis()
      for(const {konto} of db.prepare("SELECT DISTINCT konto FROM studio_rezerwacje WHERE org=? AND stan='rezerwacja' AND dzien>=?").all(org,d))
        if(!klienci.includes(konto))db.prepare("UPDATE studio_rezerwacje SET stan='odwolana' WHERE org=? AND konto=? AND stan='rezerwacja' AND dzien>=?").run(org,konto,d)
    },
    rezerwacje:(...a)=>pyt.rez.all(...a),wejsciaDnia,ostatnieWizyty,dniWizyt,rezerwacjaMozliwa,zajeteStanowisko,odprawa:(k,kod,miejsce)=>karta(k,zKodu(k.org,kod),miejsce,'urzadzenie'),zOdprawy,klientOk}
}
