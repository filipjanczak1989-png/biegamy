import {createHmac,randomBytes} from 'node:crypto'
// Trening siłowy klubu: plany, przypisania, sesje na stanowisku i przed lustrem, propozycje ciężarów, obwody dla grup.
// Obliczenia są w ruch.mjs i one/silownia.mjs, przebieg sesji w lustro.mjs. Tu jest zapis i granica: kto co widzi.
//   zawodnik      cały swój trening, historię i propozycje
//   trener        plany, które sam przypisał. Wyniki tylko wtedy, gdy zawodnik je przy tym planie pokazał
//   obsługa       że stanowisko jest zajęte. Ani planu, ani wyników
//   właściciel    liczby klubu, od pięciu osób
//   ekran         to, co osoba robi w tej chwili. Bez historii, rekordów, uwag i nazwy własnego planu
import {wymagaj,pola,tekst,kluczOk,zListy,wPolsce,dodajDni,poniedzialek,dzienTygodnia,bezZdrowia} from './wspolne.mjs'
import {RUCH,WZORCE,UKLADY,CELE,PLANY,sprawdzPlan,rozwin,minutyPlanu,doZestawu,doSesji,zamienniki,propozycje,zBiegiem,rozpiska,objasnij,rekordy,objetosc,opisCwiczenia} from './ruch.mjs'
import {nowa,czas,krok,licz,widok,podsumuj} from './lustro.mjs'

export const STANOWISKA_SILY=['lustro','sila','mata'],PROG_OSOB=5
const TWOJ='Twój plan'
export function silaStudia(db,{zegar,dziennik,obiekt,karnety,urzadzenia,hala,relacje,terminy,komunikat}){
  db.exec(`CREATE TABLE IF NOT EXISTS studio_sila_plany(org TEXT NOT NULL,id TEXT NOT NULL,nazwa TEXT NOT NULL,cel TEXT NOT NULL,opis TEXT NOT NULL,bloki TEXT NOT NULL,autor TEXT,widoczny INTEGER NOT NULL,aktywny INTEGER NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_sila_przypisania(org TEXT NOT NULL,id TEXT NOT NULL,plan TEXT NOT NULL,konto TEXT,zajecia TEXT,trener TEXT,pokaz INTEGER NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE INDEX IF NOT EXISTS studio_sila_przypisania_osoby ON studio_sila_przypisania(org,konto);
  CREATE TABLE IF NOT EXISTS studio_sila_sesje(org TEXT NOT NULL,id TEXT NOT NULL,konto TEXT NOT NULL,plan TEXT,nazwa TEXT NOT NULL,stanowisko TEXT NOT NULL,serie TEXT NOT NULL,stan TEXT NOT NULL,dzien TEXT NOT NULL,czas INTEGER NOT NULL,koniec INTEGER,PRIMARY KEY(org,id)) STRICT;
  CREATE INDEX IF NOT EXISTS studio_sila_sesje_osoby ON studio_sila_sesje(org,konto,dzien);
  CREATE INDEX IF NOT EXISTS studio_sila_sesje_otwarte ON studio_sila_sesje(org) WHERE koniec IS NULL;
  CREATE TABLE IF NOT EXISTS studio_sila_ciezary(org TEXT NOT NULL,konto TEXT NOT NULL,cwiczenie TEXT NOT NULL,kg REAL NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,konto,cwiczenie)) STRICT`)
  const dzis=()=>wPolsce(zegar()).dzien
  const klubowe=org=>db.prepare('SELECT * FROM studio_sila_plany WHERE org=? ORDER BY nazwa').all(org).map(({org:_,...p})=>({...p,bloki:JSON.parse(p.bloki),widoczny:!!p.widoczny,aktywny:!!p.aktywny,klubowy:true}))
  const biblioteka=()=>PLANY.map(p=>({...p,widoczny:true,aktywny:true,klubowy:false}))
  const plan=(org,id)=>biblioteka().find(p=>p.id===id)??klubowe(org).find(p=>p.id===id)??null
  const opis=p=>({id:p.id,nazwa:p.nazwa,cel:p.cel,opis:p.opis,bloki:p.bloki,minuty:minutyPlanu(p),klubowy:p.klubowy,widoczny:p.widoczny,aktywny:p.aktywny,...(p.klubowy?{wersja:p.wersja}:{})})
  const ciezary=(org,konto)=>Object.fromEntries(db.prepare('SELECT cwiczenie,kg FROM studio_sila_ciezary WHERE org=? AND konto=?').all(org,konto).map(x=>[x.cwiczenie,x.kg]))
  const otwarte=db.prepare('SELECT * FROM studio_sila_sesje WHERE org=? AND koniec IS NULL')
  // Gość może ćwiczyć przed lustrem bez konta. Jego sesja żyje w pamięci i znika razem z podsumowaniem.
  const goscie=new Map(),klucz=(org,st)=>org+'/'+st

  function zamknij(w,s,serie,t){
    const wykonane=s.wyniki.length>0
    db.prepare('UPDATE studio_sila_sesje SET stan=?,serie=?,koniec=? WHERE org=? AND id=?').run(JSON.stringify(s),JSON.stringify(serie),t,w.org,w.id)
    // Sesja bez ani jednej serii nie jest treningiem i nie zostaje.
    if(!wykonane)db.prepare('DELETE FROM studio_sila_sesje WHERE org=? AND id=?').run(w.org,w.id)
    const p=urzadzenia.przydzial(w.org,w.id)
    if(p&&['czeka','trwa'].includes(p.stan))urzadzenia.zmien(w.org,p,wykonane?'zakonczony':'odrzucony',{krokow:Number(wykonane),sekundy:Math.min(14400,Math.max(0,Math.round((t-(s.start??t))/1000)))})
  }
  const czytaj=w=>({s:JSON.parse(w.stan),serie:JSON.parse(w.serie)})
  function zapisz(w,s,serie){
    if(s.etap==='koniec')return zamknij(w,s,serie,s.od)
    db.prepare('UPDATE studio_sila_sesje SET stan=?,serie=?,plan=?,nazwa=? WHERE org=? AND id=?').run(JSON.stringify(s),JSON.stringify(serie),w.plan,w.nazwa,w.org,w.id)
    const p=urzadzenia.przydzial(w.org,w.id)
    if(s.etap!=='wybor'&&p?.stan==='czeka')urzadzenia.zmien(w.org,p,'trwa')
  }
  // Sesja, którą odwołała obsługa albo o której wszyscy zapomnieli, kończy się sama. To, co zrobione, zostaje.
  let porzadkuje=false
  function porzadek(org){
    if(porzadkuje)return
    porzadkuje=true
    try{
      for(const w of otwarte.all(org)){
        const {s,serie}=czytaj(w),t=zegar(),p=urzadzenia.przydzial(org,w.id),n=czas(s,serie,t)
        if(!p||!['czeka','trwa'].includes(p.stan))zamknij(w,{...n,etap:'koniec',przerwana:n.nr<serie.length||!serie.length},serie,p?.koniec??t)
        else if(n.etap==='koniec')zamknij(w,n,serie,n.od)
      }
      for(const [k,g] of goscie)if(k.startsWith(org+'/')&&czas(g.s,g.serie,zegar()).etap==='koniec')goscie.delete(k)
    }finally{porzadkuje=false}
  }
  const sesjaStanowiska=(org,st)=>{porzadek(org);return otwarte.all(org).find(w=>w.stanowisko===st)??null}
  const sesjaOsoby=(org,konto)=>{porzadek(org);return otwarte.all(org).find(w=>w.konto===konto)??null}
  const mojePlany=(k,konto)=>{
    const naZajeciach=new Set(k.port.zajecia().filter(z=>z.data&&z.data>=dzis()&&!z.odwolany&&z.lista.includes(konto)).map(z=>z.id))
    return db.prepare('SELECT * FROM studio_sila_przypisania WHERE org=? AND (konto=? OR zajecia IS NOT NULL) ORDER BY czas DESC').all(k.org,konto).filter(x=>x.konto===konto||[...naZajeciach].some(id=>id===x.zajecia||id.startsWith(x.zajecia+'-')))
      .map(x=>({x,p:plan(k.org,x.plan)})).filter(({p})=>p?.aktywny)
  }
  const dlaKlientow=org=>[...biblioteka(),...klubowe(org)].filter(p=>p.aktywny&&p.widoczny)
  const wolneRodzaje=(k,lok)=>new Set(['mata',...hala.stany({...k,miejsca:lok?[lok]:k.miejsca}).filter(s=>s.stan==='wolne').map(s=>s.rodzaj)])
  // Wybór na ekranie: plany z biblioteki po nazwie, plany osoby pod wspólną nazwą. Tytuł planu bywa prywatny.
  function doWyboru(k,konto){
    const l=dlaKlientow(k.org).map(p=>({id:p.id,nazwa:p.nazwa,minuty:minutyPlanu(p)}))
    if(konto===null)return l.filter(p=>plan(k.org,p.id).bloki.every(b=>b.cwiczenia.every(c=>RUCH[c.nazwa].gdzie.some(g=>g!=='sila'))))
    const moje=mojePlany(k,konto).filter(({x})=>x.konto===konto)
    return [...moje.map(({x,p},i)=>({id:'moj-'+x.id,nazwa:TWOJ+(moje.length>1?' '+(i+1):''),minuty:minutyPlanu(p)})),...l]
  }
  function wybrany(k,konto,id){
    if(id.startsWith('moj-')){const m=mojePlany(k,konto).find(({x})=>'moj-'+x.id===id);wymagaj(m,404);return m.p}
    const p=dlaKlientow(k.org).find(p=>p.id===id);wymagaj(p,404);return p
  }
  function wykonaj(k,w,q){
    const t=zegar();let {s,serie}=czytaj(w)
    if(q.co==='wybierz'){const p=wybrany(k,w.konto,tekst(q.plan,60));serie=rozwin(p,ciezary(k.org,w.konto));w={...w,plan:p.id,nazwa:p.nazwa}}
    s=krok(s,serie,q,t,{wolne:q.co==='zamien'?wolneRodzaje(k,obiekt.stanowiska(k.org).find(x=>x.id===w.stanowisko)?.lokalizacja):null})
    zapisz(w,s,serie)
    return {w,s,serie}
  }
  function pokaz(k,w,stan){
    const {s,serie}=stan??czytaj(w),t=zegar(),n=czas(s,serie,t)
    if(n.etap!==s.etap&&n.etap!=='koniec')zapisz(w,n,serie)
    return widok(n,serie,t,{plany:n.etap==='wybor'?doWyboru(k,w.konto):[],wolne:['prezentacja','przerwa'].includes(n.etap)?wolneRodzaje(k,obiekt.stanowiska(k.org).find(x=>x.id===w.stanowisko)?.lokalizacja):null})
  }
  const historia=(org,konto,ile=60)=>db.prepare('SELECT * FROM studio_sila_sesje WHERE org=? AND konto=? AND koniec IS NOT NULL ORDER BY czas DESC LIMIT ?').all(org,konto,ile).map(w=>{const {s,serie}=czytaj(w);return {id:w.id,dzien:w.dzien,nazwa:w.nazwa,podsumowanie:podsumuj(s,serie),sesja:doSesji(w.dzien,w.nazwa,s.wyniki)}}).filter(x=>x.sesja)
  const moznaZaczac=st=>STANOWISKA_SILY.includes(st.rodzaj)
  // Dla każdego ćwiczenia: wolne stanowisko o tej nazwie albo tego rodzaju, a gdy go nie ma, najbliższy zamiennik.
  function dostepnosc(k,p){
    const l=hala.stany(k),wolne=new Set(['mata',...l.filter(s=>s.stan==='wolne').map(s=>s.rodzaj)])
    return [...new Set(p.bloki.flatMap(b=>b.cwiczenia.map(c=>c.nazwa)))].map(nazwa=>{
      const r=RUCH[nazwa],swoje=l.filter(s=>s.nazwa.toLocaleLowerCase('pl').startsWith(nazwa.toLocaleLowerCase('pl'))),z=(swoje.length?swoje:l.filter(s=>r.gdzie.includes(s.rodzaj))),w=z.filter(s=>s.stan==='wolne')
      const stan=w.length||!swoje.length&&r.gdzie.includes('mata')?'wolne':z.length?'zajete':'brak'
      return {nazwa,stan,gdzie:w.slice(0,2).map(s=>s.nazwa),...(stan==='wolne'?{}:{zamiast:zamienniki(nazwa,wolne,p.bloki.flatMap(b=>b.cwiczenia.map(c=>c.nazwa))).filter(x=>x.teraz).slice(0,2).map(x=>x.nazwa)})}
    })
  }
  const tydzien=k=>{
    const d=dzis(),pon=poniedzialek(d),l=[...terminy.tydzien(k.p,k.s,pon),...terminy.tydzien(k.p,k.s,dodajDni(pon,7))]
    return Array.from({length:8},(_,i)=>({dzien:dodajDni(d,i),typy:(l[dzienTygodnia(d)+i]??[]).map(j=>j.typ)}))
  }
  // Trener zna osoby ze swoich zajęć i swoich podopiecznych. Nikogo więcej.
  const zZajec=k=>new Set(karnety.terminyDni(k,dodajDni(dzis(),-28),dodajDni(dzis(),28)).flatMap(({z,t})=>t.prowadzacy===k.konto?z.lista:[]))
  // Lista z zajęć powstaje raz na polecenie, a nie raz na osobę.
  const znane=(k,l=null)=>konto=>k.kim!=='T'||relacje.opiekun(k.org,konto)===k.konto||(l??=zZajec(k)).has(konto)
  const znaOsobe=(k,konto)=>znane(k)(konto)
  const polecenia={
    katalogSily:['WMRTZ','sila',(k,q)=>{pola(q);return {wzorce:WZORCE,uklady:UKLADY,cele:CELE,cwiczenia:Object.entries(RUCH).map(([nazwa,r])=>({nazwa,...r}))}}],
    planySily:['WMTZ','sila',(k,q)=>{pola(q);return (k.kim==='Z'?dlaKlientow(k.org):[...biblioteka(),...klubowe(k.org)]).map(opis)}],
    zapiszPlanSily:['WMT','sila',(k,q)=>{
      pola(q,'nazwa bloki','id wersja opis rodzaj widoczny aktywny')
      // Pole nazywa się „rodzaj”, bo „cel” znaczy w całym One osobę, której dotyczy polecenie trenera (tozsamosc.mjs).
      const {id:_,wersja:__,widoczny,aktywny,rodzaj,...r}=q,p=sprawdzPlan({...r,...(rodzaj===undefined?{}:{cel:rodzaj})}),l=klubowe(k.org),stary=q.id===undefined?null:obiekt.znajdz(l,q.id)
      for(const x of [widoczny,aktywny])wymagaj(x===undefined||typeof x==='boolean')
      for(const t of [p.nazwa,p.opis,...p.bloki.flatMap(b=>b.cwiczenia.map(c=>c.uwagi))])bezZdrowia(t)
      wymagaj(stary||l.length<200,409)
      const id=stary?.id??obiekt.nowyId([...PLANY,...l],p.nazwa)
      db.prepare('INSERT OR REPLACE INTO studio_sila_plany VALUES(?,?,?,?,?,?,?,?,?,?)').run(k.org,id,p.nazwa,p.cel,p.opis,JSON.stringify(p.bloki),stary?.autor??k.konto,Number(widoczny??stary?.widoczny??false),Number(aktywny!==false),stary?obiekt.wersja(stary.wersja,q):1)
      dziennik(k,'plan.silowy',id)
      return {id}
    }],
    wyjasnijPlanSily:['WMTZ','sila',(k,q)=>{
      pola(q,'plan')
      const p=k.kim==='Z'?wybrany(k,k.konto,tekst(q.plan,60)):plan(k.org,q.plan)
      wymagaj(p,404)
      return {nazwa:p.nazwa,zdania:objasnij(p),cwiczenia:[...new Set(p.bloki.flatMap(b=>b.cwiczenia.map(c=>c.nazwa)))].map(nazwa=>({nazwa,opis:RUCH[nazwa].opis,uwaga:RUCH[nazwa].uwaga,wzorzec:RUCH[nazwa].wzorzec}))}
    }],
    // Plan dostaje osoba albo całe zajęcia. Kto zapisze się na zajęcia, zobaczy go u siebie.
    przypiszPlanSily:['WMT','sila',(k,q)=>{
      pola(q,'klucz plan','konto zajecia')
      wymagaj((q.konto===undefined)!==(q.zajecia===undefined))
      const id=kluczOk(q.klucz),p=plan(k.org,q.plan),juz=db.prepare('SELECT * FROM studio_sila_przypisania WHERE org=? AND id=?').get(k.org,id)
      wymagaj(p?.aktywny,404)
      if(juz){wymagaj(juz.plan===p.id&&juz.konto===(q.konto??null)&&juz.zajecia===(q.zajecia??null),409);return {id}}
      if(q.konto!==undefined){karnety.klientOk(k,q.konto);wymagaj(znaOsobe(k,q.konto),403)}
      else{
        const z=k.port.zajecia().find(z=>z.id===q.zajecia||z.id.startsWith(String(q.zajecia)+'-'))
        wymagaj(typeof q.zajecia==='string'&&z,404)
        wymagaj(k.kim!=='T'||karnety.termin(k,z).prowadzacy===k.konto,403)
      }
      wymagaj(db.prepare('SELECT COUNT(*) AS n FROM studio_sila_przypisania WHERE org=? AND konto IS ? AND zajecia IS ?').get(k.org,q.konto??null,q.zajecia??null).n<10,409,'Najwyżej dziesięć planów naraz. Zdejmij któryś.')
      db.prepare('INSERT INTO studio_sila_przypisania VALUES(?,?,?,?,?,?,0,?)').run(k.org,id,p.id,q.konto??null,q.zajecia??null,k.konto,zegar())
      if(q.konto!==undefined)komunikat(k.org,q.konto,'plan-silowy','Masz nowy plan siłowy od: '+k.port.nazwaKonta(k.konto)+'. Czeka w „Siła”.',id)
      return {id}
    }],
    cofnijPlanSily:['WMTZ','sila',(k,q)=>{
      pola(q,'id')
      const x=db.prepare('SELECT * FROM studio_sila_przypisania WHERE org=? AND id=?').get(k.org,String(q.id))
      wymagaj(x&&(k.kim==='Z'?x.konto===k.konto:k.kim!=='T'||x.trener===k.konto),404)
      db.prepare('DELETE FROM studio_sila_przypisania WHERE org=? AND id=?').run(k.org,x.id)
      return true
    }],
    pokazSileTrenerowi:['Z','sila',(k,q)=>{
      pola(q,'id tak')
      wymagaj(typeof q.tak==='boolean')
      wymagaj(db.prepare('UPDATE studio_sila_przypisania SET pokaz=? WHERE org=? AND id=? AND konto=? AND trener IS NOT NULL').run(Number(q.tak),k.org,String(q.id),k.konto).changes,404)
      return true
    }],
    mojaSila:['Z','sila',(k,q)=>{
      pola(q)
      const h=historia(k.org,k.konto),kg=ciezary(k.org,k.konto),dni=tydzien(k),w=sesjaOsoby(k.org,k.konto),sesje=h.map(x=>x.sesja)
      const pokazPlan=(p,x)=>({...opis(p),przypisanie:x?{id:x.id,od:x.trener?k.port.nazwaKonta(x.trener):null,zajecia:!!x.zajecia,pokaz:!!x.pokaz}:null,wybor:x?.konto?'moj-'+x.id:p.id,propozycje:propozycje(p,sesje,dzis(),kg),dostepnosc:dostepnosc(k,p),zestaw:doZestawu(p)})
      return {trwa:w?{id:w.id,stanowisko:obiekt.stanowiska(k.org).find(s=>s.id===w.stanowisko)?.nazwa}:null,plany:mojePlany(k,k.konto).map(({x,p})=>pokazPlan(p,x)),biblioteka:dlaKlientow(k.org).map(p=>pokazPlan(p,null)),ciezary:kg,
        historia:h.slice(0,20),rekordy:rekordy(sesje),bieg:Object.fromEntries([...new Map([...mojePlany(k,k.konto).map(({p})=>p),...dlaKlientow(k.org)].map(p=>[p.id,p])).values()].map(p=>[p.id,zBiegiem(p,dni)])),
        stanowiska:hala.stany(k).filter(moznaZaczac).map(s=>({id:s.id,nazwa:s.nazwa,rodzaj:s.rodzaj,stan:s.stan,opis:s.opis,moje:s.konto===k.konto}))}
    }],
    przyjmijCiezar:['Z','sila',(k,q)=>{
      pola(q,'cwiczenie kg')
      zListy(q.cwiczenie,Object.keys(RUCH))
      if(q.kg===null)db.prepare('DELETE FROM studio_sila_ciezary WHERE org=? AND konto=? AND cwiczenie=?').run(k.org,k.konto,q.cwiczenie)
      else{wymagaj(typeof q.kg==='number'&&q.kg>=0&&q.kg<=600&&Math.round(q.kg*2)===q.kg*2,400,'Ciężar podaje się co pół kilograma.');db.prepare('INSERT OR REPLACE INTO studio_sila_ciezary VALUES(?,?,?,?,?)').run(k.org,k.konto,q.cwiczenie,q.kg,zegar())}
      return true
    }],
    // Zaczyna osoba w aplikacji albo recepcja na jej prośbę. Recepcja nie wybiera planu: wybiera go osoba przy stanowisku.
    zacznijSesjeSily:['WMRZ','sila',(k,q)=>{
      pola(q,'klucz stanowisko',k.kim==='Z'?'plan':'konto')
      const konto=k.kim==='Z'?k.konto:q.konto,id=kluczOk(q.klucz),st=obiekt.znajdz(obiekt.stanowiska(k.org),q.stanowisko)
      wymagaj(moznaZaczac(st),409,'Trening siłowy zaczyna się przy lustrze, na macie albo przy maszynie siłowej.')
      if(db.prepare('SELECT 1 FROM studio_sila_sesje WHERE org=? AND id=? AND konto=?').get(k.org,id,String(konto)))return {id}
      if(q.plan!==undefined)wybrany(k,konto,tekst(q.plan,60))
      obiekt.transakcja(()=>{
        urzadzenia.przydziel(k,{klucz:id,stanowisko:st.id,konto,zrodlo:'sila',nazwa:'Trening siłowy',kroki:[{nazwa:'Trening siłowy',sekundy:1800,wysilek:5,wskazowka:''}]})
        db.prepare('INSERT INTO studio_sila_sesje VALUES(?,?,?,NULL,?,?,?,?,?,?,NULL)').run(k.org,id,konto,'Trening siłowy',st.id,'[]',JSON.stringify(nowa(zegar())),dzis(),zegar())
        if(q.plan!==undefined)wykonaj(k,sesjaOsoby(k.org,konto),{co:'wybierz',plan:q.plan})
      })
      return {id}
    }],
    // Telefon osoby widzi więcej niż ekran przy stanowisku: poprzednie serie i uwagi z planu.
    mojaSesjaSily:['Z','sila',(k,q)=>{
      pola(q)
      const w=sesjaOsoby(k.org,k.konto)
      if(!w)return null
      const v=pokaz(k,w),p=w.plan?plan(k.org,w.plan):null,n=v.cwiczenie?.nazwa,prev=n&&historia(k.org,k.konto).find(h=>h.sesja.cwiczenia.some(c=>c.nazwa===n))
      return {id:w.id,...v,nazwa:w.nazwa,uwagi:p?.bloki.flatMap(b=>b.cwiczenia).find(c=>c.nazwa===n)?.uwagi||null,poprzednio:prev?{dzien:prev.dzien,serie:prev.sesja.cwiczenia.find(c=>c.nazwa===n).serie}:null}
    }],
    krokSesjiSily:['Z','sila',(k,q)=>{
      pola(q,'krok')
      wymagaj(q.krok&&Object.getPrototypeOf(q.krok)===Object.prototype)
      const w=sesjaOsoby(k.org,k.konto)
      wymagaj(w,409,'Nie masz teraz otwartego treningu siłowego.')
      const r=wykonaj(k,w,q.krok)
      return r.s.etap==='koniec'?widok(r.s,r.serie,zegar()):pokaz(k,r.w,r)
    }],
    usunSesjeSily:['Z','sila',(k,q)=>{pola(q,'id');wymagaj(db.prepare('DELETE FROM studio_sila_sesje WHERE org=? AND id=? AND konto=? AND koniec IS NOT NULL').run(k.org,String(q.id),k.konto).changes,404);return true}],
    // Komu ten trener może przypisać plan. Tylko nazwa, bez wyników.
    osobySily:['T','sila',(k,q)=>{pola(q);const zna=znane(k);return k.port.klienci().filter(x=>zna(x.id)).map(({id,nazwa})=>({id,nazwa}))}],
    silaPodopiecznych:['T','sila',(k,q)=>{
      pola(q)
      const nazwy=new Map(k.port.klienci().map(x=>[x.id,x.nazwa])),zna=znane(k)
      return db.prepare('SELECT * FROM studio_sila_przypisania WHERE org=? AND trener=? ORDER BY czas DESC LIMIT 200').all(k.org,k.konto).map(x=>{
        const p=plan(k.org,x.plan)
        if(!p||x.konto&&(!nazwy.has(x.konto)||!zna(x.konto)))return null
        const h=x.pokaz?historia(k.org,x.konto,30).filter(y=>db.prepare('SELECT plan FROM studio_sila_sesje WHERE org=? AND id=?').get(k.org,y.id).plan===p.id):[]
        return {id:x.id,plan:p.id,nazwaPlanu:p.nazwa,zajecia:x.zajecia,kto:x.konto?nazwy.get(x.konto):null,pokaz:!!x.pokaz,...(x.pokaz?{sesje:h.slice(0,8).map(({id,...y})=>y),propozycje:propozycje(p,h.map(y=>y.sesja),dzis(),ciezary(k.org,x.konto))}:{})}
      }).filter(Boolean)
    }],
    rozpiskaSily:['WMT','sila',(k,q)=>{
      pola(q,'plan','osob zajecia')
      wymagaj((q.osob===undefined)!==(q.zajecia===undefined))
      const p=plan(k.org,q.plan)
      wymagaj(p,404)
      let osob=q.osob
      if(q.zajecia!==undefined){const z=karnety.znajdzTermin(k,q.zajecia);wymagaj(k.kim!=='T'||karnety.termin(k,z).prowadzacy===k.konto,403);osob=Math.max(1,z.lista.length)}
      return {osob,...rozpiska(p,osob)}
    }],
    silaKlubu:['WM','sila',(k,q)=>{
      pola(q)
      porzadek(k.org)
      const od=dodajDni(dzis(),-27),l=db.prepare('SELECT * FROM studio_sila_sesje WHERE org=? AND dzien>=? AND koniec IS NOT NULL').all(k.org,od),osob=new Set(l.map(w=>w.konto)).size
      if(osob<PROG_OSOB)return {od,zaMalo:true,prog:PROG_OSOB}
      const cw=new Map(),st=new Map(obiekt.stanowiska(k.org).map(s=>[s.id,s.nazwa])),na=new Map()
      let minut=0,przerwanych=0
      for(const w of l){
        const {s,serie}=czytaj(w),p=podsumuj(s,serie)
        minut+=p.minut;przerwanych+=Number(p.przerwana);na.set(w.stanowisko,(na.get(w.stanowisko)??0)+1)
        for(const n of new Set(s.wyniki.map(x=>x[0])))(cw.get(n)??cw.set(n,new Set()).get(n)).add(w.konto)
      }
      return {od,zaMalo:false,sesji:l.length,osob,sredniaMinut:Math.round(minut/l.length),doKonca:Math.round(100*(l.length-przerwanych)/l.length),cwiczenia:[...cw].filter(([,o])=>o.size>=PROG_OSOB).map(([nazwa,o])=>({nazwa,osob:o.size})).sort((a,b)=>b.osob-a.osob).slice(0,10),stanowiska:[...na].map(([id,sesji])=>({nazwa:st.get(id)??'Dawne stanowisko',sesji})).sort((a,b)=>b.sesji-a.sesji)}
    }]
  }
  // Ekran przy stanowisku. Osoba z przydziałem prowadzi swoją sesję, a przy wolnym lustrze może zacząć gość.
  function zUrzadzenia(u,k,q){
    porzadek(u.org)
    const w=sesjaStanowiska(u.org,u.stanowisko),id=klucz(u.org,u.stanowisko)
    if(w){wykonaj(k,w,q);return}
    if(q.co==='gosc'){
      pola(q,'co')
      const st=hala.stany(k).find(s=>s.id===u.stanowisko)
      wymagaj(u.rola==='lustro'&&st?.stan==='wolne'&&!goscie.has(id),409,'To stanowisko nie jest teraz wolne.')
      goscie.set(id,{s:nowa(zegar()),serie:[]})
      return
    }
    const g=goscie.get(id)
    wymagaj(g,409,'Najpierw zacznij trening w aplikacji albo w recepcji.')
    if(q.co==='wybierz'){wymagaj(doWyboru(k,null).some(p=>p.id===q.plan),404);g.serie=rozwin(plan(u.org,q.plan))}
    g.s=krok(g.s,g.serie,q,zegar(),{wolne:new Set(['mata','lustro'])})
    if(g.s.etap==='koniec')goscie.delete(id)
  }
  function policz(u,d){
    const w=sesjaStanowiska(u.org,u.stanowisko),g=goscie.get(klucz(u.org,u.stanowisko)),t=zegar()
    if(w){const {s,serie}=czytaj(w),n=licz(s,serie,d,t);if(n!==s)zapisz(w,n,serie)}
    else if(g)g.s=licz(g.s,g.serie,d,t)
  }
  // Losowy klucz procesu. Stanowisko nie poznaje numeru sesji ani konta.
  const sol=randomBytes(32)
  function znacznik(u){
    const w=sesjaStanowiska(u.org,u.stanowisko)
    if(!w)return null
    const {s,serie}=czytaj(w),a=czas(s,serie,zegar())
    const sesja=createHmac('sha256',sol).update(JSON.stringify([u.org,u.id,w.id])).digest('hex')
    return {sesja,etap:createHmac('sha256',sol).update(JSON.stringify([sesja,a.nr,a.etap,a.od])).digest('hex')}
  }
  function naStanowisku(u,k){
    if(!STANOWISKA_SILY.includes(obiekt.stanowiska(u.org).find(s=>s.id===u.stanowisko)?.rodzaj))return null
    const w=sesjaStanowiska(u.org,u.stanowisko)
    if(w)return {gosc:false,...pokaz(k,w)}
    const g=goscie.get(klucz(u.org,u.stanowisko))
    if(!g)return null
    const n=czas(g.s,g.serie,zegar())
    if(n.etap==='koniec'){goscie.delete(klucz(u.org,u.stanowisko));return null}
    g.s=n
    return {gosc:true,...widok(n,g.serie,zegar(),{plany:doWyboru(k,null),wolne:new Set(['mata','lustro'])})}
  }
  function przenies(org,id,st){wymagaj(moznaZaczac(st),409,'Trening siłowy może przejść na lustro, matę albo maszynę siłową.');db.prepare('UPDATE studio_sila_sesje SET stanowisko=? WHERE org=? AND id=? AND koniec IS NULL').run(st.id,org,id)}
  return {znacznik,polecenia,przenies,zUrzadzenia,policz,naStanowisku,czyja:u=>sesjaStanowiska(u.org,u.stanowisko)?.konto??null,porzadek,gosc:(org,st)=>{const g=goscie.get(klucz(org,st));return !!g&&czas(g.s,g.serie,zegar()).etap!=='koniec'},
    // Fakty dla Wiesława, tylko o osobie, która pyta.
    dlaOsoby(k){const h=historia(k.org,k.konto),p=mojePlany(k,k.konto)[0]?.p??null;return {plan:p,historia:h,rekordy:rekordy(h.map(x=>x.sesja)),propozycje:p?propozycje(p,h.map(x=>x.sesja),dzis(),ciezary(k.org,k.konto)):[],bieg:p?zBiegiem(p,tydzien(k)):[]}},
    opisCwiczenia,objetosc}
}
