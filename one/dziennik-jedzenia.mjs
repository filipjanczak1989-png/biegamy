import {posilki,sprawdzPosilek,dataPosilkow,dniPosilkow,bilansPosilkow,celEnergii,celMakro,porownajEnergie,porownajMakro} from './posilki.mjs'
import {sprawdzMikro,wPorcji,sumaMikro} from './mikro.mjs'

// Dziennik żywieniowy: wpisy za wcześniejsze dni, zmiana, usunięcie, nazwy i składniki poza makro. Wpisy stoją tam, gdzie dotąd, w tabeli zdarzenia,
// a nazwa, składniki i wersja w jej kolumnie „tresc”. Drugiego dziennika nie ma. Zgodę na zapis sprawdza convergence/zdrowie.mjs.
const WSTECZ=366,AUTOR='zawodnik'
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź posiłek.'),{kod})
}
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const KLUCZ=/^[a-f0-9]{32}$/
const dzis=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
// Konto, którego nie ma: odczyt dnia dla niego daje pusty dzień o właściwym kształcie.
const NIKT='\u0000'
const nastepny=d=>new Date(Date.parse(d)+86400000).toISOString().slice(0,10)
const cofnij=(d,n)=>new Date(Date.parse(d)-n*86400000).toISOString().slice(0,10)
const autorEtykiety=k=>'etykieta/'+k

export function dziennikJedzenia(db,{dzien}){
  const wiersze=db.prepare("SELECT nr,klucz,tresc FROM zdarzenia WHERE org=? AND konto=? AND rodzaj IN ('posilek','porcja') AND data=? ORDER BY nr")
  const jeden=db.prepare("SELECT nr,rodzaj,data,wartosc,tresc FROM zdarzenia WHERE org=? AND konto=? AND autor=? AND klucz=? AND rodzaj IN ('posilek','porcja')")
  const etykieta=db.prepare("SELECT klucz FROM zdarzenia WHERE org=? AND konto=? AND autor=? AND rodzaj='etykieta'")
  const wstaw=db.prepare('INSERT INTO zdarzenia(org,konto,rodzaj,data,autor,klucz,wartosc,tresc) VALUES(?,?,?,?,?,?,?,?)')
  const zmien=db.prepare('UPDATE zdarzenia SET rodzaj=?,wartosc=?,tresc=? WHERE nr=?')
  const usunWiersz=db.prepare('DELETE FROM zdarzenia WHERE nr=?'),usunEtykiete=db.prepare("DELETE FROM zdarzenia WHERE org=? AND konto=? AND autor=? AND rodzaj='etykieta'")
  const kuchnia=db.prepare('SELECT dane FROM prywatna_kuchnia WHERE org=? AND konto=?')
  const transakcja=fn=>{
    db.exec('BEGIN IMMEDIATE')
    try{const w=fn();db.exec('COMMIT');return w}catch(e){db.exec('ROLLBACK');throw e}
  }
  const zawodnik=(p,s)=>{
    const k=p.kontekst(s)
    wymagaj(k.rola==='zawodnik'&&!k.zablokowane,403)
    return k
  }
  const opis=t=>t?JSON.parse(t):{wersja:0}
  const mozna=d=>wymagaj(dataPosilkow({data:d},dzis())>=cofnij(dzis(),WSTECZ))
  // Dzień liczy ta sama funkcja, co ekran Jedzenia. Tutaj dochodzą nazwy, składniki i wersje.
  function dzienZOpisem(org,konto,data,wlasny){
    const d=dzien(org,konto,data),w=new Map(wiersze.all(org,konto,data).map(x=>[x.nr,x]))
    const lista=d.lista.map(({nr,...x})=>{
      const {klucz,tresc}=w.get(nr),o=opis(tresc),mikro=wPorcji(o.mikro,x.gramy)
      const e=wlasny&&x.gramy?JSON.parse(etykieta.get(org,konto,autorEtykiety(klucz)).klucz):null
      return {...x,...(o.nazwa?{nazwa:o.nazwa}:{}),...(mikro?{mikro}:{}),...(wlasny?{klucz,wersja:o.wersja,...(e?{na100:{kcal:e[1],bialko:e[2],tluszcz:e[3],wegle:e[4],...(o.mikro?{mikro:o.mikro}:{})}}:{})}:{})}
    })
    return {...d,lista,mikro:sumaMikro(lista)}
  }
  // Jeden odczyt dla zawodnika i trenera: dzień, siedem dni i cele. Trener potrzebuje zakresu „żywienie” i ważnej zgody osoby na te dane.
  function zywienie(p,s,q){
    const k=p.kontekst(s),t=k.rola==='trener'
    wymagaj(t||k.rola==='zawodnik',403)
    wymagaj(klucze(q,'data',...(t?['cel']:[])),t?400:403)
    if(t)wymagaj(p.zakresyRaportu(s,q.cel).zywienie===true,403)
    const konto=t?q.cel:k.konto,data=dataPosilkow({data:q.data},dzis()),dni=dniPosilkow({data},dzis())
    // Nadanie zakresu „żywienie” obejmuje nowe posiłki, nie wcześniejsze. Posiłek nie niesie godziny zapisu, więc granicą jest dzień.
    // Pierwsze nadanie: trener widzi od dnia zgody. Ponowne nadanie po cofnięciu: od następnego dnia, bo posiłki z dnia zgody
    // mogły powstać przed cofnięciem. Wcześniejsze dni są dla niego puste.
    const od=t?p.poczatekZakresu?.(s,konto,'zywienie')??0:0,dzienZgody=od?new Date(Math.ceil(od)).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}):''
    const zakryty=d=>Number.isInteger(od)?d<=dzienZgody:d<dzienZgody
    const pelne=dni.map(d=>dzienZOpisem(k.org,zakryty(d)?NIKT:konto,d,!t)),bilans=bilansPosilkow(dni,pelne),w=kuchnia.get(k.org,konto),cele=w?JSON.parse(w.dane):{cele:[]}
    // Cel z zakrytego dnia to też historia żywienia. Cel obowiązujący od dnia zgody trener widzi, także ustawiony wcześniej, bo dotyczy nowych posiłków.
    const cel=d=>zakryty(d)?null:celEnergii(cele,d),jawne=bilans.dni.filter(d=>!zakryty(d.data))
    return {dzis:dzis(),posilki,dzien:pelne.at(-1),cel:{kcal:cel(data),makro:zakryty(data)?null:celMakro(cele,data)},
      tydzien:{...bilans,dni:bilans.dni.map(d=>({...d,cel:cel(d.data)})),mikro:sumaMikro(pelne.flatMap(d=>d.lista)),energia:porownajEnergie(cele,jawne),porownanieMakro:porownajMakro(cele,jawne)},
      ...(t?{podopieczny:p.nazwaPodopiecznego(s,q.cel),...(dzienZgody?{widoczneOd:Number.isInteger(od)?nastepny(dzienZgody):dzienZgody}:{})}:{})}
  }
  function tresc(q,wersja){
    wymagaj(typeof q.nazwa==='string'&&q.nazwa.trim()===q.nazwa&&q.nazwa.length<=80&&!/[\u0000-\u001f\u007f]/.test(q.nazwa))
    const zSkladem=q.etykieta!==null
    if(zSkladem)wymagaj(klucze(q.etykieta,'gramy','kcal','bialko','tluszcz','wegle')&&q.kcal===null)
    const x=sprawdzPosilek(zSkladem?'porcja':'posilek',{data:q.data,pora:q.pora,klucz:q.klucz,...(zSkladem?q.etykieta:{kcal:q.kcal})},q.data)
    wymagaj(zSkladem||q.mikro===null)
    const mikro=q.mikro===null?null:sprawdzMikro(q.mikro,q.etykieta)
    return {rodzaj:zSkladem?'porcja':'posilek',wartosc:q.pora*10001+x.kcal,etykieta:x.etykieta?JSON.stringify(x.etykieta):null,tresc:JSON.stringify({wersja,nazwa:q.nazwa,...(mikro?{mikro}:{})})}
  }
  const POLA=['data','klucz','wersja','pora','nazwa','kcal','etykieta','mikro']
  // wersja 0 bez wpisu to nowy wpis, a każda następna to zmiana. Ponowienie tej samej treści niczego nie dubluje.
  function wpisPosilku(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,...POLA)&&typeof q.klucz==='string'&&KLUCZ.test(q.klucz)&&(q.wersja===null||Number.isSafeInteger(q.wersja)&&q.wersja>=0))
    mozna(q.data)
    const nowa=(q.wersja??0)+1,x=tresc(q,nowa)
    return transakcja(()=>{
      const w=jeden.get(k.org,k.konto,AUTOR,q.klucz)
      const e=etykieta.get(k.org,k.konto,autorEtykiety(q.klucz))?.klucz??null
      if(w&&w.data===q.data&&w.rodzaj===x.rodzaj&&w.wartosc===x.wartosc&&w.tresc===x.tresc&&e===x.etykieta)return {wersja:nowa,ponowienie:true}
      if(q.wersja===null){
        wymagaj(!w,409)
        wstaw.run(k.org,k.konto,x.rodzaj,q.data,AUTOR,q.klucz,x.wartosc,x.tresc)
      }else{
        wymagaj(w&&w.data===q.data&&opis(w.tresc).wersja===q.wersja,409)
        zmien.run(x.rodzaj,x.wartosc,x.tresc,w.nr)
      }
      usunEtykiete.run(k.org,k.konto,autorEtykiety(q.klucz))
      if(x.etykieta)wstaw.run(k.org,k.konto,'etykieta',q.data,autorEtykiety(q.klucz),x.etykieta,1,null)
      return {wersja:nowa,ponowienie:false}
    })
  }
  function usunPosilek(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'klucz','wersja')&&typeof q.klucz==='string'&&KLUCZ.test(q.klucz)&&Number.isSafeInteger(q.wersja)&&q.wersja>=0)
    return transakcja(()=>{
      const w=jeden.get(k.org,k.konto,AUTOR,q.klucz)
      if(!w)return {usunieto:false}
      wymagaj(opis(w.tresc).wersja===q.wersja,409)
      usunWiersz.run(w.nr)
      usunEtykiete.run(k.org,k.konto,autorEtykiety(q.klucz))
      return {usunieto:true}
    })
  }
  return {polecenia:{zywienie,wpisPosilku,usunPosilek}}
}
