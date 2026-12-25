// Studio OS: jedno polecenie serwera (studioOs) i jedno wejście urządzeń (urzadzenie). Moduł leży w bazie klubu One.
// Tożsamość, role i zgody rozstrzyga Genesis. Rezerwacje, kolejki, obecności i wejścia prowadzi dziennik wizyt One.
import {wymagaj,pola,wPolsce,liczba,roznicaDni} from './wspolne.mjs'
import {obiektStudia} from './obiekt.mjs'
import {karnetyStudia} from './karnety.mjs'
import {centrumStudia} from './centrum.mjs'
import {scenariuszeStudia} from './scenariusze.mjs'
import {urzadzeniaStudia} from './urzadzenia.mjs'
import {zajeciaNaZywo} from './zywe.mjs'
import {produktStudia,FUNKCJE} from './produkt.mjs'
import {innowacjeStudia} from './innowacje.mjs'

// Litery ról w tablicach poleceń: Właściciel, Manager, Recepcja, Administrator, technik (S), Trener, Zawodnik, Operator platformy.
const KIM={wlasciciel:'W',administrator:'A',trener:'T',zawodnik:'Z',operator:'O'}
// Pliki przeglądarki i polecenia, które nie mieszczą się w zwykłym limicie żądania.
export const EKRANY=[...['widok','wspolny','wlasciciel','recepcja','klient','stanowisko','qr','wykresy'].map(n=>['/studio/'+n+'.mjs','studio/ekran/'+n+'.mjs']),['/studio/styl.css','studio/ekran/styl.css'],['/stanowisko','studio/ekran/stanowisko.html']]
export const DUZE=['logo','zapiszScenariusz']
export function studioOs(db,{terminy,zegar=Date.now}){
  db.exec(`CREATE TABLE IF NOT EXISTS studio_dziennik(nr INTEGER PRIMARY KEY,org TEXT NOT NULL,czas INTEGER NOT NULL,konto TEXT,czynnosc TEXT NOT NULL,cel TEXT) STRICT;
  CREATE INDEX IF NOT EXISTS studio_dziennik_org ON studio_dziennik(org,nr);
  CREATE TABLE IF NOT EXISTS studio_komunikaty(nr INTEGER PRIMARY KEY,org TEXT NOT NULL,konto TEXT NOT NULL,rodzaj TEXT NOT NULL,tekst TEXT NOT NULL,cel TEXT,czas INTEGER NOT NULL,odczyt INTEGER) STRICT;
  CREATE INDEX IF NOT EXISTS studio_komunikaty_osoby ON studio_komunikaty(org,konto,nr)`)
  const dziennik=(k,czynnosc,cel)=>{db.prepare('INSERT INTO studio_dziennik(org,czas,konto,czynnosc,cel) VALUES(?,?,?,?,?)').run(k.org,zegar(),k.konto,czynnosc,cel||null)}
  const komunikat=(org,konto,rodzaj,tekst,cel=null)=>{db.prepare('INSERT INTO studio_komunikaty(org,konto,rodzaj,tekst,cel,czas) VALUES(?,?,?,?,?,?)').run(org,konto,rodzaj,tekst.slice(0,600),cel,zegar())}
  const obiekt=obiektStudia(db,{zegar,dziennik})
  const karnety=karnetyStudia(db,{zegar,dziennik,obiekt,komunikat})
  const centrum=centrumStudia(db,{zegar,obiekt,karnety,dziennik})
  const scenariusze=scenariuszeStudia(db,{obiekt,dziennik})
  const urzadzenia=urzadzeniaStudia(db,{zegar,obiekt,karnety,dziennik,scenariusze})
  const zywe=zajeciaNaZywo(db,{zegar,obiekt,karnety,scenariusze,dziennik,komunikat})
  const produkt=produktStudia(db,{zegar,obiekt,karnety,dziennik})
  const innowacje=innowacjeStudia(db,{zegar,obiekt,karnety,urzadzenia,zywe,dziennik,komunikat,terminy})
  const komunikatyOsoby=db.prepare('SELECT nr,rodzaj,tekst,cel,czas,odczyt FROM studio_komunikaty WHERE org=? AND konto=? ORDER BY nr DESC LIMIT 40')

  const zPortu=(port,{konto='',kim,rola='urzadzenie',miejsca=port.miejsca,p=null,s=null})=>{
    const f=new Set(kim==='O'?Object.keys(FUNKCJE):produkt.funkcje(port.org))
    return {org:port.org,nazwa:port.nazwa,konto,kim,rola,miejsca,port,p,s,limity:port.limity,ma:x=>f.has(x),scenariusz:id=>scenariusze.jeden(port.org,id),zmiana:()=>port.przyjmij?.()}
  }
  function kontekst(p,s){
    const port=p.obiekt(s)
    if(port.rola==='operator')return zPortu(port,{konto:port.konto,kim:'O',rola:'operator',miejsca:[],p,s})
    const f=port.rola==='pracownik'?obiekt.personel(port.org,port.konto)?.funkcja:null
    const kim=port.rola==='pracownik'?f==='manager'?'M':f==='technik'?'S':'R':KIM[port.rola]
    wymagaj(kim,403)
    let k=zPortu(port,{konto:port.konto,kim,rola:port.rola,p,s})
    // Pierwsze użycie przejmuje strukturę z One i odświeża port, żeby dalej liczyć już na niej.
    if(!obiekt.lokalizacje(port.org).length){
      obiekt.zapewnij(k)
      k=zPortu(p.obiekt(s),{konto:port.konto,kim,rola:port.rola,p,s})
    }
    return {...k,inna:org=>{try{const lok=obiekt.lokalizacje(org).map(l=>l.id);return lok.length?zPortu(p.obiektUrzadzenia(org,lok),{kim:'U',miejsca:lok}):null}catch{return null}}}
  }
  // Czego i dlaczego nie można teraz używać, wiedzą też osoby, które zdążyły zarezerwować to stanowisko.
  function ostrzez(k,stanowisko){
    if(!stanowisko||!obiekt.wylaczone(k.org).has(stanowisko))return 0
    const c=wPolsce(zegar()),st=obiekt.stanowiska(k.org).find(x=>x.id===stanowisko)
    const l=karnety.rezerwacje(k.org,c.dzien,'2100-01-01').filter(r=>r.stanowisko===stanowisko&&r.stan==='rezerwacja'&&(r.dzien>c.dzien||r.do>c.minuta)&&roznicaDni(c.dzien,r.dzien)<=2)
    for(const r of l)komunikat(k.org,r.konto,'awaria',st.nazwa+' jest nieczynne. Twoja rezerwacja: '+r.dzien+' '+obiekt.naGodzine(r.od)+'. Wybierz inne stanowisko albo zapytaj w recepcji.',r.id)
    return l.length
  }
  const wlasne={
    obiekt:['WMRASTZ',null,(k,q)=>{
      pola(q)
      const moje=x=>k.miejsca.includes(x.lokalizacja??x.id)
      return {kim:k.kim,nazwa:k.nazwa,limity:k.kim==='W'?k.limity:undefined,funkcje:Object.keys(FUNKCJE).filter(k.ma),lokalizacje:obiekt.lokalizacje(k.org).filter(l=>moje(l)&&(!l.zamknieta||'WM'.includes(k.kim))).map(({org,...l})=>l),
        sale:obiekt.sale(k.org).filter(x=>moje(x)&&!x.zamknieta).map(({org,...x})=>x),stanowiska:obiekt.stanowiska(k.org).filter(x=>moje(x)&&!x.wycofane).map(({org,...x})=>x)}
    }],
    wyposazenie:['WMRAS',null,(k,q)=>{
      pola(q)
      const moje=x=>k.miejsca.includes(x.lokalizacja)
      return {sprzet:obiekt.sprzet(k.org).filter(moje).map(({org,...x})=>x),zgloszenia:obiekt.zgloszenia(k.org).filter(moje).slice(0,200).map(({org,zglosil,przyjal,...z})=>({...z,wylacza:!!z.wylacza,zglosil:zglosil?z.zrodlo==='klient'?'Klient':k.port.nazwaKonta(zglosil):z.zrodlo==='urzadzenie'?'Urządzenie':'Dawna osoba',przyjal:przyjal?k.port.nazwaKonta(przyjal):null}))}
    }],
    klienci:['WMR',null,(k,q)=>{
      pola(q)
      const d=wPolsce(zegar()).dzien,ost=new Map()
      for(const w of karnety.wejsciaDnia({...k,miejsca:obiekt.lokalizacje(k.org).map(l=>l.id)},'2000-01-01',d))ost.set(w.konto,w.dzien>(ost.get(w.konto)??'')?w.dzien:ost.get(w.konto))
      return k.port.klienci().map(o=>{
        const l=karnety.karnety(k.org,o.id).map(w=>karnety.opisKarnetu(k,w)),c=l.find(x=>x.stan==='czynny'),karta=obiekt.karta(k.org,o.id)
        return {konto:o.id,nazwa:o.nazwa,lokalizacja:o.miejsce,wejscia:o.wejscia,karnet:c?{nazwa:c.nazwa,do:c.do,zostalo:c.zostalo}:null,ostatnio:ost.get(o.id)??null,etykiety:karta.etykiety}
      }).sort((a,b)=>a.nazwa.localeCompare(b.nazwa,'pl'))
    }],
    kartoteka:['WMR',null,(k,q)=>{pola(q,'konto');karnety.klientOk(k,q.konto);return kartoteka(k,q.konto)}],
    // Klient widzi całą swoją kartotekę, razem z uwagą recepcji. Nic nie jest pisane za jego plecami.
    mojeStudio:['Z',null,(k,q)=>{
      pola(q)
      karnety.klientOk(k,k.konto)
      const d=wPolsce(zegar()).dzien,st=new Map(obiekt.stanowiska(k.org).map(s=>[s.id,s.nazwa]))
      return {...kartoteka(k,k.konto),marka:produkt.widokMarki(k),komunikaty:komunikatyOsoby.all(k.org,k.konto),
        rezerwacje:karnety.rezerwacje(k.org,d,'2100-01-01').filter(r=>r.konto===k.konto&&r.stan!=='odwolana').map(r=>({id:r.id,stanowisko:st.get(r.stanowisko),dzien:r.dzien,od:r.od,do:r.do,stan:r.stan}))}
    }],
    przeczytane:['Z',null,(k,q)=>{pola(q,'nr');db.prepare('UPDATE studio_komunikaty SET odczyt=? WHERE org=? AND konto=? AND nr<=? AND odczyt IS NULL').run(zegar(),k.org,k.konto,liczba(q.nr,1,Number.MAX_SAFE_INTEGER));return true}],
    dziennik:['WO',null,(k,q)=>{
      pola(q)
      const nazwa=x=>k.kim==='O'?null:x?k.port.nazwaKonta(x):'Dawna osoba',osoby=new Set(k.kim==='O'?[]:k.port.konta().map(o=>o.konto))
      const rzeczy=new Map([...obiekt.lokalizacje(k.org),...obiekt.stanowiska(k.org),...obiekt.sprzet(k.org),...karnety.produkty(k.org),...scenariusze.wszystkie(k.org),...urzadzenia.wszystkie(k.org)].map(x=>[x.id,x.nazwa]))
      if(k.kim==='W')for(const z of k.port.zajecia())rzeczy.set(z.id,z.nazwa+(z.data?', '+z.data:''))
      return db.prepare('SELECT nr,czas,konto,czynnosc,cel FROM studio_dziennik WHERE org=? ORDER BY nr DESC LIMIT 100').all(k.org).map(({konto,...w})=>({...w,kto:nazwa(konto),cel:osoby.has(w.cel)?nazwa(w.cel):rzeczy.get(w.cel)??(/^[a-z0-9-]{1,40}$/.test(w.cel??'')&&!/^(z?[a-f0-9]{8}|[a-f0-9]{32})/.test(w.cel)?w.cel:null)}))
    }]
  }
  function kartoteka(k,konto){
    const o=karnety.klientOk(k,konto),x=obiekt.karta(k.org,konto),d=wPolsce(zegar()).dzien,wsz={...k,miejsca:obiekt.lokalizacje(k.org).map(l=>l.id)}
    const w=karnety.wejsciaDnia(wsz,'2000-01-01',d).filter(v=>v.konto===konto).sort((a,b)=>b.czas-a.czas)
    return {konto,nazwa:o.nazwa,lokalizacja:o.miejsce,etykiety:x.etykiety,uwaga:x.uwaga,wersja:x.wersja,wejscia:o.wejscia,karnety:karnety.karnety(k.org,konto).map(v=>karnety.opisKarnetu(k,v)),
      wizyt:w.length,historia:w.slice(0,60).map(({konto:_,cel,...v})=>v),
      przyszle:karnety.terminyDni(wsz,d,'2100-01-01').filter(({z,t})=>!t.odwolany&&z.lista.includes(konto)&&!z.obecni.includes(konto)).map(({z,t})=>({id:t.id,nazwa:t.nazwa,data:t.data,godzina:t.godzina,miejsce:t.miejsce,cykl:z.cykle[konto]??0}))}
  }
  const ZESTAWY=[obiekt,karnety,centrum,scenariusze,urzadzenia,zywe,produkt,innowacje].map(m=>m.polecenia)
  const WSZYSTKIE=Object.assign(Object.create(null),wlasne)
  for(const z of ZESTAWY)for(const [n,w] of Object.entries(z)){
    if(n in WSZYSTKIE)throw Error('Dwa polecenia Studio OS o tej samej nazwie: '+n)
    WSZYSTKIE[n]=w
  }
  function polecenie(p,s,q){
    wymagaj(q&&Object.getPrototypeOf(q)===Object.prototype&&typeof q.typ==='string'&&q.typ in WSZYSTKIE)
    const {typ,...dane}=q,[kto,funkcja,fn]=WSZYSTKIE[typ],k=kontekst(p,s)
    wymagaj(kto.includes(k.kim),403)
    wymagaj(!funkcja||k.ma(funkcja),403,'Tej funkcji nie obejmuje pakiet Studio OS.')
    const w=fn(k,dane)
    if(typ==='zglos'&&dane.wylacza===true)return {...w,ostrzezono:ostrzez(k,w.stanowisko)}
    return w
  }
  // Ekran na ścianie. Nazwy zajęć, godziny i wolne miejsca. Nazwisk nie zna, a na liście wyników są pseudonimy, które osoby podały same.
  function ekran(k,lok,znaneLogo){
    const m=produkt.widokMarki(k),c=wPolsce(zegar()),z=zywe.czynne(k.org).find(x=>x.lokalizacja===lok)
    return {marka:{nazwa:m.nazwa,kolor:m.kolor,powitanie:m.powitanie,haslo:m.haslo,wersja:m.wersja,...(znaneLogo===m.wersja?{}:{logo:m.logo})},czas:obiekt.naGodzine(c.minuta),
      zajecia:karnety.terminyDni({...k,miejsca:[lok]},c.dzien,c.dzien).filter(({t})=>t.do>c.minuta).slice(0,8).map(({t})=>({nazwa:t.nazwa,godzina:t.godzina,prowadzi:t.prowadzi,wolne:t.wolne,odwolany:t.odwolany,trwa:t.od<=c.minuta})),
      zywa:z?zywe.widok(z):null}
  }
  const urzadzenie=(p,q)=>urzadzenia.urzadzenie(q,{ekran,zywa:zywe,kontekst:(org,miejsca)=>zPortu(p.obiektUrzadzenia(org,miejsca),{kim:'U',miejsca})})
  return {polecenie,urzadzenie,pokrycie:karnety.pokrycie,oddajStanowiska:karnety.oddajStanowiska,struktura:org=>obiekt.struktura(org,produkt.markaOne),nazwy:Object.keys(WSZYSTKIE),dostep:Object.fromEntries(Object.entries(WSZYSTKIE).map(([n,[kto,f]])=>[n,{kto,funkcja:f}]))}
}
