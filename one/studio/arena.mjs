// Studio Arena: kilka maszyn, jeden ekran, każda osoba na własnym poziomie. Liczy się procent własnego celu, a nie prędkość.
// Każdy tor mówi, skąd ma wynik: „pomiar” przyszedł z maszyny, „symulacja” z World albo z symulatora. Tych dwóch rzeczy nikt tu nie miesza.
// Wynik zostaje w arenie. Do dziennika sportowego trafia tylko osobną decyzją osoby.
import {wymagaj,pola,tekst,liczba,zListy,kluczOk,wPolsce} from './wspolne.mjs'

export const RODZAJE_ARENY=Object.freeze({wspolna:'Wspólny cel',druzyny:'Drużyny',sztafeta:'Sztafeta',interwaly:'Interwały',zawody:'Zawody'})
const MASZYNY=['bieznia','rower','trenazer','orbitrek','wioslarz','schody','inne'],PORZUCONA=6*3600000
export function arenaStudia(db,{zegar,dziennik,obiekt,karnety,urzadzenia,komunikat}){
  db.exec(`CREATE TABLE IF NOT EXISTS studio_areny(org TEXT NOT NULL,id TEXT NOT NULL,lokalizacja TEXT NOT NULL,nazwa TEXT NOT NULL,rodzaj TEXT NOT NULL,minuty INTEGER NOT NULL,druzyn INTEGER NOT NULL,etapy TEXT,prowadzi TEXT,stan TEXT NOT NULL,czas INTEGER NOT NULL,start INTEGER,pauza_od INTEGER,przesuniecie INTEGER NOT NULL,koniec INTEGER,podsumowanie TEXT,PRIMARY KEY(org,id)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_areny_osoby(org TEXT NOT NULL,arena TEXT NOT NULL,tor INTEGER NOT NULL,stanowisko TEXT NOT NULL,konto TEXT NOT NULL,pseudonim TEXT,druzyna INTEGER NOT NULL,cel INTEGER NOT NULL,metry INTEGER NOT NULL,licznik INTEGER,zrodlo TEXT,PRIMARY KEY(org,arena,konto)) STRICT`)
  const jedna=(org,id)=>{const a=db.prepare('SELECT * FROM studio_areny WHERE org=? AND id=?').get(org,String(id));wymagaj(a,404);return a}
  const osoby=a=>db.prepare('SELECT * FROM studio_areny_osoby WHERE org=? AND arena=? ORDER BY tor').all(a.org,a.id)
  const czas=(a,t=zegar())=>!a.start?0:Math.max(0,(a.stan==='pauza'?a.pauza_od:a.stan==='koniec'?a.koniec:t)-a.start-a.przesuniecie)
  function czynne(org){
    const t=zegar()
    return db.prepare("SELECT * FROM studio_areny WHERE org=? AND stan<>'koniec' ORDER BY czas DESC").all(org).filter(a=>{
      if(a.stan==='trwa'&&czas(a,t)>=a.minuty*60000||t-a.czas>PORZUCONA){zakoncz(a);return false}
      return true
    })
  }
  const procent=u=>Math.min(100,Math.floor(100*u.metry/u.cel))
  // Sztafeta: w drużynie liczy się jedna osoba naraz, a zmiana następuje, gdy skończy swój odcinek.
  const naZmianie=(a,l,u)=>a.rodzaj!=='sztafeta'||l.filter(x=>x.druzyna===u.druzyna).find(x=>x.metry<x.cel)?.konto===u.konto
  function etap(a){
    if(!a.etapy)return null
    const e=JSON.parse(a.etapy),s=czas(a)/1000,cykl=e.praca+e.przerwa,nr=Math.floor(s/cykl)
    if(nr>=e.serie)return null
    const w=s-nr*cykl,praca=w<e.praca
    return {nr:nr+1,z:e.serie,co:praca?'praca':'przerwa',zostalo:Math.ceil(praca?e.praca-w:cykl-w)}
  }
  function druzyny(a,l){
    return a.druzyn<2?[]:Array.from({length:a.druzyn},(_,i)=>{const m=l.filter(u=>u.druzyna===i+1);return {nr:i+1,osob:m.length,metry:m.reduce((n,u)=>n+u.metry,0),procent:m.length?Math.round(m.reduce((n,u)=>n+procent(u),0)/m.length):0}})
  }
  // Strefa mówi o wysiłku wobec własnego celu. Tętna ten ekran nie zna.
  function strefa(a,u){
    const m=czas(a)/60000
    if(a.stan!=='trwa'||m<.5)return null
    const w=u.metry/u.cel/(m/a.minuty)
    return w<.8?'spokojnie':w<=1.15?'w planie':'mocno'
  }
  // nazwiska: tylko dla prowadzącego. Na wspólnym ekranie jest pseudonim, który osoba podała sama, albo numer toru.
  function widok(a,{nazwiska=null}={}){
    const l=osoby(a),st=new Map(obiekt.stanowiska(a.org).map(s=>[s.id,s]))
    return {id:a.id,nazwa:a.nazwa,rodzaj:a.rodzaj,opis:RODZAJE_ARENY[a.rodzaj],lokalizacja:a.lokalizacja,stan:a.stan,minelo:Math.round(czas(a)/1000),razem:a.minuty*60,etap:etap(a),osob:l.length,metry:l.reduce((n,u)=>n+u.metry,0),wspolnie:l.length?Math.round(l.reduce((n,u)=>n+procent(u),0)/l.length):0,druzyny:druzyny(a,l),
      zrodla:{pomiar:l.filter(u=>u.zrodlo==='pomiar').length,symulacja:l.filter(u=>u.zrodlo==='symulacja').length,brak:l.filter(u=>!u.zrodlo).length},
      tory:l.map(u=>({tor:u.tor,stanowisko:st.get(u.stanowisko)?.nazwa??'',rodzaj:st.get(u.stanowisko)?.rodzaj??'inne',kto:u.pseudonim??'Tor '+u.tor,druzyna:u.druzyna,procent:procent(u),metry:u.metry,cel:u.cel,zrodlo:u.zrodlo,strefa:strefa(a,u),zmiana:naZmianie(a,l,u),...(nazwiska?{konto:u.konto,nazwa:nazwiska.get(u.konto)??'Dawny klient'}:{})}))}
  }
  function podsumuj(a){
    const l=osoby(a),w=widok(a),min=Math.round(czas(a)/60000)
    return {osob:l.length,metry:w.metry,minuty:min,wspolnie:w.wspolnie,ukonczylo:l.filter(u=>procent(u)>=100).length,druzyny:w.druzyny,zrodla:w.zrodla,
      tekst:!l.length?'Nikt nie zajął toru.':'Torów: '+l.length+', czas: '+min+' min. Grupa zrobiła średnio '+w.wspolnie+'% własnych celów, razem '+w.metry+' m.'+(w.zrodla.symulacja?' Tory z wynikiem symulowanym: '+w.zrodla.symulacja+'.':'')}
  }
  function zakoncz(a){
    const k={...a,stan:'koniec',koniec:a.stan==='pauza'?a.pauza_od:Math.min(zegar(),a.start?a.start+a.przesuniecie+a.minuty*60000:zegar())},p=podsumuj(k)
    if(db.prepare("UPDATE studio_areny SET stan='koniec',koniec=?,pauza_od=NULL,podsumowanie=? WHERE org=? AND id=? AND stan<>'koniec'").run(k.koniec,JSON.stringify(p),a.org,a.id).changes&&a.start)
      for(const u of osoby(a))komunikat(a.org,u.konto,'podsumowanie',a.nazwa+': '+procent(u)+'% Twojego celu, '+u.metry+' m ('+(u.zrodlo==='pomiar'?'pomiar maszyny':u.zrodlo==='symulacja'?'symulacja':'bez wyniku')+'). '+p.tekst,a.id)
    return p
  }
  const prowadzi=(k,a)=>k.kim!=='T'||a.prowadzi===k.konto
  function zajmij(k,a,{konto,stanowisko,cel,druzyna,pseudonim=null}){
    wymagaj(['otwarta','trwa','pauza'].includes(a.stan),409,'Ta arena już się skończyła.')
    const st=obiekt.znajdz(obiekt.stanowiska(k.org),stanowisko),l=osoby(a),d=wPolsce(zegar()).dzien,dr=a.druzyn<2?0:liczba(druzyna??1+l.length%a.druzyn,1,a.druzyn)
    wymagaj(st.lokalizacja===a.lokalizacja&&!st.wycofane&&MASZYNY.includes(st.rodzaj)&&!obiekt.wylaczone(k.org).has(st.id),409,'Na tym stanowisku nie da się teraz startować.')
    wymagaj(karnety.wejsciaDnia({...k,miejsca:[a.lokalizacja]},d,d).some(w=>w.konto===konto),409,'Najpierw potwierdź wejście w recepcji.')
    // W sztafecie jedno stanowisko może służyć kolejnym osobom z drużyny.
    wymagaj(!l.some(u=>u.stanowisko===st.id&&u.konto!==konto&&(a.rodzaj!=='sztafeta'||u.druzyna!==dr)),409,'Ten tor jest zajęty.')
    wymagaj(!urzadzenia.czynne(k.org).some(w=>w.stanowisko===st.id&&w.konto!==konto),409,'Na tym stanowisku trwa inny trening.')
    if(pseudonim!==null){tekst(pseudonim,20,2);wymagaj(/^[\p{L}\p{N} .-]+$/u.test(pseudonim)&&!l.some(u=>u.konto!==konto&&u.pseudonim?.toLocaleLowerCase('pl')===pseudonim.toLocaleLowerCase('pl')),409,'Ten pseudonim jest zajęty.')}
    const ja=l.find(u=>u.konto===konto)
    liczba(cel,100,60000)
    // Zmiana maszyny w trakcie zachowuje metry. Licznik nowej maszyny liczy się od nowa.
    if(ja)db.prepare('UPDATE studio_areny_osoby SET stanowisko=?,cel=?,druzyna=?,pseudonim=?,licznik=NULL WHERE org=? AND arena=? AND konto=?').run(st.id,cel,dr,pseudonim??ja.pseudonim,k.org,a.id,konto)
    else db.prepare('INSERT INTO studio_areny_osoby VALUES(?,?,?,?,?,?,?,?,0,NULL,NULL)').run(k.org,a.id,l.reduce((n,u)=>Math.max(n,u.tor),0)+1,st.id,konto,pseudonim,dr,cel)
    return {tor:ja?.tor??l.reduce((n,u)=>Math.max(n,u.tor),0)+1}
  }
  const polecenia={
    areny:['WMRTZ','arena',(k,q)=>{
      pola(q)
      const nazwy='WMT'.includes(k.kim)?new Map(k.port.klienci().map(x=>[x.id,x.nazwa])):null
      return czynne(k.org).filter(a=>k.miejsca.includes(a.lokalizacja)).map(a=>{
        const steruje='WMT'.includes(k.kim)&&prowadzi(k,a),ja=osoby(a).find(u=>u.konto===k.konto)
        return {...widok(a,{nazwiska:steruje?nazwy:null}),steruje,...(k.kim==='Z'?{moj:ja?{tor:ja.tor,procent:procent(ja),metry:ja.metry,cel:ja.cel}:null}:{})}
      })
    }],
    otworzArene:['WMT','arena',(k,q)=>{
      pola(q,'klucz nazwa rodzaj minuty lokalizacja','druzyn serie praca przerwa')
      const id=kluczOk(q.klucz),l=obiekt.moja(k,q.lokalizacja),rodzaj=zListy(q.rodzaj,Object.keys(RODZAJE_ARENY)),zesp=['druzyny','sztafeta'].includes(rodzaj)
      if(db.prepare('SELECT 1 FROM studio_areny WHERE org=? AND id=?').get(k.org,id))return {id}
      wymagaj(!czynne(k.org).some(a=>a.lokalizacja===l.id),409,'W tej lokalizacji trwa już arena.')
      const etapy=rodzaj==='interwaly'?{serie:liczba(q.serie??6,1,40),praca:liczba(q.praca??120,10,1800),przerwa:liczba(q.przerwa??60,0,900)}:null,minuty=etapy?Math.ceil(etapy.serie*(etapy.praca+etapy.przerwa)/60):liczba(q.minuty,1,180)
      wymagaj(minuty<=180)
      db.prepare("INSERT INTO studio_areny VALUES(?,?,?,?,?,?,?,?,?,'otwarta',?,NULL,NULL,0,NULL,NULL)").run(k.org,id,l.id,tekst(q.nazwa,60,2),rodzaj,minuty,zesp?liczba(q.druzyn??2,2,6):1,etapy&&JSON.stringify(etapy),k.konto,zegar())
      dziennik(k,'arena.otwarta',l.id)
      return {id}
    }],
    przydzielDoAreny:['WMT','arena',(k,q)=>{
      pola(q,'id konto stanowisko cel','druzyna')
      const a=jedna(k.org,q.id)
      wymagaj(prowadzi(k,a)&&k.miejsca.includes(a.lokalizacja),403)
      karnety.klientOk(k,q.konto)
      return zajmij(k,a,q)
    }],
    dolaczDoAreny:['Z','arena',(k,q)=>{pola(q,'id stanowisko cel pseudonim','druzyna');return zajmij(k,jedna(k.org,q.id),{...q,konto:k.konto})}],
    wyjdzZAreny:['WMTZ','arena',(k,q)=>{
      pola(q,'id','konto')
      const a=jedna(k.org,q.id),konto=k.kim==='Z'?k.konto:q.konto
      wymagaj(k.kim==='Z'?q.konto===undefined:prowadzi(k,a),403)
      wymagaj(a.stan!=='koniec',409)
      wymagaj(db.prepare('DELETE FROM studio_areny_osoby WHERE org=? AND arena=? AND konto=?').run(k.org,a.id,String(konto)).changes,404)
      return true
    }],
    sterujArena:['WMT','arena',(k,q)=>{
      pola(q,'id akcja')
      const a=jedna(k.org,q.id),t=zegar()
      wymagaj(prowadzi(k,a)&&k.miejsca.includes(a.lokalizacja),403)
      zListy(q.akcja,['start','pauza','wznow','koniec'])
      wymagaj(a.stan===({start:'otwarta',pauza:'trwa',wznow:'pauza',koniec:a.stan==='koniec'?'':a.stan})[q.akcja],409)
      if(q.akcja==='koniec')return zakoncz(a)
      if(q.akcja==='start'){
        wymagaj(osoby(a).length,409,'Nikt nie zajął jeszcze toru.')
        db.prepare("UPDATE studio_areny SET stan='trwa',start=? WHERE org=? AND id=?").run(t,k.org,a.id)
        // Rozgrzewka przed startem nie liczy się do wyniku.
        db.prepare('UPDATE studio_areny_osoby SET metry=0,licznik=NULL WHERE org=? AND arena=?').run(k.org,a.id)
      }else if(q.akcja==='pauza')db.prepare("UPDATE studio_areny SET stan='pauza',pauza_od=? WHERE org=? AND id=?").run(t,k.org,a.id)
      else db.prepare("UPDATE studio_areny SET stan='trwa',przesuniecie=przesuniecie+?,pauza_od=NULL WHERE org=? AND id=?").run(t-a.pauza_od,k.org,a.id)
      return widok(jedna(k.org,a.id))
    }],
    minioneAreny:['WMTZ','arena',(k,q)=>{
      pola(q)
      const nazwy='WM'.includes(k.kim)?new Map(k.port.klienci().map(x=>[x.id,x.nazwa])):null
      return db.prepare("SELECT * FROM studio_areny WHERE org=? AND stan='koniec' AND start IS NOT NULL ORDER BY koniec DESC LIMIT 60").all(k.org).filter(a=>k.miejsca.includes(a.lokalizacja)).map(a=>{
        const l=osoby(a),ja=l.find(u=>u.konto===k.konto)
        if(k.kim==='Z'&&!ja||k.kim==='T'&&a.prowadzi!==k.konto)return null
        return {id:a.id,nazwa:a.nazwa,opis:RODZAJE_ARENY[a.rodzaj],dzien:wPolsce(a.start).dzien,...JSON.parse(a.podsumowanie),...(k.kim==='Z'?{moj:{tor:ja.tor,metry:ja.metry,cel:ja.cel,procent:procent(ja),zrodlo:ja.zrodlo}}:{osoby:widok(a,{nazwiska:nazwy??new Map(k.port.klienci().map(x=>[x.id,x.nazwa]))}).tory})}
      }).filter(Boolean).slice(0,30)
    }],
    // Sezon areny: ostatnie 90 dni. Punktem jest procent własnego celu, więc początkujący i zaawansowany mają te same szanse.
    sezonAreny:['WMTZ','arena',(k,q)=>{
      pola(q)
      const m=new Map(),od=zegar()-90*86400000
      for(const u of db.prepare("SELECT o.* FROM studio_areny_osoby o JOIN studio_areny a ON a.org=o.org AND a.id=o.arena WHERE o.org=? AND a.stan='koniec' AND a.start>? AND o.zrodlo='pomiar'").all(k.org,od)){const w=m.get(u.konto)??{startow:0,punkty:0,pseudonim:null};w.startow++;w.punkty+=procent(u);w.pseudonim=u.pseudonim??w.pseudonim;m.set(u.konto,w)}
      return [...m].map(([konto,w])=>({kto:w.pseudonim??'Bez pseudonimu',startow:w.startow,punkty:w.punkty,ja:konto===k.konto})).sort((a,b)=>b.punkty-a.punkty).slice(0,50)
    }]
  }
  // Maszyna podaje licznik od włączenia. Liczymy przyrost, więc restart maszyny, przerwa w sieci i powtórka nie zmieniają wyniku.
  function pomiar(org,stanowisko,licznik,zrodlo){
    const a=czynne(org).find(a=>osoby(a).some(u=>u.stanowisko===stanowisko))
    if(!a)return
    const l=osoby(a),u=l.find(u=>u.stanowisko===stanowisko&&naZmianie(a,l,u))??l.find(u=>u.stanowisko===stanowisko),m=Math.round(licznik)
    const e=etap(a),liczy=a.stan==='trwa'&&naZmianie(a,l,u)&&(!e||e.co==='praca'),d=u.licznik===null?0:m>=u.licznik?m-u.licznik:m
    const dodaj=liczy&&d<=1000?d:0
    // Jeden tor ma jedno źródło. Zmiana w trakcie zostawia słabsze: gdy choć część była symulacją, cały wynik nią zostaje.
    db.prepare('UPDATE studio_areny_osoby SET licznik=?,metry=min(100000,metry+?),zrodlo=? WHERE org=? AND arena=? AND konto=?').run(m,dodaj,u.zrodlo==='symulacja'?'symulacja':zrodlo,org,a.id,u.konto)
    // Zmiana w sztafecie zaczyna licznik następnej osoby od zera.
    if(a.rodzaj==='sztafeta')db.prepare('UPDATE studio_areny_osoby SET licznik=? WHERE org=? AND arena=? AND stanowisko=? AND konto<>?').run(m,org,a.id,stanowisko,u.konto)
  }
  // World podaje numer toru i dystans od początku. To zawsze symulacja.
  function postep(org,lok,tor,metry){
    const a=czynne(org).find(a=>a.lokalizacja===lok),u=a&&osoby(a).find(u=>u.tor===tor)
    if(!u)return false
    if(a.stan==='trwa'&&u.zrodlo!=='pomiar')db.prepare("UPDATE studio_areny_osoby SET metry=max(metry,?),zrodlo='symulacja' WHERE org=? AND arena=? AND konto=?").run(Math.min(100000,Math.round(metry)),org,a.id,u.konto)
    return true
  }
  return {polecenia,czynne,pomiar,postep,naEkran:(org,lok)=>{const a=czynne(org).find(a=>a.lokalizacja===lok);return a?widok(a):null}}
}
