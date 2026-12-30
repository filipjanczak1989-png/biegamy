import {dzis,data,dodaj} from './plan-zawodnika.mjs'
import {BIEGI,AKTYWNOSCI} from './rodzaje.mjs'
import {sprzetZPrzebiegiem} from './sprzet.mjs'
import {PUNKTOW,sprawdzPlanStartu} from './wyscig.mjs'
import {dystans,wynikMozliwy} from './rekordy.mjs'
import {sprawdzSesje,sprawdzZestaw} from './silownia.mjs'
import {adresTreningu} from './rozszerzony-trening.mjs'

// Jeden wersjonowany schowek na to, co osoba zapisuje o sobie obok planu i dziennika. Rodzaj wpisu wybiera regułę: kształt, limit i kto go widzi.
// Trener czyta wyłącznie wpisy zapisane w okresie jego obecnej zgody. Wpisy prywatne nie mają odbiorcy nigdy.
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź zapisywane dane.'),{kod})
}
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const ID=/^[a-f0-9]{32}$/
const zwykly=o=>!!o&&Object.getPrototypeOf(o)===Object.prototype
const tekst=(t,max,pusty=false)=>typeof t==='string'&&t.trim()===t&&(pusty||t.length>0)&&t.length<=max&&!/[\u0000-\u0009\u000b-\u001f\u007f]/.test(t)
const calk=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b
const lub=(n,a,b)=>n===null||calk(n,a,b)
const zListy=(l,z,max)=>Array.isArray(l)&&l.length<=max&&new Set(l).size===l.length&&l.every(x=>z.includes(x))

export const PRZERWY=['Niedostępność','Wyjazd','Obóz']
export const SPRZET=['Buty','Rower','Trenażer','Bieżnia','Zegarek','Pas tętna','Czujnik','Inny']
export const TERENY=['Ulica','Stadion','Las i ścieżki','Góry','Bieżnia mechaniczna','Hala']
export const NAWIERZCHNIE=['Asfalt','Tartan','Szuter','Ziemia','Śnieg i lód','Taśma']
export const POGODA=['Sucho','Deszcz','Śnieg','Wiatr','Upał','Mróz']
export const BLOKI_DNIA=['cel','tydzien','forma','start','jedzenie','ostatnie']

// widzi: zakres zgody, z którym trener czyta wpis. null znaczy „tylko autor”.
export const WPISY={
  przerwa:{limit:200,widzi:'plan',ok:d=>klucze(d,'rodzaj','od','do','nazwa')&&PRZERWY.includes(d.rodzaj)&&data(d.od)&&data(d.do)&&d.od<=d.do&&dodaj(d.od,180)>=d.do&&tekst(d.nazwa,60,true)},
  sprzet:{limit:100,widzi:'treningi',ok:d=>klucze(d,'rodzaj','nazwa','od','poczatek','limit','domyslny','archiwum','korekta')&&SPRZET.includes(d.rodzaj)&&tekst(d.nazwa,60)&&data(d.od)&&d.od<=dzis()&&
    calk(d.poczatek,0,1e8)&&lub(d.limit,1000,1e8)&&zListy(d.domyslny,[...BIEGI,...Object.keys(AKTYWNOSCI),'*'],20)&&(d.archiwum===null||data(d.archiwum)&&d.archiwum>=d.od)&&calk(d.korekta,-1e8,1e8)},
  szczegoly:{limit:20000,widzi:'treningi',klucz:/^[a-z]{2,20}\/[^\u0000-\u001f]{1,150}$/,ok:d=>zwykly(d)&&Object.keys(d).length>0&&Object.entries(d).every(([k,v])=>k==='teren'?TERENY.includes(v):k==='nawierzchnia'?NAWIERZCHNIE.includes(v):
    k==='pogoda'?v.length>0&&zListy(v,POGODA,6):k==='temperatura'?calk(v,-50,60):k==='wGore'?calk(v,0,20000):['zawody','luzno'].includes(k)?v===true:k==='sprzet'?Array.isArray(v)&&v.length<=5&&v.every(x=>ID.test(x))&&new Set(v).size===v.length:false)},
  // Własny odnośnik do treningu w innym serwisie. Widzi go tylko autor. One go nie otwiera i niczego spod niego nie pobiera.
  link:{limit:20000,widzi:null,klucz:/^[a-z]{2,20}\/[^\u0000-\u001f]{1,150}$/,ok:d=>klucze(d,'adres')&&!!adresTreningu(d.adres)&&adresTreningu(d.adres)===d.adres},
  planStartu:{limit:300,widzi:'plan',ok:sprawdzPlanStartu},
  zestaw:{limit:60,widzi:'plan',ok:sprawdzZestaw},
  sesja:{limit:3000,widzi:'treningi',ok:sprawdzSesje},
  uklad:{limit:1,widzi:null,klucz:/^dzien$/,ok:d=>(klucze(d,'kolejnosc','ukryte')||klucze(d,'kolejnosc','ukryte','widok')&&['dzien','tydzien'].includes(d.widok))&&zListy(d.kolejnosc,BLOKI_DNIA,20)&&d.kolejnosc.length===BLOKI_DNIA.length&&zListy(d.ukryte,BLOKI_DNIA,20)},
  nawodnienie:{limit:4000,widzi:null,klucz:/^20\d\d-\d\d-\d\d$/,ok:(d,id)=>data(id)&&id<=dzis()&&klucze(d,'ml','cel')&&calk(d.ml,0,20000)&&lub(d.cel,250,10000)},
  // Dwa wpisy z jednego treningu, na przykład gdy zegarek zatrzymał się w połowie. Oba zostają w dzienniku, a plan widzi je razem.
  czesc:{limit:5000,widzi:'treningi',klucz:/^[a-z]{2,20}\/[^\u0000-\u001f]{1,150}$/,ok:(d,id)=>klucze(d,'do')&&typeof d.do==='string'&&d.do.length<=170&&d.do!==id},
  // Komentarz do fragmentu treningu otwartego z pliku. Pomiary z pliku tu nie trafiają, tylko miejsce i słowa.
  fragment:{limit:3000,widzi:'treningi',ok:d=>klucze(d,'wpis','od','do','odM','doM','tekst')&&typeof d.wpis==='string'&&d.wpis.length<=172&&calk(d.od,0,1e6)&&calk(d.do,1,1e6)&&d.od<d.do&&lub(d.odM,0,1e7)&&lub(d.doM,0,1e7)&&tekst(d.tekst,300)},
  // Wynik na dystansie, którego nie ma w dzienniku albo w startach: ze stadionu, sprzed lat, odcinek z pliku, bieżnia.
  wynik:{limit:1000,widzi:'treningi',ok:d=>klucze(d,'metry','setne','dzien','zrodlo','nazwa')&&!!dystans(d.metry,1)&&['zawody','odcinek','bieżnia'].includes(d.zrodlo)&&wynikMozliwy(d.metry,d.setne)&&(d.dzien===null||data(d.dzien)&&d.dzien<=dzis())&&tekst(d.nazwa,80,true)},
  cisza:{limit:1,widzi:null,rola:'obie',klucz:/^doba$/,ok:d=>klucze(d,'od','do')&&[d.od,d.do].every(x=>typeof x==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x))&&d.od!==d.do},
  // Zapisany widok zespołu: to, co trener wybrał w filtrach. Bez nazwisk i bez wyników.
  widok:{limit:20,widzi:null,rola:'trener',ok:d=>klucze(d,'nazwa','grupa','filtr','sortuj')&&tekst(d.nazwa,40)&&d.nazwa.trim()&&tekst(d.grupa,40,true)&&tekst(d.filtr,30,true)&&tekst(d.sortuj,20)},
  odpowiedz:{limit:40,widzi:null,rola:'trener',ok:d=>klucze(d,'nazwa','tekst')&&tekst(d.nazwa,40)&&tekst(d.tekst,500)}
}
const ZNAKOW=3200

export function teczka(db,{terminy,plan,starty}){
  db.exec(`CREATE TABLE IF NOT EXISTS teczka_osoby(
    org TEXT NOT NULL,konto TEXT NOT NULL,rodzaj TEXT NOT NULL,id TEXT NOT NULL,wersja INTEGER NOT NULL,dane TEXT NOT NULL CHECK(json_valid(dane)),
    odbiorca TEXT,zapisano INTEGER NOT NULL,PRIMARY KEY(org,konto,rodzaj,id)
  ) STRICT`)
  const wszystkie=db.prepare('SELECT id,wersja,dane,odbiorca,zapisano FROM teczka_osoby WHERE org=? AND konto=? AND rodzaj=? ORDER BY zapisano DESC,id')
  const jeden=db.prepare('SELECT id,wersja,dane FROM teczka_osoby WHERE org=? AND konto=? AND rodzaj=? AND id=?')
  const ile=db.prepare('SELECT count(*) AS n FROM teczka_osoby WHERE org=? AND konto=? AND rodzaj=?')
  const zapisz=db.prepare('INSERT OR REPLACE INTO teczka_osoby VALUES(?,?,?,?,?,?,?,?)')
  const usun=db.prepare('DELETE FROM teczka_osoby WHERE org=? AND konto=? AND rodzaj=? AND id=?')
  const zRola=(r,rola)=>r.rola==='obie'?['zawodnik','trener'].includes(rola):rola===(r.rola??'zawodnik')
  const transakcja=fn=>{
    db.exec('BEGIN IMMEDIATE')
    try{const w=fn();db.exec('COMMIT');return w}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  function odbiorca(p,s,konto,widzi){
    if(widzi==='plan')return terminy.odbiorcaPlanu(p,s,konto)
    if(widzi!=='treningi'||p.zakresyRaportu(s,konto).treningi!==true)return null
    return p.odbiorcaOceny(s,konto)??null
  }
  // Wpisy jednej osoby, które pytający może zobaczyć. Bez zgody trener dostaje odmowę, a nie pustą listę.
  function widoczne(p,s,rodzaj,cel){
    const k=p.kontekst(s),r=WPISY[rodzaj],trener=cel!==undefined
    wymagaj(trener?k.rola==='trener'&&!k.zablokowane&&!!r.widzi&&!r.rola:zRola(r,k.rola),403)
    let dla=null
    if(trener){
      wymagaj(typeof cel==='string'&&p.rozmowa(s,cel)===k.konto,403)
      dla=odbiorca(p,s,cel,r.widzi)
      wymagaj(dla,403)
    }
    return wszystkie.all(k.org,trener?cel:k.konto,rodzaj).filter(w=>!trener||w.odbiorca===dla).map(w=>({id:w.id,wersja:w.wersja,...JSON.parse(w.dane)}))
  }
  // Dla obliczeń, które sprawdziły już, czyje dane liczą: własne albo znajomego za jego zgodą na porównanie. Nigdy dla trenera.
  const teczkaOsoby=(org,konto,rodzaj)=>wszystkie.all(org,konto,rodzaj).map(w=>({id:w.id,wersja:w.wersja,...JSON.parse(w.dane)}))
  const cicho=(...a)=>{try{return widoczne(...a)}catch(e){if(e.kod!==403)throw e;return []}}
  const rola=(p,s)=>{const k=p.kontekst(s);wymagaj(['trener','zawodnik'].includes(k.rola)&&!k.zablokowane,403);return k}
  function odczyt(p,s,q){
    rola(p,s)
    const {cel,...reszta}=q??{}
    wymagaj(klucze(reszta,'rodzaj')&&typeof reszta.rodzaj==='string'&&Object.hasOwn(WPISY,reszta.rodzaj))
    const wpisy=widoczne(p,s,reszta.rodzaj,cel)
    if(reszta.rodzaj==='sprzet')return {wpisy:sprzetZPrzebiegiem(wpisy,plan.strona(p,s,cel).wpisy,new Map(widoczne(p,s,'szczegoly',cel).map(w=>[w.id,w])))}
    if(reszta.rodzaj==='planStartu')return {wpisy,starty:starty(p,s,cel),punktow:PUNKTOW}
    return {wpisy}
  }
  function zapiszTeczke(p,s,q){
    const k=rola(p,s)
    wymagaj(klucze(q,'rodzaj','id','wersja','dane')&&typeof q.rodzaj==='string'&&Object.hasOwn(WPISY,q.rodzaj)&&typeof q.id==='string'&&calk(q.wersja,0,1e9))
    const r=WPISY[q.rodzaj],klucz=[k.org,k.konto,q.rodzaj]
    wymagaj(zRola(r,k.rola),403)
    wymagaj((r.klucz??ID).test(q.id))
    if(q.dane!==null){
      let ok=false
      try{ok=zwykly(q.dane)&&JSON.stringify(q.dane).length<=ZNAKOW&&r.ok(q.dane,q.id)===true}catch{}
      wymagaj(ok)
    }
    return transakcja(()=>{
      const byl=jeden.get(...klucz,q.id),tresc=q.dane===null?null:JSON.stringify(q.dane)
      if(tresc===null){
        if(!byl)return {usunieto:false}
        wymagaj(byl.wersja===q.wersja,409)
        usun.run(...klucz,q.id)
        return {usunieto:true}
      }
      if(byl?.wersja===q.wersja+1&&byl.dane===tresc)return {wersja:byl.wersja,ponowienie:true}
      wymagaj((byl?.wersja??0)===q.wersja,409)
      wymagaj(byl||ile.get(...klucz).n<r.limit,413)
      // Szczegóły i plan dotyczą rzeczy, które ta osoba naprawdę ma u siebie.
      if(!byl&&['szczegoly','link'].includes(q.rodzaj))wymagaj(plan.strona(p,s).wpisy.some(w=>w.dostawca+'/'+w.id===q.id),404)
      if(q.rodzaj==='fragment')wymagaj(plan.strona(p,s).wpisy.some(w=>w.dostawca+'/'+w.id===q.dane.wpis),404)
      if(!byl&&q.rodzaj==='planStartu')wymagaj(starty(p,s).some(w=>w.id===q.id),404)
      if(q.rodzaj==='czesc'){
        // Część wskazuje wpis główny z tego samego dnia i rodzaju. Łańcuchów nie ma: główny nie jest niczyją częścią, a część nie ma własnych.
        const w=plan.strona(p,s).wpisy,a=w.find(x=>x.dostawca+'/'+x.id===q.id),b=w.find(x=>x.dostawca+'/'+x.id===q.dane.do)
        wymagaj(a&&b,404)
        wymagaj(a.dzien===b.dzien&&a.grupa===b.grupa&&(a.grupa==='bieg'||a.rodzaj===b.rodzaj))
        const inne=wszystkie.all(...klucz).filter(x=>x.id!==q.id)
        wymagaj(!inne.some(x=>x.id===q.dane.do||JSON.parse(x.dane).do===q.id),409)
      }
      if(q.dane.sprzet)wymagaj(q.dane.sprzet.every(id=>jeden.get(k.org,k.konto,'sprzet',id)),404)
      zapisz.run(...klucz,q.id,q.wersja+1,tresc,r.widzi?odbiorca(p,s,k.konto,r.widzi):null,Date.now())
      return {wersja:q.wersja+1,ponowienie:false}
    })
  }
  // Godziny ciszy zatrzymują wyłącznie powiadomienie na telefon. Liczniki i treść zostają na swoim miejscu.
  const godzina=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
  function cisza(org,konto,ms=Date.now()){
    const w=wszystkie.all(org,konto,'cisza')[0]
    if(!w)return false
    const {od,do:koniec}=JSON.parse(w.dane),t=godzina.format(ms)
    return od<koniec?t>=od&&t<koniec:t>=od||t<koniec
  }
  return {polecenia:{teczka:odczyt,zapiszTeczke},widoczne,cicho,teczkaOsoby,cisza}
}
