// Trening na nagraniu trasy: silnik sesji. Czysta logika bez przeglądarki, bez bieżni, bez zapisu na serwer i bez rozmowy.
// Film pokazuje trasę, ale to biegacz nadaje tempo: dystans sesji wyznacza klatkę. Kilometry z pomiaru i kilometry symulowane liczą się osobno.
export const KONTRAKT='biegamy-trening-na-nagraniu-v1'
// Pomiar przychodzi co około sekundę. Po 2 s ciszy uznajemy go za utracony: przez 8 s film płynie dalej ostatnią prędkością (metry symulowane), potem staje.
export const USTAWIENIA={odliczanie:3,cisza:2,podtrzymanie:8,minPredkosc:.3,maksPredkosc:8.5}
const zaokr=(v,n=0)=>v===null||v===undefined||!Number.isFinite(v)?null:Math.round(v*10**n)/10**n,ogr=(v,a,b)=>Math.min(b,Math.max(a,v))

// Oś nagrania: klucze {t: sekunda filmu, d: metr trasy}, rosnące. Nagranie ma własne tempo, więc zależność nie jest liniowa.
export function osFilmu(trasa){
  const k=trasa.klucze,D=trasa.dlugosc,T=k.at(-1).t
  if(!k.length||k[0].d!==0||k.some((x,i)=>i&&(x.t<=k[i-1].t||x.d<k[i-1].d))||k.at(-1).d!==D)throw RangeError('Oś nagrania musi rosnąć od 0 m do długości trasy.')
  const szukaj=(v,pole)=>{let a=0,b=k.length-1;while(b-a>1){const s=(a+b)>>1;if(k[s][pole]<=v)a=s;else b=s}return a}
  const wPetli=d=>trasa.petla?((d%D)+D)%D:ogr(d,0,D)
  return {dlugosc:D,czasTrwania:T,petla:!!trasa.petla,
    czas(d){const x=wPetli(d),i=szukaj(x,'d'),a=k[i],b=k[i+1];return b.d===a.d?a.t:a.t+(b.t-a.t)*(x-a.d)/(b.d-a.d)},
    dystans(t){const x=ogr(t,0,T),i=szukaj(x,'t'),a=k[i],b=k[i+1];return a.d+(b.d-a.d)*(x-a.t)/(b.t-a.t)},
    // Prędkość, z jaką nagrano dany metr. Tempo odtwarzania to prędkość biegacza podzielona przez tę wartość.
    predkosc(d){const i=szukaj(wPetli(d),'d'),a=k[i],b=k[i+1];return (b.d-a.d)/(b.t-a.t)},
    okrazenie:d=>trasa.petla?Math.floor(d/D):0}
}
// Nastawa odtwarzacza: tempo proporcjonalne do prędkości biegacza plus łagodna korekta uchybu. Skok tylko przy dużym rozjeździe.
export function nastawFilm(os,{d,v,czasFilmu,graj},{maksTempo=8,minTempo=.1,progSkoku=1.2,wzmocnienie=.6}={}){
  const cel=os.czas(d)
  let uchyb=cel-czasFilmu
  if(os.petla&&Math.abs(uchyb)>os.czasTrwania/2)uchyb-=Math.sign(uchyb)*os.czasTrwania
  if(!graj||v<USTAWIENIA.minPredkosc)return {pauza:true,skok:Math.abs(uchyb)>.08?cel:null,tempo:1,uchyb}
  if(Math.abs(uchyb)>progSkoku)return {pauza:false,skok:cel,tempo:ogr(v/os.predkosc(d),minTempo,maksTempo),uchyb}
  return {pauza:false,skok:null,tempo:ogr(v/os.predkosc(d)*(1+wzmocnienie*uchyb),minTempo,maksTempo),uchyb}
}

// Trening strukturalny: kroki na czas albo na dystans, z widełkami tempa (s/km). Poziom przesuwa widełki, nie zmienia układu.
export const POZIOMY=[['lagodny','Łagodny',1.12],['spokojny','Spokojny',1.06],['standard','Standard',1],['mocny','Mocny',.95]]
export const TRENINGI=[
  {id:'swobodny',nazwa:'Bieg swobodny',kroki:[]},
  {id:'3x400',nazwa:'3 × 400 m, przerwa 60 s',kroki:[{nazwa:'Rozgrzewka',rodzaj:'rozgrzewka',sekundy:120,tempo:{od:360,do:420}},
    ...[1,2,3].flatMap(i=>[{nazwa:'Odcinek '+i+' z 3',rodzaj:'praca',metry:400,tempo:{od:255,do:275}},...(i<3?[{nazwa:'Przerwa',rodzaj:'przerwa',sekundy:60,tempo:null}]:[])]),
    {nazwa:'Schłodzenie',rodzaj:'schlodzenie',sekundy:90,tempo:{od:370,do:430}}]},
  {id:'progresja',nazwa:'Progresja 3 × 3 min',kroki:[{nazwa:'Spokojnie',rodzaj:'praca',sekundy:180,tempo:{od:345,do:365}},{nazwa:'Żwawiej',rodzaj:'praca',sekundy:180,tempo:{od:315,do:335}},{nazwa:'Mocno',rodzaj:'praca',sekundy:180,tempo:{od:285,do:305}}]}]
export function naPoziomie(trening,poziom='standard'){
  const m=POZIOMY.find(p=>p[0]===poziom)
  if(!m)throw RangeError('Nie ma poziomu '+poziom)
  return {...trening,poziom,kroki:trening.kroki.map(k=>({...k,tempo:k.tempo?{od:Math.round(k.tempo.od*m[2]),do:Math.round(k.tempo.do*m[2])}:null}))}
}
// Czas planu po trzech częściach, jak w Science of Running: odcinki na dystans nie mają czasu, więc całość bywa przedziałem.
export function czasTreningu(trening){
  const k=trening.kroki,sek=x=>x.reduce((n,y)=>n+(y.sekundy??0),0),naDystans=k.filter(x=>x.metry)
  const zTempa=naDystans.every(x=>x.tempo)?{od:naDystans.reduce((n,x)=>n+x.metry*x.tempo.od/1000,0),do:naDystans.reduce((n,x)=>n+x.metry*x.tempo.do/1000,0)}:null
  const staly=sek(k)
  return {przerwy:sek(k.filter(x=>x.rodzaj==='przerwa')),calosc:naDystans.length?null:staly,zakres:naDystans.length&&zTempa?{od:Math.round(staly+zTempa.od),do:Math.round(staly+zTempa.do)}:null}
}

// Miejsce dla wirtualnego prowadzącego. Docelowo Filip, Kasia i Wiesław; tu trzy neutralne sylwetki laboratoryjne bez wizerunku i głosu.
export const PROWADZACY=[['brak','Bez prowadzącego',null],['lab-a','Prowadzący A (laboratoryjny)','#ff7138'],['lab-b','Prowadzący B (laboratoryjny)','#4a90e2'],['lab-c','Prowadzący C (laboratoryjny)','#8fd18a']].map(([id,nazwa,barwa])=>({id,nazwa,barwa}))
const srodek=t=>t?(t.od+t.do)/2:null

export function nowaSesja({trasa,trening=TRENINGI[0],prowadzacy='brak',tempoProwadzacego=360,ustawienia={}}){
  const u={...USTAWIENIA,...ustawienia}
  return {kontrakt:KONTRAKT,u,trasa:{id:trasa.id,nazwa:trasa.nazwa,dlugosc:trasa.dlugosc,petla:!!trasa.petla},trening,faza:'gotowa',t:0,odliczanie:u.odliczanie,
    czas:{ruch:0,pauzy:0,bezPomiaru:0,postoj:0},d:0,realne:0,symulowane:0,v:0,zrodlo:null,ostatniPomiar:null,ostatniaPredkosc:0,
    krok:trening.kroki.length?{nr:0,sekundy:0,metry:0}:null,kroki:trening.kroki.map((k,nr)=>({nr,nazwa:k.nazwa,rodzaj:k.rodzaj,cel:{sekundy:k.sekundy??null,metry:k.metry??null,tempo:k.tempo},sekundy:0,metry:0,realne:0,symulowane:0,wCelu:0,stan:'przed nami'})),
    prowadzacy:prowadzacy==='brak'?null:{id:prowadzacy,d:0,tempo:tempoProwadzacego},zapis:[],zdarzenia:[],nastZapis:0}
}
const zdarzenie=(s,rodzaj,reszta={})=>s.zdarzenia.push({t:zaokr(s.t,1),d:zaokr(s.d,1),rodzaj,...reszta})
export function start(s){if(s.faza!=='gotowa')return s;s.faza='odliczanie';zdarzenie(s,'start');return s}
export function pauza(s){if(!['bieg','utrata','wstrzymana'].includes(s.faza))return s;s.poPauzie=s.faza==='bieg'?'bieg':'bieg';s.faza='pauza';s.v=0;zdarzenie(s,'pauza');return s}
// Po wznowieniu pomiar zaczyna się od nowa: cisza z czasu pauzy nie jest utratą pomiaru.
export function wznow(s){if(s.faza!=='pauza')return s;s.faza='bieg';s.ostatniPomiar=null;zdarzenie(s,'wznowienie');return s}
export function zakoncz(s,powod='zakończono ręcznie'){
  if(s.faza==='koniec'||s.faza==='gotowa')return s
  if(s.krok){const k=s.kroki[s.krok.nr];if(k.stan==='w toku')k.stan='przerwany';for(const x of s.kroki)if(x.stan==='przed nami')x.stan='pominięty'}
  s.faza='koniec';s.v=0;zdarzenie(s,'koniec',{powod});probka(s,true);return s
}
function probka(s,wymus=false){
  if(!wymus&&s.t<s.nastZapis)return
  s.zapis.push({t:zaokr(s.t,2),d:zaokr(s.d,2),v:zaokr(s.v,2),faza:s.faza,zrodlo:s.zrodlo,krok:s.krok?.nr??null,p:s.prowadzacy?zaokr(s.prowadzacy.d,2):null})
  s.nastZapis=Math.floor(s.t)+1
}
// Jeden krok czasu. dt w sekundach (ułamki dozwolone, najwyżej 1 s). wejscie.tryb: 'pomiar' albo 'symulacja'.
// wejscie.pomiar: prędkość z czujnika w m/s, jeśli w tym kroku przyszła próbka; inaczej undefined. wejscie.reczna: prędkość ustawiona ręcznie.
export function krok(s,dt,wejscie){
  if(!(dt>0)||dt>1)throw RangeError('Krok czasu musi być dodatni i nie dłuższy niż sekunda.')
  if(s.faza==='gotowa'||s.faza==='koniec')return s
  const u=s.u
  if(s.faza==='odliczanie'){s.odliczanie-=dt;if(s.odliczanie<=0){s.faza='bieg';s.odliczanie=0;s.ostatniPomiar=null;probka(s,true)}return s}
  s.t+=dt
  if(s.faza==='pauza'){s.czas.pauzy+=dt;probka(s);return s}
  let v=0,zrodlo=null
  if(wejscie.tryb==='symulacja'){
    v=ogr(wejscie.reczna??0,0,u.maksPredkosc);zrodlo='symulacja'
    if(s.faza!=='bieg'){s.faza='bieg';zdarzenie(s,'symulacja ręczna')}
  }else{
    if(wejscie.pomiar!==undefined&&wejscie.pomiar!==null&&Number.isFinite(wejscie.pomiar)){
      if(s.faza==='utrata'||s.faza==='wstrzymana'){zdarzenie(s,'pomiar odzyskany',{cisza:zaokr(s.t-s.ostatniPomiar,1),podtrzymano:zaokr(s.podtrzymaneMetry??0,1)});s.faza='bieg'}
      s.ostatniPomiar=s.t;s.ostatniaPredkosc=ogr(wejscie.pomiar,0,u.maksPredkosc);s.podtrzymaneMetry=0
    }
    s.ostatniPomiar??=s.t
    const cisza=s.t-s.ostatniPomiar
    if(cisza<=u.cisza){v=s.ostatniaPredkosc;zrodlo='pomiar'}
    else{
      if(s.faza==='bieg'){s.faza='utrata';zdarzenie(s,'utrata pomiaru')}
      if(cisza<=u.cisza+u.podtrzymanie){v=s.ostatniaPredkosc;zrodlo='symulacja'}
      else if(s.faza==='utrata'){s.faza='wstrzymana';zdarzenie(s,'film wstrzymany',{powod:'brak pomiaru dłużej niż '+(u.cisza+u.podtrzymanie)+' s'})}
      s.czas.bezPomiaru+=dt
    }
  }
  if(v<u.minPredkosc)v=0
  const m=v*dt
  s.v=v;s.zrodlo=v?zrodlo:null;s.d+=m
  if(zrodlo==='pomiar')s.realne+=m;else{s.symulowane+=m;if(wejscie.tryb!=='symulacja')s.podtrzymaneMetry=(s.podtrzymaneMetry??0)+m}
  if(v)s.czas.ruch+=dt;else s.czas.postoj+=dt
  // Prowadzący biegnie tempem kroku, który trwał w tym odcinku czasu, także wtedy, gdy krok właśnie się kończy.
  if(s.prowadzacy&&s.faza!=='wstrzymana')s.prowadzacy.d+=prowadzi(s)*dt
  // Krok treningu biegnie, gdy sesja trwa i film nie jest wstrzymany. Postój w kroku na czas też zużywa czas kroku (przerwa to przerwa).
  if(s.krok&&s.faza!=='wstrzymana'){
    const k=s.kroki[s.krok.nr],c=k.cel
    k.stan='w toku';k.sekundy+=dt;k.metry+=m;k[zrodlo==='pomiar'?'realne':'symulowane']+=m
    if(c.tempo&&v){const tempo=1000/v;if(tempo>=c.tempo.od&&tempo<=c.tempo.do)k.wCelu+=dt}
    s.krok.sekundy=k.sekundy;s.krok.metry=k.metry
    if(c.metry?k.metry>=c.metry:k.sekundy>=c.sekundy){
      k.stan='wykonany';zdarzenie(s,'koniec kroku',{nr:k.nr})
      if(s.krok.nr+1<s.kroki.length)s.krok={nr:s.krok.nr+1,sekundy:0,metry:0}
      else{probka(s,true);s.faza='koniec';s.v=0;zdarzenie(s,'koniec',{powod:'trening wykonany'});probka(s,true);return s}
    }
  }
  probka(s)
  return s
}
// Prowadzący biegnie środkiem widełek bieżącego kroku; w kroku bez tempa (przerwa) truchta, a bez treningu trzyma własne tempo.
function prowadzi(s){
  if(!s.krok)return 1000/s.prowadzacy.tempo
  const t=srodek(s.kroki[s.krok.nr].cel.tempo)
  return t?1000/t:1000/480
}
// Co widać na ekranie w danej chwili: liczby dla nakładki i jedno zdanie prowadzącego. Bez silnika rozmów: zdania są stałe i wynikają z liczb.
export function obraz(s){
  const k=s.krok?s.kroki[s.krok.nr]:null,c=k?.cel,tempo=s.v?1000/s.v:null
  const zostalo=k?c.metry?{metry:Math.max(0,c.metry-k.metry)}:{sekundy:Math.max(0,c.sekundy-k.sekundy)}:null
  const wobec=!c?.tempo||!tempo?null:tempo<c.tempo.od?'za szybko':tempo>c.tempo.do?'za wolno':'w celu'
  const roznica=s.prowadzacy?s.prowadzacy.d-s.d:null
  let zdanie=null
  if(s.prowadzacy){
    zdanie=s.faza==='odliczanie'?'Ruszamy za '+Math.ceil(s.odliczanie)+'.':s.faza==='pauza'?'Czekam. Wznów, kiedy chcesz.':s.faza==='utrata'?'Nie widzę pomiaru. Biegnij dalej, film płynie ostatnim tempem.':s.faza==='wstrzymana'?'Pomiaru nie ma za długo. Film stoi, dystans nie rośnie.'
      :s.faza==='koniec'?'Koniec. Dobra robota.':wobec==='za szybko'?'Za szybko. Zwolnij do widełek.':wobec==='za wolno'?'Odrobinę żwawiej.':Math.abs(roznica)<=5?'Biegniemy razem.':roznica>0?'Jestem '+Math.round(roznica)+' m przed Tobą.':'Jesteś '+Math.round(-roznica)+' m przede mną.'
  }
  return {faza:s.faza,odliczanie:s.faza==='odliczanie'?Math.ceil(s.odliczanie):null,czas:zaokr(s.t,1),dystans:zaokr(s.d,1),realne:zaokr(s.realne,1),symulowane:zaokr(s.symulowane,1),predkosc:zaokr(s.v,2),tempo:zaokr(tempo),zrodlo:s.zrodlo,
    okrazenie:s.trasa.petla?Math.floor(s.d/s.trasa.dlugosc)+1:1,krok:k?{nr:k.nr,ile:s.kroki.length,nazwa:k.nazwa,rodzaj:k.rodzaj,tempo:c.tempo,zostalo,wobec}:null,prowadzacy:s.prowadzacy?{id:s.prowadzacy.id,roznica:zaokr(roznica,1),zdanie}:null}
}
export function podsumowanie(s){
  const tempo=m=>m.metry>0&&m.ruch>0?zaokr(m.ruch/m.metry*1000):null
  return {kontrakt:KONTRAKT,stan:s.faza==='koniec'?'zakończona':'w toku',trasa:s.trasa,trening:{id:s.trening.id,nazwa:s.trening.nazwa,poziom:s.trening.poziom??'standard'},
    czas:{calkowity:zaokr(s.t,1),ruch:zaokr(s.czas.ruch,1),pauzy:zaokr(s.czas.pauzy,1),postoj:zaokr(s.czas.postoj,1),bezPomiaru:zaokr(s.czas.bezPomiaru,1)},
    dystans:{razem:zaokr(s.d,1),realne:zaokr(s.realne,1),symulowane:zaokr(s.symulowane,1),udzialRealnych:s.d>0?zaokr(s.realne/s.d*100,1):null,okrazenia:s.trasa.petla?zaokr(s.d/s.trasa.dlugosc,2):null},
    tempoSrednie:tempo({metry:s.d,ruch:s.czas.ruch}),
    // Do statystyk treningowych mogą wejść tylko metry z pomiaru. Metry symulowane są pokazane, ale nie są biegiem.
    doStatystyk:{metry:zaokr(s.realne,1),uwaga:s.symulowane>0?'metry symulowane ('+zaokr(s.symulowane,1)+' m) nie wchodzą do statystyk biegowych':null},
    kroki:s.kroki.map(k=>({nr:k.nr,nazwa:k.nazwa,rodzaj:k.rodzaj,stan:k.stan,cel:k.cel,sekundy:zaokr(k.sekundy,1),metry:zaokr(k.metry,1),realne:zaokr(k.realne,1),symulowane:zaokr(k.symulowane,1),
      tempo:k.metry>0?zaokr(k.sekundy/k.metry*1000):null,wCelu:k.cel.tempo&&k.sekundy>0?zaokr(k.wCelu/k.sekundy*100):null})),
    prowadzacy:s.prowadzacy?{id:s.prowadzacy.id,roznica:zaokr(s.prowadzacy.d-s.d,1)}:null,zdarzenia:s.zdarzenia,probek:s.zapis.length}
}
// Replay: stan sesji w dowolnej sekundzie zapisu. Dystans jest interpolowany, faza i źródło biorą się z próbki wcześniejszej.
export function replay(zapis){
  if(zapis.length<2)throw RangeError('Zapis jest za krótki na Replay.')
  const T=zapis.at(-1).t
  return {czasTrwania:T,probek:zapis.length,
    w(t){const x=ogr(t,zapis[0].t,T);let a=0,b=zapis.length-1;while(b-a>1){const m=(a+b)>>1;if(zapis[m].t<=x)a=m;else b=m}
      const p=zapis[a],q=zapis[b],u=q.t===p.t?0:(x-p.t)/(q.t-p.t)
      return {t:x,d:p.d+(q.d-p.d)*u,v:p.v,faza:p.faza,zrodlo:p.zrodlo,krok:p.krok,p:p.p===null||q.p===null?null:p.p+(q.p-p.p)*u}},
    // Odcinki zapisu o jednym źródle: do pokolorowania osi czasu (pomiar, symulacja, postój).
    pasma(){const w=[];for(const p of zapis){const r=p.faza==='pauza'?'pauza':p.zrodlo??'postój',o=w.at(-1);if(o&&o.rodzaj===r)o.do=p.t;else w.push({rodzaj:r,od:o?o.do:p.t,do:p.t})}return w}}
}
// Czujnik laboratoryjny: próbka co sekundę z zadanej prędkości i drobnym, powtarzalnym szumem. Nie jest urządzeniem i niczym nie steruje.
export function czujnikLab({ziarno=7,szum=.03}={}){
  let x=ziarno>>>0||1,nast=0,wlaczony=true
  const los=()=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x/2**32}
  return {wlacz(v){if(v&&!wlaczony)nast=0;wlaczony=v},czyWlaczony:()=>wlaczony,
    // Zwraca próbkę, jeśli w tym kroku minęła pełna sekunda; inaczej undefined.
    probka(t,zadana){if(!wlaczony)return undefined;if(t<nast)return undefined;nast=Math.floor(t)+1;return Math.max(0,zadana*(1+(los()-.5)*2*szum))}}
}
