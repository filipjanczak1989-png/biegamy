// Panel stanowisk i urządzeń. Mówi kontraktem z kontrakt.mjs i nie steruje maszynami: prędkość i opór ustawia zawsze człowiek.
import {createHash,randomBytes,randomInt} from 'node:crypto'
import {wymagaj,pola,tekst,kluczOk,zListy,liczba,numer,wPolsce,naGodzine,zJson} from './wspolne.mjs'
import {ROLE,GESTY,WERSJA,CISZA_MS,POLECENIE_MS,sprawdzZdarzenie,sprawdzPolecenie,opis} from './kontrakt.mjs'

const skrot=z=>createHash('sha256').update(z).digest('hex')
export const NOWE_ROLE=['czytnik','czujnik','sila'],NOWE_ZDARZENIA=['raport','pomiar','srodowisko','identyfikator','wyjscie','cwiczenie','sesja']
const imie=n=>n.split(' ')[0].slice(0,24)
export function urzadzeniaStudia(db,{zegar,obiekt,karnety,dziennik,scenariusze}){
  db.exec(`CREATE TABLE IF NOT EXISTS studio_urzadzenia(org TEXT NOT NULL,id TEXT NOT NULL,rola TEXT NOT NULL,nazwa TEXT NOT NULL,lokalizacja TEXT NOT NULL,stanowisko TEXT,zeton TEXT,od INTEGER NOT NULL,odwolane INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE UNIQUE INDEX IF NOT EXISTS studio_urzadzenia_zeton ON studio_urzadzenia(zeton) WHERE zeton IS NOT NULL;
  CREATE TABLE IF NOT EXISTS studio_przydzialy(org TEXT NOT NULL,id TEXT NOT NULL,stanowisko TEXT NOT NULL,konto TEXT NOT NULL,zrodlo TEXT NOT NULL,nazwa TEXT NOT NULL,kroki TEXT NOT NULL,zlecil TEXT,stan TEXT NOT NULL,czas INTEGER NOT NULL,start INTEGER,koniec INTEGER,
    krokow INTEGER NOT NULL,sekundy INTEGER,metry INTEGER,PRIMARY KEY(org,id)) STRICT;
  CREATE INDEX IF NOT EXISTS studio_przydzialy_czynne ON studio_przydzialy(org,stan,stanowisko)`)
  const wszystkie=org=>db.prepare('SELECT * FROM studio_urzadzenia WHERE org=? AND odwolane=0 ORDER BY rowid').all(org)
  const przydzial=(org,id)=>db.prepare('SELECT * FROM studio_przydzialy WHERE org=? AND id=?').get(org,String(id))
  const czynne=org=>(plus.porzadek(org),db.prepare("SELECT * FROM studio_przydzialy WHERE org=? AND stan IN ('czeka','trwa') ORDER BY czas").all(org).filter(x=>x.czas>zegar()-6*3600000))
  // Obecność i polecenia żyją w pamięci. Po restarcie nikt nie dostanie spóźnionego gestu.
  const obecnosc=new Map(),kolejki=new Map(),kody=new Map()
  let pomylki=[],nrPolecenia=0
  const klucz=(org,id)=>org+'/'+id
  // Rozszerzenie podłącza recepcję, pomiary i arenę (index.mjs). Bez niego nowych ról i zdarzeń nie ma.
  const plus={wlaczone:()=>false,przed:()=>{},przyjmij:()=>undefined,ekran:()=>({}),stan:()=>({}),porzadek:()=>{}}
  const dziala=u=>{const o=obecnosc.get(klucz(u.org,u.id));return o&&zegar()-o.kiedy<CISZA_MS?o:null}
  function polecenie(u,typ,dane){
    sprawdzPolecenie(u.rola,typ,dane)
    const l=(kolejki.get(klucz(u.org,u.id))??[]).filter(x=>x.do>zegar()&&typ!=='stop')
    l.push({nr:++nrPolecenia,typ,dane,do:zegar()+POLECENIE_MS})
    kolejki.set(klucz(u.org,u.id),l.slice(-10))
  }
  function zmien(org,w,stan,{krokow=w.krokow,sekundy=w.sekundy,metry=w.metry}={}){
    const teraz=zegar()
    wymagaj(stan==='trwa'?w.stan==='czeka':['czeka','trwa'].includes(w.stan),409)
    wymagaj(krokow<=JSON.parse(w.kroki).length)
    db.prepare('UPDATE studio_przydzialy SET stan=?,start=?,koniec=?,krokow=?,sekundy=?,metry=? WHERE org=? AND id=?').run(stan,w.start??teraz,stan==='trwa'?null:teraz,krokow,sekundy,metry,org,w.id)
  }
  const bylDzis=(k,konto)=>{const d=wPolsce(zegar()).dzien;return karnety.wejsciaDnia(k,d,d).some(w=>w.konto===konto)}
  function przydziel(k,{klucz:id,stanowisko,konto,zrodlo,nazwa,kroki}){
    const st=obiekt.znajdz(obiekt.stanowiska(k.org),stanowisko),juz=przydzial(k.org,kluczOk(id))
    if(juz){wymagaj(juz.konto===konto&&juz.stanowisko===st.id,409);return {id}}
    wymagaj(k.miejsca.includes(st.lokalizacja),403)
    karnety.klientOk(k,konto)
    const wyl=obiekt.wylaczone(k.org).get(st.id)
    wymagaj(!st.wycofane&&!wyl,409,wyl??'Stanowisko jest wycofane.')
    wymagaj(bylDzis(k,konto),409,'Ta osoba nie ma dziś potwierdzonego wejścia.')
    const t=wPolsce(zegar()),powod=karnety.rezerwacje(k.org,t.dzien,t.dzien).find(r=>r.stanowisko===st.id&&r.stan!=='odwolana'&&r.konto!==konto&&r.od<=t.minuta&&t.minuta<r.do)
    wymagaj(!powod,409,'Stanowisko jest teraz zarezerwowane przez kogoś innego.')
    wymagaj(!czynne(k.org).some(x=>x.stanowisko===st.id),409,'Na tym stanowisku czeka już inny trening.')
    wymagaj(!plus.gosc?.(k.org,st.id),409,'Ktoś ćwiczy teraz na tym stanowisku.')
    wymagaj(!czynne(k.org).some(x=>x.konto===konto),409,'Ta osoba ma już przydzielony trening.')
    db.prepare("INSERT INTO studio_przydzialy VALUES(?,?,?,?,?,?,?,?,'czeka',?,NULL,NULL,0,NULL,NULL)").run(k.org,id,st.id,konto,zrodlo,nazwa,JSON.stringify(kroki),k.konto,zegar())
    return {id}
  }
  const opisPrzydzialu=w=>({id:w.id,stanowisko:w.stanowisko,nazwa:w.nazwa,kroki:JSON.parse(w.kroki),stan:w.stan,start:w.start,koniec:w.koniec,krokow:w.krokow,sekundy:w.sekundy,metry:w.metry})
  const polecenia={
    kontrakt:['WMRAT',null,(k,q)=>{pola(q);return opis()}],
    stanObiektu:['WMRA','urzadzenia',(k,q)=>{
      pola(q)
      const t=wPolsce(zegar()),wyl=obiekt.wylaczone(k.org),cz=czynne(k.org),rez=karnety.rezerwacje(k.org,t.dzien,t.dzien).filter(r=>r.stan!=='odwolana'),urz=wszystkie(k.org),nazwy=new Map(k.kim==='A'?[]:k.port.klienci().map(x=>[x.id,x.nazwa]))
      const wDzienniku=new Map(k.port.zajecia().flatMap(z=>(z.sesje??[]).filter(s=>s.koniec===null&&s.stanowisko).map(s=>[s.stanowisko,s.klient])))
      const zajecia=karnety.terminyDni(k,t.dzien,t.dzien).filter(({t:x})=>!x.odwolany&&x.sala&&x.od<=t.minuta&&t.minuta<x.do)
      const widok=u=>{const o=dziala(u);return {id:u.id,nazwa:u.nazwa,rola:u.rola,opis:ROLE[u.rola].nazwa,lokalizacja:u.lokalizacja,stanowisko:u.stanowisko,sparowane:u.zeton!==null,online:!!o,stan:o?.stan??null,polecenia:ROLE[u.rola].polecenia}}
      return {czas:naGodzine(t.minuta),stanowiska:obiekt.stanowiska(k.org).filter(s=>!s.wycofane&&k.miejsca.includes(s.lokalizacja)).map(s=>{
        const w=cz.find(x=>x.stanowisko===s.id),r=rez.find(x=>x.stanowisko===s.id&&x.od<=t.minuta&&t.minuta<x.do),z=zajecia.find(x=>x.t.sala===s.sala),nast=rez.filter(x=>x.stanowisko===s.id&&x.od>t.minuta)[0],kto=w?.konto??wDzienniku.get(s.id)??r?.konto
        const u=urz.filter(x=>x.stanowisko===s.id).map(widok),kamera=urz.filter(x=>x.stanowisko===s.id&&x.rola==='kamera').map(dziala).find(Boolean)
        const stan=wyl.has(s.id)?'nieczynne':u.some(x=>x.stan==='blad'||x.stan==='serwis')?'sprawdz':w?.stan==='trwa'||wDzienniku.has(s.id)?'trwa':w?'czeka':z?'zajecia':r?'rezerwacja':kamera?.zajete?'zajete':'wolne'
        return {id:s.id,nazwa:s.nazwa,rodzaj:s.rodzaj,lokalizacja:s.lokalizacja,stan,powod:wyl.get(s.id)??z?.t.nazwa??null,...(kto&&nazwy.size?{kto:nazwy.get(kto)??'Dawny klient'}:{}),
          trening:w?{id:w.id,nazwa:w.zrodlo==='plan'?'Trening własny':w.nazwa,stan:w.stan}:null,nastepna:nast?naGodzine(nast.od):null,urzadzenia:u}
      }),urzadzenia:urz.filter(u=>!u.stanowisko&&k.miejsca.includes(u.lokalizacja)).map(widok)}
    }],
    dodajUrzadzenie:['WMA','urzadzenia',(k,q)=>{
      pola(q,'rola nazwa lokalizacja','stanowisko')
      zListy(q.rola,Object.keys(ROLE).filter(r=>!NOWE_ROLE.includes(r)||plus.wlaczone()))
      const l=obiekt.moja(k,q.lokalizacja),st=q.stanowisko??null,u=wszystkie(k.org)
      wymagaj(ROLE[q.rola].stanowisko===(st!==null),400,ROLE[q.rola].stanowisko?'Wskaż stanowisko.':'To urządzenie nie stoi przy stanowisku.')
      if(st!==null)wymagaj(obiekt.znajdz(obiekt.stanowiska(k.org),st).lokalizacja===l.id)
      wymagaj(u.length<k.limity.urzadzenia,409,'Pakiet organizacji nie obejmuje kolejnego urządzenia.')
      plus.przed(k,'urzadzenie')
      const id='u-'+numer().slice(0,12)
      db.prepare('INSERT INTO studio_urzadzenia VALUES(?,?,?,?,?,?,NULL,?,0)').run(k.org,id,q.rola,tekst(q.nazwa,60),l.id,st,zegar())
      dziennik(k,'urzadzenie.dodane',id)
      return {id}
    }],
    // Nowy kod odbiera dostęp poprzedniemu egzemplarzowi.
    parujUrzadzenie:['WMA','urzadzenia',(k,q)=>{
      pola(q,'id')
      const u=obiekt.znajdz(wszystkie(k.org),q.id)
      wymagaj(k.miejsca.includes(u.lokalizacja),403)
      db.prepare('UPDATE studio_urzadzenia SET zeton=NULL WHERE org=? AND id=?').run(k.org,u.id)
      obecnosc.delete(klucz(k.org,u.id))
      for(const [kod,x] of kody)if(x.do<=zegar()||x.org===k.org&&x.id===u.id)kody.delete(kod)
      const kod=String(randomInt(0,1e10)).padStart(10,'0')
      kody.set(kod,{org:k.org,id:u.id,do:zegar()+300000})
      dziennik(k,'urzadzenie.parowanie',u.id)
      return {kod,sekundy:300}
    }],
    usunUrzadzenie:['WMA','urzadzenia',(k,q)=>{
      pola(q,'id')
      const u=obiekt.znajdz(wszystkie(k.org),q.id)
      wymagaj(k.miejsca.includes(u.lokalizacja),403)
      db.prepare('UPDATE studio_urzadzenia SET zeton=NULL,odwolane=1 WHERE org=? AND id=?').run(k.org,u.id)
      obecnosc.delete(klucz(k.org,u.id));kolejki.delete(klucz(k.org,u.id))
      dziennik(k,'urzadzenie.usuniete',u.id)
      return true
    }],
    polecenieUrzadzenia:['WMRA','urzadzenia',(k,q)=>{
      pola(q,'id polecenie','gest tekst')
      const u=obiekt.znajdz(wszystkie(k.org),q.id)
      wymagaj(k.miejsca.includes(u.lokalizacja),403)
      wymagaj(dziala(u),409,'Urządzenie nie odpowiada.')
      polecenie(u,q.polecenie,q.polecenie==='gest'?{gest:q.gest}:q.polecenie==='powitaj'?{tekst:q.tekst}:{})
      return true
    }],
    przydzielTrening:['WMRT','urzadzenia',(k,q)=>{
      pola(q,'klucz stanowisko konto scenariusz')
      if(k.kim==='T'){
        const d=wPolsce(zegar()).dzien
        wymagaj(karnety.terminyDni(k,d,d).some(({z,t})=>t.prowadzacy===k.konto&&z.lista.includes(q.konto)),403)
      }
      const s=scenariusze.jeden(k.org,q.scenariusz)
      wymagaj(s,404)
      return przydziel(k,{...q,zrodlo:'scenariusz',nazwa:s.nazwa,kroki:s.kroki})
    }],
    odwolajTrening:['WMR','urzadzenia',(k,q)=>{
      pola(q,'id')
      const w=przydzial(k.org,q.id)
      wymagaj(w,404)
      zmien(k.org,w,'odwolany')
      for(const u of wszystkie(k.org).filter(u=>u.stanowisko===w.stanowisko&&dziala(u)))polecenie(u,'stop',{})
      return true
    }],
    mojeTreningi:['Z',null,(k,q)=>{
      pola(q)
      return db.prepare('SELECT * FROM studio_przydzialy WHERE org=? AND konto=? ORDER BY czas DESC LIMIT 20').all(k.org,k.konto).map(w=>({...opisPrzydzialu(w),miejsce:obiekt.stanowiska(k.org).find(s=>s.id===w.stanowisko)?.nazwa}))
    }],
    mojTrening:['Z',null,(k,q)=>{
      pola(q,'id stan','krokow')
      const w=przydzial(k.org,q.id)
      wymagaj(w&&w.konto===k.konto,404)
      wymagaj(w.zrodlo!=='sila'||q.stan==='odrzucony',409,'Trening siłowy prowadzisz w zakładce Siła.')
      zListy(q.stan,['trwa','zakonczony','odrzucony'])
      zmien(k.org,w,q.stan,{krokow:liczba(q.krokow??w.krokow,0,60)})
      return true
    }]
  }
  // Wejście urządzeń, bez sesji osoby. host daje port organizacji, gdy żeton jest ważny.
  function urzadzenie(q,{kontekst,ekran,marka,zywa}){
    if(Object.hasOwn(q??{},'paruj')){
      pola(q,'wersja paruj')
      wymagaj(q.wersja===WERSJA,409,'Inna wersja kontraktu.')
      const t=zegar()
      pomylki=pomylki.filter(x=>x>t-60000)
      wymagaj(pomylki.length<10,429)
      const x=typeof q.paruj==='string'?kody.get(q.paruj):null
      if(!x||x.do<=t){pomylki.push(t);wymagaj(false,401,'Kod parowania wygasł albo jest błędny.')}
      kody.delete(q.paruj)
      const u=obiekt.znajdz(wszystkie(x.org),x.id),zeton=randomBytes(32).toString('hex')
      db.prepare('UPDATE studio_urzadzenia SET zeton=?,od=? WHERE org=? AND id=?').run(skrot(zeton),t,u.org,u.id)
      return {wersja:WERSJA,zeton,rola:u.rola,nazwa:u.nazwa}
    }
    // Najpierw kto pyta, potem o co: bez żetonu odpowiedzią jest 401, a nie podpowiedź o kształcie żądania.
    wymagaj(typeof q?.zeton==='string'&&/^[a-f0-9]{64}$/.test(q.zeton),401)
    pola(q,'wersja zeton nr zdarzenie dane','odcinek')
    wymagaj(q.wersja===WERSJA,409,'Inna wersja kontraktu.')
    const u=db.prepare('SELECT * FROM studio_urzadzenia WHERE zeton=? AND odwolane=0').get(skrot(q.zeton))
    wymagaj(u,401)
    liczba(q.nr,1,Number.MAX_SAFE_INTEGER)
    const d=sprawdzZdarzenie(u.rola,q.zdarzenie,q.dane),k=kontekst(u.org,[u.lokalizacja]),id=klucz(u.org,u.id),stara=obecnosc.get(id)
    wymagaj(k.ma('urzadzenia'),403)
    const chronione=q.odcinek!==undefined
    if(chronione){
      wymagaj(plus.wlaczone()&&u.rola==='lustro'&&k.ma('sila'),403)
      wymagaj(q.zdarzenie==='obecnosc'?q.odcinek==='stan':
        ['cwiczenie','sesja'].includes(q.zdarzenie)&&typeof q.odcinek==='string'&&q.odcinek===plus.znacznik(u)?.etap,409)
    }
    const powtorka=stara&&q.nr<=stara.nr
    wymagaj(!NOWE_ZDARZENIA.includes(q.zdarzenie)||plus.wlaczone(),503)
    let przyjeto=!powtorka,wynik
    // Powtórzone zdarzenie nie działa drugi raz, ale urządzenie dostaje bieżący stan.
    if(!powtorka){
      if(q.zdarzenie==='usterka')obiekt.nowe(u.org,{opis:d.opis,stanowisko:u.stanowisko??undefined,sprzet:u.stanowisko?null:zastepczy(u),zrodlo:'urzadzenie',pilnosc:'zwykla'},[u.lokalizacja])
      if(q.zdarzenie==='kod')wynik=skroc(karnety.odprawa(k,d.kod,u.lokalizacja))
      if(q.zdarzenie==='wejscie')wynik=karnety.zOdprawy(k,d)
      if(['start','wykonanie'].includes(q.zdarzenie)){
        const w=przydzial(u.org,d.trening)
        wymagaj(w&&w.stanowisko===u.stanowisko,404)
        wymagaj(w.zrodlo!=='sila',409,'Trening siłowy prowadzi zdarzenie „sesja”.')
        if(q.zdarzenie==='start'){zmien(u.org,w,'trwa');if(plus.wlaczone())plus.przyjmij(u,k,'start',d)}
        else{
          zmien(u.org,w,'zakonczony',{krokow:d.krokow,sekundy:d.sekundy,metry:d.metry??przydzial(u.org,w.id).metry})
          if(plus.wlaczone())plus.przyjmij(u,k,'wykonanie',w)
          if(d.metry)zywa.metry(u.org,w.konto,d.metry)
        }
      }
      if(NOWE_ZDARZENIA.includes(q.zdarzenie))wynik=plus.przyjmij(u,k,q.zdarzenie,d)
      if(q.zdarzenie==='identyfikator')wynik=skroc(wynik)
      if(q.zdarzenie==='postep'&&!(plus.wlaczone()&&plus.przyjmij(u,k,'postep',d)))zywa.metryMiejsca(u.org,u.lokalizacja,d.miejsce,d.metry)
      obecnosc.set(id,{kiedy:zegar(),nr:q.nr,stan:q.zdarzenie==='obecnosc'?d.stan:stara?.stan??'gotowe',zajete:q.zdarzenie==='zajetosc'?d.zajete:stara?.zajete??false})
    }else stara.kiedy=zegar()
    const l=(kolejki.get(id)??[]).filter(x=>x.do>zegar())
    kolejki.delete(id)
    const logo=q.zdarzenie==='obecnosc'?d.logo:undefined
    return {wersja:WERSJA,...(chronione?{odcinek:plus.znacznik(u)}:{}),przyjeto,...(wynik?{wynik}:{}),stan:stanDla(u,k,{ekran:(a,b)=>ekran(a,b,logo),marka:marka(k,logo),zywa}),polecenia:l.sort((a,b)=>Number(b.typ==='stop')-Number(a.typ==='stop')).map(x=>({nr:x.nr,typ:x.typ,dane:x.dane,wazneMs:x.do-zegar()}))}
  }
  const zastepczy=u=>{const s=obiekt.sprzet(u.org).find(x=>x.lokalizacja===u.lokalizacja&&!x.stanowisko)??obiekt.sprzet(u.org).find(x=>x.lokalizacja===u.lokalizacja);wymagaj(s,409,'Brak wyposażenia, do którego można przypisać usterkę.');return s.id}
  // Kiosk stoi przy ludziach, więc zna tylko imię i to, co ta osoba może teraz zrobić.
  const skroc=o=>({odprawa:o.odprawa,imie:imie(o.nazwa),zajecia:o.zajecia.filter(z=>z.teraz).map(({id,nazwa,godzina})=>({id,nazwa,godzina})),rezerwacje:o.rezerwacje.filter(r=>r.teraz).map(({id,stanowisko,od})=>({id,stanowisko,od})),wolne:o.wolne,bylJuz:o.bylJuz})
  function stanDla(u,k,{ekran,marka,zywa}){
    if(u.rola==='ekran')return {...ekran(k,u.lokalizacja),...(plus.wlaczone()?plus.ekran(k,u.lokalizacja):{})}
    if(u.rola==='trener')return {zywa:zywa.dlaTrenera(u.org,u.lokalizacja)}
    if(u.rola==='world')return {zywa:zywa.dlaWorld(u.org,u.lokalizacja),...(plus.wlaczone()?plus.ekran(k,u.lokalizacja):{})}
    if(['recepcja','czytnik'].includes(u.rola))return {marka,...(plus.wlaczone()&&u.rola==='recepcja'?plus.recepcja(u,k):{})}
    if(!u.stanowisko)return {}
    const st=obiekt.stanowiska(u.org).find(s=>s.id===u.stanowisko),w=czynne(u.org).find(x=>x.stanowisko===u.stanowisko)
    const stan={stanowisko:st.nazwa,niedostepne:obiekt.wylaczone(u.org).get(st.id)??null}
    if(u.rola==='kamera')return stan
    const osoba=w&&k.port.klienci().find(x=>x.id===w.konto)
    return {...stan,marka,trening:w?{id:w.id,imie:imie(osoba?.nazwa??'Gość'),nazwa:w.nazwa,kroki:JSON.parse(w.kroki),stan:w.stan,start:w.start,teraz:zegar()}:null,...(plus.wlaczone()?plus.stan(u,k,w):{})}
  }
  // Godziny pracy stanowiska od danego dnia: rezerwacje, które się odbyły, sesje i przydziały.
  function godziny(k,stanowisko,odDnia){
    const d=wPolsce(zegar()).dzien
    const r=karnety.rezerwacje(k.org,odDnia,d).filter(x=>x.stanowisko===stanowisko&&x.stan==='obecny').reduce((n,x)=>n+x.do-x.od,0)
    const s=k.port.zajecia().flatMap(z=>z.sesje??[]).filter(x=>x.stanowisko===stanowisko&&x.koniec&&wPolsce(x.start).dzien>=odDnia).reduce((n,x)=>n+(x.koniec-x.start)/60000,0)
    const p=db.prepare("SELECT start,koniec FROM studio_przydzialy WHERE org=? AND stanowisko=? AND stan='zakonczony' AND start IS NOT NULL").all(k.org,stanowisko).filter(x=>wPolsce(x.start).dzien>=odDnia).reduce((n,x)=>n+Math.min(240,(x.koniec-x.start)/60000),0)
    return Math.round((Math.max(r,p)+s)/6)/10
  }
  return {polecenia,plus,czynne,zmien,przydzial,stanUrzadzenia:u=>dziala(u),widziane:u=>obecnosc.has(klucz(u.org,u.id)),wszystkie,urzadzenie,przydziel,godziny,dziala:(org,rola,lok)=>wszystkie(org).filter(u=>u.rola===rola&&u.lokalizacja===lok&&dziala(u)),polecenie,GESTY,zJson}
}
