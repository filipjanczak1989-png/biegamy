// Obiekt sportowy: lokalizacje, sale, stanowiska, personel, zmiany, wyposażenie, zgłoszenia i kartoteki.
// Grafiku, rezerwacji i obecności tu nie ma. Należą do dziennika wizyt One.
import {wymagaj,pola,tekst,liczba,zListy,kluczOk,dzienOk,dodajDni,naMinuty,naGodzine,nachodza,numer,zJson,ID,wPolsce,roznicaDni,dzienTygodnia} from './wspolne.mjs'

export const RODZAJE_STANOWISK=['bieznia','rower','trenazer','orbitrek','wioslarz','schody','lustro','sila','mata','sala','inne']
export const FUNKCJE_PERSONELU=['manager','kierownik','recepcja','technik','ksiegowosc','trener','instruktor']
export const NOWE_FUNKCJE=['kierownik','ksiegowosc','instruktor']
const PILNOSC=['niska','zwykla','pilna'],STANY_SPRZETU=['sprawny','ograniczony','wylaczony','wycofany']
const GODZINY=Array(7).fill([360,1320])
const rodzajZNazwy=n=>/bie[zż]n/i.test(n)?'bieznia':/rower|ride/i.test(n)?'rower':/orbitrek/i.test(n)?'orbitrek':/wio[sś]l/i.test(n)?'wioslarz':/mirror|lustr/i.test(n)?'lustro':'inne'

export function obiektStudia(db,{zegar,dziennik}){
  db.exec(`CREATE TABLE IF NOT EXISTS studio_lokalizacje(org TEXT NOT NULL,id TEXT NOT NULL,nazwa TEXT NOT NULL,adres TEXT NOT NULL,otwarte TEXT NOT NULL,zamknieta INTEGER NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_sale(org TEXT NOT NULL,id TEXT NOT NULL,lokalizacja TEXT NOT NULL,nazwa TEXT NOT NULL,pojemnosc INTEGER NOT NULL,zamknieta INTEGER NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_stanowiska(org TEXT NOT NULL,id TEXT NOT NULL,lokalizacja TEXT NOT NULL,sala TEXT,nazwa TEXT NOT NULL,rodzaj TEXT NOT NULL,wycofane INTEGER NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_sprzet(org TEXT NOT NULL,id TEXT NOT NULL,lokalizacja TEXT NOT NULL,stanowisko TEXT,nazwa TEXT NOT NULL,rodzaj TEXT NOT NULL,numer TEXT NOT NULL,stan TEXT NOT NULL,
    przeglad_dni INTEGER,przeglad_godzin INTEGER,ostatni TEXT NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_zgloszenia(org TEXT NOT NULL,id TEXT NOT NULL,lokalizacja TEXT NOT NULL,sprzet TEXT,stanowisko TEXT,rodzaj TEXT NOT NULL,pilnosc TEXT NOT NULL,opis TEXT NOT NULL,stan TEXT NOT NULL,wylacza INTEGER NOT NULL,
    zglosil TEXT,zrodlo TEXT NOT NULL,przyjal TEXT,czas INTEGER NOT NULL,zamknieto INTEGER,wynik TEXT,wersja INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_personel(org TEXT NOT NULL,konto TEXT NOT NULL,funkcja TEXT NOT NULL,lokalizacje TEXT NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,konto)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_zmiany(org TEXT NOT NULL,id TEXT NOT NULL,konto TEXT NOT NULL,lokalizacja TEXT NOT NULL,dzien TEXT NOT NULL,od INTEGER NOT NULL,do INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE INDEX IF NOT EXISTS studio_zmiany_dnia ON studio_zmiany(org,dzien);
  CREATE TABLE IF NOT EXISTS studio_kartoteki(org TEXT NOT NULL,konto TEXT NOT NULL,lokalizacja TEXT,etykiety TEXT NOT NULL,uwaga TEXT NOT NULL,opieka INTEGER NOT NULL,wita INTEGER NOT NULL,wersja INTEGER NOT NULL,zapisano INTEGER NOT NULL,PRIMARY KEY(org,konto)) STRICT`)
  const pyt={
    lok:db.prepare('SELECT * FROM studio_lokalizacje WHERE org=? ORDER BY rowid'),
    sale:db.prepare('SELECT * FROM studio_sale WHERE org=? ORDER BY rowid'),
    st:db.prepare('SELECT * FROM studio_stanowiska WHERE org=? ORDER BY rowid'),
    sprzet:db.prepare('SELECT * FROM studio_sprzet WHERE org=? ORDER BY rowid'),
    zgl:db.prepare('SELECT * FROM studio_zgloszenia WHERE org=? ORDER BY czas DESC,id'),
    osoba:db.prepare('SELECT * FROM studio_personel WHERE org=? AND konto=?'),
    personel:db.prepare('SELECT * FROM studio_personel WHERE org=? ORDER BY konto'),
    zmiany:db.prepare('SELECT * FROM studio_zmiany WHERE org=? AND dzien BETWEEN ? AND ? ORDER BY dzien,od,id'),
    karta:db.prepare('SELECT * FROM studio_kartoteki WHERE org=? AND konto=?'),
    marka:null
  }
  const lokalizacje=org=>pyt.lok.all(org).map(l=>({...l,otwarte:JSON.parse(l.otwarte),zamknieta:!!l.zamknieta}))
  const sale=org=>pyt.sale.all(org).map(x=>({...x,zamknieta:!!x.zamknieta}))
  const stanowiska=org=>pyt.st.all(org).map(x=>({...x,wycofane:!!x.wycofane}))
  const karta=(org,konto)=>{
    const w=pyt.karta.get(org,konto)
    return w?{...w,etykiety:JSON.parse(w.etykiety),opieka:!!w.opieka,wita:!!w.wita}:{org,konto,lokalizacja:null,etykiety:[],uwaga:'',opieka:true,wita:false,wersja:0,zapisano:0}
  }
  // Operacja złożona z kilku poleceń jest jednym zapisem: wewnętrzna transakcja dołącza do trwającej.
  const transakcja=fn=>{
    if(db.isTransaction)return fn()
    db.exec('BEGIN IMMEDIATE')
    try{const w=fn();db.exec('COMMIT');return w}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  const znajdz=(lista,id,kod=404)=>{const x=lista.find(w=>w.id===id);wymagaj(x,kod);return x}
  const wZasiegu=(k,x)=>k.miejsca.includes(x.lokalizacja??x.id)
  const moja=(k,id)=>{const l=znajdz(lokalizacje(k.org),id);wymagaj(wZasiegu(k,l),403);return l}

  // Pierwsze wejście przejmuje to, co organizacja już ma w One: sale jako lokalizacje, stanowiska i urządzenia. Raz na organizację.
  function zapewnij(k){
    if(pyt.lok.all(k.org).length)return
    const zZewnatrz=[k.port.lokalizacje(),k.port.stanowiska(),k.port.sprzet()],dzis=wPolsce(zegar()).dzien
    transakcja(()=>{
      const [ml,st,sp]=zZewnatrz
      for(const m of ml){
        db.prepare('INSERT INTO studio_lokalizacje VALUES(?,?,?,?,?,0,1)').run(k.org,m.id,m.nazwa,'',JSON.stringify(GODZINY))
        db.prepare('INSERT INTO studio_sale VALUES(?,?,?,?,?,0,1)').run(k.org,m.id+'-1',m.id,m.nazwa,20)
      }
      for(const w of st)db.prepare('INSERT INTO studio_stanowiska VALUES(?,?,?,?,?,?,0,1)').run(k.org,w.id,w.miejsce,w.miejsce+'-1',w.nazwa,rodzajZNazwy(w.nazwa))
      for(const w of st)db.prepare('INSERT INTO studio_sprzet VALUES(?,?,?,?,?,?,?,?,?,?,?,1)').run(k.org,'s-'+w.id,w.miejsce,w.id,w.nazwa,rodzajZNazwy(w.nazwa),'','sprawny',180,400,dzis)
      for(const w of sp)db.prepare('INSERT INTO studio_sprzet VALUES(?,?,?,NULL,?,?,?,?,?,NULL,?,1)').run(k.org,'s-'+w.id,w.miejsce,w.typ,rodzajZNazwy(w.typ),'','sprawny',365,dzis)
    })
    k.zmiana()
  }
  // Dla daneOne: jedyne źródło lokalizacji, stanowisk i przydziałów organizacji, która używa Studio OS.
  function struktura(org,marka){
    const l=lokalizacje(org)
    if(!l.length)return null
    const wszystkie=l.map(x=>x.id),czynne=l.filter(x=>!x.zamknieta).map(x=>x.id),dom=czynne[0]??wszystkie[0]
    return {miejsca:l.map(x=>({id:x.id,nazwa:x.nazwa,...(x.zamknieta?{zamkniete:true}:{})})),marka:marka?.(org)??{},
      stanowiska:stanowiska(org).map(w=>({id:w.id,nazwa:w.nazwa,miejsce:w.lokalizacja,tryb:'ręczny',...(w.wycofane?{wycofane:true}:{})})),
      domowe:konto=>{const x=karta(org,konto).lokalizacja;return czynne.includes(x)?x:dom},
      dostep(konto,rola){
        if(!['pracownik','trener'].includes(rola))return wszystkie
        const x=zJson(pyt.osoba.get(org,konto)?.lokalizacje)?.filter(id=>wszystkie.includes(id))
        return x?.length?x:rola==='trener'?wszystkie:[dom]
      },
      // Technik i księgowość mają w Genesis rolę pracownika, ale klientów nie obsługują, także starymi poleceniami One.
      bezObslugi:(konto,rola)=>rola==='pracownik'&&['technik','ksiegowosc'].includes(pyt.osoba.get(org,konto)?.funkcja)}
  }
  // Granice pakietu i maszyny czekające na dopuszczenie po naprawie dopowiada rozszerzenie (index.mjs).
  const straz={dodaj:()=>{},wylaczone:()=>[],funkcje:FUNKCJE_PERSONELU.filter(f=>!NOWE_FUNKCJE.includes(f))}
  const wersja=(stara,q)=>{wymagaj(q.wersja===stara,409,'Ktoś zmienił ten wpis. Odśwież ekran.');return stara+1}
  const godzinyOk=o=>{
    wymagaj(Array.isArray(o)&&o.length===7)
    return JSON.stringify(o.map(d=>{
      if(d===null)return null
      wymagaj(Array.isArray(d)&&d.length===2)
      liczba(d[0],0,1439);liczba(d[1],1,1440);wymagaj(d[0]<d[1])
      return [d[0],d[1]]
    }))
  }
  const nowyId=(lista,nazwa)=>{
    const rdzen=nazwa.normalize('NFKD').replace(/\p{M}/gu,'').replace(/ł/g,'l').replace(/Ł/g,'L').replace(/[^\p{L}\p{N}]+/gu,'-').replace(/[^a-zA-Z0-9-]/g,'').toLowerCase().replace(/^-+|-+$/g,'').slice(0,30)||'poz'
    let id=rdzen,n=1
    while(lista.some(x=>x.id===id))id=rdzen+'-'+(++n)
    return id
  }
  const przyszle=(k,filtr)=>{
    const dzis=wPolsce(zegar()).dzien
    return k.port.zajecia().filter(z=>z.data&&z.data>=dzis&&!z.odwolany&&filtr(z))
  }

  const polecenia={
    lokalizacja:['W',null,(k,q)=>{
      pola(q,'nazwa adres otwarte','id wersja')
      const nazwa=tekst(q.nazwa,60),adres=tekst(q.adres,120,0),otwarte=godzinyOk(q.otwarte),l=lokalizacje(k.org)
      wymagaj(!l.some(x=>x.nazwa===nazwa&&x.id!==q.id),409,'Taka lokalizacja już jest.')
      let id=q.id
      if(id===undefined){
        wymagaj(l.filter(x=>!x.zamknieta).length<k.limity.lokalizacje,409,'Pakiet organizacji nie obejmuje kolejnej lokalizacji.')
        wymagaj(k.ma('multi')||l.filter(x=>!x.zamknieta).length<1,403,'Kolejna lokalizacja wymaga funkcji „Wiele lokalizacji”.')
        straz.dodaj(k,'lokalizacji')
        id=nowyId(l,nazwa)
        transakcja(()=>{
          db.prepare('INSERT INTO studio_lokalizacje VALUES(?,?,?,?,?,0,1)').run(k.org,id,nazwa,adres,otwarte)
          db.prepare('INSERT INTO studio_sale VALUES(?,?,?,?,?,0,1)').run(k.org,nowyId(sale(k.org),id+'-1'),id,'Sala główna',20)
        })
      }else{
        const s=znajdz(l,id),w=wersja(s.wersja,q)
        db.prepare('UPDATE studio_lokalizacje SET nazwa=?,adres=?,otwarte=?,wersja=? WHERE org=? AND id=?').run(nazwa,adres,otwarte,w,k.org,id)
      }
      dziennik(k,'lokalizacja',id)
      k.zmiana()
      return {id}
    }],
    zamknijLokalizacje:['W',null,(k,q)=>{
      pola(q,'id wersja zamknieta')
      wymagaj(typeof q.zamknieta==='boolean')
      const l=lokalizacje(k.org),x=znajdz(l,q.id),w=wersja(x.wersja,q)
      if(q.zamknieta){
        wymagaj(l.filter(y=>!y.zamknieta).length>1,409,'Musi zostać choć jedna czynna lokalizacja.')
        wymagaj(!przyszle(k,z=>z.miejsce===x.id).length,409,'Najpierw odwołaj przyszłe zajęcia w tej lokalizacji.')
      }else wymagaj(l.filter(y=>!y.zamknieta).length<k.limity.lokalizacje,409,'Pakiet organizacji nie obejmuje kolejnej lokalizacji.')
      db.prepare('UPDATE studio_lokalizacje SET zamknieta=?,wersja=? WHERE org=? AND id=?').run(Number(q.zamknieta),w,k.org,x.id)
      dziennik(k,q.zamknieta?'lokalizacja.zamknieta':'lokalizacja.otwarta',x.id)
      k.zmiana()
      return true
    }],
    sala:['WM',null,(k,q)=>{
      pola(q,'lokalizacja nazwa pojemnosc','id wersja zamknieta')
      const nazwa=tekst(q.nazwa,60),poj=liczba(q.pojemnosc,1,500),l=moja(k,q.lokalizacja),s=sale(k.org)
      wymagaj(!s.some(x=>x.nazwa===nazwa&&x.lokalizacja===l.id&&x.id!==q.id&&!x.zamknieta),409,'Taka sala już jest.')
      if(q.id===undefined){
        wymagaj(!l.zamknieta&&s.length<200,409)
        const id=nowyId(s,l.id+'-'+nazwa)
        db.prepare('INSERT INTO studio_sale VALUES(?,?,?,?,?,0,1)').run(k.org,id,l.id,nazwa,poj)
        return {id}
      }
      const x=znajdz(s,q.id)
      wymagaj(x.lokalizacja===l.id&&(q.zamknieta===undefined||typeof q.zamknieta==='boolean'))
      const w=wersja(x.wersja,q)
      if(q.zamknieta)wymagaj(!stanowiska(k.org).some(y=>y.sala===x.id&&!y.wycofane),409,'Najpierw przenieś stanowiska z tej sali.')
      db.prepare('UPDATE studio_sale SET nazwa=?,pojemnosc=?,zamknieta=?,wersja=? WHERE org=? AND id=?').run(nazwa,poj,Number(q.zamknieta??x.zamknieta),w,k.org,x.id)
      return {id:x.id}
    }],
    stanowisko:['WM',null,(k,q)=>{
      pola(q,'sala nazwa rodzaj','id wersja wycofane')
      const nazwa=tekst(q.nazwa,60),rodzaj=zListy(q.rodzaj,RODZAJE_STANOWISK),sala=znajdz(sale(k.org),q.sala),s=stanowiska(k.org)
      wymagaj(wZasiegu(k,sala),403)
      wymagaj(!sala.zamknieta,409)
      wymagaj(!s.some(x=>x.nazwa===nazwa&&x.lokalizacja===sala.lokalizacja&&x.id!==q.id&&!x.wycofane),409,'Takie stanowisko już jest.')
      let id=q.id
      if(id===undefined){
        wymagaj(s.length<500,409)
        straz.dodaj(k,'stanowisk')
        id=nowyId(s,nazwa)
        transakcja(()=>{
          db.prepare('INSERT INTO studio_stanowiska VALUES(?,?,?,?,?,?,0,1)').run(k.org,id,sala.lokalizacja,sala.id,nazwa,rodzaj)
          if(!['mata','inne'].includes(rodzaj))db.prepare('INSERT INTO studio_sprzet VALUES(?,?,?,?,?,?,?,?,?,?,?,1)').run(k.org,'s-'+id.slice(0,38),sala.lokalizacja,id,nazwa,rodzaj,'','sprawny',180,400,wPolsce(zegar()).dzien)
        })
      }else{
        // Stanowisko nie zmienia lokalizacji. Dziennik wizyt wskazuje je razem z miejscem.
        const x=znajdz(s,id)
        wymagaj(x.lokalizacja===sala.lokalizacja,409,'Stanowisko przenosi się tylko w obrębie jednej lokalizacji.')
        wymagaj(q.wycofane===undefined||typeof q.wycofane==='boolean')
        db.prepare('UPDATE studio_stanowiska SET sala=?,nazwa=?,rodzaj=?,wycofane=?,wersja=? WHERE org=? AND id=?').run(sala.id,nazwa,rodzaj,Number(q.wycofane??x.wycofane),wersja(x.wersja,q),k.org,id)
      }
      dziennik(k,'stanowisko',id)
      k.zmiana()
      return {id}
    }],
    sprzet:['WMAS',null,(k,q)=>{
      pola(q,'nazwa rodzaj lokalizacja','id wersja stanowisko numer stan przegladDni przegladGodzin')
      const nazwa=tekst(q.nazwa,60),rodzaj=zListy(q.rodzaj,RODZAJE_STANOWISK),l=moja(k,q.lokalizacja),s=pyt.sprzet.all(k.org)
      const nr=tekst(q.numer??'',40,0),stan=zListy(q.stan??'sprawny',STANY_SPRZETU),st=q.stanowisko??null
      if(st!==null)wymagaj(znajdz(stanowiska(k.org),st).lokalizacja===l.id)
      const dni=q.przegladDni===undefined||q.przegladDni===null?null:liczba(q.przegladDni,7,1500),godz=q.przegladGodzin===undefined||q.przegladGodzin===null?null:liczba(q.przegladGodzin,10,20000)
      let id=q.id
      if(id===undefined){
        wymagaj(s.length<1000,409)
        id='s-'+numer().slice(0,12)
        db.prepare('INSERT INTO studio_sprzet VALUES(?,?,?,?,?,?,?,?,?,?,?,1)').run(k.org,id,l.id,st,nazwa,rodzaj,nr,stan,dni,godz,wPolsce(zegar()).dzien)
      }else{
        const x=znajdz(s,id)
        wymagaj(wZasiegu(k,x),403)
        db.prepare('UPDATE studio_sprzet SET lokalizacja=?,stanowisko=?,nazwa=?,rodzaj=?,numer=?,stan=?,przeglad_dni=?,przeglad_godzin=?,wersja=? WHERE org=? AND id=?')
          .run(l.id,st,nazwa,rodzaj,nr,stan,dni,godz,wersja(x.wersja,q),k.org,id)
      }
      dziennik(k,'sprzet',id)
      return {id}
    }],
    // Zgłosić może każdy z personelu, a zawodnik ze swojego telefonu. Wyłączyć sprzęt może tylko obsługa.
    zglos:['WMRASTZ',null,(k,q)=>{
      pola(q,'klucz opis','stanowisko sprzet pilnosc wylacza')
      const opis=tekst(q.opis,300,3),id=kluczOk(q.klucz),pilnosc=zListy(q.pilnosc??'zwykla',PILNOSC)
      const juz=pyt.zgl.all(k.org).find(z=>z.id===id)
      if(juz){wymagaj(juz.opis===opis&&juz.zglosil===k.konto,409);return {id,stan:juz.stan}}
      return nowe(k.org,{id,opis,pilnosc,stanowisko:q.stanowisko??null,sprzet:q.sprzet??null,wylacza:k.kim==='Z'||k.kim==='T'?false:q.wylacza===true,zglosil:k.konto,zrodlo:k.kim==='Z'?'klient':'personel'},k.miejsca)
    }],
    zgloszenie:['WMAS',null,(k,q)=>{
      pola(q,'id wersja stan','wynik wylacza')
      const z=znajdz(pyt.zgl.all(k.org),q.id)
      wymagaj(wZasiegu(k,z),403)
      wymagaj(z.stan!=='zamkniete',409)
      const stan=zListy(q.stan,['przyjete','zamkniete']),w=wersja(z.wersja,q),wynik=stan==='zamkniete'?tekst(q.wynik,300,3):null,wylacza=q.wylacza===undefined?z.wylacza:Number(q.wylacza===true)
      const teraz=zegar()
      transakcja(()=>{
        db.prepare('UPDATE studio_zgloszenia SET stan=?,przyjal=?,zamknieto=?,wynik=?,wylacza=?,wersja=? WHERE org=? AND id=?').run(stan,k.konto,stan==='zamkniete'?teraz:null,wynik,wylacza,w,k.org,z.id)
        // Zamknięty przegląd zeruje licznik dni i godzin tego urządzenia.
        if(stan==='zamkniete'&&z.rodzaj==='przeglad'&&z.sprzet)db.prepare('UPDATE studio_sprzet SET ostatni=?,wersja=wersja+1 WHERE org=? AND id=?').run(wPolsce(teraz).dzien,k.org,z.sprzet)
      })
      dziennik(k,'zgloszenie.'+stan,z.id)
      return true
    }],
    przeglad:['WMAS',null,(k,q)=>{
      pola(q,'sprzet klucz','opis')
      const s=znajdz(pyt.sprzet.all(k.org),q.sprzet)
      wymagaj(wZasiegu(k,s),403)
      wymagaj(!pyt.zgl.all(k.org).some(z=>z.sprzet===s.id&&z.rodzaj==='przeglad'&&z.stan!=='zamkniete'&&z.id!==q.klucz),409,'Przegląd tego urządzenia jest już zlecony.')
      return nowe(k.org,{id:kluczOk(q.klucz),opis:tekst(q.opis??'Przegląd okresowy',300,3),pilnosc:'zwykla',sprzet:s.id,stanowisko:s.stanowisko,wylacza:false,zglosil:k.konto,zrodlo:'personel',rodzaj:'przeglad'},k.miejsca)
    }],
    personel:['WM',null,k=>{
      const role={wlasciciel:'Właściciel',administrator:'Administrator',pracownik:'Pracownik',trener:'Trener'}
      return k.port.konta().filter(o=>o.role.some(r=>role[r])).map(o=>{
        const w=pyt.osoba.get(k.org,o.konto)
        return {konto:o.konto,nazwa:k.port.nazwaKonta(o.konto),role:o.role.filter(r=>role[r]).map(r=>role[r]),funkcja:w?.funkcja??(o.role.includes('trener')?'trener':'recepcja'),lokalizacje:zJson(w?.lokalizacje,[]),wersja:w?.wersja??0}
      })
    }],
    // Rolę nadaje Genesis. Tu właściciel mówi tylko, czym się ta osoba zajmuje i gdzie pracuje.
    przypiszPersonel:['W',null,(k,q)=>{
      pola(q,'konto funkcja lokalizacje wersja')
      const o=k.port.konta().find(x=>x.konto===q.konto)
      wymagaj(o&&o.role.some(r=>['pracownik','trener'].includes(r)),403,'Tę osobę zaprasza się w Centrum Genesis.')
      zListy(q.funkcja,straz.funkcje)
      wymagaj(['trener','instruktor'].includes(q.funkcja)?o.role.includes('trener'):o.role.includes('pracownik'),409,'Ta funkcja wymaga innej roli w Genesis.')
      const ids=lokalizacje(k.org).map(l=>l.id)
      wymagaj(Array.isArray(q.lokalizacje)&&q.lokalizacje.length&&q.lokalizacje.length<=ids.length&&new Set(q.lokalizacje).size===q.lokalizacje.length&&q.lokalizacje.every(l=>ids.includes(l)))
      const w=wersja(pyt.osoba.get(k.org,q.konto)?.wersja??0,q)
      db.prepare('INSERT OR REPLACE INTO studio_personel VALUES(?,?,?,?,?)').run(k.org,q.konto,q.funkcja,JSON.stringify(q.lokalizacje),w)
      dziennik(k,'personel.'+q.funkcja,q.konto)
      k.zmiana()
      return true
    }],
    zmiany:['WMRAST',null,(k,q)=>{
      pola(q,'od do')
      wymagaj(roznicaDni(dzienOk(q.od),dzienOk(q.do))>=0&&roznicaDni(q.od,q.do)<=62)
      const wl=['W','M'].includes(k.kim)
      return pyt.zmiany.all(k.org,q.od,q.do).filter(z=>wZasiegu(k,z)||z.konto===k.konto).map(({org,...z})=>({...z,nazwa:k.port.nazwaKonta(z.konto),moja:z.konto===k.konto,...(wl?{}:{konto:undefined})}))
    }],
    dodajZmiane:['WM',null,(k,q)=>{
      pola(q,'konto lokalizacja dzien od do','tygodnie')
      const l=moja(k,q.lokalizacja),od=naMinuty(q.od),koniec=q.do==='24:00'?1440:naMinuty(q.do),dzis=wPolsce(zegar()).dzien
      wymagaj(k.port.konta().some(o=>o.konto===q.konto&&o.role.some(r=>['pracownik','trener','administrator','wlasciciel'].includes(r))),403)
      wymagaj(od<koniec&&koniec-od<=960&&dzienOk(q.dzien)>=dzis&&!l.zamknieta,409)
      const daty=Array.from({length:liczba(q.tygodnie??1,1,12)},(_,i)=>dodajDni(q.dzien,7*i))
      return transakcja(()=>{
        for(const d of daty){
          wymagaj(!pyt.zmiany.all(k.org,d,d).some(z=>z.konto===q.konto&&nachodza(z,{od,do:koniec})),409,'Ta osoba ma już w tym czasie zmianę: '+d)
          db.prepare('INSERT INTO studio_zmiany VALUES(?,?,?,?,?,?,?)').run(k.org,numer(),q.konto,l.id,d,od,koniec)
        }
        return {dodano:daty.length}
      })
    }],
    usunZmiane:['WM',null,(k,q)=>{
      pola(q,'id')
      const z=db.prepare('SELECT * FROM studio_zmiany WHERE org=? AND id=?').get(k.org,String(q.id))
      wymagaj(z,404)
      wymagaj(wZasiegu(k,z),403)
      db.prepare('DELETE FROM studio_zmiany WHERE org=? AND id=?').run(k.org,z.id)
      return true
    }],
    zapiszKartoteke:['WMR',null,(k,q)=>{
      pola(q,'konto wersja','lokalizacja etykiety uwaga')
      wymagaj(k.port.klienci().some(x=>x.id===q.konto),404)
      const s=karta(k.org,q.konto),w=wersja(s.wersja,q),dom=q.lokalizacja===undefined?s.lokalizacja:q.lokalizacja
      if(dom!==null)wymagaj(lokalizacje(k.org).some(l=>l.id===dom&&!l.zamknieta))
      const e=q.etykiety??s.etykiety
      wymagaj(Array.isArray(e)&&e.length<=8&&new Set(e).size===e.length&&e.every(x=>tekst(x,24)))
      zapiszKarte({...s,lokalizacja:dom,etykiety:e,uwaga:tekst(q.uwaga??s.uwaga,240,0),wersja:w})
      dziennik(k,'kartoteka',q.konto)
      if(dom!==s.lokalizacja)k.zmiana()
      return true
    }]
  }
  function zapiszKarte(x){
    db.prepare('INSERT OR REPLACE INTO studio_kartoteki VALUES(?,?,?,?,?,?,?,?,?)').run(x.org,x.konto,x.lokalizacja,JSON.stringify(x.etykiety),x.uwaga,Number(x.opieka),Number(x.wita),x.wersja,zegar())
  }
  // Wspólna droga zgłoszenia: z ekranu osoby i z urządzenia.
  function nowe(org,{id=numer(),opis,pilnosc='zwykla',stanowisko=null,sprzet=null,wylacza=false,zglosil=null,zrodlo,rodzaj='awaria'},zasieg=null){
    const st=stanowisko===null?null:znajdz(stanowiska(org),stanowisko),sp=sprzet===null?pyt.sprzet.all(org).find(s=>st&&s.stanowisko===st.id)??null:znajdz(pyt.sprzet.all(org),sprzet)
    wymagaj(st||sp)
    const lok=(st??sp).lokalizacja
    wymagaj(!zasieg||zasieg.includes(lok),403)
    wymagaj(pyt.zgl.all(org).filter(z=>z.stan!=='zamkniete').length<500,409)
    if(pyt.zgl.all(org).some(z=>z.id===id))return {id}
    db.prepare("INSERT INTO studio_zgloszenia VALUES(?,?,?,?,?,?,?,?,'nowe',?,?,?,NULL,?,NULL,NULL,1)").run(org,id,lok,sp?.id??null,st?.id??sp?.stanowisko??null,rodzaj,pilnosc,opis,Number(wylacza),zglosil,zrodlo,zegar())
    return {id,stan:'nowe',stanowisko:st?.id??sp?.stanowisko??null}
  }
  // Czego nie wolno dziś używać i dlaczego.
  function wylaczone(org){
    const wynik=new Map()
    for(const s of pyt.sprzet.all(org))if(s.stanowisko&&['wylaczony','wycofany'].includes(s.stan))wynik.set(s.stanowisko,'Sprzęt wyłączony z użytku')
    for(const z of pyt.zgl.all(org))if(z.wylacza&&z.stan!=='zamkniete'&&z.stanowisko)wynik.set(z.stanowisko,'Awaria: czeka na naprawę')
    for(const s of straz.wylaczone(org))if(!wynik.has(s))wynik.set(s,'Po naprawie: czeka na dopuszczenie')
    return wynik
  }
  const otwarteW=(org,lok,dzien)=>{const l=lokalizacje(org).find(x=>x.id===lok);return !l||l.zamknieta?null:l.otwarte[dzienTygodnia(dzien)]}
  return {polecenia,straz,zapewnij,struktura,lokalizacje,sale,stanowiska,sprzet:org=>pyt.sprzet.all(org),zgloszenia:org=>pyt.zgl.all(org),personel:(org,konto)=>pyt.osoba.get(org,konto),karta,zapiszKarte,zmiany:(...a)=>pyt.zmiany.all(...a),
    nowe,wylaczone,otwarteW,transakcja,znajdz,wZasiegu,moja,przyszle,wersja,nowyId,naGodzine}
}
