import {kalendarzBiegow,RODZAJE_BIEGU,sprzeczneDni} from './terminy.mjs'
import {powiazania} from './plan-importu.mjs'
import {wykonanie,para,moze} from './wykonanie.mjs'
import {GRUPY,grupaPlanu,czesciowo} from './rodzaje.mjs'
import {dzis} from './dzien-polski.mjs'

// Tydzień z planem trenera i własnym planem zawodnika obok wykonania, decyzje zawodnika o wykonaniu oraz raport wszystkich aktywności.
// Plan trzyma terminy.mjs, treningi dziennik i bramka importów. Tutaj dochodzi wyłącznie słowo zawodnika: to zrobiłem, tego nie.
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź plan i trening.'),{kod})
}
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const DOBA=86400000
export {dzis}
export const data=d=>typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&new Date(d+'T00:00:00Z').toJSON()?.slice(0,10)===d
export const dodaj=(d,n)=>new Date(Date.parse(d)+n*DOBA).toISOString().slice(0,10)
export const poniedzialek=d=>dodaj(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7))
const suma=(l,f)=>l.reduce((n,x)=>n+(f(x)??0),0)
export const skrot=w=>({dostawca:w.dostawca,id:w.id,dzien:w.dzien,utc:w.start==='dzien'?null:w.utc,grupa:w.grupa,rodzaj:w.rodzaj??null,metry:w.metry??null,czas:w.czas})

export function planZawodnika(db,{terminy,rozmowy,czesci=()=>[],wstrzymany=()=>false,planNiepewny=()=>false,bol=null}){
  db.exec(`CREATE TABLE IF NOT EXISTS wykonania_planu(
    org TEXT NOT NULL,konto TEXT NOT NULL,trener TEXT NOT NULL,jednostka INTEGER NOT NULL,plan INTEGER NOT NULL,nr INTEGER NOT NULL,
    stan TEXT NOT NULL CHECK(stan IN ('wykonany','niewykonany','cofnij')),dostawca TEXT,wpis TEXT,odbiorca TEXT,zapisano INTEGER NOT NULL,
    PRIMARY KEY(org,konto,trener,jednostka)
  ) STRICT`)
  const decyzje=db.prepare('SELECT jednostka,plan AS wersja,nr,stan,dostawca,wpis,odbiorca FROM wykonania_planu WHERE org=? AND konto=? AND trener IN (?,konto)')
  const zapisz=db.prepare('INSERT OR REPLACE INTO wykonania_planu VALUES(?,?,?,?,?,?,?,?,?,?,?)')
  const zapisaneSerie=db.prepare("SELECT klucz FROM zdarzenia WHERE org=? AND konto=? AND rodzaj=? AND klucz LIKE 'plan/%'")
  function ukonczoneSerie(p,s,z){
    const dni=new Set()
    if(!z.relacja)return dni
    for(const {klucz} of zapisaneSerie.all(z.k.org,z.konto,'trening/'+z.relacja)){
      const [,tydzien,i]=klucz.split('/')
      dni.add(dodaj(tydzien,Number(i)))
    }
    const t=p.wykonaj(s,z.trener?'raportSerii':'seria',z.trener?{cel:z.konto}:{})
    t.serie?.forEach((n,i)=>{if(n===16)dni.add(dodaj(t.tydzien,i))})
    return dni
  }
  // z: strona dziennika z rozmowa-treningu.mjs, już ograniczona do tego, co ta osoba może zobaczyć.
  function projekcja(p,s,z){
    const cel=z.trener?z.konto:undefined
    // Trener bez zgody na plan nie dowiaduje się o nim niczego, także z rodzaju biegu.
    const zPlanem=!z.trener||p.zakresyRaportu(s,z.konto).plan===true
    const trenera=zPlanem?terminy.czytaj(p,s,cel):null,wlasne=zPlanem?terminy.wlasne(p,s,cel):{wersja:0,plan:[],odwolane:[]}
    const odbiorca=z.trener?terminy.odbiorcaPlanu(p,s,z.konto):null
    const reczne=decyzje.all(z.k.org,z.konto,z.relacja??'').filter(r=>r.stan!=='cofnij'&&(!z.trener||odbiorca&&r.odbiorca===odbiorca))
    const plan=[...(trenera?.plan??[]),...wlasne.plan]
    return {trenera,wlasne,plan,wejscie:{plan,wpisy:z.wpisy,reczne,czesci:czesci(p,s,cel),dzis:dzis(),serie:zPlanem?ukonczoneSerie(p,s,z):new Set(),
      biegi:trenera?.plan.length?powiazania(p,s,z.konto,z.dziennik,kalendarzBiegow(trenera)):[]}}
  }
  // Rodzaje biegów z planów poprzednich trenerów. Plan zostaje przy zawodniku (terminy.dawne), więc to, co z niego wynika, też: inaczej po
  // zmianie trenera znikałaby mu forma. Nowy trener nie dostaje ani tamtego planu, ani tych rodzajów.
  function dawneRodzaje(p,s,z){
    const wynik=new Map()
    if(z.trener||!z.wpisy.some(w=>w.grupa==='bieg'&&!w.rodzaj))return wynik
    for(const [trener,plan] of Map.groupBy(terminy.otrzymanePlany(p,s),j=>j.trener)){
      const reczne=decyzje.all(z.k.org,z.konto,trener).filter(r=>r.stan!=='cofnij')
      const biegi=z.wpisy.filter(w=>w.dostawca==='fit'&&w.trener===trener&&w.bieg).map(w=>({dostawca:'fit',id:w.id,planned_training_id:'bieg-'+w.bieg}))
      for(const [wpis,rodzaj] of wykonanie({plan,wpisy:z.wpisy,reczne,biegi,czesci:czesci(p,s),dzis:dzis()}).rodzaje)if(!wynik.has(wpis))wynik.set(wpis,rodzaj)
    }
    return wynik
  }
  function strona(p,s,cel){
    const z=rozmowy().strona(p,s,cel)
    return {...z,...z.plan}
  }
  const licz=wejscie=>wykonanie(wejscie)
  const WLASNE=j=>j.wlasny===true
  function tydzienPlanu(p,s,q){
    const {cel,...reszta}=q??{}
    wymagaj(klucze(reszta)||klucze(reszta,'od')&&data(reszta.od))
    const z=strona(p,s,cel),od=poniedzialek(reszta.od??dzis()),koniec=dodaj(od,6),w=z.wynik
    const wTygodniu=x=>x>=od&&x<=koniec,dziennik=new Map(z.wpisy.map(x=>[para(x),x]))
    const nr=new Map(decyzje.all(z.k.org,z.konto,z.relacja??'').map(r=>[r.jednostka,r]))
    const jednostki=w.jednostki.filter(j=>wTygodniu(j.data)).map(j=>{
      const historia=terminy.wersje(z.k.org,z.konto,z.relacja,j.id)
        .filter(v=>!z.trener||!WLASNE(j)||v.odbiorca===terminy.odbiorcaPlanu(p,s,z.konto)).map(({odbiorca,id,...v})=>v)
      const ostatnia=historia[0]?.zDnia?historia[0]:null
      return {...j,autor:WLASNE(j)?'zawodnik':'trener',...(historia.length>1?{historia}:{}),...(ostatnia?.autor==='zawodnik'&&!WLASNE(j)?{przesunieto:ostatnia.zDnia}:{}),
        ...(z.trener?{kandydaci:undefined}:{decyzja:nr.get(j.id)?.nr??0,reczna:!!nr.get(j.id)&&nr.get(j.id).stan!=='cofnij'&&nr.get(j.id).wersja===j.wersja,
          kandydaci:j.kandydaci?.map(k=>skrot(dziennik.get(k)))})}
    }).sort((a,b)=>a.data<b.data?-1:a.data>b.data?1:a.id-b.id)
    // Wstrzymanie nie zmienia planu ani historii: mówi tylko właścicielowi, że trening jest zapisany, ale na razie nie do wykonania. Trener się o tym nie dowiaduje.
    const stoi=!z.trener&&wstrzymany(z.konto)
    if(stoi)for(const j of jednostki)if(j.stan==='zaplanowany'&&j.data>=dzis())j.wstrzymany=true
    const boli=bol?.(p,s,z.konto)
    const sprzeczne=sprzeczneDni(jednostki.filter(j=>j.data>=dzis())),przerwa=z.trener?[]:terminy.sprzedPrzerwy(p,s).filter(j=>wTygodniu(j.data)&&j.data>=dzis())
    return {...(sprzeczne.length?{sprzeczne}:{}),...(przerwa.length?{sprzedPrzerwy:przerwa.map(({data,typ,metry,minuty,odcinki,opis})=>({data,typ,metry,minuty,odcinki,opis}))}:{}),...(stoi?{wstrzymane:true}:{}),...(planNiepewny(z.konto)?{niepotwierdzony:true}:{}),...(z.trener?boli?{bolTrwa:boli}:{}:boli?.length?{bolTrwa:boli}:{}),od,do:koniec,dzis:dzis(),trener:!!z.relacja,sam:z.relacja===z.konto,typy:RODZAJE_BIEGU,wersje:{trener:z.trenera?.wersja??0,wlasny:z.wlasne.wersja},jednostki,
      pozaPlanem:w.pozaPlanem.filter(x=>wTygodniu(x.dzien)).sort((a,b)=>a.utc-b.utc).map(skrot),
      ...(z.trener?{podopieczny:p.nazwaPodopiecznego(s,z.konto)}:{odwolane:z.wlasne.odwolane.filter(j=>wTygodniu(j.data)),
        dawne:terminy.dawne(p,s).filter(j=>wTygodniu(j.data)).map(({data,typ,metry,minuty,odcinki,opis,wykonano})=>({data,typ,metry,minuty,odcinki,opis,wykonano}))})}
  }
  function wykonanieTreningu(p,s,q){
    const k=p.kontekst(s)
    wymagaj(k.rola==='zawodnik'&&!k.zablokowane,403)
    wymagaj(klucze(q,'id','wersja','nr','stan','dostawca','wpis')&&[q.id,q.wersja].every(n=>Number.isSafeInteger(n)&&n>0)&&Number.isSafeInteger(q.nr)&&q.nr>=0)
    wymagaj(['wykonany','niewykonany','cofnij'].includes(q.stan)&&(q.stan==='wykonany'?[q.dostawca,q.wpis].every(x=>typeof x==='string'&&x):q.dostawca===null&&q.wpis===null))
    db.exec('BEGIN IMMEDIATE')
    try{
      const z=strona(p,s),j=z.plan.find(x=>x.id===q.id)
      wymagaj(j&&j.typ!=='Dzień wolny',404)
      wymagaj(j.wersja===q.wersja,409)
      const byla=decyzje.all(k.org,k.konto,z.relacja??'').find(r=>r.jednostka===q.id)
      const ta=byla&&byla.nr===q.nr+1&&byla.stan===q.stan&&byla.dostawca===q.dostawca&&byla.wpis===q.wpis&&byla.wersja===q.wersja
      if(!ta){
        wymagaj((byla?.nr??0)===q.nr,409)
        if(q.stan==='niewykonany')wymagaj(j.data<=dzis(),409)
        if(q.stan==='wykonany'){
          const w=z.wpisy.find(x=>x.dostawca===q.dostawca&&x.id===q.wpis)
          wymagaj(w,404)
          wymagaj(moze(j,w))
        }
        // Zapisujemy tylko decyzję, która naprawdę da taki wynik. Pliku i wyboru przy imporcie nie przykrywamy po cichu.
        const reczne=z.wejscie.reczne.filter(r=>r.jednostka!==q.id)
        if(q.stan!=='cofnij')reczne.push({jednostka:q.id,wersja:q.wersja,stan:q.stan,dostawca:q.dostawca,wpis:q.wpis})
        const po=licz({...z.wejscie,reczne}).jednostki.find(x=>x.id===q.id)
        wymagaj(q.stan==='cofnij'||(q.stan==='wykonany'?po.wykonanie?.dostawca===q.dostawca&&po.wykonanie.id===q.wpis:po.stan==='niewykonany'),409)
        zapisz.run(k.org,k.konto,j.wlasny?k.konto:z.relacja,q.id,q.wersja,q.nr+1,q.stan,q.dostawca,q.wpis,terminy.odbiorcaPlanu(p,s,k.konto),Date.now())
      }
      db.exec('COMMIT')
      return {nowy:!ta}
    }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  const przesunTrening=(p,s,q)=>terminy.przesunTrening(p,s,q,id=>strona(p,s).wynik.jednostki.find(j=>j.id===id)?.wykonanie!==undefined)

  // Zestawienie jednego okresu: ile czego, z podziałem na rodzaje. Grup nie sumujemy ze sobą.
  function zestaw(wpisy,jednostki){
    const t=dzis()
    const grupy=Object.fromEntries(Object.keys(GRUPY).map(g=>{
      const w=wpisy.filter(x=>x.grupa===g),rodzaje=new Map()
      for(const x of w){const n=x.rodzaj??null;rodzaje.set(n,[...(rodzaje.get(n)??[]),x])}
      const licz=l=>({ile:l.length,czas:suma(l,x=>x.czas),metry:suma(l,x=>x.metry),bezDystansu:l.filter(x=>!(x.metry>0)).length})
      const p=jednostki.filter(x=>x.stan!=='odpoczynek'&&grupaPlanu(x.typ)===g)
      const plan=l=>({jednostek:l.length,metry:suma(l,x=>x.cel.metry),sekundy:suma(l,x=>x.cel.sekundy)})
      return [g,{...licz(w),plan:plan(p),doDzis:plan(p.filter(x=>x.data<=t)),rodzaje:[...rodzaje].map(([rodzaj,l])=>({rodzaj,...licz(l)})).sort((a,b)=>b.czas-a.czas)}]
    }))
    const j=jednostki.filter(x=>x.stan!=='odpoczynek'),stan=n=>j.filter(x=>x.stan===n),wyk=stan('wykonany')
    // Plan i wykonanie porównujemy tylko na jednostkach z tą samą miarą po obu stronach.
    const wMierze=(plan,jest)=>{
      const l=wyk.filter(x=>x.cel[plan]&&x.wykonanie?.[jest]!=null)
      return {jednostek:l.length,plan:suma(l,x=>x.cel[plan]),wykonano:suma(l,x=>x.wykonanie[jest])}
    }
    return {grupy,plan:{jednostek:j.length,wykonane:wyk.length,czesciowe:wyk.filter(czesciowo).length,niewykonane:stan('niewykonany').length,brakDanych:stan('brak danych').length,przedNami:stan('zaplanowany').length,
      zaplanowane:{metry:suma(j,x=>x.cel.metry),sekundy:suma(j,x=>x.cel.sekundy)},dystans:wMierze('metry','metry'),czas:wMierze('sekundy','sekundy')}}
  }
  function raportTreningow(p,s,q){
    const {cel,...reszta}=q??{}
    wymagaj(klucze(reszta,'od','do')&&data(reszta.od)&&data(reszta.do)&&reszta.od<=reszta.do&&(Date.parse(reszta.do)-Date.parse(reszta.od))/DOBA<=370)
    const z=strona(p,s,cel),{od,do:koniec}=reszta,w=z.wynik,czesc=(a,b)=>zestaw(z.wpisy.filter(x=>x.dzien>=a&&x.dzien<=b),w.jednostki.filter(x=>x.data>=a&&x.data<=b))
    const tygodnie=[]
    for(let t=poniedzialek(od);t<=koniec;t=dodaj(t,7)){
      const a=t<od?od:t,b=dodaj(t,6)>koniec?koniec:dodaj(t,6)
      tygodnie.push({od:a,do:b,pelny:a===t&&b===dodaj(t,6),...czesc(a,b)})
    }
    return {od,do:koniec,dzis:dzis(),...czesc(od,koniec),tygodnie,pozaPlanem:w.pozaPlanem.filter(x=>x.dzien>=od&&x.dzien<=koniec).length,
      bezRodzaju:z.wpisy.filter(x=>x.grupa==='bieg'&&!x.rodzaj&&x.dzien>=od&&x.dzien<=koniec).length,...(z.trener?{podopieczny:p.nazwaPodopiecznego(s,z.konto)}:{})}
  }
  // Historia, raport okresu i „Plan i wykonanie” mówią to samo o każdym biegu z planu trenera. Wiersze przychodzą z planu, wynik z projekcji.
  // Jednostka na czas nie ma wyniku w kilometrach, więc jej wykonanie stoi osobno i nie wchodzi do porównania dystansów.
  function realizacja(p,s,cel,wiersze){
    const jednostki=new Map(strona(p,s,cel).wynik.jednostki.map(j=>[j.id,j]))
    return wiersze.map(({wykonanie:_,...r})=>{
      const j=jednostki.get(r.id),w=j?.wykonanie,skad=w&&{dostawca:w.dostawca,id:w.id,...(w.dzien!==r.data?{dzien:w.dzien}:{})}
      return {...r,...(j?.stan==='niewykonany'?{niewykonany:true}:{}),
        wykonanie:w&&!r.sekundy?{metry:w.metry,roznica:w.metry-r.plan,procent:w.procent.metry,...skad}:null,
        ...(w&&r.sekundy?{naCzas:{sekundy:w.sekundy,procent:w.procent.sekundy,metry:w.metry,...skad}}:{})}
    })
  }
  // Dla reguł odznak: rodzaj biegu podany przez zawodnika albo wynikający z planu. Wpis bez rodzaju nie ma tu pozycji.
  const rodzajeBiegow=(p,s)=>new Map(strona(p,s).wpisy.filter(w=>w.grupa==='bieg'&&w.rodzaj).map(w=>[JSON.stringify([w.dostawca,w.id]),w.rodzaj]))
  return {projekcja,licz,dawneRodzaje,strona,realizacja,tydzienPlanu,wykonanieTreningu,przesunTrening,raportTreningow,rodzajeBiegow,zestaw,
    wlasnyTrening:(...a)=>terminy.zapiszWlasny(...a),decyzjaWlasna:(...a)=>terminy.decyzjaWlasna(...a)}
}
