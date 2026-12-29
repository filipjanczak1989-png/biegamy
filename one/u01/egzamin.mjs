// U-01 „zero czasu ruchu”: egzamin obliczeń i prawdziwego serwera One. Dane wyłącznie syntetyczne. Wartości oczekiwane pochodzą z wzorzec.mjs.
import * as W from './wzorzec.mjs'
import * as forma from '../forma.mjs'
import {okresy} from '../nauka-okresow.mjs'
import {rozklad} from '../nauka.mjs'
import {podsumujImporty} from '../dziennik.mjs'
import {tempoBiegu} from '../rodzaje.mjs'
import {podsumujFit,podsumujGpx} from '../lapy.mjs'
import {opisAktywnosci} from '../convergence/intervals.mjs'
import {swiat} from '../convergence/swiat-fit.mjs'

const J=x=>JSON.stringify(x,(k,v)=>typeof v==='number'&&!Number.isFinite(v)?String(v):v),DOBA=86400000
const dodaj=(d,n)=>new Date(Date.parse(d)+n*DOBA).toISOString().slice(0,10)
const pon=d=>dodaj(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7))
const wiersz=(l,nr,nazwa,warstwa,miara,oczekiwane,wynik)=>l.push({nr,nazwa,warstwa,miara,oczekiwane:J(oczekiwane),wynik:J(wynik),zgodne:J(oczekiwane)===J(wynik)})
const proba=f=>{try{return f()}catch(e){return 'błąd: '+e.message}}
// Dziennik One przyjmuje tylko taki pomiar. Podsumowanie dziennika sprawdzamy na przypadkach, które mogły do niego trafić.
const dziennikowy=w=>Number.isSafeInteger(w.metry)&&w.metry>0&&Number.isSafeInteger(w.czas)&&w.czas>0&&(w.ruch==null||Number.isSafeInteger(w.ruch)&&w.ruch>=0&&w.ruch<=w.czas)
// Ten sam przypadek zapisany „po ludzku”: bieg bez ważnego pomiaru ruchu nie ma tego pola wcale. Wynik produktu musi być identyczny.
const bezPola=w=>{if(W.maPomiar(w))return w;const {ruch,...k}=w;return k}
const grupuj=(wpisy,klucz)=>{const m=new Map();for(const w of wpisy)m.set(klucz(w.dzien),[...(m.get(klucz(w.dzien))??[]),w]);return m}

export function obliczenia(){
  const l=[]
  for(const p of W.macierz()){
    const z=(miara,ocz,f)=>wiersz(l,p.nr,p.nazwa,'obliczenia',miara,ocz,proba(f)),b=p.wpisy.filter(w=>w.grupa==='bieg')
    z('punkty każdego treningu',p.wpisy.map(W.punkty),()=>p.wpisy.map(forma.punkty))
    if(p.reka){
      z('punkty policzone ręcznie',p.reka.punkty,()=>p.wpisy.map(forma.punkty))
      z('tempo spokojne policzone ręcznie (s/km)',p.reka.tempo,()=>forma.profil(p.wpisy,W.DZIS).tempoSpokojne?.tempo??null)
    }
    const pierwszy=p.wpisy.map(w=>w.dzien).sort()[0],start=pon(pierwszy)===pierwszy?pierwszy:dodaj(pon(pierwszy),7),wOknie=p.wpisy.filter(w=>w.dzien>=start&&w.dzien<=dodaj(pon(W.DZIS),-1))
    z('profil: tempo spokojne',W.tempoSpokojne(wOknie),()=>forma.profil(p.wpisy,W.DZIS).tempoSpokojne)
    for(const [skala,klucz] of [['tydzien',pon],['miesiac',d=>d.slice(0,7)+'-01']]){
      const ocz=[...grupuj(p.wpisy,klucz)].sort().map(([od,w])=>[od,W.czasBiegow(w),W.tempoSpokojne(w),W.obciazenie(w)])
      z('okresy ('+skala+'): czas biegów, tempo spokojne, obciążenie',ocz,()=>okresy({wpisy:p.wpisy,dzis:W.DZIS,skala,ile:20}).filter(t=>t.obciazenie.treningi).map(t=>[t.od,t.bieg.czas,t.tempoSpokojne,t.obciazenie]))
    }
    z('forma: treningi wstrzymujące wskaźnik z powodu czasu',p.wpisy.filter(w=>W.WAGA[w.rodzaj]!==undefined&&W.punkty(w)===null).map(w=>w.id).sort(),()=>forma.forma(p.wpisy,[],W.DZIS).braki.filter(x=>x.co==='czas').map(x=>x.id).sort())
    z('tempo każdego biegu (s/km, przed zaokrągleniem)',b.filter(w=>w.metry>0&&dziennikowy(w)).map(w=>W.sekundy(w)/w.metry*1000),()=>b.filter(w=>w.metry>0&&dziennikowy(w)).map(tempoBiegu))
    if(b.every(dziennikowy)){const d=b.map(w=>({...w,ruch:w.ruch??null}));z('podsumowanie dziennika: czas ruchu, tempo w ruchu, km/h',W.raport(d),()=>podsumujImporty(d))}
    else wiersz(l,p.nr,p.nazwa,'obliczenia','podsumowanie dziennika','nie dotyczy: dziennik odrzuca taki zapis','nie dotyczy: dziennik odrzuca taki zapis')
    // Egzamin III dodał licznik odrzuconych pól (pomiarSpokojnych.odrzucone). Zły czas ruchu liczy się w nim jako odrzucenie, a brak pola nie,
    // więc ten jeden licznik wypada z porównania. Każda liczba sportowa dalej musi być taka sama.
    const bezLicznika=x=>JSON.parse(JSON.stringify(x,(k,v)=>k==='odrzucone'?undefined:v))
    const czysty=p.wpisy.map(bezPola),obraz=w=>bezLicznika([forma.profil(w,W.DZIS),okresy({wpisy:w,dzis:W.DZIS,skala:'tydzien',ile:20}),okresy({wpisy:w,dzis:W.DZIS,skala:'miesiac',ile:3}),forma.tygodnie(w,W.DZIS),forma.forma(w,[],W.DZIS)])
    z('to samo co zapis bez pola „ruch”',proba(()=>obraz(czysty)),()=>obraz(p.wpisy))
  }
  // Rozkład intensywności i forma potrzebują dłuższej historii niż trzy biegi.
  const dni=n=>Array.from({length:n},(_,i)=>dodaj(W.DZIS,-i)),seria=(n,f)=>dni(n).map((d,i)=>({grupa:'bieg',rodzaj:i%7===2?'Interwały':i%7===5?'Tempo':'Spokojny',dzien:d,metry:8000+i*10,czas:2700+i,ruch:2400+i,dostawca:'reczny',id:d,...f(i)}))
  for(const [nr,nazwa,f] of [['R01','rozkład intensywności: 8 biegów, zero ruchu w spokojnym',i=>i===1?{ruch:0}:{}],['R02','rozkład intensywności: 8 biegów, zero ruchu w interwałach',i=>i===2?{ruch:0}:{}],['R03','rozkład intensywności: 8 biegów, wszystkie z zerem ruchu',()=>({ruch:0})],['R04','rozkład intensywności: 8 biegów, jeden bez obu czasów',i=>i===3?{ruch:0,czas:0}:{}]]){
    const s=seria(8,f),r=proba(()=>rozklad(s,dodaj(W.DZIS,-27),W.DZIS))
    wiersz(l,nr,nazwa,'obliczenia','rozkład: liczba biegów i sekundy',W.rozklad(s),r?.stan==='policzone'?{biegow:r.biegow,sekundy:r.sekundy}:r?.stan==='za mało danych'?null:r)
  }
  for(const [nr,nazwa,f] of [['F01','forma z 50 dni: zero ruchu w jednym biegu',i=>i===4?{ruch:0}:{}],['F02','forma z 50 dni: zero ruchu w co trzecim biegu',i=>i%3===0?{ruch:0}:{}],['F03','forma z 50 dni: zero ruchu wczoraj i dziś',i=>i<2?{ruch:0}:{}]]){
    const s=seria(50,f),a=proba(()=>forma.forma(s,[],W.DZIS)),b=proba(()=>forma.forma(s.map(bezPola),[],W.DZIS))
    wiersz(l,nr,nazwa,'obliczenia','forma: stan i liczba braków',{stan:'policzona',brakow:0},{stan:a?.stan,brakow:a?.brakow})
    wiersz(l,nr,nazwa,'obliczenia','forma: CTL, ATL, TSB jak przy zapisie bez pola „ruch”',b?.dzis??null,a?.dzis??null)
  }
  // Źródła: co naprawdę wychodzi z czytników, zanim trafi do dziennika.
  const lap=(start,ms,ruch,cm)=>[start,ms,ruch,cm,null,null,null,null,null],T0=Math.round((Date.parse('2026-12-11T07:00:00Z')-Date.UTC(1989,11,31))/1000)
  const fit=proba(()=>podsumujFit([lap(T0,1650000,0,500000),lap(T0+1650,1650000,0,500000)]))
  wiersz(l,'Z01','plik FIT: okrążenia z zerowym stoperem','źródło','pomiar z pliku (metry, czas, ruch)',[10000,3300,null],[fit?.metry,fit?.czas,fit?.ruch])
  wiersz(l,'Z01','plik FIT: okrążenia z zerowym stoperem','źródło','tempo biegu z takiego pomiaru (s/km)',330,proba(()=>tempoBiegu({metry:fit.metry,czas:fit.czas,ruch:fit.ruch})))
  wiersz(l,'Z01','plik FIT: okrążenia z zerowym stoperem','źródło','punkty obciążenia',83,proba(()=>forma.punkty({rodzaj:'Spokojny',czas:fit.czas,ruch:fit.ruch})))
  const fit2=proba(()=>podsumujFit([lap(T0,1650000,1500000,500000),lap(T0+1650,1650000,1500000,500000)]))
  wiersz(l,'Z02','plik FIT: stoper 50:00 przy 55:00 całkowitych','źródło','pomiar z pliku (metry, czas, ruch)',[10000,3300,3000],[fit2?.metry,fit2?.czas,fit2?.ruch])
  const gpx=proba(()=>podsumujGpx([[T0,3300000,null,1000000,null,null,null,null,null]]))
  wiersz(l,'Z03','ślad GPX / TCX: bez stopera','źródło','pomiar ze śladu (metry, czas, ruch)',[10000,3300,null],[gpx?.metry,gpx?.czas,gpx?.ruch??null])
  const icu=x=>proba(()=>{const w=opisAktywnosci({id:'i1',type:'Run',source:'GARMIN_CONNECT',device_name:'Zegarek probny',timezone:'Europe/Warsaw',start_date:'2026-12-11T07:00:00Z',start_date_local:'2026-12-11T08:00:00',distance:10000,stream_types:['time','distance'],name:'Bieg',...x},Date.parse('2026-12-23T17:00:00Z'));return w&&[w.metry,w.czas,w.ruch]})
  wiersz(l,'Z04','zegarek (Intervals): moving_time 0','źródło','pomiar z zegarka (metry, czas, ruch)',[10000,3300,null],icu({moving_time:0,elapsed_time:3300}))
  wiersz(l,'Z05','zegarek (Intervals): moving_time 3000','źródło','pomiar z zegarka (metry, czas, ruch)',[10000,3300,3000],icu({moving_time:3000,elapsed_time:3300}))
  wiersz(l,'Z06','zegarek (Intervals): moving_time większy od elapsed_time','źródło','pomiar z zegarka (metry, czas, ruch)',[10000,3400,3400],icu({moving_time:3400,elapsed_time:3300}))
  wiersz(l,'Z07','zegarek (Intervals): brak moving_time','źródło','pomiar z zegarka (metry, czas, ruch)',[10000,3300,null],icu({elapsed_time:3300}))
  wiersz(l,'Z08','Strava przez Intervals: aktywność pomijana (warunki API)','źródło','pomiar z zegarka',null,icu({moving_time:3000,elapsed_time:3300,source:'STRAVA'}))
  return l
}

const chwila=t=>Date.parse(t.length===10?t+'T07:00:00Z':t)
function osoba(x,sesja){
  const {s}=x,wersja=async()=>(await s.ok('porownaj',{},sesja)).wersja,o={sesja,
    bieg:async(kiedy,q={})=>s.ok('zapiszReczny',{utc:chwila(kiedy),metry:10000,czas:3000,rodzaj:'Spokojny',wersja:await wersja(),potwierdzam:true,...q},sesja),
    odmowa:async q=>(await s.post('zapiszReczny',{utc:chwila('2026-12-15'),metry:10000,czas:3000,rodzaj:'Spokojny',wersja:await wersja(),potwierdzam:true,...q},sesja)).s,
    popraw:async(id,operacja,dane={})=>s.ok('koryguj',{id,dostawca:'reczny',wersja:await wersja(),operacja,...dane},sesja),
    // Jeden obraz tego, co serwer liczy z czasu ruchu: profil, tydzień 7–13 grudnia w trendach i w tygodniach analizy, forma.
    obraz:async(cel)=>{
      const q=cel?{cel}:{},a=await s.ok('analiza',q,sesja),t=(await s.ok('trendy',{...q,skala:'tydzien',ile:3},sesja)).okresy.find(o=>o.od==='2026-12-07'),m=(await s.ok('trendy',{...q,skala:'miesiac',ile:1},sesja)).okresy[0]
      const r=(await s.ok('raportOkresu',{...q,rodzaj:'zakres',od:'2026-12-07',do:'2026-12-13'},sesja)).okres,tyg=a.tygodnie.find(o=>o.od==='2026-12-07')
      return {tempoSpokojne:a.profil?.tempoSpokojne??null,tydzien:{czas:t.bieg.czas,metry:t.bieg.metry,tempoSpokojne:t.tempoSpokojne,punkty:t.obciazenie.punkty,bezPunktow:t.obciazenie.bezPunktow},
        miesiac:{czas:m.bieg.czas,tempoSpokojne:m.tempoSpokojne,punkty:m.obciazenie.punkty},analiza:{punkty:tyg.punkty,bezPunktow:tyg.bezPunktow},zakres:{punkty:r.obciazenie.punkty,bezPunktow:r.obciazenie.bezPunktow},brakiCzasu:a.forma.braki.filter(b=>b.co==='czas').length}
    },
    analiza:async()=>s.ok('analiza',{},sesja),
    wieslaw:async(tekst='Jakie mam tempo spokojne?')=>(await s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},sesja)).tresc}
  return o
}
// profil=false: biegi leżą w niepełnym pierwszym tygodniu dziennika, którego profil z założenia nie liczy.
// Oczekiwany obraz z listy biegów tygodnia 7–13 grudnia (te same biegi są jedynymi w grudniu i w oknie profilu).
const obraz=(l,profil=true)=>{const o=W.obciazenie(l),ts=W.tempoSpokojne(l);return {tempoSpokojne:profil?ts:null,tydzien:{czas:W.czasBiegow(l),metry:l.reduce((n,w)=>n+w.metry,0),tempoSpokojne:ts,punkty:o.punkty,bezPunktow:o.bezPunktow},
  miesiac:{czas:W.czasBiegow(l),tempoSpokojne:ts,punkty:o.punkty},analiza:{punkty:o.punkty,bezPunktow:o.bezPunktow},zakres:{punkty:o.punkty,bezPunktow:o.bezPunktow},brakiCzasu:l.filter(w=>W.punkty(w)===null).length}}
const B=(dzien,x={})=>({grupa:'bieg',rodzaj:'Spokojny',dzien,metry:10000,czas:3000,ruch:3000,...x})
const zegarowo=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+'/km'
const BETA={srodowisko:{beta:'Zamknięta Beta'}}
const scena=async t=>{const x=await swiat(t,BETA);return [x,osoba(x,await x.wejdz('ania'))]}
const zapisz=async(a,l)=>{const id=[];for(const w of l)id.push((await a.bieg(w.kiedy??w.dzien,{metry:w.metry,czas:w.czas,rodzaj:w.rodzaj,...(w.ruch===undefined?{}:{ruch:w.ruch})})).id);return id}
const DYR=[B('2026-12-07'),B('2026-12-09'),B('2026-12-11',{ruch:0})]

// Każdy scenariusz: (t, z) gdzie z(miara, oczekiwane, wynik) dopisuje wiersz.
export const SERWER={}
const rozmowa=async(z,a,tempo)=>{const tr=await a.wieslaw();z('Wiesław: tempo spokojne w odpowiedzi',tempo===null?'bez tempa':zegarowo(tempo),tempo===null?(/\d:\d\d\/km \(\d+ bieg/.test(tr)?tr:'bez tempa'):(tr.match(/tempo spokojne[^.]*?(\d+:\d\d\/km)/)?.[1]??tr))}
SERWER['S01 ręczny zapis: dwa biegi 50:00 w ruchu i trzeci z zerem ruchu']=async(t,z)=>{
  const [,a]=await scena(t);await zapisz(a,DYR)
  z('analiza, trendy, raport okresu',obraz(DYR),await a.obraz());await rozmowa(z,a,300)
}
SERWER['S02 ręczny zapis: postoje (55:00/50:00) i zero ruchu']=async(t,z)=>{
  const l=[B('2026-12-07',{czas:3300}),B('2026-12-09',{czas:3300}),B('2026-12-11',{czas:3300,ruch:0})],[,a]=await scena(t);await zapisz(a,l)
  z('analiza, trendy, raport okresu',obraz(l),await a.obraz());await rozmowa(z,a,330)
}
SERWER['S03 zero, null i brak pola dają ten sam obraz']=async(t,z)=>{
  const [x,a]=await scena(t),e=osoba(x,await x.wejdz('ela'))
  await zapisz(a,DYR);await zapisz(e,[DYR[0],DYR[1],B('2026-12-11',{ruch:null})])
  z('zero wobec null',await e.obraz(),await a.obraz())
}
SERWER['S16 zapis bez pola czasu ruchu']=async(t,z)=>{
  const [,c]=await scena(t);await zapisz(c,[DYR[0],DYR[1],B('2026-12-11',{ruch:undefined})])
  z('brak pola wobec wzorca',obraz(DYR),await c.obraz())
}
SERWER['S04 ponowne przeliczenie po restarcie serwera']=async(t,z)=>{
  const [x,a]=await scena(t);await zapisz(a,DYR)
  await x.restart();const b=osoba(x,await x.wejdz('ania'))
  z('po restarcie',obraz(DYR),await b.obraz());await rozmowa(z,b,300)
}
SERWER['S05 poprawienie czasu ruchu: zero → 45:00 → brak → zero']=async(t,z)=>{
  const [x,a]=await scena(t),[,,id]=await zapisz(a,DYR),krok=async(ruch,czas=3000)=>{await a.popraw(id,'opis',{opis:{nazwa:'',czas,ruch}});return [DYR[0],DYR[1],B('2026-12-11',{czas,ruch})]}
  let l=await krok(2700);z('po wpisaniu 45:00 w ruchu',obraz(l),await a.obraz());await rozmowa(z,a,290)
  l=await krok(null);z('po usunięciu czasu ruchu',obraz(l),await a.obraz())
  l=await krok(0,3600);z('po wpisaniu zera i czasu całkowitego 60:00',obraz(l),await a.obraz());await rozmowa(z,a,320)
  await x.restart();z('to samo po restarcie',obraz(l),await osoba(x,await x.wejdz('ania')).obraz())
}
SERWER['S06 poprawienie dystansu biegu z zerem ruchu']=async(t,z)=>{
  const [,a]=await scena(t),[,,id]=await zapisz(a,DYR);await a.popraw(id,'dystans',{metry:9000})
  const l=[DYR[0],DYR[1],B('2026-12-11',{metry:9000,ruch:0})];z('po korekcie na 9 km',obraz(l),await a.obraz());await rozmowa(z,a,310)
}
SERWER['S07 usunięcie i przywrócenie biegu z zerem ruchu']=async(t,z)=>{
  const [,a]=await scena(t),[,,id]=await zapisz(a,DYR)
  await a.popraw(id,'wycofaj');z('po wycofaniu',obraz(DYR.slice(0,2)),await a.obraz());await rozmowa(z,a,null)
  await a.popraw(id,'przywroc');z('po przywróceniu',obraz(DYR),await a.obraz())
}
SERWER['S08 usunięcie biegu z pomiarem: zostają dwa z zerem i jeden zwykły']=async(t,z)=>{
  const l=[B('2026-12-07',{ruch:0,czas:3200}),B('2026-12-08'),B('2026-12-09',{ruch:0,czas:3400}),B('2026-12-11')],[,a]=await scena(t),id=await zapisz(a,l)
  z('cztery biegi',obraz(l),await a.obraz());await a.popraw(id[1],'wycofaj');z('po wycofaniu',obraz([l[0],l[2],l[3]]),await a.obraz())
}
SERWER['S09 duplikat: ten sam bieg zapisany dwa razy']=async(t,z)=>{
  const [,a]=await scena(t);await zapisz(a,DYR);const r=await a.bieg('2026-12-11',{ruch:0})
  z('drugi zapis rozpoznany jako powtórzenie',true,r.powtorzenie);z('obraz bez podwojenia',obraz(DYR),await a.obraz())
}
SERWER['S10 trzy biegi jednego dnia, jeden z zerem ruchu']=async(t,z)=>{
  const l=[B('2026-12-08',{kiedy:'2026-12-08T05:00:00Z'}),B('2026-12-08',{kiedy:'2026-12-08T11:00:00Z',metry:6000,czas:1900,ruch:1800}),B('2026-12-08',{kiedy:'2026-12-08T17:00:00Z',metry:4000,czas:1300,ruch:0})],[,a]=await scena(t);await zapisz(a,l)
  z('analiza, trendy, raport okresu',obraz(l,false),await a.obraz());await rozmowa(z,a,null)
}
SERWER['S11 dwa konta: zero ruchu u jednej osoby nie zmienia liczb drugiej']=async(t,z)=>{
  const [x,a]=await scena(t),e=osoba(x,await x.wejdz('ela')),le=[B('2026-12-07',{metry:5000,czas:1800,ruch:0}),B('2026-12-09',{metry:5000,czas:1800,ruch:0}),B('2026-12-11',{metry:5000,czas:1800,ruch:0})],la=[B('2026-12-07'),B('2026-12-09'),B('2026-12-11')]
  await zapisz(a,la);await zapisz(e,le)
  z('konto bez zer',obraz(la),await a.obraz());z('konto z samymi zerami',obraz(le),await e.obraz());await rozmowa(z,e,360)
}
SERWER['S12 trener widzi te same liczby co zawodniczka']=async(t,z)=>{
  const [x,a]=await scena(t);await zapisz(a,DYR)
  z('analiza trenera',obraz(DYR),await osoba(x,await x.wejdz('piotr','trener')).obraz('ania'))
}
SERWER['S13 serwer odrzuca nieprawidłowy czas ruchu']=async(t,z)=>{
  const [,a]=await scena(t)
  for(const [n,q,kod] of [['większy od całkowitego',{ruch:3001},400],['ujemny',{ruch:-1},400],['ułamek sekundy',{ruch:1500.5},400],['tekst',{ruch:'0'},400],['równy całkowitemu',{ruch:3000},200]])z('czas ruchu '+n,kod,await a.odmowa(q))
}
SERWER['S14 rozkład intensywności z ośmiu biegów, dwa z zerem ruchu']=async(t,z)=>{
  const l=Array.from({length:8},(_,i)=>B(dodaj('2026-12-22',-i*2),{rodzaj:i%4===1?'Interwały':i%4===3?'Tempo':'Spokojny',czas:3000+i*60,ruch:i===0||i===1?0:2700+i*60})),[,a]=await scena(t);await zapisz(a,l)
  const an=await osobaAnaliza(a);z('rozkład: liczba biegów i sekundy',W.rozklad(l),an.wskazniki.rozklad.stan==='policzone'?{biegow:an.wskazniki.rozklad.biegow,sekundy:an.wskazniki.rozklad.sekundy}:null)
}
SERWER['S15 forma z 46 dni: zero ruchu w biegu sprzed tygodnia']=async(t,z)=>{
  const l=Array.from({length:46},(_,i)=>B(dodaj('2026-12-23',-i),{metry:8000,czas:2700,ruch:i===7?0:2700,kiedy:dodaj('2026-12-23',-i)+'T05:00:00Z'})),[x,a]=await scena(t),e=osoba(x,await x.wejdz('ela'))
  await zapisz(a,l);await zapisz(e,l.map(w=>({...w,ruch:2700})))
  const fa=(await osobaAnaliza(a)).forma,fe=(await osobaAnaliza(e)).forma
  z('forma policzona, bez braków',{stan:'policzona',brakow:0},{stan:fa.stan,brakow:fa.brakow})
  z('CTL, ATL, TSB jak u osoby z pełnym pomiarem tego samego czasu',fe.dzis??null,fa.dzis??null)
}
let osobaAnaliza
export async function serwer(t){
  const l=[]
  osobaAnaliza=a=>a.analiza()
  for(const [nazwa,f] of Object.entries(SERWER)){
    const nr=nazwa.slice(0,3)
    await t.test(nr,async t=>{
      try{await f(t,(miara,ocz,wynik)=>wiersz(l,nr,nazwa.slice(4),'serwer',miara,ocz,wynik))}
      catch(e){wiersz(l,nr,nazwa.slice(4),'serwer','scenariusz przerwany','bez błędu','błąd: '+e.message)}
    })
  }
  return l
}
