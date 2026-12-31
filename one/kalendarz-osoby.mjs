import {data,dodaj,dzis,poniedzialek} from './plan-zawodnika.mjs'

// Jeden kalendarz osoby: zawodnika i trenera. Nic nie przechowuje i niczego nie zmienia: stawia na jednej osi to, co prowadzą plan (terminy.mjs),
// starty (samodzielny.mjs), dziennik wizyt One (platforma.mjs), Studio OS (studio/), zawody (zawody.mjs), konsultacje (konsultacje.mjs)
// i Miasto Dobra. Pyta tymi samymi poleceniami co ekrany, sesją tej osoby, więc nie pokaże niczego ponad nie. Zmianę robi się tam, gdzie wpis mieszka.
// Kto biega u trenera w jednej organizacji i ćwiczy w studiu w drugiej, ma jeden kalendarz: wpis z innej organizacji niesie jej nazwę.
const blad=kod=>Object.assign(Error('Sprawdź dzień kalendarza.'),{kod})
const godzina=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
const minuta=g=>Number(g.slice(0,2))*60+Number(g.slice(3))
// 403 i 404 znaczą, że ta część nie dotyczy osoby, na przykład klub bez studia. Zmiana dostępu zamyka całość. Każdy inny błąd to brak, o którym
// kalendarz mówi wprost, zamiast pokazać tydzień bez zajęć.
const czesci=brakuje=>(nazwa,fn)=>{
  try{fn()}catch(e){
    if([401,409].includes(e.kod))throw e
    if(![403,404].includes(e.kod))brakuje.push(nazwa)
  }
}
const NAZWA_GRUPY={bieg:'Bieg',rower:'Rower',sila:'Trening siłowy'}
const spotkanie=w=>({co:'konsultacja',id:w.id,wersja:w.wersja,dzien:w.dzien,godzina:godzina(w.od),koniec:godzina(w.od+w.minuty),minuty:w.minuty,nazwa:w.z?'Konsultacja · '+w.z:'Konsultacja z trenerem',forma:w.forma,stan:w.odwolal?'odwołana':'umówiona',...(w.odwolal?{odwolal:w.odwolal}:{}),...(w.zawodnik?{zawodnik:w.zawodnik}:{})})
// Tydzień w jednej organizacji, tej, w której otwarto sesję.
function tydzienTutaj(p,s,{od,koniec,teraz},{plan,starty,stanowiska,studio,konsultacje}){
  const wpisy=[],brakuje=[],tydzien=d=>d>=od&&d<=koniec,czesc=czesci(brakuje)
  czesc('plan',()=>{
    // Własny plan osoby, więc z opisem od trenera i z odcinkami. Do innej organizacji tej samej osoby idzie to samo, bo patrzy tylko ona.
    const t=plan(p,s,{od}),sprzeczny=new Set((t.sprzeczne??[]).flatMap(x=>x.id))
    for(const {id,data,typ,metry,minuty,stan,autor,opis,odcinki,wstrzymany,wykonanie:w} of t.jednostki)wpisy.push({co:'trening',id,dzien:data,godzina:null,nazwa:typ,metry:metry??null,minuty:minuty??null,stan,autor,...(wstrzymany?{wstrzymany:true}:{}),...(sprzeczny.has(id)?{sprzeczny:t.sprzeczne.find(x=>x.id.includes(id)).rodzaj}:{}),...(opis?{opis}:{}),...(odcinki?{odcinki}:{}),
      ...(w?.id?{zrobione:{metry:w.metry??null,sekundy:w.sekundy}}:{})})
    // To, co zrobione, a nie było w planie, też należy do tygodnia. Bez tego bieg spoza planu widział trener, a jego autor nie.
    for(const w of t.pozaPlanem??[])wpisy.push({co:'aktywnosc',id:w.dostawca+'/'+w.id,dzien:w.dzien,godzina:null,nazwa:w.rodzaj??NAZWA_GRUPY[w.grupa]??'Aktywność',metry:null,minuty:null,stan:'wykonany',zrobione:{metry:w.metry,sekundy:w.czas}})
  })
  czesc('starty',()=>{
    for(const w of starty(p,s,{}).starty)if(tydzien(w.dzien))wpisy.push({co:'start',id:w.id,dzien:w.dzien,godzina:null,nazwa:w.nazwa,metry:w.metry,stan:w.stan})
  })
  czesc('zajęcia w studiu',()=>{
    const w=p.wykonaj(s,'mojeWizyty',{grafik:true})
    for(const z of w.wpisy)if(z.data&&tydzien(z.data))wpisy.push({co:'zajecia',id:z.zajecia,dzien:z.data,godzina:z.godzina,nazwa:z.nazwa,stan:z.obecny?'obecny':z.data<teraz?'bez obecności':'zapisany'})
    for(const z of w.terminy)if(z.pozycja&&z.data&&tydzien(z.data))wpisy.push({co:'zajecia',id:z.zajecia,dzien:z.data,godzina:z.godzina,nazwa:z.nazwa,stan:'w kolejce',pozycja:z.pozycja})
    // Dziennik wizyt zna początek zajęć, a koniec zna grafik studia. Bez studia zostaje sam początek.
    if(studio&&wpisy.some(x=>x.co==='zajecia'))czesc('godziny zajęć',()=>{
      const kiedy=new Map(studio(p,s,{typ:'kalendarz',od,do:koniec}).map(z=>[z.id,z.do]))
      for(const x of wpisy)if(x.co==='zajecia'&&kiedy.has(x.id))x.koniec=godzina(kiedy.get(x.id))
    })
  })
  if(stanowiska)czesc('rezerwacje stanowisk',()=>{
    for(const r of stanowiska(p,s))if(tydzien(r.dzien))wpisy.push({co:'stanowisko',id:r.id,dzien:r.dzien,godzina:godzina(r.od),koniec:godzina(r.do),nazwa:r.stanowisko,stan:r.stan})
  })
  if(konsultacje)czesc('konsultacje',()=>{for(const w of konsultacje(p,s,od,koniec))wpisy.push(spotkanie(w))})
  return {wpisy,brakuje}
}
// Tydzień pracy w jednej organizacji. Przy zajęciach stoi liczba zapisanych, przy zawodach liczba podopiecznych, którzy na to pozwolili.
// Nazwisk uczestników i treści cudzych dzienników tu nie ma. Pracownik bez roli trenera wnosi tylko swoje zmiany i zajęcia, które sam prowadzi.
function tydzienPracy(p,s,{od,koniec,teraz},{studio,zawody,wydarzenia,konsultacje}){
  const wpisy=[],brakuje=[],tydzien=d=>d>=od&&d<=koniec,czesc=czesci(brakuje),trener=p.kontekst(s).rola==='trener'
  if(studio)czesc('grafik studia',()=>{
    const o=studio(p,s,{typ:'obiekt'}),nazwa=(l,id)=>l.find(x=>x.id===id)?.nazwa,wiele=o.lokalizacje.length>1
    const gdzie=(miejsce,sala)=>[wiele?nazwa(o.lokalizacje,miejsce):null,sala?nazwa(o.sale,sala):null].filter(Boolean).join(', ')||null
    for(const z of studio(p,s,{typ:'kalendarz',od,do:koniec}))if(z.moje||trener)wpisy.push({co:!z.moje?'grafik':z.rodzaj==='indywidualne'?'indywidualny':'prowadze',id:z.id,dzien:z.data,godzina:z.godzina,koniec:godzina(z.do),nazwa:z.nazwa,
      gdzie:gdzie(z.miejsce,z.sala),zapisani:z.zapisani,limit:z.limit,...(z.kolejka?{kolejka:z.kolejka}:{}),...(z.moje?z.zastepstwo?{zastepstwo:true}:{}:{prowadzi:z.prowadzi}),stan:z.odwolany?'odwołane':z.data<teraz?'za nami':'zaplanowane'})
    for(const z of studio(p,s,{typ:'zmiany',od,do:koniec}))if(z.moja)wpisy.push({co:'zmiana',id:z.id,dzien:z.dzien,godzina:godzina(z.od),koniec:godzina(z.do),nazwa:'Zmiana w studiu',gdzie:gdzie(z.lokalizacja),stan:z.dzien<teraz?'za nami':'zaplanowane'})
    if(trener)for(const w of studio(p,s,{typ:'wyzwania'}))if(w.od<=koniec&&w.do>=od)wpisy.push({co:'wydarzenie',id:'studio-'+w.id,dzien:w.od<od?od:w.od,do:w.do,godzina:null,nazwa:w.nazwa,gdzie:'wyzwanie studia',stan:w.do<teraz?'za nami':'trwa'})
  })
  if(trener){
    czesc('zawody',()=>{
      for(const w of zawody(p,s,{}).zawody)if(tydzien(w.dzien))wpisy.push({co:'zawody',id:w.id,dzien:w.dzien,godzina:null,nazwa:w.nazwa,gdzie:w.miejsce,zapisani:w.zapisani.length,stan:w.stan==='odwołane'?'odwołane':w.dzien<teraz?'za nami':'zaplanowane'})
    })
    czesc('konsultacje',()=>{for(const w of konsultacje(p,s,od,koniec))wpisy.push(spotkanie(w))})
    czesc('wydarzenia',()=>{
      for(const w of wydarzenia?.(p,s)??[])if(w.od<=koniec&&w.do>=od)wpisy.push({co:'wydarzenie',id:w.id,dzien:w.od<od?od:w.od,do:w.do,godzina:null,nazwa:w.nazwa,gdzie:w.gdzie??null,stan:w.do<teraz?'za nami':'trwa'})
    })
  }
  return {wpisy,brakuje}
}
// Dwa zobowiązania tej samej osoby naraz. Cudze zajęcia, kolejka i odwołany termin nie są zobowiązaniem, a prowadzenie zajęć w czasie własnej zmiany
// w tym samym miejscu to zwykły dzień pracy. Start nie ma godziny, więc przypomina o sobie, gdy tego dnia ktoś jeszcze czeka.
const ZAJMUJE=['prowadze','indywidualny','konsultacja','zmiana','zajecia','stanowisko'],WOLNE=['odwołane','odwołana','w kolejce','bez obecności','odwolana']
export function kolizje(wpisy){
  const wynik=[],zajete=wpisy.map((w,i)=>({w,i})).filter(({w})=>ZAJMUJE.includes(w.co)&&!WOLNE.includes(w.stan)&&w.godzina)
  const zakres=w=>{const a=minuta(w.godzina);return [a,w.koniec?minuta(w.koniec):a+1]}
  for(const [n,a] of zajete.entries())for(const b of zajete.slice(n+1)){
    if(a.w.dzien!==b.w.dzien)continue
    const [od,po]=zakres(a.w),[od2,po2]=zakres(b.w)
    if(od>=po2||od2>=po)continue
    if((a.w.co==='zmiana')!==(b.w.co==='zmiana')&&a.w.organizacja===b.w.organizacja&&['prowadze','indywidualny'].includes(a.w.co==='zmiana'?b.w.co:a.w.co))continue
    wynik.push({dzien:a.w.dzien,rodzaj:'godziny',wpisy:[a.i,b.i]})
  }
  for(const [i,w] of wpisy.entries())if(w.co==='start'&&['plan','zapisany'].includes(w.stan))for(const b of zajete)
    if(b.w.dzien===w.dzien&&['prowadze','indywidualny','konsultacja','zmiana'].includes(b.w.co))wynik.push({dzien:w.dzien,rodzaj:'start',wpisy:[i,b.i]})
  // Dzień wolny od trenera i własny trening albo ten sam trening zapisany przez obie osoby (terminy.mjs, sprzeczneDni).
  for(const [i,a] of wpisy.entries())if(a.sprzeczny&&a.autor==='trener')for(const [n,b] of wpisy.entries())
    if(b.sprzeczny===a.sprzeczny&&b.autor==='zawodnik'&&b.dzien===a.dzien&&b.organizacja===a.organizacja)wynik.push({dzien:a.dzien,rodzaj:a.sprzeczny,wpisy:[i,n]})
  return wynik.sort((a,b)=>a.dzien<b.dzien?-1:a.dzien>b.dzien?1:0)
}
// inne(fn,role): wywołuje fn sesją tej samej osoby w każdej innej jej roli z podanych (tozsamosc.mjs). Domyślnie takich nie ma.
export function kalendarzOsoby(p,s,q,{inne=()=>[],...zrodla}){
  const k=p.kontekst(s),pola=Object.keys(q??{}).join(),praca=k.rola==='trener'
  if(!praca&&k.rola!=='zawodnik'||k.zablokowane)throw blad(403)
  if(pola!==''&&(pola!=='od'||!data(q.od)))throw blad(400)
  const teraz=dzis(),od=poniedzialek(q?.od??teraz),kiedy={od,koniec:dodaj(od,6),teraz}
  // Trener dostaje przy każdym wpisie organizację i rolę, w której ten wpis go dotyczy. Zawodnik tylko nazwę innej organizacji, jak dotąd.
  const podpis=(x,w)=>{
    const {nazwa,rola}=x===s?k:p.kontekst(x),dopisz=y=>praca?{...y,organizacja:nazwa,rola:rola==='zawodnik'?'zawodnik':'trener',tutaj:x===s}:x===s?y:{...y,organizacja:nazwa}
    return {wpisy:w.wpisy.map(dopisz),brakuje:x===s?w.brakuje:w.brakuje.map(b=>b+' ('+nazwa+')')}
  }
  const tydzien=x=>podpis(x,p.kontekst(x).rola==='zawodnik'?tydzienTutaj(p,x,kiedy,zrodla):tydzienPracy(p,x,kiedy,zrodla))
  const tu=tydzien(s),dalej=inne(x=>{
    // Dostęp do tamtej organizacji mógł skończyć się przed chwilą. Wtedy jej wpisów po prostu nie ma, a ten kalendarz działa.
    try{return tydzien(x)}
    catch(e){if([401,403,409].includes(e.kod))return {wpisy:[],brakuje:[]};throw e}
  },praca?['trener','pracownik','zawodnik']:['zawodnik'])
  // Trening nie ma godziny, więc stoi na początku dnia, a start i zawody przed nim.
  const kolej={start:0,zawody:0,wydarzenie:1,trening:2,aktywnosc:2},wpisy=[tu,...dalej].flatMap(x=>x.wpisy),bez=w=>kolej[w.co]??3
  wpisy.sort((a,b)=>a.dzien<b.dzien?-1:a.dzien>b.dzien?1:bez(a)-bez(b)||(a.godzina??'').localeCompare(b.godzina??''))
  // Ta sama osoba może być trenerem i pracownikiem w jednym studiu. Zmiana albo zajęcia z obu ról to jeden wpis.
  const jeden=praca?wpisy.filter((w,i)=>!['zmiana','prowadze','indywidualny'].includes(w.co)||wpisy.findIndex(x=>x.id===w.id&&x.organizacja===w.organizacja&&['zmiana','prowadze','indywidualny'].includes(x.co))===i):wpisy
  return {od,do:kiedy.koniec,dzis:teraz,wpisy:jeden,kolizje:kolizje(jeden),brakuje:[tu,...dalej].flatMap(x=>x.brakuje)}
}
