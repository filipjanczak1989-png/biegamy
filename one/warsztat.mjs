import {createHash} from 'node:crypto'
import generator from '../js/generator-planu.js'
import {kolizjaDnia,RODZAJE_BIEGU,zBudowy} from './terminy.mjs'
import {dzis,data,dodaj} from './plan-zawodnika.mjs'
import {POZABIEGOWE} from './rodzaje.mjs'

// Warsztat trenera: własne szkice i szablony, od jednego treningu po sezon. Szkic nie zna żadnego zawodnika i nikt poza trenerem go nie widzi.
// Do planu trafia dopiero po zatwierdzeniu, jako zwykłe wersje w kalendarzu (terminy.mjs). Drugiego planu tu nie ma.
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź szkic planu.'),{kod})
}
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const ID=/^[a-f0-9]{32}$/
const DNI=371,JEDNOSTEK=400,OSOB=30
const nazwaOk=n=>typeof n==='string'&&n.trim()===n&&n.length>0&&n.length<=80&&!/[\u0000-\u001f\u007f]/.test(n)
const liczba=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b
const PLAN_Z_GENERATORA={'Bieg spokojny':'Spokojny bieg','Wybieganie':'Długi bieg','Tempo':'Bieg ciągły','Interwały':'Interwały','Podbiegi':'Podbiegi','Rytmy':'Rytmy','Progresja':'Progresja','Fartlek':'Fartlek'}
export const tresc=({typ,metry,minuty,opis,odcinki,budowa,pora,odmiana})=>({typ,metry:metry??null,...(minuty===undefined?{}:{minuty}),...(opis?{opis}:{}),...(odcinki?{odcinki}:{}),...(budowa?{budowa}:{}),...(pora?{pora}:{}),...(odmiana?{odmiana}:{})})

// Inna objętość tej samej jednostki. Rozpis na odcinki zostaje bez zmian, bo przestałby się zgadzać.
export const skaluj=(j,procent)=>{
  const skala=(n,krok)=>Math.max(krok,Math.round(n*procent/100/krok)*krok)
  return {...j,...(j.odcinki||procent===100?{}:{metry:j.metry?skala(j.metry,100):j.metry,...(j.minuty?{minuty:skala(j.minuty,1)}:{})})}
}

export function warsztat(db,{terminy,plan}){
  const T=terminy.warsztat
  db.exec(`CREATE TABLE IF NOT EXISTS warsztat_trenera(
    org TEXT NOT NULL,trener TEXT NOT NULL,id TEXT NOT NULL,wersja INTEGER NOT NULL,nazwa TEXT NOT NULL,zrodlo TEXT NOT NULL,
    start TEXT,jednostki TEXT NOT NULL,uwagi TEXT NOT NULL,aktywny INTEGER NOT NULL,zapisano INTEGER NOT NULL,
    PRIMARY KEY(org,trener,id)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS wdrozenia_planu(
    org TEXT NOT NULL,konto TEXT NOT NULL,trener TEXT NOT NULL,nr INTEGER NOT NULL,klucz TEXT NOT NULL,podpis TEXT NOT NULL,nazwa TEXT NOT NULL,
    od_wersji INTEGER NOT NULL,do_wersji INTEGER NOT NULL,od TEXT NOT NULL,czas INTEGER NOT NULL,cofnieto INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY(org,trener,nr,konto)
  ) STRICT`)
  const jeden=db.prepare('SELECT * FROM warsztat_trenera WHERE org=? AND trener=? AND id=?')
  const wszystkie=db.prepare('SELECT * FROM warsztat_trenera WHERE org=? AND trener=? ORDER BY zapisano DESC,id')
  const zapisz=db.prepare('INSERT OR REPLACE INTO warsztat_trenera VALUES(?,?,?,?,?,?,?,?,?,?,?)')
  const wdrozone=db.prepare('SELECT * FROM wdrozenia_planu WHERE org=? AND trener=? ORDER BY nr DESC,konto')
  const poKluczu=db.prepare('SELECT nr,podpis FROM wdrozenia_planu WHERE org=? AND trener=? AND klucz=? LIMIT 1')
  const dopiszWdrozenie=db.prepare('INSERT INTO wdrozenia_planu VALUES(?,?,?,?,?,?,?,?,?,?,?,0)')
  const oznaczCofniete=db.prepare('UPDATE wdrozenia_planu SET cofnieto=1 WHERE org=? AND trener=? AND nr=? AND konto=?')
  const transakcja=fn=>{
    db.exec('BEGIN IMMEDIATE')
    try{const w=fn();db.exec('COMMIT');return w}catch(e){db.exec('ROLLBACK');throw e}
  }
  function trener(p,s){
    const k=p.kontekst(s)
    wymagaj(k.rola==='trener'&&!k.zablokowane,403)
    return k
  }
  // Każda osoba na liście musi być podopiecznym z ważną zgodą na plan. Jedna obca zatrzymuje całość.
  function kluczOsoby(p,s,k,konto){
    wymagaj(typeof konto==='string'&&p.rozmowa(s,konto)===k.konto&&p.zakresyRaportu(s,konto).plan===true,403)
    return [k.org,konto,k.konto]
  }
  const otworz=w=>w&&{...w,jednostki:JSON.parse(w.jednostki),uwagi:JSON.parse(w.uwagi),aktywny:!!w.aktywny}
  function znajdz(k,id){
    wymagaj(typeof id==='string'&&ID.test(id))
    const w=otworz(jeden.get(k.org,k.konto,id))
    wymagaj(w,404)
    return w
  }
  const uporzadkuj=l=>[...l].sort((a,b)=>a.dzien-b.dzien||a.nr-b.nr)
  function zachowaj(k,w){
    wymagaj(w.jednostki.length<=JEDNOSTEK,413)
    const naDni=w.jednostki.map(j=>({...j,id:j.nr,data:j.dzien}))
    for(const j of w.jednostki){
      wymagaj(liczba(j.dzien,0,DNI-1)&&liczba(j.nr,1,1e6))
      T.sprawdz(tresc(j))
    }
    wymagaj(!naDni.some(j=>kolizjaDnia(naDni,j)),409)
    zapisz.run(k.org,k.konto,w.id,w.wersja,w.nazwa,w.zrodlo,w.start??null,JSON.stringify(uporzadkuj(w.jednostki)),JSON.stringify(w.uwagi??[]),w.aktywny===false?0:1,Date.now())
    return pelny(otworz(jeden.get(k.org,k.konto,w.id)))
  }
  const opis=w=>({id:w.id,wersja:w.wersja,nazwa:w.nazwa,zrodlo:w.zrodlo,start:w.start,jednostek:w.jednostki.length,
    dni:w.jednostki.length?w.jednostki.at(-1).dzien+1:0,metry:w.jednostki.reduce((n,j)=>n+(j.metry??0),0)})
  const pelny=w=>({...opis(w),uwagi:w.uwagi,jednostki:w.jednostki})
  const nowyNr=l=>l.reduce((n,j)=>Math.max(n,j.nr),0)+1

  function lista(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q)||klucze(q,'id'))
    if(q?.id!==undefined){const w=znajdz(k,q.id);wymagaj(w.aktywny,404);return pelny(w)}
    const l=wszystkie.all(k.org,k.konto).map(otworz)
    return {typy:RODZAJE_BIEGU,szkice:l.filter(w=>w.aktywny).map(opis),usuniete:l.filter(w=>!w.aktywny).slice(0,20).map(opis)}
  }
  // Nowy szkic. Identyfikator nadaje ekran, więc drugie kliknięcie nie tworzy kopii.
  function utworz(k,id,budowa){
    wymagaj(typeof id==='string'&&ID.test(id))
    const jest=otworz(jeden.get(k.org,k.konto,id)),nowy=budowa()
    if(jest){
      const ten=({nazwa,zrodlo,jednostki})=>JSON.stringify([nazwa,zrodlo,uporzadkuj(jednostki).map(({nr,dzien,...j})=>[dzien,tresc(j)])])
      wymagaj(jest.wersja===1&&jest.aktywny&&ten(jest)===ten(nowy),409)
      return pelny(jest)
    }
    wymagaj(wszystkie.all(k.org,k.konto).filter(w=>w.aktywny).length<200,413)
    return zachowaj(k,{uwagi:[],...nowy,id,wersja:1})
  }
  // Zmiana istniejącego szkicu: wersja z ekranu musi być bieżąca.
  function zmien(p,s,q,fn){
    const k=trener(p,s)
    return transakcja(()=>{
      const w=znajdz(k,q.id)
      wymagaj(liczba(q.wersja,1,1e9)&&w.wersja===q.wersja,409)
      return zachowaj(k,{...w,...fn(w,k),wersja:w.wersja+1})
    })
  }
  function nowySzkic(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q,'id','nazwa')&&nazwaOk(q.nazwa))
    return transakcja(()=>utworz(k,q.id,()=>({nazwa:q.nazwa,zrodlo:'własny',jednostki:[]})))
  }
  function nazwijSzkic(p,s,q){
    wymagaj(klucze(q,'id','wersja','nazwa')&&nazwaOk(q.nazwa))
    return zmien(p,s,q,w=>{wymagaj(w.aktywny,404);return {nazwa:q.nazwa}})
  }
  function usunSzkic(p,s,q){
    wymagaj(klucze(q,'id','wersja','aktywny')&&typeof q.aktywny==='boolean')
    return opis(zmien(p,s,q,w=>{wymagaj(w.aktywny!==q.aktywny,409);return {aktywny:q.aktywny}}))
  }
  // Jedna jednostka naraz: nr:null dodaje, jednostka:null usuwa.
  function jednostkaSzkicu(p,s,q){
    wymagaj(klucze(q,'id','wersja','nr','jednostka')&&(q.nr===null||liczba(q.nr,1,1e6))&&(q.nr!==null||q.jednostka))
    if(q.jednostka){
      wymagaj(Object.keys(q.jednostka).every(n=>['dzien','typ','metry','minuty','opis','odcinki','budowa','pora','odmiana'].includes(n)))
      q={...q,jednostka:zBudowy(q.jednostka)}
    }
    return zmien(p,s,q,w=>{
      wymagaj(w.aktywny&&(q.nr===null||w.jednostki.some(j=>j.nr===q.nr)),404)
      const reszta=w.jednostki.filter(j=>j.nr!==q.nr)
      return {jednostki:q.jednostka?[...reszta,{nr:q.nr??nowyNr(w.jednostki),dzien:q.jednostka.dzien,...tresc(q.jednostka)}]:reszta}
    })
  }
  // Całe tygodnie: kopia z inną objętością albo wyczyszczenie. Treningów z odcinkami nie skalujemy, bo rozpis przestałby się zgadzać.
  function tydzienSzkicu(p,s,q){
    wymagaj(klucze(q,'id','wersja','z','do','procent')&&liczba(q.z,0,52)&&(q.do===null||liczba(q.do,0,52)&&q.do!==q.z)&&liczba(q.procent,30,200))
    return zmien(p,s,q,w=>{
      wymagaj(w.aktywny,404)
      const w1=(j,t)=>Math.floor(j.dzien/7)===t,zrodlo=w.jednostki.filter(j=>w1(j,q.z))
      wymagaj(zrodlo.length,409)
      if(q.do===null)return {jednostki:w.jednostki.filter(j=>!w1(j,q.z))}
      wymagaj(!w.jednostki.some(j=>w1(j,q.do)),409)
      let nr=nowyNr(w.jednostki)
      return {jednostki:[...w.jednostki,...zrodlo.map(j=>({...skaluj(j,q.procent),nr:nr++,dzien:j.dzien+7*(q.do-q.z)}))]}
    })
  }
  function wstawSzablon(p,s,q){
    wymagaj(klucze(q,'id','wersja','szablon','dzien')&&liczba(q.dzien,0,DNI-1)&&q.szablon!==q.id)
    return zmien(p,s,q,(w,k)=>{
      const z=znajdz(k,q.szablon)
      wymagaj(w.aktywny&&z.aktywny&&z.jednostki.length,404)
      let nr=nowyNr(w.jednostki)
      const pierwszy=z.jednostki[0].dzien
      return {jednostki:[...w.jednostki,...z.jednostki.map(j=>({...j,nr:nr++,dzien:j.dzien-pierwszy+q.dzien}))]}
    })
  }
  // Plan z generatora jako zwykłe jednostki. Korzysta z niego warsztat trenera i własny plan zawodnika (samodzielny.mjs).
  function zGeneratora(q){
    wymagaj(['5k','10k','half','marathon'].includes(q.dystans)&&[3,4,5,6].includes(q.dniWTygodniu)&&data(q.dataStartu)&&liczba(q.tempo,120,1200))
    wymagaj(Number.isFinite(q.km)&&q.km>0&&q.km<=500&&(q.czas===null||liczba(q.czas,1,86400)))
    const w=generator.uloz({today:dzis(),dystans:q.dystans,dataStartu:q.dataStartu,dniWTygodniu:q.dniWTygodniu,poziom:{p10sec:q.tempo,objetoscTygodniowa:q.km},bol:q.bol??null,celCzasowy:q.czas})
    if(!w.ok)return {ok:false,powod:w.sciana.komunikat}
    const start=w.plan.start_date,poza=new Set(),jednostki=[]
    for(const t of w.treningi){
      if(t.workout_type==='Odpoczynek'||!t.target_distance_km)continue
      const typ=PLAN_Z_GENERATORA[t.workout_type]
      if(!typ)poza.add(t.workout_type)
      const opisT=[t.target_pace&&'Tempo '+t.target_pace,t.description??t.title].filter(Boolean).join('. ').replace(/[\u0000-\u001f\u007f]+/g,' ').trim().slice(0,600).trim()
      jednostki.push({nr:jednostki.length+1,dzien:Math.round((Date.parse(t.date)-Date.parse(start))/86400000),typ:typ??'Spokojny bieg',metry:Math.round(t.target_distance_km*1000),opis:opisT})
    }
    return {ok:true,start,jednostki,poza:[...poza],opis:w.plan.ai_summary,zalozenia:w.meta.zalozenia}
  }
  // Generator układa szkic. Pytania o ból tu nie ma: to dana o zdrowiu zawodnika, a trener podaje wyłącznie parametry planu.
  function generujSzkic(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q,'id','nazwa','dystans','dataStartu','dniWTygodniu','tempo','km','czas')&&nazwaOk(q.nazwa))
    const g=zGeneratora({dystans:q.dystans,dataStartu:q.dataStartu,dniWTygodniu:q.dniWTygodniu,tempo:q.tempo,km:q.km,czas:q.czas})
    if(!g.ok)return g
    const {start,jednostki,poza}=g
    const uwagi=[g.opis,'Propozycja generatora. Sprawdź każdy tydzień przed zatwierdzeniem. Generator nie zna historii, zdrowia ani kalendarza zawodnika.',
      ...g.zalozenia,...(poza.length?['Rodzaje zapisane jako spokojny bieg: '+poza.join(', ')+'.']:[])].filter(Boolean)
    return {ok:true,szkic:transakcja(()=>utworz(k,q.id,()=>({nazwa:q.nazwa,zrodlo:'generator',start,jednostki,uwagi})))}
  }
  // Plan zawodnika jako szkic. Przechodzi sam plan trenera: bez wykonania, odczuć, własnych treningów i nazwiska zawodnika.
  function szkicZPlanu(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q,'cel','id','nazwa','od','do')&&nazwaOk(q.nazwa)&&data(q.od)&&data(q.do)&&q.od<=q.do&&dodaj(q.od,DNI-1)>=q.do)
    const klucz=kluczOsoby(p,s,k,q.cel)
    return transakcja(()=>utworz(k,q.id,()=>{
      const l=T.aktywne(klucz).filter(w=>w.data>=q.od&&w.data<=q.do)
      wymagaj(l.length,404)
      return {nazwa:q.nazwa,zrodlo:'zawodnik',jednostki:l.map((w,i)=>({nr:i+1,dzien:Math.round((Date.parse(w.data)-Date.parse(q.od))/86400000),...tresc(w)}))}
    }))
  }

  // Co się stanie z planem jednej osoby. Podgląd i zapis liczą to samo.
  // Powtórzenie to ta sama jednostka co do słowa. Ten sam dystans rano i wieczorem, na bieżni i w terenie albo z innym opisem to dwa treningi.
  const podpisJ=w=>JSON.stringify([w.data,w.typ,w.metry??null,w.minuty??null,w.odcinki??null,w.budowa??null,w.pora??null,w.odmiana??null,(w.opis??'').trim()])
  // Czego zawodnik już dotknął, tego operacja na całym planie nie rusza: trening zrobiony albo oznaczony jako niewykonany.
  // Trener bez zgody na treningi nie dowiaduje się, co zrobiono, więc przy nim nietykalny jest cały dzisiejszy dzień.
  function dotkniete(p,s,cel){
    if(p.zakresyRaportu(s,cel).treningi!==true)return x=>x.data<=dzis()
    const l=new Set(plan.strona(p,s,cel).wynik.jednostki.filter(j=>!j.wlasny&&(j.wykonanie||j.stan==='niewykonany')).map(j=>j.id))
    return x=>x.data<dzis()||l.has(x.id)
  }
  function uloz(obecne,jednostki,od,tryb,dotkniety){
    const teraz=dzis(),wynik={wstaw:[],odwolaj:[],pominiete:[],twarde:[]}
    let zostaja=[...obecne]
    for(const j of jednostki){
      const w={...tresc(j),data:dodaj(od,j.dzien)},zajete=obecne.filter(x=>x.data===w.data)
      if(w.data<teraz){wynik.pominiete.push({data:w.data,typ:w.typ,powod:'dzień minął'});continue}
      if(zajete.length&&(tryb==='pomin'||tryb==='zastap'&&(w.data===teraz||zajete.some(dotkniety)))){wynik.pominiete.push({data:w.data,typ:w.typ,powod:'zajęty dzień'});continue}
      if(tryb==='zastap')for(const x of zajete)if(zostaja.includes(x)){
        wynik.odwolaj.push(x)
        zostaja=zostaja.filter(y=>y!==x)
      }
      if(kolizjaDnia(zostaja,w)||zostaja.some(x=>podpisJ(x)===podpisJ(w)))wynik.twarde.push({data:w.data,typ:w.typ})
      wynik.wstaw.push(w)
    }
    return wynik
  }
  function przygotuj(p,s,q,pola){
    const k=trener(p,s)
    wymagaj(klucze(q,...pola)&&data(q.od)&&['dodaj','pomin','zastap'].includes(q.kolizje))
    wymagaj(Array.isArray(q.osoby)&&q.osoby.length>0&&q.osoby.length<=OSOB)
    const w=znajdz(k,q.id)
    wymagaj(w.aktywny,404)
    return {k,w}
  }
  function podgladWdrozenia(p,s,q){
    const {k,w}=przygotuj(p,s,q,['id','od','osoby','kolizje'])
    wymagaj(w.jednostki.length,409)
    wymagaj(new Set(q.osoby).size===q.osoby.length)
    return {wersja:w.wersja,od:q.od,do:dodaj(q.od,w.jednostki.at(-1).dzien),osoby:q.osoby.map(cel=>{
      const klucz=kluczOsoby(p,s,k,cel),u=uloz(T.aktywne(klucz),w.jednostki,q.od,q.kolizje,dotkniete(p,s,cel)),dni=new Set(u.wstaw.map(x=>x.data))
      const wlasne=terminy.wlasne(p,s,cel).plan.filter(x=>dni.has(x.data)).length
      return {cel,nazwa:p.nazwaPodopiecznego(s,cel),wersja:T.wersja(klucz),wstaw:u.wstaw.length,odwolaj:u.odwolaj.length,pominiete:u.pominiete.length,twarde:u.twarde.slice(0,10),
        zajete:[...new Set(T.aktywne(klucz).filter(x=>dni.has(x.data)).map(x=>x.data))].slice(0,10),wlasne,
        zostaja:q.kolizje==='zastap'?[...new Set(u.pominiete.filter(x=>x.powod==='zajęty dzień').map(x=>x.data))].slice(0,10):[]}
    })}
  }
  function wdrozPlan(p,s,q){
    const {k,w}=przygotuj(p,s,q,['klucz','id','wersja','od','osoby','kolizje'])
    wymagaj(typeof q.klucz==='string'&&ID.test(q.klucz)&&q.osoby.every(o=>klucze(o,'cel','wersja')&&liczba(o.wersja,0,1e9))&&new Set(q.osoby.map(o=>o.cel)).size===q.osoby.length)
    const osoby=q.osoby.map(o=>({...o,klucz:kluczOsoby(p,s,k,o.cel)})),podpis=createHash('sha256').update(JSON.stringify([q.id,q.wersja,q.od,q.osoby,q.kolizje])).digest('hex')
    return transakcja(()=>{
      const byl=poKluczu.get(k.org,k.konto,q.klucz)
      if(byl){wymagaj(byl.podpis===podpis,409);return {nr:byl.nr,ponowienie:true}}
      wymagaj(w.wersja===q.wersja&&w.jednostki.length,409)
      const nr=(wdrozone.get(k.org,k.konto)?.nr??0)+1
      let wstawiono=0
      for(const o of osoby){
        const przed=T.wersja(o.klucz)
        wymagaj(przed===o.wersja,409)
        const u=uloz(T.aktywne(o.klucz),w.jednostki,q.od,q.kolizje,dotkniete(p,s,o.cel))
        wymagaj(!u.twarde.length,409)
        for(const x of u.odwolaj)T.dopisz(o.klucz,x,'odwołano')
        for(const x of u.wstaw)T.dopisz(o.klucz,x,'zapis')
        wstawiono+=u.wstaw.length
        dopiszWdrozenie.run(...o.klucz,nr,q.klucz,podpis,w.nazwa,przed,T.wersja(o.klucz),q.od,Date.now())
      }
      wymagaj(wstawiono,409)
      return {nr,ponowienie:false,wstawiono}
    })
  }
  function wdrozenia(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q))
    const nry=new Map()
    for(const w of wdrozone.all(k.org,k.konto)){
      let nazwa=null
      try{kluczOsoby(p,s,k,w.konto);nazwa=p.nazwaPodopiecznego(s,w.konto)}catch(e){if(e.kod!==403)throw e}
      const x=nry.get(w.nr)??{nr:w.nr,nazwa:w.nazwa,od:w.od,czas:w.czas,cofnieto:true,osoby:[],dawnych:0}
      if(nazwa){x.osoby.push(nazwa);if(!w.cofnieto)x.cofnieto=false}else x.dawnych++
      nry.set(w.nr,x)
    }
    return {wdrozenia:[...nry.values()].slice(0,20)}
  }
  function cofnijWersje(klucz,w,dotkniety,dopisz){
    const wersje=[],wynik={odwolano:0,przywrocono:0,zostalo:0}
    for(let nr=w.od_wersji+1;nr<=w.do_wersji;nr++)wersje.push(T.zapisana(klucz,nr))
    for(const [decyzja,odwrotna] of [['zapis','odwołano'],['odwołano','przywrócono']])for(const v of wersje.filter(v=>v.decyzja===decyzja)){
      const x=T.data(klucz,v.id)
      if(!v.aktualna||dotkniety(x)||odwrotna==='przywrócono'&&kolizjaDnia(T.aktywne(klucz),x)){wynik.zostalo++;continue}
      dopisz(x,odwrotna)
      wynik[odwrotna==='odwołano'?'odwolano':'przywrocono']++
    }
    return wynik
  }
  // Cofnięcie rusza tylko to, czego nikt od zatwierdzenia nie zmienił i co jeszcze przed nami. Wykonanych i dawnych dni nie kasuje.
  function cofnijWdrozenie(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q,'nr')&&liczba(q.nr,1,1e9))
    return transakcja(()=>{
      const wiersze=wdrozone.all(k.org,k.konto).filter(w=>w.nr===q.nr)
      wymagaj(wiersze.length,404)
      const wynik={odwolano:0,przywrocono:0,zostalo:0,ponowienie:true}
      for(const w of wiersze){
        if(w.cofnieto)continue
        let klucz
        // Osoby, która odeszła albo cofnęła zgodę, nie zmieniamy.
        try{klucz=kluczOsoby(p,s,k,w.konto)}catch(e){if(e.kod!==403)throw e;continue}
        wynik.ponowienie=false
        for(const [n,ile] of Object.entries(cofnijWersje(klucz,w,dotkniete(p,s,w.konto),(x,decyzja)=>T.dopisz(klucz,x,decyzja))))wynik[n]+=ile
        oznaczCofniete.run(k.org,k.konto,q.nr,w.konto)
      }
      return wynik
    })
  }
  return {polecenia:{warsztat:lista,nowySzkic,nazwijSzkic,usunSzkic,jednostkaSzkicu,tydzienSzkicu,wstawSzablon,generujSzkic,szkicZPlanu,podgladWdrozenia,wdrozPlan,wdrozenia,cofnijWdrozenie},kluczOsoby,trener,uloz,zGeneratora,cofnijWersje}
}
