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
import {kasaStudia} from './kasa.mjs'
import {bramkaStudia} from './bramka.mjs'
import {relacjeStudia} from './relacje.mjs'
import {utrzymanieStudia} from './utrzymanie.mjs'
import {halaStudia} from './hala.mjs'
import {arenaStudia} from './arena.mjs'
import {terminarzStudia} from './terminarz.mjs'
import {analizaStudia} from './analiza.mjs'
import {witrynaStudia} from './witryna.mjs'
import {chmuraStudia} from './chmura.mjs'
import {siecStudiow} from './siec.mjs'
import {wdrozenieStudia} from './wdrozenie.mjs'
import {asystentStudia} from './asystent.mjs'
import {silaStudia} from './sila.mjs'
import {wieslawStudia,przySesji,przyMaszynie,przyGrafiku,przyArenie} from './wieslaw.mjs'
import {kreatorKlubu} from './kreator.mjs'
import {FUNKCJE_PERSONELU} from './obiekt.mjs'

// Litery ról w tablicach poleceń: Właściciel, Manager, Recepcja, Administrator, technik (S), Trener, Zawodnik, Operator platformy, Księgowość (K).
const KIM={wlasciciel:'W',administrator:'A',trener:'T',zawodnik:'Z',operator:'O'}
// Trening jednym zdaniem: „interwały 6 × 800 m” z kroków, które i tak idą na ekran maszyny.
export function opisPlanu(j){
  const m=j.kroki.map(x=>/^(.+) \d+\/(\d+)$/.exec(x.nazwa)&&x).find(Boolean),n=m&&/\/(\d+)$/.exec(m.nazwa)[1],ile=m&&/^\d+ m/.exec(m.wskazowka)?.[0]
  return j.typ.toLocaleLowerCase('pl')+(m?' '+n+' × '+(ile??Math.round(m.sekundy/60)+' min'):j.metry?' '+String(Math.round(j.metry/100)/10).replace('.',',')+' km':j.minuty?' '+j.minuty+' min':'')
}
// Pliki przeglądarki i polecenia, które nie mieszczą się w zwykłym limicie żądania.
export const EKRANY=[...['widok','wspolny','wlasciciel','recepcja','klient','stanowisko','qr','wykresy','mapa','tory','arena','kasa','relacje','serwis','firma','konto','chmura','sila','lustro','postac','kreator','wieslaw'].map(n=>['/studio/'+n+'.mjs','studio/ekran/'+n+'.mjs']),['/studio/styl.css','studio/ekran/styl.css'],['/studio/silownia.css','studio/ekran/silownia.css'],['/stanowisko','studio/ekran/stanowisko.html']]
export const DUZE=['logo','zapiszScenariusz','dodajZdjecie','opublikujDokument','importProbny','zapiszMape','zapiszPlanSily','kreatorKlubu','dopiszWejscia']
// Kierownik ma uprawnienia managera w swojej lokalizacji. Tego, co zmienia całą organizację, nie rusza.
const CALA_ORGANIZACJA=['produkt','zapiszCennik','zapiszKod','kody','bony','zapiszFirme','naliczOdnowienia','umowy','zapiszAnkiete','lejek','korekta','zwrot','rozrachunki','kasa']
export function studioOs(db,{terminy,sposobOsoby=()=>null,zegar=Date.now}){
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
  const kasa=kasaStudia(db,{zegar,dziennik,obiekt,karnety,komunikat})
  const bramka=bramkaStudia(db,{zegar,dziennik,obiekt,karnety,kasa,terminy})
  const relacje=relacjeStudia(db,{zegar,dziennik,obiekt,karnety})
  const utrzymanie=utrzymanieStudia(db,{zegar,dziennik,obiekt,urzadzenia})
  const hala=halaStudia(db,{zegar,dziennik,obiekt,karnety,urzadzenia})
  const arena=arenaStudia(db,{zegar,dziennik,obiekt,karnety,urzadzenia,komunikat})
  const terminarz=terminarzStudia(db,{zegar,dziennik,obiekt,karnety,komunikat})
  const analiza=analizaStudia(db,{zegar,dziennik,obiekt,karnety,centrum,kasa,relacje,utrzymanie})
  const witryna=witrynaStudia(db,{zegar,dziennik,obiekt,karnety,produkt})
  const chmura=chmuraStudia(db,{zegar,dziennik,obiekt,karnety,urzadzenia,produkt})
  const siec=siecStudiow(db,{zegar,dziennik,obiekt,karnety,centrum,analiza})
  const wdrozenie=wdrozenieStudia(db,{zegar,dziennik,obiekt,karnety,kasa,bramka,urzadzenia,produkt,relacje,witryna})
  const sila=silaStudia(db,{zegar,dziennik,obiekt,karnety,urzadzenia,hala,relacje,terminy,komunikat})
  const wieslaw=wieslawStudia(db,{zegar,dziennik,karnety})
  const kreator=kreatorKlubu(db,{zegar,dziennik,obiekt,karnety,wdrozenie,witryna,produkt,wieslaw,urzadzenia})
  const asystent=asystentStudia({zegar,obiekt,karnety,centrum,analiza,utrzymanie,hala,innowacje,witryna,sila,wieslaw})
  // Inteligentna siłownia jest osobnym modułem (moduly.mjs, studio-os-silownia). Serwer otwiera ją tylko tam, gdzie wolno.
  // Zamknięta nie przyjmuje poleceń, ale jej ograniczenia zostają: karnet poranny nie staje się całodniowym, a maszyna po naprawie nie rusza sama.
  let otwarta=false
  function otworzSilownie(tak){otwarta=tak;produkt.otworz(tak);if(tak)obiekt.straz.funkcje=FUNKCJE_PERSONELU}
  // Serwer bez opcjonalnego Wiesława wyłącza go też tutaj: jego zdania na ekranach, ustawienia i imię przy zajęciach.
  function pomocnik(tak){produkt.pomocnik(tak);karnety.straz.pomocnik=tak}
  karnety.straz.karnet=kasa.ograniczenie
  karnety.straz.wejscie=bramka.pelny
  karnety.straz.rezerwacja=k=>{if(otwarta)terminarz.zwolnijPrzepadle(k)}
  karnety.straz.zwolniono=(k,r)=>{if(otwarta)terminarz.wolne(k,r)}
  obiekt.straz.wylaczone=utrzymanie.czekaNaDopuszczenie
  obiekt.straz.dodaj=(k,co)=>{if(otwarta)chmura.zmiesci(k,co)}
  Object.assign(urzadzenia.plus,{znacznik:u=>sila.znacznik(u),wlaczone:()=>otwarta,porzadek:org=>{if(otwarta)sila.porzadek(org)},gosc:(org,st)=>otwarta&&sila.gosc(org,st),przenies:sila.przenies,
    recepcja:(u,k)=>k.ma('wieslaw')?{wieslaw:wieslaw.mow(u.org,'recepcja',()=>({tekst:'Dzień dobry. Przyłóż kod z aplikacji albo wpisz osiem cyfr. Gdy czegoś brakuje, zawołaj obsługę.',stan:'powitanie'}))}:{},
    przed:k=>{if(otwarta)chmura.zmiesci(k,'urzadzen')},
    ekran:(k,lok)=>{const a=k.ma('arena')?arena.naEkran(k.org,lok):null;return a?{arena:a,...(k.ma('wieslaw')?{wieslaw:wieslaw.mow(k.org,'arena',()=>przyArenie(a))}:{})}:{}},
    stan(u,k,w){
      const p=hala.pomiar(u.org,u.stanowisko),a=k.ma('arena')?arena.czynne(u.org).map(x=>arena.naEkran(u.org,x.lokalizacja)).find(x=>x?.lokalizacja===u.lokalizacja):null,nazwa=obiekt.stanowiska(u.org).find(s=>s.id===u.stanowisko).nazwa,tor=a?.tory.find(t=>t.stanowisko===nazwa&&t.zmiana)
      const osoba=w?.konto??(k.ma('sila')?sila.czyja(u):null),wola=osoba&&k.ma('wieslaw')?sposobOsoby(u.org,osoba):null
      // Ustawienia klubu obowiązują zawsze, a osoba może je tylko wyciszyć: bez żartów albo krócej.
      const dlaOsoby=x=>wola?{...x,...(wola.zarty?{}:{zart:'bez'}),...(wola.krotko?{szczegoly:'krotko'}:{})}:x
      const sesja=k.ma('sila')?sila.naStanowisku(u,k):null,st=obiekt.stanowiska(u.org).find(s=>s.id===u.stanowisko),lustro=u.rola==='lustro'
      return {pomiar:p?.wartosci??null,cwiczenie:hala.cwiczenie(u),...(sesja?{sila:sesja}:{}),silaMozliwa:k.ma('sila')&&lustro&&!w&&!sesja&&!obiekt.wylaczone(u.org).has(st.id),
        ...(k.ma('wieslaw')?{wieslaw:wieslaw.mow(u.org,lustro?'lustro':'stanowisko',x=>sesja?przySesji(sesja,dlaOsoby(x)):przyMaszynie(w?{...w,kroki:JSON.parse(w.kroki)}:null,zegar(),dlaOsoby(x)))}:{}),...(tor?{tor:{...tor,arena:a.nazwa,stan:a.stan,etap:a.etap}}:{})}
    },
    przyjmij(u,k,zdarzenie,d){
      if(zdarzenie==='start')return hala.wyczysc(u.org,u.stanowisko)
      if(zdarzenie==='wykonanie'){hala.oznacz(u.org,d);return hala.wyczysc(u.org,u.stanowisko)}
      if(zdarzenie==='postep')return k.ma('arena')&&arena.postep(u.org,u.lokalizacja,d.miejsce,d.metry)
      if(['identyfikator','wyjscie'].includes(zdarzenie)){
        wymagaj(k.ma('bramka'),403)
        const x=bramka.poNumerze(u.org,d.numer)
        wymagaj(x,404,'Nie znam tego numeru. Podejdź do recepcji.')
        return zdarzenie==='wyjscie'?bramka.wyjdz(k,x.konto,u.lokalizacja,x.rodzaj):karnety.odprawaOsoby(k,x.konto,u.lokalizacja,x.rodzaj)
      }
      if(zdarzenie==='srodowisko')wymagaj(k.ma('srodowisko'),403)
      if(zdarzenie==='sesja'){wymagaj(k.ma('sila'),403);return sila.zUrzadzenia(u,k,d)}
      if(zdarzenie==='cwiczenie'&&k.ma('sila'))sila.policz(u,d)
      const adapter=hala.adapter(u.org,u.id)
      // Bez raportu nie wiadomo, czy to maszyna, czy symulator, a tych wyników nie wolno pomylić.
      if(zdarzenie==='pomiar'){
        wymagaj(adapter,409,'Najpierw wyślij raport adaptera.')
        if(d.wartosci.dystans!==undefined)arena.pomiar(u.org,u.stanowisko,d.wartosci.dystans,/^symulator/i.test(adapter)?'symulacja':'pomiar')
      }
      return hala.przyjmij(u,zdarzenie,d)
    }})
  const komunikatyOsoby=db.prepare('SELECT nr,rodzaj,tekst,cel,czas,odczyt FROM studio_komunikaty WHERE org=? AND konto=? ORDER BY nr DESC LIMIT 40')

  // Jedno polecenie czyta zajęcia raz. Każda zmiana w dzienniku One unieważnia ten odczyt.
  const zPortu=(zrodlo,opcje)=>{
    let zaj=null,wiz=null
    const po=f=>(...a)=>{zaj=wiz=null;return f(...a)},port={...zrodlo,zajecia:()=>zaj??=zrodlo.zajecia(),wizyty:()=>wiz??=zrodlo.wizyty()}
    for(const f of ['wizyta','grafik','odwolaj','przyjmij'])if(zrodlo[f])port[f]=po(zrodlo[f])
    return kontekstPortu(port,opcje)
  }
  const kontekstPortu=(port,{konto='',kim,rola='urzadzenie',miejsca=port.miejsca,p=null,s=null})=>{
    const f=new Set((kim==='O'?Object.keys(FUNKCJE):produkt.funkcje(port.org)).filter(x=>x!=='wieslaw'||produkt.maPomocnika()))
    return {org:port.org,nazwa:port.nazwa,konto,kim,rola,miejsca,port,p,s,limity:port.limity,ma:x=>f.has(x),scenariusz:id=>scenariusze.jeden(port.org,id),zmiana:()=>port.przyjmij?.()}
  }
  function kontekst(p,s){
    const port=p.obiekt(s)
    if(port.rola==='operator')return zPortu(port,{konto:port.konto,kim:'O',rola:'operator',miejsca:[],p,s})
    const f=port.rola==='pracownik'?obiekt.personel(port.org,port.konto)?.funkcja:null
    const kim=port.rola==='pracownik'?f==='manager'||f==='kierownik'&&otwarta?'M':f==='technik'?'S':f==='ksiegowosc'?otwarta?'K':null:'R':KIM[port.rola]
    wymagaj(kim,403)
    let k=zPortu(port,{konto:port.konto,kim,rola:port.rola,p,s})
    // Pierwsze użycie przejmuje strukturę z One i odświeża port, żeby dalej liczyć już na niej.
    if(!obiekt.lokalizacje(port.org).length){
      obiekt.zapewnij(k)
      k=zPortu(p.obiekt(s),{konto:port.konto,kim,rola:port.rola,p,s})
    }
    return {...k,kierownik:f==='kierownik',funkcjaOsoby:konto=>obiekt.personel(port.org,konto)?.funkcja??null,zrodla:()=>({wygasajace:centrum.wygasajace(k),opieka:k.ma('opieka')?innowacje.polecenia.opieka[2](k,{}):[]}),
      plan:()=>k.ma('urzadzenia')?innowacje.polecenia.mojPlanDnia[2](k,{}).jednostki.map(j=>({nr:j.nr,opis:opisPlanu(j)})):[],inna:org=>{try{const lok=obiekt.lokalizacje(org).map(l=>l.id);return lok.length?zPortu(p.obiektUrzadzenia(org,lok),{kim:'U',miejsca:lok}):null}catch{return null}}}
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
    obiekt:['WMRASTZK',null,(k,q)=>{
      pola(q)
      const moje=x=>k.miejsca.includes(x.lokalizacja??x.id)
      return {kim:k.kim,...(otwarta?{silownia:true,kierownik:k.kierownik}:{}),nazwa:k.nazwa,limity:k.kim==='W'?k.limity:undefined,funkcje:Object.keys(FUNKCJE).filter(k.ma),lokalizacje:obiekt.lokalizacje(k.org).filter(l=>moje(l)&&(!l.zamknieta||'WM'.includes(k.kim))).map(({org,...l})=>l),
        sale:obiekt.sale(k.org).filter(x=>moje(x)&&!x.zamknieta).map(({org,...x})=>x),stanowiska:obiekt.stanowiska(k.org).filter(x=>moje(x)&&!x.wycofane).map(({org,...x})=>x)}
    }],
    wyposazenie:['WMRAS',null,(k,q)=>{
      pola(q)
      const moje=x=>k.miejsca.includes(x.lokalizacja)
      return {sprzet:obiekt.sprzet(k.org).filter(moje).map(({org,...x})=>x),zgloszenia:obiekt.zgloszenia(k.org).filter(moje).slice(0,200).map(({org,zglosil,przyjal,...z})=>({...z,wylacza:!!z.wylacza,zglosil:zglosil?z.zrodlo==='klient'?'Klient':k.port.nazwaKonta(zglosil):z.zrodlo==='urzadzenie'?'Urządzenie':'Dawna osoba',przyjal:przyjal?k.port.nazwaKonta(przyjal):null}))}
    }],
    klienci:['WMR',null,(k,q)=>{
      pola(q)
      const d=wPolsce(zegar()).dzien,ost=karnety.ostatnieWizyty({...k,miejsca:obiekt.lokalizacje(k.org).map(l=>l.id)},'2000-01-01',d)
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
    const w=karnety.wejsciaDnia(wsz,'2000-01-01',d,konto).toSorted((a,b)=>b.czas-a.czas)
    return {konto,nazwa:o.nazwa,lokalizacja:o.miejsce,etykiety:x.etykiety,uwaga:x.uwaga,wersja:x.wersja,wejscia:o.wejscia,karnety:karnety.karnety(k.org,konto).map(v=>karnety.opisKarnetu(k,v)),
      wizyt:w.length,historia:w.slice(0,60).map(({konto:_,cel,...v})=>v),
      przyszle:karnety.terminyDni(wsz,d,'2100-01-01').filter(({z,t})=>!t.odwolany&&z.lista.includes(konto)&&!z.obecni.includes(konto)).map(({z,t})=>({id:t.id,nazwa:t.nazwa,data:t.data,godzina:t.godzina,miejsce:t.miejsce,cykl:z.cykle[konto]??0}))}
  }
  const ZESTAWY=[obiekt,karnety,centrum,scenariusze,urzadzenia,zywe,produkt,innowacje].map(m=>m.polecenia)
  const NOWE=[kasa,bramka,relacje,utrzymanie,hala,arena,terminarz,analiza,witryna,chmura,siec,wdrozenie,sila,wieslaw,kreator,asystent].map(m=>m.polecenia),zNowych=new Set(NOWE.flatMap(z=>Object.keys(z)))
  const WSZYSTKIE=Object.assign(Object.create(null),wlasne)
  for(const z of [...ZESTAWY,...NOWE])for(const [n,w] of Object.entries(z)){
    if(n in WSZYSTKIE)throw Error('Dwa polecenia Studio OS o tej samej nazwie: '+n)
    WSZYSTKIE[n]=w
  }
  function polecenie(p,s,q){
    wymagaj(q&&Object.getPrototypeOf(q)===Object.prototype&&typeof q.typ==='string'&&q.typ in WSZYSTKIE)
    const {typ,...dane}=q,[kto,funkcja,fn]=WSZYSTKIE[typ],k=kontekst(p,s)
    wymagaj(otwarta||!zNowych.has(typ),503,'Ta część Studio OS działa na razie tylko w laboratorium.')
    wymagaj(kto.includes(k.kim)&&!(k.kierownik&&CALA_ORGANIZACJA.includes(typ)),403)
    wymagaj(!funkcja||k.ma(funkcja),403,'Tej funkcji nie obejmuje pakiet Studio OS.')
    const w=fn(k,dane)
    if(typ==='zglos'&&dane.wylacza===true)return {...w,ostrzezono:ostrzez(k,w.stanowisko)}
    return w
  }
  // Ekran na ścianie. Nazwy zajęć, godziny i wolne miejsca. Nazwisk nie zna, a na liście wyników są pseudonimy, które osoby podały same.
  const markaEkranu=(k,znaneLogo)=>{const m=produkt.widokMarki(k);return {nazwa:m.nazwa,kolor:m.kolor,powitanie:m.powitanie,haslo:m.haslo,wersja:m.wersja,...(znaneLogo===m.wersja?{}:{logo:m.logo})}}
  function ekran(k,lok,znaneLogo){
    const c=wPolsce(zegar()),z=zywe.czynne(k.org).find(x=>x.lokalizacja===lok)
    const w={marka:markaEkranu(k,znaneLogo),czas:obiekt.naGodzine(c.minuta),
      zajecia:karnety.terminyDni({...k,miejsca:[lok]},c.dzien,c.dzien).filter(({t})=>t.do>c.minuta).slice(0,8).map(({t})=>({nazwa:t.nazwa,godzina:t.godzina,prowadzi:t.prowadzi,wolne:t.wolne,odwolany:t.odwolany,trwa:t.od<=c.minuta})),
      zywa:z?zywe.widok(z):null}
    return otwarta&&k.ma('wieslaw')?{...w,wieslaw:wieslaw.mow(k.org,'ekran',u=>przyGrafiku(w,c.minuta,u))}:w
  }
  const urzadzenie=(p,q)=>urzadzenia.urzadzenie(q,{ekran,marka:markaEkranu,zywa:zywe,kontekst:(org,miejsca)=>zPortu(p.obiektUrzadzenia(org,miejsca),{kim:'U',miejsca})})
  return {polecenie,urzadzenie,otworzSilownie,pomocnik,rozszerzenie:[...zNowych],pokrycie:karnety.pokrycie,oddajStanowiska:karnety.oddajStanowiska,struktura:org=>obiekt.struktura(org,produkt.markaOne),nazwy:Object.keys(WSZYSTKIE),dostep:Object.fromEntries(Object.entries(WSZYSTKIE).map(([n,[kto,f]])=>[n,{kto,funkcja:f}]))}
}
