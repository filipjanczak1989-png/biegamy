import {dzis,data,dodaj} from './plan-zawodnika.mjs'
import {nazwaOk,tempoOk} from './samodzielny.mjs'

// Kalendarz zawodów organizacji, zapisy, wyniki i statystyki startów. Zapis i wynik to pola startu z samodzielny.mjs, a nie osobna lista.
// Zapis jest deklaracją w One: nie zgłasza nikogo u organizatora. Wynik wpisuje zawodnik, więc nigdzie nie nazywamy go oficjalnym.
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź dane zawodów.'),{kod})
}
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const ID=/^[a-f0-9]{32}$/,DAWNE='dawne/',ZAWODOW=500,WSTECZ=30,OKNO=56
const liczba=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b
const STANY=['plan','zapisany','ukończony','DNF','DNS','rezygnacja'],PO_STARCIE=['ukończony','DNF','DNS']
export function stronaOk(t){
  if(typeof t!=='string'||t.length>300||/[\s\u0000-\u001f\u007f]/.test(t))return false
  try{const u=new URL(t);return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.')}catch{return false}
}
const suma=(l,f)=>l.reduce((n,x)=>n+(f(x)??0),0)

export function zawody(db,{terminy,plan,starty,rekordy}){
  // Bez autora: wpis należy do organizacji i nie ma w nim danych osób.
  db.exec(`CREATE TABLE IF NOT EXISTS zawody(
    org TEXT NOT NULL,id TEXT NOT NULL,wersja INTEGER NOT NULL,nazwa TEXT NOT NULL,dzien TEXT NOT NULL,miejsce TEXT,dystanse TEXT NOT NULL CHECK(json_valid(dystanse)),strona TEXT,
    stan TEXT NOT NULL CHECK(stan IN ('ogłoszone','odwołane')),zapisano INTEGER NOT NULL,PRIMARY KEY(org,id)
  ) STRICT`)
  const od=db.prepare('SELECT * FROM zawody WHERE org=? AND dzien>=? ORDER BY dzien,id'),jeden=db.prepare('SELECT * FROM zawody WHERE org=? AND id=?')
  const ile=db.prepare('SELECT count(*) n FROM zawody WHERE org=?'),zapisz=db.prepare('INSERT OR REPLACE INTO zawody VALUES(?,?,?,?,?,?,?,?,?,?)')
  const maDawne=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='dawne_wydarzenia'")
  const zOne=w=>({id:w.id,wersja:w.wersja,nazwa:w.nazwa,dzien:w.dzien,miejsce:w.miejsce,dystanse:JSON.parse(w.dystanse),strona:w.strona,stan:w.stan,skad:'one'})
  // Zawody przeniesione z BiegaMy.run stoją w tym samym kalendarzu, tylko do odczytu.
  const zDawnych=w=>{const d=JSON.parse(w.dane);return {id:DAWNE+w.id,wersja:0,nazwa:d.nazwa,dzien:w.dzien,miejsce:d.miejsce??null,dystanse:d.metry?[d.metry]:[],strona:stronaOk(d.strona)?d.strona:null,stan:'ogłoszone',skad:'dawne'}}
  function wydarzenie(org,id){
    const w=typeof id==='string'&&!id.startsWith(DAWNE)&&jeden.get(org,id)
    if(w)return zOne(w)
    const d=typeof id==='string'&&id.startsWith(DAWNE)&&maDawne.get()&&db.prepare("SELECT id,dzien,dane FROM dawne_wydarzenia WHERE org=? AND rodzaj='zawody' AND id=?").get(org,id.slice(DAWNE.length))
    return d?zDawnych(d):null
  }
  const lista=(org,dzien)=>[...od.all(org,dzien).map(zOne),...(maDawne.get()?db.prepare("SELECT id,dzien,dane FROM dawne_wydarzenia WHERE org=? AND rodzaj='zawody' AND dzien>=? ORDER BY dzien,id LIMIT ?").all(org,dzien,ZAWODOW).map(zDawnych):[])]
    .sort((a,b)=>a.dzien<b.dzien?-1:a.dzien>b.dzien?1:a.id<b.id?-1:1)

  function kalendarzZawodow(p,s,q){
    const k=p.kontekst(s),trener=k.rola==='trener'
    wymagaj((trener||k.rola==='zawodnik')&&!k.zablokowane,403)
    wymagaj(klucze(q))
    const t=dzis(),l=lista(k.org,trener?dodaj(t,-WSTECZ):t)
    if(!trener){
      const moje=new Map(starty.wiersze(k.org,k.konto).filter(w=>w.zawody).map(w=>[w.zawody,{id:w.id,stan:w.stan}]))
      return {dzis:t,zawody:l.map(w=>({...w,moj:moje.get(w.id)??null}))}
    }
    // Trener widzi zapisanych podopiecznych, a nie całą listę: tylko starty z okresu ich obecnej zgody na plan.
    const zapisani=p.wykonaj(s,'plan',{}).osoby.flatMap(a=>{
      const odbiorca=terminy.odbiorcaPlanu(p,s,a.id)
      return odbiorca?starty.wiersze(k.org,a.id).filter(w=>w.zawody&&w.odbiorca===odbiorca).map(w=>({zawody:w.zawody,nazwa:p.nazwaPodopiecznego(s,a.id),metry:w.metry,stan:w.stan})):[]
    })
    return {dzis:t,zawody:l.map(w=>({...w,zapisani:zapisani.filter(x=>x.zawody===w.id).map(({zawody:_,...x})=>x)}))}
  }
  const TRESC=['nazwa','dzien','miejsce','dystanse','strona','stan']
  function zapiszZawody(p,s,q){
    const k=p.kontekst(s)
    wymagaj(k.rola==='trener'&&!k.zablokowane,403)
    wymagaj(klucze(q,'id','wersja',...TRESC)&&typeof q.id==='string'&&ID.test(q.id)&&liczba(q.wersja,0,1e9)&&['ogłoszone','odwołane'].includes(q.stan))
    wymagaj(nazwaOk(q.nazwa,120)&&data(q.dzien)&&(q.miejsce===null||nazwaOk(q.miejsce,120))&&(q.strona===null||stronaOk(q.strona)))
    wymagaj(Array.isArray(q.dystanse)&&q.dystanse.length<=12&&q.dystanse.every((m,i)=>liczba(m,100,1000000)&&(!i||m>q.dystanse[i-1])))
    return starty.transakcja(()=>{
      const w=jeden.get(k.org,q.id),byl=w&&zOne(w)
      if(byl&&byl.wersja===q.wersja+1&&TRESC.every(n=>JSON.stringify(byl[n])===JSON.stringify(q[n])))return {wersja:byl.wersja,ponowienie:true}
      wymagaj((byl?.wersja??0)===q.wersja,409)
      wymagaj(byl||ile.get(k.org).n<ZAWODOW,413)
      wymagaj(byl||q.dzien>=dodaj(dzis(),-WSTECZ))
      zapisz.run(k.org,q.id,q.wersja+1,q.nazwa,q.dzien,q.miejsce,JSON.stringify(q.dystanse),q.strona,q.stan,Date.now())
      return {wersja:q.wersja+1,ponowienie:false}
    })
  }

  // Zapis tworzy zwykły start na koncie zawodnika. Od tej chwili ma on te same przygotowania, cel i wynik co start dodany samemu.
  function zapiszSie(p,s,q){
    const k=starty.zawodnik(p,s)
    wymagaj(klucze(q,'id','zawody','metry','cel')&&typeof q.id==='string'&&ID.test(q.id)&&liczba(q.metry,100,1000000)&&(q.cel===null||Number.isSafeInteger(q.cel)&&tempoOk(q.metry,q.cel)))
    return starty.transakcja(()=>{
      const moje=starty.wiersze(k.org,k.konto),byl=moje.find(w=>w.id===q.id)
      if(byl){wymagaj(byl.zawody===q.zawody&&byl.metry===q.metry&&byl.cel===q.cel&&byl.wersja===1,409);return {wersja:1,ponowienie:true}}
      const z=wydarzenie(k.org,q.zawody)
      wymagaj(z,404)
      wymagaj(z.stan==='ogłoszone'&&z.dzien>=dzis()&&!moje.some(w=>w.zawody===q.zawody),409)
      wymagaj(!z.dystanse.length||z.dystanse.includes(q.metry))
      wymagaj(moje.length<starty.LIMIT,413)
      starty.zapisz({org:k.org,konto:k.konto,id:q.id,wersja:1,zawody:z.id,nazwa:z.nazwa,dzien:z.dzien,metry:q.metry,cel:q.cel,stan:'zapisany',wynik:null,odbiorca:terminy.odbiorcaPlanu(p,s,k.konto)})
      return {wersja:1,ponowienie:false}
    })
  }
  const zmien=(p,s,q,nowy)=>{
    const k=starty.zawodnik(p,s)
    wymagaj(typeof q?.id==='string'&&ID.test(q.id)&&liczba(q.wersja,1,1e9))
    return starty.transakcja(()=>{
      const byl=starty.wiersze(k.org,k.konto).find(w=>w.id===q.id)
      wymagaj(byl,404)
      const n=nowy(byl,k)
      if(byl.wersja===q.wersja+1&&Object.keys(n).every(x=>byl[x]===n[x]))return {wersja:byl.wersja,ponowienie:true}
      wymagaj(byl.wersja===q.wersja,409)
      starty.zapisz({...byl,...n,wersja:q.wersja+1,odbiorca:terminy.odbiorcaPlanu(p,s,k.konto)})
      return {wersja:q.wersja+1,ponowienie:false}
    })
  }
  // Ukończenie bez czasu jest dozwolone: wtedy start liczy się jako ukończony, ale nie wchodzi do porównań ani rekordów.
  function zapiszWynik(p,s,q){
    wymagaj(klucze(q,'id','wersja','stan','wynik')&&STANY.includes(q.stan)&&(q.wynik===null||q.stan==='ukończony'&&Number.isSafeInteger(q.wynik)))
    return zmien(p,s,q,byl=>{
      wymagaj(!PO_STARCIE.includes(q.stan)||byl.dzien<=dzis(),409)
      wymagaj(q.wynik===null||tempoOk(byl.metry,q.wynik))
      return {stan:q.stan,wynik:q.wynik}
    })
  }
  // Zmiana terminu w kalendarzu nie przestawia startu sama. Zawodnik widzi różnicę i przyjmuje nowy termin.
  function przyjmijTermin(p,s,q){
    wymagaj(klucze(q,'id','wersja'))
    return zmien(p,s,q,(byl,k)=>{
      const z=byl.zawody&&wydarzenie(k.org,byl.zawody)
      wymagaj(z&&z.stan==='ogłoszone'&&['plan','zapisany'].includes(byl.stan),409)
      return {nazwa:z.nazwa,dzien:z.dzien}
    })
  }
  // Co zmieniło się w kalendarzu od zapisu. Tylko dla startów, które jeszcze czekają.
  function zmiana(w){
    const z=w.zawody&&['plan','zapisany'].includes(w.stan)?wydarzenie(w.org,w.zawody):null
    return z&&(z.stan!=='ogłoszone'||z.dzien!==w.dzien)?{stan:z.stan,dzien:z.dzien}:null
  }

  const osoba=(p,s,q,...pola)=>{
    const {cel,...reszta}=q??{}
    wymagaj(klucze(reszta,...pola))
    return plan.strona(p,s,cel)
  }
  const lat=d=>d.slice(0,4)
  function statystykiStartow(p,s,q){
    const z=osoba(p,s,q),t=dzis(),l=starty.widoczne(p,s,z)
    // Czas potwierdzony przez organizatora w BiegaMy.run. Pomijamy, gdy ten sam start jest już w One.
    const dawne=z.trener||!maDawne.get()?[]:db.prepare("SELECT id,dzien,dane FROM dawne WHERE org=? AND konto=? AND rodzaj='wynik'").all(z.k.org,z.konto).map(w=>({...w,d:JSON.parse(w.dane)}))
      .filter(({d})=>d.oficjalny>0&&d.metry>0&&!(d.zawody&&l.some(w=>w.zawody===DAWNE+d.zawody))).map(({dzien,d})=>({nazwa:d.nazwa??'Zawody',dzien,metry:d.metry,stan:'ukończony',wynik:d.oficjalny,cel:null,skad:'organizator'}))
    const wszystkie=[...l.map(({id,nazwa,dzien,metry,stan,wynik,cel})=>({id,nazwa,dzien,metry,stan,wynik,cel,skad:'zawodnik'})),...dawne].sort((a,b)=>a.dzien<b.dzien?-1:a.dzien>b.dzien?1:a.wynik-b.wynik)
    const odbyte=wszystkie.filter(w=>PO_STARCIE.includes(w.stan)),zCzasem=odbyte.filter(w=>w.wynik)
    const dystanse=[...new Set(zCzasem.map(w=>w.metry))].sort((a,b)=>a-b).map(metry=>{
      const x=zCzasem.filter(w=>w.metry===metry),najlepszy=Math.min(...x.map(w=>w.wynik))
      return {metry,najlepszy,ostatni:x.at(-1).wynik,...(x.length>1?{zmiana:x.at(-1).wynik-x.at(-2).wynik}:{}),starty:x.map(({metry:_,stan:_s,...w})=>w)}
    })
    const lata=[...new Set(odbyte.map(w=>lat(w.dzien)))].sort().reverse().map(rok=>{
      const x=odbyte.filter(w=>lat(w.dzien)===rok),n=st=>x.filter(w=>w.stan===st),cele=n('ukończony').filter(w=>w.cel&&w.wynik)
      return {rok,ukonczone:n('ukończony').length,dnf:n('DNF').length,dns:n('DNS').length,metry:suma(n('ukończony'),w=>w.metry),celow:cele.length,osiagniete:cele.filter(w=>w.wynik<=w.cel).length}
    })
    return {dzis:t,dystanse,lata,bezCzasu:odbyte.filter(w=>w.stan==='ukończony'&&!w.wynik).length,bezWyniku:l.filter(w=>w.dzien<t&&['plan','zapisany'].includes(w.stan)).length,
      rekordy:rekordy(p,s,z).filter(r=>r.wyniki.length).map(r=>({dystans:r.dystans,...r.wyniki[0]})),bieganie:bieganie(z.wpisy,t),...(z.trener?{podopieczny:p.nazwaPodopiecznego(s,z.konto)}:{})}
  }
  // Ten rok do dziś i poprzedni do tego samego dnia. Okres sprzed pierwszego wpisu w dzienniku to brak danych, a nie zero.
  function bieganie(wpisy,t){
    const biegi=wpisy.filter(w=>w.grupa==='bieg'&&w.dzien<=t),pierwszy=wpisy.map(w=>w.dzien).sort()[0]
    if(!pierwszy)return null
    const rok=lat(t),pop=String(Number(rok)-1),czesc=(a,b)=>{
      if(b<pierwszy)return null
      const x=biegi.filter(w=>w.dzien>=a&&w.dzien<=b)
      return {biegow:x.length,metry:suma(x,w=>w.metry),czas:suma(x,w=>w.czas),bezDystansu:x.filter(w=>w.metry==null).length}
    }
    const miesiace=Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0')).map(m=>({miesiac:m,teraz:rok+'-'+m>t.slice(0,7)?null:czesc(rok+'-'+m+'-01',rok+'-'+m+'-31'),poprzednio:czesc(pop+'-'+m+'-01',pop+'-'+m+'-31')}))
    return {rok,pop,pierwszy,teraz:czesc(rok+'-01-01',t),poprzednio:czesc(pop+'-01-01',pop+t.slice(4)),miesiace}
  }
  // Dwa własne starty na tym samym dystansie. Kilometry z ośmiu tygodni przed startem tylko wtedy, gdy dziennik obejmuje cały ten czas.
  function porownajStarty(p,s,q){
    const z=osoba(p,s,q,'a','b'),l=starty.widoczne(p,s,z),pierwszy=z.wpisy.map(w=>w.dzien).sort()[0]
    const [a,b]=[q.a,q.b].map(id=>l.find(w=>w.id===id))
    wymagaj(a&&b,404)
    wymagaj(a!==b&&a.metry===b.metry&&a.wynik&&b.wynik)
    const opis=w=>{
      const start=dodaj(w.dzien,-OKNO),x=z.wpisy.filter(y=>y.grupa==='bieg'&&y.dzien>=start&&y.dzien<w.dzien)
      return {id:w.id,nazwa:w.nazwa,dzien:w.dzien,wynik:w.wynik,cel:w.cel,tempo:Math.round(w.wynik/w.metry*1000),
        przed:pierwszy&&pierwszy<=start?{biegow:x.length,metry:suma(x,y=>y.metry),najdluzszy:Math.max(0,...x.map(y=>y.metry??0))}:null}
    }
    return {metry:a.metry,tygodni:OKNO/7,starty:[a,b].sort((x,y)=>x.dzien<y.dzien?-1:1).map(opis)}
  }
  return {zmiana,polecenia:{kalendarzZawodow,zapiszZawody,zapiszSie,zapiszWynik,przyjmijTermin,statystykiStartow,porownajStarty}}
}
