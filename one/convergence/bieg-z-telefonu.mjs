// Odbiór biegów z aplikacji pomiaru na telefonie (Native Run). Kontrakt synchro-1: native-run/kontrakt/synchro-1.md.
//   łączenie    osoba tworzy w One jednorazowy kod, telefon wymienia go na własny klucz. Hasła ani sesji One telefon nie zna
//   zapis       samo podsumowanie, bez trasy. Klucz: sesja telefonu w zakresie konta i organizacji
//   powtórka    ta sama treść daje ten sam wynik, inna treść pod tym samym numerem niczego nie zmienia
//   podobny     bieg z zegarka albo z ręki o tej samej porze: pytanie do osoby, nigdy samodzielne łączenie
//   wycofanie   zostaje sam numer, więc spóźniona wysyłka nie wskrzesza treningu
// Wpis i nasza notatka o nim powstają w jednej transakcji, więc utracona odpowiedź nie daje dwóch treningów.
import {createHash,randomBytes,randomInt} from 'node:crypto'

const MIN=60000,H=60*MIN,ZAPAS_ZEGARA=5*MIN,KOD_WAZNY=10*MIN,TELEFONOW=5,NA_MINUTE=120,PROB_KODU=30
export const LIMIT_TRESCI=16*1024
export const UJAWNIENIE=Object.freeze({wersja:'bieg-z-telefonu-1',punkty:Object.freeze([
  'Telefon wyśle do BiegaMy One podsumowanie biegu: datę i godzinę, dystans, czas, postoje, przerwy i ocenę jakości pomiaru.',
  'Trasa zostaje w telefonie. One jej nie dostaje i nie może o nią poprosić.',
  'Trener zobaczy ten bieg tylko w zakresie zgód, których mu udzielisz. Nie przekazujemy go modelom AI.',
  'Każdy bieg wysyłasz sam, przyciskiem w telefonie. Telefon odłączysz tutaj w każdej chwili, a biegi, które już masz, zostaną.'])})
const ALFABET='ABCDEFGHJKMNPQRSTVWXYZ23456789',UUID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const skrot=x=>createHash('sha256').update(x).digest('hex')
const blad=(kod,opis,dodatek={})=>Object.assign(Error(opis),{kod,...dodatek})
const wymagaj=(ok,kod=400,opis='Nieprawidłowe żądanie.')=>{if(!ok)throw blad(kod,opis)}
const calk=(x,od,do_)=>Number.isSafeInteger(x)&&x>=od&&x<=do_
const zwykly=(o,pola)=>o&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).sort().join()===pola.split(' ').sort().join()
const strefa=x=>{try{return typeof x==='string'&&x.length<=70&&!!new Intl.DateTimeFormat('pl',{timeZone:x})}catch{return false}}

// Zamknięta lista pól. Nieznane pole, na przykład ślad trasy albo właściciel, odrzuca całość.
export function sprawdzTrening(t){
  wymagaj(zwykly(t,'sesja utc strefa rodzaj metry szacowaneM czas aktywny ruch przerw przerwyS jakosc aplikacja'))
  wymagaj(UUID.test(t.sesja)&&strefa(t.strefa)&&/^[\p{L} -]{2,40}$/u.test(t.rodzaj)&&/^[0-9A-Za-z._-]{1,40}$/.test(t.aplikacja))
  wymagaj(calk(t.utc,Date.UTC(2020,0,1),Date.UTC(2100,0,1))&&calk(t.metry,0,10000000)&&calk(t.szacowaneM,0,t.metry)&&calk(t.czas,1,366*86400)&&calk(t.aktywny,0,t.czas))
  wymagaj((t.ruch===null||calk(t.ruch,1,t.aktywny))&&calk(t.przerw,0,10000)&&calk(t.przerwyS,0,t.czas)&&['pełna','ograniczona','słaba','brak'].includes(t.jakosc))
  return t
}
const KOLEJNOSC=['sesja','utc','strefa','rodzaj','metry','szacowaneM','czas','aktywny','ruch','przerw','przerwyS','jakosc','aplikacja']
export const odcisk=t=>skrot(JSON.stringify(KOLEJNOSC.map(k=>t[k])))

// laczenie: false zostawia wczytanie podsumowania z pliku i chowa łączenie kodem. Wydana aplikacja na telefon (0.3-lab) nie ma dostępu do internetu, więc kod nic by tam nie dał.
export const biegZTelefonu=({zegar=Date.now,laczenie=true}={})=>({db,importy,p,poZapisie=()=>{}})=>{
  db.exec(`CREATE TABLE IF NOT EXISTS telefony_kody(
    konto TEXT PRIMARY KEY,org TEXT NOT NULL,kod TEXT NOT NULL,ujawnienie TEXT NOT NULL,wygasa INTEGER NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS telefony_biegu(
    id TEXT PRIMARY KEY,konto TEXT NOT NULL,org TEXT NOT NULL,klucz TEXT NOT NULL UNIQUE,nazwa TEXT NOT NULL,ujawnienie TEXT NOT NULL,od INTEGER NOT NULL,ostatnio INTEGER) STRICT;
    CREATE TABLE IF NOT EXISTS biegi_z_telefonu(
    org TEXT NOT NULL,konto TEXT NOT NULL,sesja TEXT NOT NULL,stan TEXT NOT NULL CHECK(stan IN ('zapisany','czeka','duplikat','wycofany')),
    odcisk TEXT,dane TEXT,kolizje TEXT,czas INTEGER NOT NULL,PRIMARY KEY(org,konto,sesja)) STRICT`)
  const sql={
    kod:db.prepare('DELETE FROM telefony_kody WHERE kod=? RETURNING *'),
    telefon:db.prepare('SELECT * FROM telefony_biegu WHERE klucz=?'),
    telefony:db.prepare('SELECT * FROM telefony_biegu WHERE konto=? AND org=? ORDER BY od'),
    ile:db.prepare('SELECT count(*) n FROM telefony_biegu WHERE konto=?'),
    bieg:db.prepare('SELECT * FROM biegi_z_telefonu WHERE org=? AND konto=? AND sesja=?'),
    biegi:db.prepare('SELECT * FROM biegi_z_telefonu WHERE org=? AND konto=? ORDER BY czas DESC'),
    zapisz:db.prepare(`INSERT INTO biegi_z_telefonu(org,konto,sesja,stan,odcisk,dane,kolizje,czas) VALUES(?,?,?,?,?,?,?,?)
      ON CONFLICT(org,konto,sesja) DO UPDATE SET stan=excluded.stan,odcisk=excluded.odcisk,dane=excluded.dane,kolizje=excluded.kolizje,czas=excluded.czas`)
  }
  const notuj=(k,t,stan,kolizje=null)=>sql.zapisz.run(k.org,k.konto,t.sesja,stan,odcisk(t),JSON.stringify(t),kolizje&&JSON.stringify(kolizje),zegar())
  // Ocena pochodzi z silnika pomiaru: „słaba” to ponad jedna piąta czasu bez dobrego sygnału.
  const watpliwy=t=>['słaba','brak'].includes(t.jakosc)
  const doBramki=t=>({id:t.sesja,utc:t.utc,strefa:t.strefa,metry:t.metry,czas:t.czas,ruch:t.ruch})

  // Zgadywanie kodu i zalewanie odbiornika. Liczniki w pamięci: po restarcie zaczynają od zera, a kod i tak żyje dziesięć minut.
  const okno=new Map()
  function wolno(klucz,ile,ms){
    const teraz=zegar(),l=(okno.get(klucz)??[]).filter(x=>x>teraz-ms)
    if(okno.size>5000)okno.clear()
    okno.set(klucz,l)
    return l.length<ile?(l.push(teraz),true):false
  }

  function polacz(q){
    wymagaj(zwykly(q,'v typ kod nazwa')&&typeof q.kod==='string'&&q.kod.length<=20&&typeof q.nazwa==='string'&&/^[\p{L}\p{N} ._()+-]{1,40}$/u.test(q.nazwa))
    wymagaj(wolno('kod',PROB_KODU,KOD_WAZNY),429,'Za dużo prób. Poczekaj dziesięć minut.')
    db.exec('BEGIN IMMEDIATE')
    try{
      const z=sql.kod.get(skrot(q.kod.toUpperCase().replace(/[^A-Z0-9]/g,'')))
      const ok=z&&z.wygasa>zegar()&&z.ujawnienie===UJAWNIENIE.wersja&&p.jestZawodnikiem(z.konto,z.org)&&sql.ile.get(z.konto).n<TELEFONOW
      const klucz=randomBytes(32).toString('base64url'),id=randomBytes(9).toString('base64url')
      if(ok)db.prepare('INSERT INTO telefony_biegu VALUES(?,?,?,?,?,?,?,NULL)').run(id,z.konto,z.org,skrot(klucz),q.nazwa,z.ujawnienie,zegar())
      // Zużyty kod znika także przy odmowie, dlatego zatwierdzamy przed wyjątkiem.
      db.exec('COMMIT')
      wymagaj(ok,401,'Kod jest nieprawidłowy albo wygasł. Utwórz w One nowy.')
      // Telefon zapamiętuje, dla czyjego konta zbiera biegi. To znak, nie nazwa konta.
      return {v:1,klucz,konto:znakKonta(z),nazwa:p.wTle(z.konto,z.org,s=>p.mojaNazwa(s))}
    }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  const znakKonta=k=>'k-'+skrot(JSON.stringify(['bieg-z-telefonu',k.org,k.konto])).slice(0,32)

  function zapisz(k,t){
    // Zegar telefonu przestawiony do przodu dałby trening z jutra. Nic nie zapisujemy, telefon pokazuje powód, a oryginał ma u siebie.
    if(t.utc+t.czas*1000>zegar()+ZAPAS_ZEGARA)return {stan:'zla-data'}
    const jest=sql.bieg.get(k.org,k.konto,t.sesja)
    if(jest?.stan==='wycofany')return {stan:'wycofany'}
    if(jest&&jest.odcisk!==odcisk(t))return {stan:'inna-tresc'}
    if(jest)return {stan:jest.stan,powtorzenie:true}
    return p.wTle(k.konto,k.org,s=>{
      try{importy.telefon(p,s,doBramki(t),{watpliwy:watpliwy(t),zanotuj:()=>notuj(k,t,'zapisany')})}
      catch(e){
        if(!e.kolizje)throw e
        notuj(k,t,'czeka',e.kolizje)
        return {stan:'czeka'}
      }
      poZapisie(p.kontekst(s))
      return {stan:'zapisany'}
    })
  }
  function wycofaj(k,sesja){
    const pusty=()=>sql.zapisz.run(k.org,k.konto,sesja,'wycofany',null,null,null,zegar())
    if(sql.bieg.get(k.org,k.konto,sesja)?.stan!=='zapisany'){pusty();return {stan:'wycofany'}}
    return p.wTle(k.konto,k.org,s=>{
      const m=p.wykonaj(s,'porownaj',{}),czynny=m.wpisy.some(w=>w.dostawca==='telefon'&&w.id===sesja)
      importy.powtorzenia(p,s,{wersja:m.wersja,wycofaj:czynny?[{dostawca:'telefon',id:sesja}]:[],przywroc:[]},pusty)
      poZapisie(p.kontekst(s))
      return {stan:'wycofany'}
    })
  }

  // Wejście telefonu: bez sesji One i bez ciasteczek. naglowek to „Bearer <klucz>”.
  function zTelefonu(naglowek,q){
    wymagaj(q?.v===1&&typeof q.typ==='string',q&&Number.isSafeInteger(q.v)&&q.v>1?426:400,'Ta wersja One nie zna takiego żądania.')
    if(q.typ==='polacz')return polacz(q)
    const klucz=/^Bearer ([\w-]{43})$/.exec(naglowek??'')?.[1],k=klucz&&sql.telefon.get(skrot(klucz))
    wymagaj(k,401,'Telefon nie jest połączony.')
    wymagaj(wolno(k.id,NA_MINUTE,MIN),429,'Za dużo żądań.')
    wymagaj(k.ujawnienie===UJAWNIENIE.wersja,401,'Informacja o danych zmieniła się. Połącz telefon ponownie.')
    if(q.typ==='odlacz'){
      wymagaj(zwykly(q,'v typ'))
      db.prepare('DELETE FROM telefony_biegu WHERE id=?').run(k.id)
      return {v:1,odlaczony:true}
    }
    wymagaj(p.jestZawodnikiem(k.konto,k.org),403,'To konto nie jest już zawodnikiem w tej organizacji.')
    // Telefon mówi, dla kogo bieg powstał. Po połączeniu telefonu z innym kontem stary bieg nie trafi do nowej osoby.
    wymagaj(q.konto===znakKonta(k),409,'Ten bieg należy do innego konta.')
    db.prepare('UPDATE telefony_biegu SET ostatnio=? WHERE id=?').run(zegar(),k.id)
    if(q.typ==='wyslij'){
      wymagaj(zwykly(q,'v typ konto trening'))
      const t=sprawdzTrening(q.trening)
      return {v:1,konto:q.konto,sesja:t.sesja,odcisk:odcisk(t),...zapisz(k,t)}
    }
    if(q.typ==='wycofaj'){
      wymagaj(zwykly(q,'v typ konto sesja')&&UUID.test(q.sesja))
      return {v:1,konto:q.konto,sesja:q.sesja,...wycofaj(k,q.sesja)}
    }
    if(q.typ==='stan'){
      wymagaj(zwykly(q,'v typ konto sesje')&&Array.isArray(q.sesje)&&q.sesje.length<=100&&q.sesje.every(x=>UUID.test(x)))
      return {v:1,konto:q.konto,sesje:q.sesje.map(sesja=>({sesja,stan:sql.bieg.get(k.org,k.konto,sesja)?.stan??'nieznany'}))}
    }
    throw blad(400,'Nieznane polecenie.')
  }

  const osoba=(sesja,rewizja)=>{
    const k=p.kontekst(sesja)
    wymagaj(k.rola==='zawodnik',403)
    wymagaj(k.rewizja===rewizja,409)
    return k
  }
  // Polecenia zalogowanej osoby w One.
  function polecenie(sesja,rewizja,q){
    const k=osoba(sesja,rewizja),pola={stan:'typ',kod:'typ ujawnienie',odlacz:'typ id',rozstrzygnij:'typ sesja wybor dziennik',plik:'typ tekst'}
    wymagaj(q&&Object.hasOwn(pola,q.typ)&&zwykly(q,pola[q.typ]))
    switch(q.typ){
      case 'stan':return {wlaczone:true,laczenie,ujawnienie:UJAWNIENIE,dziennik:p.wykonaj(sesja,'porownaj',{}).wersja,
        telefony:sql.telefony.all(k.konto,k.org).map(({id,nazwa,od,ostatnio})=>({id,nazwa,od,ostatnio})),
        czekaja:sql.biegi.all(k.org,k.konto).filter(w=>w.stan==='czeka').slice(0,20).map(w=>({...pokaz(w),kolizje:JSON.parse(w.kolizje),podpowiedz:importy.podpowiedz(p,sesja,{...doBramki(JSON.parse(w.dane)),dostawca:'telefon',zrodlo:'gps'},JSON.parse(w.kolizje))})),
        ostatnie:sql.biegi.all(k.org,k.konto).filter(w=>w.stan==='zapisany').slice(0,10).map(pokaz)}
      case 'kod':{
        wymagaj(laczenie,409,'Ta wersja aplikacji na telefon nie wysyła biegów sama. Dodaj bieg z pliku.')
        wymagaj(q.ujawnienie===UJAWNIENIE.wersja,409,'Informacja o danych zmieniła się. Przeczytaj ją ponownie.')
        wymagaj(sql.ile.get(k.konto).n<TELEFONOW,409,'Masz już pięć połączonych telefonów. Odłącz któryś.')
        const kod=Array.from({length:8},()=>ALFABET[randomInt(ALFABET.length)]).join('')
        db.prepare('INSERT OR REPLACE INTO telefony_kody VALUES(?,?,?,?,?)').run(k.konto,k.org,skrot(kod),q.ujawnienie,zegar()+KOD_WAZNY)
        return {kod:kod.slice(0,4)+' '+kod.slice(4),wygasa:zegar()+KOD_WAZNY}
      }
      case 'odlacz':
        wymagaj(db.prepare('DELETE FROM telefony_biegu WHERE id=? AND konto=? AND org=?').run(q.id,k.konto,k.org).changes===1,409)
        return {odlaczony:true}
      // Plik z podsumowaniem zapisany w telefonie. Ta sama treść, te same zasady i ten sam numer co przy wysyłce, więc jedno i drugie nie da dwóch treningów.
      case 'plik':{
        let t
        try{const o=JSON.parse(q.tekst);wymagaj(zwykly(o,'v typ trening')&&o.v===1&&o.typ==='biegamy-podsumowanie');t=sprawdzTrening(o.trening)}catch{throw blad(400,'To nie jest podsumowanie biegu z aplikacji BiegaMy.')}
        return {sesja:t.sesja,...zapisz(k,t)}
      }
      case 'rozstrzygnij':{
        const w=sql.bieg.get(k.org,k.konto,String(q.sesja))
        wymagaj(w?.stan==='czeka'&&['osobny','duplikat','nowy'].includes(q.wybor)&&p.wykonaj(sesja,'porownaj',{}).wersja===q.dziennik,409)
        const t=JSON.parse(w.dane)
        if(q.wybor==='duplikat')notuj(k,t,'duplikat',JSON.parse(w.kolizje))
        else{
          importy.telefon(p,sesja,doBramki(t),q.wybor==='nowy'?{zamiast:true,watpliwy:watpliwy(t),zanotuj:()=>notuj(k,t,'duplikat',JSON.parse(w.kolizje))}:{osobny:true,watpliwy:watpliwy(t),zanotuj:()=>notuj(k,t,'zapisany')})
          poZapisie(p.kontekst(sesja))
        }
        return {stan:q.wybor==='osobny'?'zapisany':'duplikat'}
      }
    }
  }
  const pokaz=w=>{const t=JSON.parse(w.dane);return {sesja:w.sesja,utc:t.utc,rodzaj:t.rodzaj,metry:t.metry,szacowaneM:t.szacowaneM,czas:t.czas,ruch:t.ruch,jakosc:t.jakosc}}
  return {zTelefonu,polecenie,sprzataj:()=>db.prepare('DELETE FROM telefony_kody WHERE wygasa<=?').run(zegar()-H).changes}
}
