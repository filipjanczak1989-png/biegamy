import {createHash} from 'node:crypto'
import {WLASNE} from './terminy.mjs'
import {dzis,data,dodaj,poniedzialek} from './plan-zawodnika.mjs'
import {grupaPlanu} from './rodzaje.mjs'
import {skaluj} from './warsztat.mjs'

// Zawodnik planuje sam, z trenerem albo bez niego: generator, kopia tygodnia i cele startowe.
// Treningi trafiają do jego własnego planu w terminy.mjs. Drugiego kalendarza tu nie ma, a planu trenera ten moduł nie zmienia.
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź dane planu.'),{kod})
}
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const ID=/^[a-f0-9]{32}$/
const liczba=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b
const KOLIZJE=['dodaj','pomin','zastap'],TYGODNI=12,STARTOW=300
const DANE=['dystans','dataStartu','dniWTygodniu','tempo','km','cel','bol']
const NAZWY={'5k':'5 km','10k':'10 km',half:'Półmaraton',marathon:'Maraton'}
const skrot=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export const nazwaOk=(t,max)=>typeof t==='string'&&t.trim()===t&&t.length>0&&t.length<=max&&!/[\u0000-\u001f\u007f]/.test(t)

export const tempoOk=(metry,czas)=>czas/metry*1000>=120&&czas/metry*1000<=1800

export function samodzielny(db,{terminy,plan,szkice,prognozy,zmianaZawodow=()=>null,dawneCele=()=>[]}){
  const T=terminy.warsztat
  db.exec(`CREATE TABLE IF NOT EXISTS plany_wlasne(
    org TEXT NOT NULL,konto TEXT NOT NULL,nr INTEGER NOT NULL,klucz TEXT NOT NULL,podpis TEXT NOT NULL,nazwa TEXT NOT NULL,
    od_wersji INTEGER NOT NULL,do_wersji INTEGER NOT NULL,od TEXT NOT NULL,do TEXT NOT NULL,czas INTEGER NOT NULL,cofnieto INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY(org,konto,nr)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS starty_zawodnika(
    org TEXT NOT NULL,konto TEXT NOT NULL,id TEXT NOT NULL,wersja INTEGER NOT NULL,zawody TEXT,nazwa TEXT NOT NULL,dzien TEXT NOT NULL,metry INTEGER NOT NULL,cel INTEGER,
    stan TEXT NOT NULL CHECK(stan IN ('plan','zapisany','ukończony','DNF','DNS','rezygnacja')),wynik INTEGER,odbiorca TEXT,zapisano INTEGER NOT NULL,
    PRIMARY KEY(org,konto,id)
  ) STRICT`)
  const zapisane=db.prepare('SELECT * FROM plany_wlasne WHERE org=? AND konto=? ORDER BY nr DESC')
  const dopisz=db.prepare('INSERT INTO plany_wlasne VALUES(?,?,?,?,?,?,?,?,?,?,?,0)')
  const oznacz=db.prepare('UPDATE plany_wlasne SET cofnieto=1 WHERE org=? AND konto=? AND nr=?')
  const starty=db.prepare('SELECT * FROM starty_zawodnika WHERE org=? AND konto=? ORDER BY dzien,id')
  const zapiszS=db.prepare('INSERT OR REPLACE INTO starty_zawodnika VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
  const usunS=db.prepare('DELETE FROM starty_zawodnika WHERE org=? AND konto=? AND id=?')
  const transakcja=fn=>{
    db.exec('BEGIN IMMEDIATE')
    try{const w=fn();db.exec('COMMIT');return w}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }

  // Czego nie rusza operacja na całym planie: dni, które minęły, i treningów, o których wiadomo, czy się odbyły.
  function dotkniete(p,s){
    const l=new Set(plan.strona(p,s).wynik.jednostki.filter(j=>j.wlasny&&(j.wykonanie||j.stan==='niewykonany')).map(j=>j.id))
    return x=>x.data<dzis()||l.has(x.id+WLASNE)
  }
  const dniTrenera=(p,s)=>new Set((terminy.czytaj(p,s)?.plan??[]).map(x=>x.data))
  // Podgląd i zapis liczą to samo. „Pomiń” omija także dni zajęte przez trenera.
  function policz(p,s,klucz,{jednostki,od,kolizje}){
    const trenera=dniTrenera(p,s),wolne=kolizje==='pomin'?jednostki.filter(j=>!trenera.has(dodaj(od,j.dzien))):jednostki
    const u=szkice.uloz(T.aktywne(klucz),wolne,od,kolizje,dotkniete(p,s))
    return {...u,pominietych:u.pominiete.length+jednostki.length-wolne.length,zTrenerem:new Set(u.wstaw.filter(x=>trenera.has(x.data)).map(x=>x.data)).size}
  }
  function wstaw(p,s,klucz,{numer,podpis,nazwa,wersja,...co}){
    wymagaj(typeof numer==='string'&&ID.test(numer)&&liczba(wersja,0,1e9))
    return transakcja(()=>{
      const l=zapisane.all(klucz[0],klucz[1]),byl=l.find(w=>w.klucz===numer)
      if(byl){wymagaj(byl.podpis===podpis,409);return {nr:byl.nr,ponowienie:true}}
      wymagaj(T.wersja(klucz)===wersja,409)
      const u=policz(p,s,klucz,co)
      wymagaj(u.wstaw.length&&!u.twarde.length,409)
      const odbiorca=terminy.odbiorcaPlanu(p,s,klucz[1])
      for(const x of u.odwolaj)terminy.dopiszWlasny(klucz,x,'odwołano',odbiorca)
      for(const x of u.wstaw)terminy.dopiszWlasny(klucz,x,'zapis',odbiorca)
      const nr=(l[0]?.nr??0)+1,dni=u.wstaw.map(x=>x.data).sort()
      dopisz.run(klucz[0],klucz[1],nr,numer,podpis,nazwa,wersja,T.wersja(klucz),dni[0],dni.at(-1),Date.now())
      return {nr,ponowienie:false,wstawiono:u.wstaw.length,odwolano:u.odwolaj.length,pominieto:u.pominietych}
    })
  }

  // Plan z generatora. Odpowiedź o bólu zmienia tylko obliczenie i nigdzie jej nie zapisujemy.
  function ulozony(q){
    wymagaj(KOLIZJE.includes(q.kolizje)&&[null,0,1,2,3].includes(q.bol))
    const g=szkice.zGeneratora({dystans:q.dystans,dataStartu:q.dataStartu,dniWTygodniu:q.dniWTygodniu,tempo:q.tempo,km:q.km,czas:q.cel,bol:q.bol?{poziom:q.bol}:null})
    return g.ok?{...g,od:g.start,podpis:skrot([g.start,q.kolizje,g.jednostki])}:g
  }
  function podgladPlanu(p,s,q){
    const klucz=terminy.mojKlucz(p,s)
    wymagaj(klucze(q,...DANE,'kolizje'))
    const g=ulozony(q)
    if(!g.ok)return {ok:false,powod:g.powod}
    const u=policz(p,s,klucz,{jednostki:g.jednostki,od:g.od,kolizje:q.kolizje})
    return {ok:true,podpis:g.podpis,wersja:T.wersja(klucz),od:g.od,do:dodaj(g.od,g.jednostki.at(-1).dzien),nowe:u.wstaw.length,zastapione:u.odwolaj.length,pominiete:u.pominietych,
      twarde:u.twarde.slice(0,10),zTrenerem:u.zTrenerem,zajete:[...new Set(T.aktywne(klucz).filter(x=>u.wstaw.some(w=>w.data===x.data)).map(x=>x.data))].slice(0,10)}
  }
  function zapiszPlan(p,s,q){
    const klucz=terminy.mojKlucz(p,s)
    wymagaj(klucze(q,...DANE,'kolizje','klucz','wersja','podpis')&&typeof q.podpis==='string')
    const g=ulozony(q)
    wymagaj(g.ok&&g.podpis===q.podpis,409)
    return wstaw(p,s,klucz,{numer:q.klucz,podpis:g.podpis,nazwa:NAZWY[q.dystans]+' · '+q.dataStartu,wersja:q.wersja,jednostki:g.jednostki,od:g.od,kolizje:q.kolizje})
  }
  // Kopia własnego tygodnia. Treningów trenera nie powielamy, a rozpisanych na odcinki nie skalujemy.
  function kopiujTydzien(p,s,q){
    const klucz=terminy.mojKlucz(p,s)
    wymagaj(klucze(q,'z','do','procent','kolizje','klucz','wersja')&&[q.z,q.do].every(d=>data(d)&&poniedzialek(d)===d)&&q.z!==q.do&&liczba(q.procent,30,200)&&KOLIZJE.includes(q.kolizje))
    const jednostki=T.aktywne(klucz).filter(x=>x.data>=q.z&&x.data<=dodaj(q.z,6)).sort((a,b)=>a.data<b.data?-1:Number(a.data>b.data)||a.id-b.id)
      .map(({id,...x})=>({...skaluj(x,q.procent),dzien:Math.round((Date.parse(x.data)-Date.parse(q.z))/86400000)}))
    const podpis=skrot([q.z,q.do,q.procent,q.kolizje])
    wymagaj(jednostki.length||zapisane.all(klucz[0],klucz[1]).some(w=>w.klucz===q.klucz&&w.podpis===podpis),409)
    return wstaw(p,s,klucz,{numer:q.klucz,podpis,nazwa:'Kopia tygodnia · '+q.do,wersja:q.wersja,jednostki,od:q.do,kolizje:q.kolizje})
  }
  function cofnijPlan(p,s,q){
    const klucz=terminy.mojKlucz(p,s)
    wymagaj(klucze(q,'nr')&&liczba(q.nr,1,1e9))
    return transakcja(()=>{
      const w=zapisane.all(klucz[0],klucz[1]).find(x=>x.nr===q.nr)
      wymagaj(w,404)
      if(w.cofnieto)return {odwolano:0,przywrocono:0,zostalo:0,ponowienie:true}
      const odbiorca=terminy.odbiorcaPlanu(p,s,klucz[1]),wynik=szkice.cofnijWersje(klucz,w,dotkniete(p,s),(x,decyzja)=>terminy.dopiszWlasny(klucz,x,decyzja,odbiorca))
      oznacz.run(klucz[0],klucz[1],q.nr)
      return {...wynik,ponowienie:false}
    })
  }
  function mojePlany(p,s,q){
    const k=p.kontekst(s)
    wymagaj(k.rola==='zawodnik'&&!k.zablokowane,403)
    wymagaj(klucze(q))
    return {sam:p.rozmowa(s,k.konto)===k.konto,plany:zapisane.all(k.org,k.konto).slice(0,20).map(({nr,nazwa,od,do:koniec,czas,cofnieto})=>({nr,nazwa,od,do:koniec,czas,cofnieto:!!cofnieto}))}
  }

  // Start docelowy. Trener widzi go od zapisu w okresie obecnej zgody na plan, tak samo jak własny trening zawodnika.
  const widoczne=(p,s,z)=>{
    const odbiorca=z.trener?terminy.odbiorcaPlanu(p,s,z.konto):null
    return starty.all(z.k.org,z.konto).filter(w=>!z.trener||odbiorca&&w.odbiorca===odbiorca)
  }
  function mojeStarty(p,s,q){
    const {cel,...reszta}=q??{}
    wymagaj(klucze(reszta))
    const z=plan.strona(p,s,cel),t=dzis(),l=widoczne(p,s,z)
    const czeka=l.filter(w=>w.dzien>=t&&['plan','zapisany'].includes(w.stan))
    return {dzis:t,starty:l.map(({org,konto,odbiorca:_,zapisano,...w})=>{const zmiana=zmianaZawodow({org,...w});return zmiana?{...w,zmiana}:w}),przygotowania:czeka.slice(0,3).map(w=>przygotowanie(z,w,t)),prognozy:prognozy(p,s,z),
      ...(z.trener?{podopieczny:p.nazwaPodopiecznego(s,z.konto)}:
        // Cel z BiegaMy.run bez dystansu czeka, aż osoba go uzupełni. Znika, gdy taki start już jest.
        {dawneCele:dawneCele(z.k.org,z.konto,t).filter(c=>!l.some(w=>w.id===c.id||c.zawody&&w.zawody===c.zawody||w.dzien===c.dzien&&w.nazwa.toLowerCase()===c.nazwa.toLowerCase()))})}
  }
  // Tydzień po tygodniu do startu: ile zaplanowano i ile jest w dzienniku. Tygodnia, który dopiero nadejdzie, nie opisujemy zerem.
  function przygotowanie(z,w,t){
    const ostatni=poniedzialek(w.dzien),tygodnie=[]
    for(let i=TYGODNI-1;i>=0;i--){
      const od=dodaj(ostatni,-7*i),koniec=dodaj(od,6),w1=d=>d>=od&&d<=koniec
      const jed=z.wynik.jednostki.filter(j=>w1(j.data)&&j.stan!=='odpoczynek'),biegi=z.wpisy.filter(x=>w1(x.dzien)&&x.grupa==='bieg')
      const m=l=>l.reduce((n,x)=>n+(x??0),0)
      tygodnie.push({od,trwa:w1(t),plan:{jednostek:jed.length,metry:m(jed.filter(j=>grupaPlanu(j.typ)==='bieg').map(j=>j.cel.metry))},
        wykonano:od>t?null:{jednostek:jed.filter(j=>j.stan==='wykonany').length,biegow:biegi.length,metry:m(biegi.map(x=>x.metry)),najdluzszy:Math.max(0,...biegi.map(x=>x.metry??0))}})
    }
    return {id:w.id,dni:Math.round((Date.parse(w.dzien)-Date.parse(t))/86400000),tygodnie}
  }
  const TRESC=['nazwa','dzien','metry','cel']
  function zawodnik(p,s){
    const k=p.kontekst(s)
    wymagaj(k.rola==='zawodnik'&&!k.zablokowane,403)
    return k
  }
  function zapiszStart(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'id','wersja',...TRESC)&&typeof q.id==='string'&&ID.test(q.id)&&liczba(q.wersja,0,1e9))
    wymagaj(nazwaOk(q.nazwa,120)&&data(q.dzien)&&liczba(q.metry,100,1000000)&&(q.cel===null||Number.isSafeInteger(q.cel)&&tempoOk(q.metry,q.cel)))
    return transakcja(()=>{
      const l=starty.all(k.org,k.konto),byl=l.find(w=>w.id===q.id)
      if(byl&&byl.wersja===q.wersja+1&&TRESC.every(n=>byl[n]===q[n]))return {wersja:byl.wersja,ponowienie:true}
      wymagaj((byl?.wersja??0)===q.wersja,409)
      wymagaj(byl||l.length<STARTOW,413)
      wymagaj(!['ukończony','DNF','DNS'].includes(byl?.stan)||q.dzien<=dzis()&&(!byl.wynik||tempoOk(q.metry,byl.wynik)))
      zapiszS.run(k.org,k.konto,q.id,q.wersja+1,byl?.zawody??null,q.nazwa,q.dzien,q.metry,q.cel,byl?.stan??'plan',byl?.wynik??null,terminy.odbiorcaPlanu(p,s,k.konto),Date.now())
      return {wersja:q.wersja+1,ponowienie:false}
    })
  }
  function usunStart(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'id','wersja')&&typeof q.id==='string'&&ID.test(q.id)&&liczba(q.wersja,1,1e9))
    return transakcja(()=>{
      const byl=starty.all(k.org,k.konto).find(w=>w.id===q.id)
      wymagaj(!byl||byl.wersja===q.wersja,409)
      return {usunieto:usunS.run(k.org,k.konto,q.id).changes>0}
    })
  }
  // Wspólny dostęp do tej samej listy dla kalendarza zawodów i rekordów. Drugiej tabeli startów nie ma.
  const lista={LIMIT:STARTOW,transakcja,zawodnik,widoczne,wiersze:(org,konto)=>starty.all(org,konto),
    zapisz:w=>zapiszS.run(w.org,w.konto,w.id,w.wersja,w.zawody,w.nazwa,w.dzien,w.metry,w.cel,w.stan,w.wynik,w.odbiorca,Date.now())}
  return {starty:lista,polecenia:{mojePlany,podgladPlanu,zapiszPlan,kopiujTydzien,cofnijPlan,mojeStarty,zapiszStart,usunStart}}
}
