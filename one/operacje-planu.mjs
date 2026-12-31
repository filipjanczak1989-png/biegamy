import {createHash} from 'node:crypto'
import {kolizjaDnia,RODZAJE_BIEGU,WLASNE,zBudowy} from './terminy.mjs'
import {dzis,data,dodaj,poniedzialek} from './plan-zawodnika.mjs'
import {POZABIEGOWE} from './rodzaje.mjs'
import {skaluj,tresc} from './warsztat.mjs'

// Zmiana wielu treningów naraz: przesunięcie, kopia, usunięcie, objętość, tempo, zamiana rodzaju. Najpierw podgląd, potem zapis z podpisem podglądu.
// Trener zmienia swój plan zawodnika, zawodnik swój własny. Zapis idzie do tego samego kalendarza w terminy.mjs, a każda dawna wersja zostaje w historii.
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź zmianę planu.'),{kod})
}
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const calk=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b
// Rola przed treścią: komu tu nic nie wolno, ten nie dowiaduje się, co jest nie tak z żądaniem.
const rola=(p,s)=>{const k=p.kontekst(s);wymagaj(['trener','zawodnik'].includes(k.rola),403)}
const NARAZ=400,WSTECZ=10
const POLA={przesun:['dni'],kopiuj:['dni','razy'],usun:[],objetosc:['procent'],tempo:['sekundy'],zamien:['typ'],dystans:['metry'],podmien:['typ','metry'],miejscami:[]}
// Ile treningów naraz: dokładny dystans i całkiem inny bieg dotyczą jednego, zamiana dniami zawsze dwóch.
const SZTUK={dystans:1,podmien:1,miejscami:2}
// Zadane tempo i czas odcinka przesuwamy o tyle samo sekund na kilometr. Tętna, mocy i odczuć nie ruszamy.
function przesunTempo(b,s){
  let zmian=0
  const cel=(k,c)=>{
    if(c.miara==='tempo'){zmian++;return {...c,od:c.od+s,do:c.do+s}}
    if(c.miara==='czas'){zmian++;return {...c,od:Math.round(c.od+s*k.metry/1000),do:Math.round(c.do+s*k.metry/1000)}}
    return c
  }
  const krok=k=>k.powtorz?{...k,kroki:k.kroki.map(krok),...(k.przerwa?{przerwa:krok(k.przerwa)}:{})}:k.cel?{...k,cel:cel(k,k.cel)}:k
  const kroki=b.kroki.map(krok)
  return zmian?{...b,kroki}:null
}

// Nowy dystans tej samej jednostki. Trening z jednego odcinka zachowuje zadane tempo. Serii i rozgrzewek nie skracamy: nie wiadomo, z czego ująć.
function nowyDystans(w,metry){
  if(w.budowa)return w.budowa.kroki.length===1&&w.budowa.kroki[0].metry>0&&!w.budowa.kroki[0].powtorz?{...w,odcinki:undefined,metry:null,budowa:{...w.budowa,kroki:[{...w.budowa.kroki[0],metry}]}}:null
  if(w.odcinki)return w.odcinki.length===1&&(w.odcinki[0].powtorzenia??1)===1&&w.odcinki[0].metry>0?{...w,metry,odcinki:[{...w.odcinki[0],metry}]}:null
  return w.metry>0?{...w,metry}:null
}

export function operacjePlanu(db,{terminy,plan,szkice}){
  const T=terminy.warsztat
  const wdrozone=db.prepare(`SELECT od_wersji AS od,do_wersji AS do FROM wdrozenia_planu WHERE org=? AND konto=? AND trener=?
    UNION ALL SELECT od_wersji,do_wersji FROM plany_wlasne WHERE org=? AND konto=? AND konto=?`)
  const transakcja=fn=>{
    db.exec('BEGIN IMMEDIATE')
    try{const w=fn();db.exec('COMMIT');return w}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  function strona(p,s,cel){
    const k=p.kontekst(s)
    if(k.rola!=='trener'){
      wymagaj(cel===undefined)
      const klucz=terminy.mojKlucz(p,s),l=new Set(plan.strona(p,s).wynik.jednostki.filter(j=>j.wlasny&&(j.wykonanie||j.stan==='niewykonany')).map(j=>j.id-WLASNE))
      return {klucz,przesuniecie:WLASNE,odbiorca:terminy.odbiorcaPlanu(p,s,klucz[1]),stoi:x=>x.data<dzis()||l.has(x.id)}
    }
    const klucz=szkice.kluczOsoby(p,s,szkice.trener(p,s),cel)
    if(p.zakresyRaportu(s,cel).treningi!==true)return {klucz,przesuniecie:0,odbiorca:null,stoi:x=>x.data<=dzis()}
    const l=new Set(plan.strona(p,s,cel).wynik.jednostki.filter(j=>!j.wlasny&&(j.wykonanie||j.stan==='niewykonany')).map(j=>j.id))
    return {klucz,przesuniecie:0,odbiorca:null,stoi:x=>x.data<dzis()||l.has(x.id)}
  }
  function policz(z,q){
    const obecne=T.aktywne(z.klucz),mapa=new Map(obecne.map(x=>[x.id+z.przesuniecie,x])),wybrane=q.id.map(id=>mapa.get(id))
    wymagaj(wybrane.every(Boolean),409)
    const zapisy=[],pominiete=[],pomin=(x,powod)=>pominiete.push({id:x.id+z.przesuniecie,data:x.data,typ:x.typ,powod}),t=dzis()
    let po=obecne.filter(x=>!['przesun','miejscami'].includes(q.co)||!wybrane.includes(x)||z.stoi(x))
    const wstaw=(w,o)=>{
      if(w.data<t)return 'dzień minął'
      if(kolizjaDnia(po,w))return 'zajęty dzień'
      po=[...po.filter(x=>x.id===undefined||x.id!==w.id),w]
      zapisy.push({w,...o})
    }
    if(q.co==='miejscami'){
      // Zamiana albo cała, albo żadna: jeden trening bez drugiego to byłoby zwykłe przesunięcie, o które nikt nie prosił.
      const [a,b]=wybrane,staly=wybrane.find(z.stoi)
      if(staly)pomin(staly,staly.data<t?'dzień minął':'już rozliczony')
      else if(a.data===b.data)pomin(a,'bez zmian')
      else for(const [x,na] of [[a,b.data],[b,a.data]]){
        const powod=wstaw({...tresc(x),id:x.id,data:na},{decyzja:'zapis',zDnia:x.data,przed:x})
        if(powod){zapisy.length=0;pomin(x,powod);break}
      }
      return {zapisy,pominiete}
    }
    for(const x of [...wybrane].sort((a,b)=>a.data<b.data?-1:a.data>b.data?1:a.id-b.id)){
      if(q.co==='kopiuj'){
        for(let i=1;i<=q.razy;i++){
          const w={...tresc(x),data:dodaj(x.data,q.dni*i)},powod=wstaw(w,{decyzja:'zapis',zDnia:null})
          if(powod)pomin({...x,data:w.data},powod)
        }
        continue
      }
      if(z.stoi(x)){pomin(x,x.data<t?'dzień minął':'już rozliczony');continue}
      if(q.co==='usun'){zapisy.push({w:x,decyzja:'odwołano',zDnia:null});continue}
      let w={...tresc(x),id:x.id,data:x.data},powod=null
      if(q.co==='przesun')w.data=dodaj(x.data,q.dni)
      else if(q.co==='objetosc'){
        if(x.odcinki||!x.metry&&!x.minuty)powod='ma strukturę'
        else w={...skaluj(tresc(x),q.procent),id:x.id,data:x.data}
      }else if(q.co==='tempo'){
        const b=x.budowa&&przesunTempo(x.budowa,q.sekundy)
        if(!b)powod='bez zadanego tempa'
        else try{const {odcinki,...reszta}=w;w=zBudowy({...reszta,budowa:b});T.sprawdz({...tresc(w)})}catch(e){if(e.kod!==400)throw e;powod='tempo poza zakresem'}
      }else if(q.co==='dystans'){
        const n=nowyDystans(w,q.metry)
        if(!n)powod=x.metry?'ma strukturę':'liczony czasem'
        else{const {odcinki,...reszta}=n;w=zBudowy(odcinki?n:reszta);T.sprawdz({...tresc(w)})}
      }else if(q.co==='podmien'){
        // Inny bieg to inna treść: opis, odcinki i odmiana należały do poprzedniego. Zostaje dzień i pora.
        if(x.typ==='Dzień wolny')powod='dzień wolny'
        else w={id:x.id,data:x.data,typ:q.typ,metry:q.metry,...(x.pora?{pora:x.pora}:{})}
      }else if(POZABIEGOWE.includes(q.typ)!==POZABIEGOWE.includes(x.typ)||x.odcinki||x.typ==='Dzień wolny'||x.typ==='Mobilność')powod='inny rodzaj zapisu'
      else{const {odmiana,...reszta}=w;w={...reszta,typ:q.typ}}
      if(!powod&&JSON.stringify([w.data,tresc(w)])===JSON.stringify([x.data,tresc(x)]))powod='bez zmian'
      if(!powod)powod=wstaw(w,{decyzja:'zapis',zDnia:w.data===x.data?null:x.data,przed:x})
      if(powod){
        pomin(x,powod)
        if(q.co==='przesun'&&!po.includes(x))po=[...po,x]
      }
    }
    return {zapisy,pominiete}
  }
  function sprawdz(p,s,q,...dodatkowe){
    rola(p,s)
    const {cel,...reszta}=q??{}
    wymagaj(typeof reszta.co==='string'&&Object.hasOwn(POLA,reszta.co)&&klucze(reszta,'wersja','id','co',...POLA[reszta.co],...dodatkowe)&&calk(reszta.wersja,0,1e9))
    wymagaj(Array.isArray(reszta.id)&&reszta.id.length>0&&reszta.id.length<=NARAZ&&new Set(reszta.id).size===reszta.id.length&&reszta.id.every(n=>calk(n,1,2e9)))
    if('dni' in reszta)wymagaj(calk(reszta.dni,-366,366)&&reszta.dni!==0)
    if('razy' in reszta)wymagaj(calk(reszta.razy,1,52)&&reszta.dni>0&&reszta.razy*reszta.id.length<=NARAZ)
    if('procent' in reszta)wymagaj(calk(reszta.procent,30,200)&&reszta.procent!==100)
    if('sekundy' in reszta)wymagaj(calk(reszta.sekundy,-120,120)&&reszta.sekundy!==0)
    if('metry' in reszta)wymagaj(calk(reszta.metry,500,200000))
    if(reszta.co in SZTUK)wymagaj(reszta.id.length===SZTUK[reszta.co]&&(reszta.co!=='podmien'||RODZAJE_BIEGU.includes(reszta.typ)))
    if('typ' in reszta)wymagaj([...RODZAJE_BIEGU,...POZABIEGOWE].includes(reszta.typ)&&!['Dzień wolny','Mobilność'].includes(reszta.typ))
    return {cel,reszta}
  }
  const podpisz=(q,{zapisy,pominiete})=>createHash('sha256').update(JSON.stringify([q,zapisy.map(({w,decyzja,zDnia})=>[w,decyzja,zDnia]),pominiete])).digest('hex')
  function podgladZmian(p,s,q){
    const {cel,reszta}=sprawdz(p,s,q),z=strona(p,s,cel)
    wymagaj(T.wersja(z.klucz)===reszta.wersja,409)
    const r=policz(z,reszta)
    return {wersja:reszta.wersja,podpis:podpisz(reszta,r),pominiete:r.pominiete.slice(0,50),pominietych:r.pominiete.length,
      zmiany:r.zapisy.slice(0,60).map(({w,decyzja,przed})=>({...w,...(w.id===undefined?{}:{id:w.id+z.przesuniecie}),decyzja,...(przed?{przed:{data:przed.data,...tresc(przed)}}:{})})),ile:r.zapisy.length}
  }
  function zmienWiele(p,s,q){
    const {cel,reszta}=sprawdz(p,s,q,'podpis'),{podpis,...tresci}=reszta,z=strona(p,s,cel)
    wymagaj(typeof podpis==='string')
    return transakcja(()=>{
      wymagaj(T.wersja(z.klucz)===tresci.wersja,409)
      const r=policz(z,tresci)
      wymagaj(podpis===podpisz(tresci,r)&&r.zapisy.length,409)
      const czas=nowyCzas(z.klucz)
      for(const {w,decyzja,zDnia} of r.zapisy)terminy.dopiszZmiane(z.klucz,w,decyzja,czas,zDnia,z.odbiorca)
      return {od:tresci.wersja,do:T.wersja(z.klucz),czas,ile:r.zapisy.length,pominietych:r.pominiete.length}
    })
  }
  // Czas jest też znakiem operacji, więc dwie operacje z tej samej milisekundy nie mogą się zlać w jedną.
  const nowyCzas=klucz=>Math.max(Date.now(),(terminy.zmianyNaraz(klucz,1)[0]?.czas??0)+1)
  // Ostatnie zmiany wielu treningów. Plany zatwierdzone z warsztatu i z generatora mają własne cofanie, więc ich tu nie ma.
  function lista(klucz){
    const cudze=wdrozone.all(...klucz,...klucz)
    return terminy.zmianyNaraz(klucz,40).filter(g=>g.do-g.od+1===g.ile&&g.ile>1&&!cudze.some(w=>g.od>w.od&&g.od<=w.do)).slice(0,WSTECZ)
  }
  // Wersja z datą i z tym, czy nadal obowiązuje, oraz poprzednia wersja tej samej jednostki sprzed operacji.
  function zapisana({klucz,przesuniecie},nr,przedNr){
    const v=T.zapisana(klucz,nr),l=terminy.wersje(...klucz,v.id+przesuniecie)
    return {...l.find(w=>w.wersja===nr),id:v.id,aktualna:!!v.aktualna,byla:l.find(w=>w.wersja<przedNr)}
  }
  // Kto nie prowadzi tego planu (zawodnik będący swoim trenerem), ten nie ma tu czego cofać.
  function zmiany(p,s,cel){
    let z
    try{z=strona(p,s,cel)}catch(e){if(e.kod!==403)throw e;return []}
    return lista(z.klucz).map(g=>{
      const l=[]
      for(let nr=g.od;nr<=g.do;nr++)l.push(zapisana(z,nr,g.od))
      return {czas:g.czas,ile:g.ile,od:l.map(x=>x.data).sort()[0],do:l.map(x=>x.data).sort().at(-1),usuniecie:l.every(x=>x.decyzja==='odwołano'),mozna:l.some(x=>x.aktualna)}
    })
  }
  // Cofnięcie przywraca poprzednią wersję tylko tych jednostek, których nikt od tej operacji nie zmienił i które są jeszcze przed nami.
  function cofnijZmiany(p,s,q){
    rola(p,s)
    const {cel,...reszta}=q??{}
    wymagaj(klucze(reszta,'czas','wersja')&&calk(reszta.czas,1,1e15)&&calk(reszta.wersja,1,1e9))
    const z=strona(p,s,cel)
    return transakcja(()=>{
      wymagaj(T.wersja(z.klucz)===reszta.wersja,409)
      const g=terminy.zmianyNaraz(z.klucz,40).find(x=>x.czas===reszta.czas),cudze=wdrozone.all(...z.klucz,...z.klucz)
      wymagaj(g&&g.do-g.od+1===g.ile&&!cudze.some(w=>g.od>w.od&&g.od<=w.do),404)
      const czas=nowyCzas(z.klucz),wynik={cofnieto:0,zostalo:0},kroki=[]
      let po=T.aktywne(z.klucz)
      for(let nr=g.od;nr<=g.do;nr++){
        const v=zapisana(z,nr,g.od),{byla}=v
        if(!v.aktualna||z.stoi(v)||byla&&byla.data<dzis()){wynik.zostalo++;continue}
        kroki.push({v,byla:byla?.decyzja==='odwołano'?null:byla})
        po=po.filter(x=>x.id!==v.id)
      }
      for(const {v,byla} of kroki){
        const w=byla?{...tresc(byla),id:v.id,data:byla.data}:null
        if(w&&kolizjaDnia(po,w)){wynik.zostalo++;continue}
        if(w)po.push(w)
        terminy.dopiszZmiane(z.klucz,w??{...tresc(v),id:v.id,data:v.data},!w?'odwołano':v.decyzja==='odwołano'?'przywrócono':'zapis',czas,null,z.odbiorca)
        wynik.cofnieto++
      }
      wymagaj(wynik.cofnieto,409)
      return wynik
    })
  }
  return {polecenia:{podgladZmian,zmienWiele,cofnijZmiany},zmiany}
}

// Dowolny okres kalendarza: dzień po dniu, tygodnie, bloki, starty i niedostępność. Liczby tygodni liczy ta sama funkcja co raport.
export function kalendarzOkresu({plan,bloki,starty,teczka,zmiany,dawne}){
  return function(p,s,q){
    rola(p,s)
    const {cel,...reszta}=q??{}
    wymagaj(klucze(reszta,'od','do')&&data(reszta.od)&&data(reszta.do)&&reszta.od<=reszta.do&&dodaj(reszta.od,372)>=reszta.do)
    const z=plan.strona(p,s,cel),{od,do:koniec}=reszta,w=d=>d>=od&&d<=koniec,dni={},dzien=d=>dni[d]??={plan:[],poza:[]},trener=z.trener
    for(const j of z.wynik.jednostki)if(w(j.data))dzien(j.data).plan.push({id:j.id,typ:j.typ,metry:j.cel?.metry??null,sekundy:j.cel?.sekundy??null,stan:j.stan,...(j.wlasny?{wlasny:true}:{}),...(j.pora?{pora:j.pora}:{}),...(j.odmiana?{odmiana:j.odmiana}:{}),...(j.budowa?{struktura:true}:{}),
      ...(j.wykonanie?.dostawca?{zrobione:{metry:j.wykonanie.metry,sekundy:j.wykonanie.sekundy}}:{})})
    for(const x of z.wynik.pozaPlanem)if(w(x.dzien))dzien(x.dzien).poza.push({rodzaj:x.rodzaj??null,grupa:x.grupa,metry:x.metry??null,sekundy:x.czas})
    const tygodnie=[]
    for(let t=poniedzialek(od);t<=koniec;t=dodaj(t,7)){
      const b=dodaj(t,6),r=plan.zestaw(z.wpisy.filter(x=>x.dzien>=t&&x.dzien<=b),z.wynik.jednostki.filter(x=>x.data>=t&&x.data<=b))
      tygodnie.push({od:t,plan:r.plan,bieg:{planMetry:r.grupy.bieg.plan.metry,metry:r.grupy.bieg.metry,ile:r.grupy.bieg.ile}})
    }
    const zachodzi=x=>x.od<=koniec&&x.do>=od,waznosc=new Map(teczka(p,s,'planStartu',cel).map(x=>[x.id,x.priorytet]))
    return {od,do:koniec,dzis:dzis(),wersje:{trener:z.trenera?.wersja??0,wlasny:z.wlasne.wersja},sam:z.relacja===z.konto,...(trener?{podopieczny:p.nazwaPodopiecznego(s,z.konto)}:{}),dni,tygodnie,
      // Plan z wcześniejszej współpracy zostaje w historii zawodnika. Nowy trener go nie dostaje.
      dawne:trener?[]:dawne(p,s).filter(j=>w(j.data)).map(({data:d,typ,metry,minuty,wykonano})=>({data:d,typ,metry:metry??null,minuty:minuty??null,wykonano:wykonano??null})),
      bloki:bloki(p,s,trener?{cel}:{}).bloki.filter(zachodzi).map(({id,wersja,nazwa,rodzaj,od:a,do:b,celMetry,metryTygodnia,celeTygodni})=>({id,wersja,nazwa,rodzaj,od:a,do:b,celMetry,metryTygodnia,...(celeTygodni?{celeTygodni}:{})})),
      starty:starty(p,s,z).filter(x=>w(x.dzien)).map(({id,nazwa,dzien:d,metry,cel:c,stan,wynik})=>({id,nazwa,dzien:d,metry,cel:c,stan,wynik,...(waznosc.has(id)?{priorytet:waznosc.get(id)}:{})})),
      przerwy:teczka(p,s,'przerwa',cel).filter(zachodzi),zmiany:zmiany(p,s,cel)}
  }
}
