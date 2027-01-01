import {dzis,data,dodaj,poniedzialek} from './plan-zawodnika.mjs'
import {wskazniki} from './nauka.mjs'
import {okresy,podsumowanie,trend,SKALE} from './nauka-okresow.mjs'
import {skrot,zestaw} from './rekordy.mjs'
import {tempoBiegu,tempoOkresu,pomiarTempa} from './rodzaje.mjs'
import {forma,obciazenie,tygodnie,profil,prognozy,sygnaly,trendPomiaru,wagi,DYSTANSE} from './forma.mjs'

// Forma i analiza na tej samej stronie dziennika, którą osoba widzi w Dzienniku treningów. Trener dostaje wyłącznie okres swojej zgody.
// Obliczenia są w forma.mjs. Tutaj dochodzą rekordy wpisane przez zawodnika i pomiary regeneracji.
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź dane analizy.'),{kod})
}
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const liczba=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b
const tempoMozliwe=(dystans,czas)=>czas/DYSTANSE[dystans]*1000>=140&&czas/DYSTANSE[dystans]*1000<=900
const ZAKRESY={sen:[0,1080],hrv:[5,300],tetno:[25,130]}
// Czas z poprzedniej aplikacji był zwykłym tekstem. „1:45” przy półmaratonie nie wiadomo, czym jest, więc go nie zgadujemy.
export function czasZTekstu(t,dystans){
  const w=/^(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)$/.exec(String(t??'').trim())
  if(!w||!Object.hasOwn(DYSTANSE,dystans))return null
  const s=(Number(w[1]??0)*60+Number(w[2]))*60+Number(w[3])
  return tempoMozliwe(dystans,s)?s:null
}

export function analiza(db,{plan,rozmowy,starty=()=>[],teczka=()=>[],teczkaOsoby=()=>[]}){
  db.exec(`CREATE TABLE IF NOT EXISTS rekordy_osobiste(
    org TEXT NOT NULL,konto TEXT NOT NULL,dystans TEXT NOT NULL,wersja INTEGER NOT NULL,czas INTEGER,dzien TEXT,zapisano INTEGER NOT NULL,PRIMARY KEY(org,konto,dystans)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS regeneracja(
    org TEXT NOT NULL,konto TEXT NOT NULL,dzien TEXT NOT NULL,wersja INTEGER NOT NULL,sen INTEGER,hrv INTEGER,tetno INTEGER,zapisano INTEGER NOT NULL,PRIMARY KEY(org,konto,dzien)
  ) STRICT`)
  const wpisane=db.prepare('SELECT dystans,wersja,czas,dzien FROM rekordy_osobiste WHERE org=? AND konto=?')
  const zapiszR=db.prepare('INSERT OR REPLACE INTO rekordy_osobiste VALUES(?,?,?,?,?,?,?)')
  const pomiary=db.prepare('SELECT dzien,wersja,sen,hrv,tetno FROM regeneracja WHERE org=? AND konto=? AND dzien>=? AND dzien<=? ORDER BY dzien DESC')
  const zapiszP=db.prepare('INSERT OR REPLACE INTO regeneracja VALUES(?,?,?,?,?,?,?,?)')
  const usunP=db.prepare('DELETE FROM regeneracja WHERE org=? AND konto=? AND dzien=?')
  const maDawne=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='dawne'")
  const transakcja=fn=>{
    db.exec('BEGIN IMMEDIATE')
    try{const w=fn();db.exec('COMMIT');return w}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  const zawodnik=(p,s)=>{
    const k=p.kontekst(s)
    wymagaj(k.rola==='zawodnik'&&!k.zablokowane,403)
    return k
  }
  // Rekord z dziennika i rekord wpisany stoją obok siebie. Lepszy czas jest rekordem, a źródło zawsze widać.
  // Wszystkie wyniki osoby w jednym miejscu. Z tej listy biorą się pełne rekordy, krótkie podsumowanie, prognozy, tempo progowe i odpowiedzi Wiesława.
  function wynikiOsoby(p,s,z){
    const zTeczki=rodzaj=>z.trener?teczka(p,s,rodzaj,z.konto):teczkaOsoby(z.k.org,z.konto,rodzaj)
    const opisy=zTeczki('szczegoly'),luzne=new Set(opisy.filter(x=>x.luzno).map(x=>x.id)),biezni=new Set(opisy.filter(x=>x.teren==='Bieżnia mechaniczna'||x.nawierzchnia==='Taśma').map(x=>x.id)),wpis=zTeczki('wynik')
    return {wpis,wyniki:[...starty(p,s,z).filter(w=>w.stan==='ukończony'&&w.wynik).map(w=>({metry:w.metry,setne:w.wynik*100,dzien:w.dzien,zrodlo:'zawody',nazwa:w.nazwa})),
      ...wpisane.all(z.k.org,z.konto).filter(w=>w.czas).map(w=>({metry:DYSTANSE[w.dystans],setne:w.czas*100,dzien:w.dzien??null,zrodlo:'wpisany'})),
      // Pomiar, którego ślad przeczy licznikowi, zostaje w dzienniku i w sumach, ale sam nie ustanawia rekordu. Osoba może go wpisać świadomie.
      ...z.wpisy.filter(w=>w.grupa==='bieg'&&w.metry>0&&w.czas>0&&!w.doWyjasnienia).map(w=>({metry:w.metry,setne:Math.round(w.czas*100),dzien:w.dzien,zrodlo:biezni.has(w.dostawca+'/'+w.id)?'bieżnia':'trening',nazwa:w.rodzaj??'',...(luzne.has(w.dostawca+'/'+w.id)?{luzno:true}:{})})),
      ...wpis.map(({id,wersja,metry,setne,dzien,zrodlo,nazwa})=>({id,wersja,metry,setne,dzien,zrodlo,nazwa}))]}
  }
  function podsumowanieRekordow(p,s,z){
    const {kandydaci,dystanse}=skrot(wynikiOsoby(p,s,z).wyniki),reczne=new Map(wpisane.all(z.k.org,z.konto).map(w=>[w.dystans,w]))
    const dawne=z.trener||!maDawne.get()?[]:db.prepare("SELECT dane FROM dawne WHERE org=? AND konto=? AND rodzaj='rekord'").all(z.k.org,z.konto).map(w=>JSON.parse(w.dane))
    return {kandydaci,rekordy:dystanse.map(({dystans,...x})=>{
      const d=dawne.find(x=>x.dystans===dystans)
      return {dystans,...(z.trener?{}:{wersja:reczne.get(dystans)?.wersja??0}),...x,...(d?{dawny:{wynik:d.wynik,rok:d.rok??null,czas:czasZTekstu(d.wynik,dystans)}}:{})}
    })}
  }
  const rekordy=(p,s,z)=>podsumowanieRekordow(p,s,z).rekordy
  const formaOsoby=(z,dzien)=>forma(z.wpisy,z.wynik.jednostki,dzien)
  const sygnalyOsoby=(z,f=formaOsoby(z,dzis()),t=dzis())=>sygnaly({wpisy:z.wpisy.filter(w=>w.dzien<=t),oceny:rozmowy.oceny(z),forma:f,dzis:t})
  function analizaOsoby(p,s,q){
    const {cel,...reszta}=q??{}
    wymagaj(klucze(reszta))
    const z=plan.strona(p,s,cel),t=dzis(),f=formaOsoby(z,t),{rekordy:r,kandydaci}=podsumowanieRekordow(p,s,z),tyg=tygodnie(z.wpisy,t)
    return {dzis:t,forma:f,tygodnie:tyg,wskazniki:wskazniki({wpisy:z.wpisy,tygodnie:tyg,wyniki:kandydaci,dzis:t}),profil:profil(z.wpisy,t),rekordy:r,wagi:wagi(),sygnaly:sygnalyOsoby(z,f),
      prognozy:prognozy(kandydaci,t),...(z.trener?{podopieczny:p.nazwaPodopiecznego(s,z.konto)}:{})}
  }
  const granice=(rodzaj,dzien)=>rodzaj==='tydzien'?[poniedzialek(dzien),dodaj(poniedzialek(dzien),6)]:[dzien.slice(0,7)+'-01',dodaj(dodaj(dzien.slice(0,7)+'-01',32).slice(0,7)+'-01',-1)]
  // Raport okresu obok poprzedniego. Trwający okres porównujemy z tą samą liczbą dni poprzedniego, a nie z całym.
  function raportOkresu(p,s,q){
    const {cel,...reszta}=q??{}
    // zakres: dowolne dni od–do, najwyżej trzy lata. Porównanie z tyloma samymi dniami tuż przed nimi.
    const zakres=reszta.rodzaj==='zakres'
    wymagaj(zakres?klucze(reszta,'rodzaj','od','do')&&data(reszta.od)&&data(reszta.do)&&reszta.od<=reszta.do&&reszta.do<=dzis()&&Date.parse(reszta.do)-Date.parse(reszta.od)<1100*86400000:
      klucze(reszta,'rodzaj','dzien')&&['tydzien','miesiac'].includes(reszta.rodzaj)&&data(reszta.dzien)&&reszta.dzien<=dzis())
    const z=plan.strona(p,s,cel),t=dzis(),[od,koniec]=zakres?[reszta.od,reszta.do]:granice(reszta.rodzaj,reszta.dzien),trwa=koniec>t
    const [pop,popKoniec]=zakres?[dodaj(od,-1-Math.round((Date.parse(koniec)-Date.parse(od))/86400000)),dodaj(od,-1)]:granice(reszta.rodzaj,dodaj(od,-1))
    const stan=trwa?t:koniec,dni=Math.round((Date.parse(stan)-Date.parse(od))/86400000),oceny=rozmowy.oceny(z)
    const czesc=(a,b)=>{
      const wpisy=z.wpisy.filter(w=>w.dzien>=a&&w.dzien<=b),biegi=wpisy.filter(w=>w.grupa==='bieg'&&w.metry>0).sort((x,y)=>y.metry-x.metry),o=oceny?.filter(x=>x.dzien>=a&&x.dzien<=b)
      const {braki,seria,...f}=formaOsoby(z,b)
      return {od:a,do:b,...plan.zestaw(wpisy,z.wynik.jednostki.filter(j=>j.data>=a&&j.data<=b)),obciazenie:obciazenie(wpisy,a,b),najdluzszy:biegi[0]?{dzien:biegi[0].dzien,metry:biegi[0].metry}:null,tempo:tempoOkresu(biegi),pomiar:pomiarTempa(wpisy),
        forma:{stan:f.stan,...(f.dzis?{dzis:f.dzis}:{}),brakow:f.brakow},odczucia:o?Object.fromEntries(['great','good','mid','bad'].map(n=>[n,o.filter(x=>x.feel===n).length])):null}
    }
    const przed=trwa?[dodaj(pop,dni),popKoniec].sort()[0]:popKoniec
    return {rodzaj:reszta.rodzaj,trwa,koniec,okres:czesc(od,stan),poprzedni:czesc(pop,przed),poprzedniPelny:przed===popKoniec,...(z.trener?{podopieczny:p.nazwaPodopiecznego(s,z.konto)}:{})}
  }
  // Tygodnie, miesiące albo lata obok siebie, z trendem i z planem. Jedno źródło dla ekranu i Wiesława.
  function trendy(p,s,q){
    // Najpierw rola i zgoda, dopiero potem treść żądania. Kto nie ma prawa, nie dowiaduje się, jak miałoby wyglądać.
    const {cel,...reszta}=q??{},z=plan.strona(p,s,cel),{skala,ile=SKALE[skala]?.ile}=reszta
    wymagaj((klucze(reszta,'skala')||klucze(reszta,'skala','ile'))&&typeof skala==='string'&&Object.hasOwn(SKALE,skala)&&liczba(ile,1,SKALE[skala].max))
    const l=okresy({wpisy:z.wpisy,jednostki:z.wynik.jednostki,dzis:dzis(),skala,ile}),x=l.filter(t=>!t.trwa&&!t.niepelny)
    return {dzis:dzis(),skala,okresy:l,trend:{metry:trend(x.map(t=>t.bieg.metry)),obciazenie:trend(x.map(t=>t.obciazenie.punkty)),tempoSpokojne:trend(x.map(t=>t.tempoSpokojne?.tempo??null))},
      ...(skala==='tydzien'?podsumowanie(l):{}),...(z.trener?{podopieczny:p.nazwaPodopiecznego(s,z.konto)}:{})}
  }
  // Rekordy na wszystkich dystansach. Wyniki World widzi tylko ich właściciel i stoją osobno.
  function rekordyOsoby(p,s,q){
    const {cel,...reszta}=q??{},z=plan.strona(p,s,cel)
    wymagaj(klucze(reszta))
    const swiatowe=!z.trener&&db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='u3_czas'").get()?db.prepare("SELECT szlak,czas FROM u3_czas WHERE org=? AND konto=? AND szlak LIKE '%/trening/%'").all(z.k.org,z.konto):[]
    const {wpis,wyniki}=wynikiOsoby(p,s,z),l=[...wyniki,
      ...swiatowe.map(w=>({metry:800,setne:Math.round(w.czas*100),dzien:null,zrodlo:'world',nazwa:w.szlak.split('/')[0]}))]
    return {dzis:dzis(),dystanse:zestaw(l,dzis()),...(z.trener?{podopieczny:p.nazwaPodopiecznego(s,z.konto)}:{wpisane:wpis.map(({id,wersja,metry,setne,dzien,zrodlo,nazwa})=>({id,wersja,metry,setne,dzien,zrodlo,nazwa}))})}
  }
  // Ostatnie wykonania tej samej jednostki planu. „taSama” znaczy: ta sama budowa albo odcinki, dystans i czas.
  function wykonaniaJednostki(p,s,q){
    const {cel,...reszta}=q??{},z=plan.strona(p,s,cel)
    wymagaj((klucze(reszta,'typ')||klucze(reszta,'typ','ile'))&&typeof reszta.typ==='string'&&reszta.typ.length<=40&&liczba(reszta.ile??4,1,20))
    const wzor=j=>JSON.stringify([j.typ,j.metry??null,j.minuty??null,j.budowa??j.odcinki??null]),l=z.wynik.jednostki.filter(j=>j.typ===reszta.typ&&j.stan==='wykonany'&&j.wykonanie?.dostawca).sort((a,b)=>a.data<b.data?1:-1).slice(0,reszta.ile??4)
    return {typ:reszta.typ,wykonania:l.map(j=>({jednostka:j.id,data:j.data,plan:j.cel,opis:j.opis??null,taSama:wzor(j)===wzor(l[0]),wykonano:{dzien:j.wykonanie.dzien,metry:j.wykonanie.metry,sekundy:j.wykonanie.sekundy,tempo:j.wykonanie.metry>=100?Math.round(tempoBiegu({...j.wykonanie,czas:j.wykonanie.sekundy})):null,procent:j.wykonanie.procent}})),
      ...(z.trener?{podopieczny:p.nazwaPodopiecznego(s,z.konto)}:{})}
  }
  function zapiszRekord(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'dystans','wersja','czas','dzien')&&Object.hasOwn(DYSTANSE,q.dystans)&&liczba(q.wersja,0,1e9))
    wymagaj(q.czas===null&&q.dzien===null||Number.isSafeInteger(q.czas)&&tempoMozliwe(q.dystans,q.czas)&&(q.dzien===null||data(q.dzien)&&q.dzien<=dzis()))
    return transakcja(()=>{
      const byl=wpisane.all(k.org,k.konto).find(w=>w.dystans===q.dystans)
      if(byl&&byl.wersja===q.wersja+1&&byl.czas===q.czas&&byl.dzien===q.dzien)return {wersja:byl.wersja,ponowienie:true}
      wymagaj((byl?.wersja??0)===q.wersja,409)
      zapiszR.run(k.org,k.konto,q.dystans,q.wersja+1,q.czas,q.dzien,Date.now())
      return {wersja:q.wersja+1,ponowienie:false}
    })
  }
  // Sen, HRV i tętno spoczynkowe widzi wyłącznie zawodnik. Zakresu dla trenera Genesis jeszcze nie zna.
  function regeneracja(p,s,q){
    const k=zawodnik(p,s),t=dzis()
    wymagaj(klucze(q))
    const l=pomiary.all(k.org,k.konto,dodaj(t,-34),t)
    return {dzis:t,dni:l,trendy:Object.fromEntries(Object.keys(ZAKRESY).map(n=>[n,trendPomiaru(l,n,t)]))}
  }
  function zapiszRegeneracje(p,s,q){
    const k=zawodnik(p,s),pola=Object.keys(ZAKRESY)
    wymagaj(klucze(q,'dzien','wersja',...pola)&&data(q.dzien)&&q.dzien<=dzis()&&q.dzien>=dodaj(dzis(),-34)&&liczba(q.wersja,0,1e9))
    wymagaj(pola.every(n=>q[n]===null||liczba(q[n],...ZAKRESY[n]))&&pola.some(n=>q[n]!==null))
    return transakcja(()=>{
      const byl=pomiary.all(k.org,k.konto,q.dzien,q.dzien)[0]
      if(byl&&byl.wersja===q.wersja+1&&pola.every(n=>byl[n]===q[n]))return {wersja:byl.wersja,ponowienie:true}
      wymagaj((byl?.wersja??0)===q.wersja,409)
      zapiszP.run(k.org,k.konto,q.dzien,q.wersja+1,q.sen,q.hrv,q.tetno,Date.now())
      return {wersja:q.wersja+1,ponowienie:false}
    })
  }
  function usunRegeneracje(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'dzien','wersja')&&data(q.dzien)&&liczba(q.wersja,1,1e9))
    return transakcja(()=>{
      const byl=pomiary.all(k.org,k.konto,q.dzien,q.dzien)[0]
      wymagaj(!byl||byl.wersja===q.wersja,409)
      return {usunieto:usunP.run(k.org,k.konto,q.dzien).changes>0}
    })
  }
  return {sygnalyOsoby,rekordy,prognozyOsoby:(p,s,z)=>prognozy(podsumowanieRekordow(p,s,z).kandydaci,dzis()),polecenia:{analiza:analizaOsoby,trendy,rekordyOsoby,wykonaniaJednostki,raportOkresu,zapiszRekord,regeneracja,zapiszRegeneracje,usunRegeneracje}}
}
