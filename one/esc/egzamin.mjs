// Every Second Counts: egzamin obliczeń. Każdy wiersz porównuje wynik produktu z niezależnym kalkulatorem (kalkulator.mjs).
// Ten sam plik uruchamia się na bazie (BEFORE) i na dostawie (AFTER). Funkcja, której baza nie ma, daje wynik „brak funkcji”.
import * as K from './kalkulator.mjs'
const P=async n=>{try{return await import('../'+n)}catch(e){return {}}}
const R=await P('rodzaje.mjs'),F=await P('forma.mjs'),O=await P('nauka-okresow.mjs'),N=await P('nauka.mjs'),D=await P('dziennik.mjs'),W=await P('wartosci-treningu.mjs'),X=await P('wykonanie.mjs'),RK=await P('rekordy.mjs'),E=await P('eksport.mjs'),KW=await P('kontrakt-wieslawa.mjs')
const J=x=>JSON.stringify(x,(k,v)=>typeof v==='number'&&!Number.isFinite(v)?'!'+v:typeof v==='bigint'?String(v):v===undefined?'!undefined':v)
const wolaj=(f,...a)=>{if(typeof f!=='function')return '!brak funkcji';try{return f(...a)}catch(e){return '!wyjątek: '+e.message}}
// Wynik nie może nieść NaN, Infinity ani tekstu w miejscu liczby.
export const zepsute=(x,pole='')=>x===null||x===undefined?[]:typeof x==='number'?(Number.isFinite(x)?[]:[pole+'='+x]):typeof x==='string'?(/^(metry|czas|ruch|sekundy|tempo|punkty|kmh|najdluzszy)$/.test(pole.split('.').at(-1))?[pole+'="'+x+'"']:[]):typeof x==='object'?Object.entries(x).flatMap(([k,v])=>zepsute(v,pole?pole+'.'+k:k)):[]
export const los=ziarno=>()=>{ziarno|=0;ziarno=ziarno+0x6D2B79F5|0;let t=Math.imul(ziarno^ziarno>>>15,1|ziarno);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const bieg=(dzien,metry,czas,ruch,x={})=>({grupa:'bieg',rodzaj:'Spokojny',dostawca:'reczny',id:dzien+'/'+metry+'/'+czas,dzien,metry,czas,...(ruch===undefined?{}:{ruch}),...x})
const DZIS='2026-12-23'
export const ZLE={
  'czas jako tekst':[{czas:'3300'},'bezposrednie'],'dystans jako tekst':[{metry:'10000'},'bezposrednie'],'czas ruchu jako tekst':[{ruch:'3000'},'bezposrednie'],'czas: pusty tekst':[{czas:''},'bezposrednie'],
  'dystans: pusty tekst':[{metry:''},'bezposrednie'],'czas ruchu: pusty tekst':[{ruch:''},'bezposrednie'],'czas NaN':[{czas:NaN},'bezposrednie'],'czas Infinity':[{czas:Infinity},'bezposrednie'],'czas ujemny':[{czas:-3300},'bezposrednie'],
  'dystans ujemny':[{metry:-10000},'bezposrednie'],'dystans NaN':[{metry:NaN},'bezposrednie'],'dystans Infinity':[{metry:Infinity},'bezposrednie'],'czas ruchu NaN':[{ruch:NaN},'bezposrednie'],'czas ruchu Infinity':[{ruch:Infinity},'bezposrednie'],
  'czas ruchu ujemny':[{ruch:-5},'bezposrednie'],'czas ruchu większy od całkowitego':[{ruch:4000},'bezposrednie'],'czas ruchu równy zero':[{ruch:0},'aplikacja'],'czas ruchu null':[{ruch:null},'aplikacja'],'brak pola czasu ruchu':[{ruch:undefined},'aplikacja'],
  'brak czasu całkowitego (undefined)':[{czas:undefined},'bezposrednie'],'brak czasu całkowitego (null)':[{czas:null},'bezposrednie'],'czas całkowity zero':[{czas:0,ruch:null},'bezposrednie'],'brak czasu, jest czas ruchu':[{czas:null,ruch:3000},'bezposrednie'],
  'dystans zero':[{metry:0},'bezposrednie'],'dystans null (bieg bez dystansu)':[{metry:null},'aplikacja'],'brak pola dystansu':[{metry:undefined},'bezposrednie'],'czas ekstremalny':[{czas:9e15,ruch:null},'bezposrednie'],'dystans ekstremalny':[{metry:9e15},'bezposrednie'],
  'czas ruchu ekstremalny':[{ruch:9e15,czas:null},'bezposrednie'],'czas jako obiekt':[{czas:{}},'bezposrednie'],'dystans jako tablica':[{metry:[10000]},'bezposrednie'],'czas jako true':[{czas:true},'bezposrednie'],'czas ułamkowy':[{czas:3300.5,ruch:3000.25},'bezposrednie'],
  'dystans ułamkowy':[{metry:10000.4},'bezposrednie'],'wszystko zepsute':[{metry:'x',czas:NaN,ruch:-1},'bezposrednie'],'czas ruchu tekst większy od czasu':[{ruch:'4000'},'bezposrednie'],'czas o 1 s krótszy od ruchu':[{czas:2999},'bezposrednie'],
  'czas ruchu równy całkowitemu':[{ruch:3300},'aplikacja'],'czas ruchu 1 s':[{ruch:1},'aplikacja'],'najkrótszy bieg 1 m w 1 s':[{metry:1,czas:1,ruch:null},'aplikacja']}
const dobre=()=>[bieg('2026-12-01',10000,3300,3000),bieg('2026-12-03',8000,2640,2400),bieg('2026-12-05',12000,3960,3600),bieg('2026-12-08',10000,3300,3000),bieg('2026-12-10',5000,1500,null,{rodzaj:'Tempo'}),bieg('2026-12-12',15000,5400,5100,{rodzaj:'Długi'}),bieg('2026-12-15',6000,2100,null),bieg('2026-12-17',9000,2970,2700)]
export function obliczenia(){
  const w=[],dodaj=(warstwa,nazwa,miara,oczekiwane,wynik,x={})=>w.push({nr:w.length+1,warstwa,nazwa,miara,oczekiwane:J(oczekiwane),wynik:J(wynik),zgodne:J(oczekiwane)===J(wynik),...x})
  const miesiac=l=>{const x=wolaj(O.okresy,{wpisy:l,jednostki:[],dzis:DZIS,skala:'miesiac',ile:1});return Array.isArray(x)?x[0]:x}
  const porownaj=(warstwa,nazwa,l,x={})=>{
    const m=miesiac(l),b=l.filter(e=>e.grupa==='bieg')
    // Bez wpisów produkt nie zwraca żadnego okresu, więc nie ma czego porównywać.
    if(l.length)dodaj(warstwa,nazwa,'miesiąc: liczba, dystans, czas i najdłuższy bieg',K.sumyBiegow(l),m?.bieg??m,x)
    if(l.length)dodaj(warstwa,nazwa,'miesiąc: tempo spokojne',K.tempoSpokojne(l),m?.tempoSpokojne===undefined?m:m.tempoSpokojne,x)
    if(l.length)dodaj(warstwa,nazwa,'miesiąc: obciążenie',K.obciazenie(l),m?.obciazenie??m,x)
    dodaj(warstwa,nazwa,'zestawienie okresu (tempo całkowite i w ruchu)',(z=>({biegow:z.calkowite.biegow,metry:z.calkowite.metry,czas:z.calkowite.sekundy,wRuchu:{biegow:z.wRuchu.biegow,metry:z.wRuchu.metry,czas:z.wRuchu.sekundyCalkowite,sekundy:z.wRuchu.sekundy}}))(K.zbior(b)),wolaj(R.tempoOkresu,b),x)
    dodaj(warstwa,nazwa,'podsumowanie dziennika',(r=>({metry:r.metry,czas:r.czas,ruch:r.ruch,liczba:r.liczba,tempo:r.tempo}))(K.raport(l)),(r=>typeof r==='object'?{metry:r.metry,czas:r.czas,ruch:r.ruch,liczba:r.liczba,tempo:r.tempo===null?null:Math.round(r.tempo*1e9)/1e9}:r)(wolaj(D.podsumujImporty,l)),x)
    dodaj(warstwa,nazwa,'kontrakt tempa (U-02)',K.zbior(b),wolaj(R.pomiarTempa,b),x)
    dodaj(warstwa,nazwa,'żadnego NaN, Infinity ani tekstu w liczbach',[],zepsute({m,t:wolaj(R.tempoOkresu,b),p:wolaj(D.podsumujImporty,l),ty:wolaj(F.tygodnie,l,DZIS,4),pr:wolaj(F.profil,l,DZIS),ro:wolaj(N.rozklad,l,'2026-12-01','2026-12-31'),k:wolaj(R.pomiarTempa,b)}),x)
  }
  // U-03: jeden zepsuty rekord w miesiącu ośmiu dobrych biegów. Miesiąc ma wyjść taki, jakby zepsute pole było brakiem, a odrzucenie ma być policzone.
  for(const [nazwa,[zmiana,skad]] of Object.entries(ZLE)){
    const l=[...dobre(),{...bieg('2026-12-19',10000,3300,3000),...zmiana}]
    porownaj('U-03 walidacja',nazwa,l,{osiagalne:skad})
    dodaj('U-03 walidacja',nazwa,'sekundy treningu',K.sekundy(l.at(-1)),wolaj(R.sekundyTreningu,l.at(-1)),{osiagalne:skad})
    dodaj('U-03 walidacja',nazwa,'odrzucone pola',K.odczyt(l.at(-1)).wady,wolaj(R.wadyPomiaru,l.at(-1)),{osiagalne:skad})
  }
  // U-02: trzy biegi z zadania i ich odmiany.
  const A=()=>bieg('2026-12-07',10000,3300,3000),B=()=>bieg('2026-12-09',10000,3300,3000),C=()=>bieg('2026-12-11',10000,3300,null)
  const u2=[A(),B(),C()],k=wolaj(R.pomiarTempa,u2)
  dodaj('U-02 tempo mieszane','A, B z pomiarem, C bez','tempo całkowite 5:30/km',330,k?.calkowite?.tempo??k)
  dodaj('U-02 tempo mieszane','A, B z pomiarem, C bez','tempo w ruchu 5:00/km z 20 km',[300,20000,2],k?.wRuchu?[k.wRuchu.tempo,k.wRuchu.metry,k.wRuchu.biegow]:k)
  dodaj('U-02 tempo mieszane','A, B z pomiarem, C bez','tempo zastępcze 5:10/km opisane jako mieszane',[310,'mieszana'],k?.zastepcze?[k.zastepcze.tempo,k.zastepcze.podstawa]:k)
  dodaj('U-02 tempo mieszane','A, B z pomiarem, C bez','kompletność 2 z 3 treningów i 20 z 30 km',{biegowZPomiarem:2,biegow:3,metryZPomiarem:20000,metry:30000,pelna:false},k?.kompletnosc??k)
  dodaj('U-02 tempo mieszane','A, B z pomiarem, C bez','biegi bez pomiaru: 1 bieg, 10 km',{biegow:1,metry:10000},k?.bezPomiaruRuchu??k)
  dodaj('U-02 tempo mieszane','A, B z pomiarem, C bez','tempo spokojne profilu: jedna podstawa, czas całkowity',{biegow:3,tempo:330,podstawa:'calosc'},wolaj(F.profil,u2,DZIS)?.tempoSpokojne)
  dodaj('U-02 tempo mieszane','A, B z pomiarem, C bez','profil niesie kontrakt obok starego pola',K.zbior(u2),wolaj(F.profil,u2,DZIS)?.pomiarSpokojnych??'!brak pola')
  dodaj('U-02 tempo mieszane','A, B z pomiarem, C bez','okres niesie kontrakt obok starego pola',K.zbior(u2),miesiac(u2)?.pomiarSpokojnych??'!brak pola')
  const odmiany={'wszystkie z pomiarem':[A(),B(),{...C(),ruch:3000}],'żaden z pomiarem':[A(),B(),C()].map(x=>({...x,ruch:null})),'pomiar tylko na krótkim':[bieg('2026-12-07',2000,700,600),bieg('2026-12-09',20000,6600,null),C()],
    'pomiar zerowy to brak':[A(),B(),{...C(),ruch:0}],'bieg bez dystansu obok':[A(),B(),C(),bieg('2026-12-12',null,1800,null)],'bieg bez czasu obok':[A(),B(),C(),bieg('2026-12-12',5000,null,null)],
    'inne rodzaje':[A(),{...B(),rodzaj:'Tempo'},{...C(),rodzaj:'Długi'}],'jeden bieg':[A()],'pusty zbiór':[],'postój 0 s':[bieg('2026-12-07',10000,3000,3000),bieg('2026-12-09',10000,3000,3000),C()]}
  for(const [nazwa,l] of Object.entries(odmiany))porownaj('U-02 tempo mieszane',nazwa,l)
  // Precyzja: przypadki obowiązkowe.
  const o=(nazwa,miara,ocz,wyn)=>dodaj('Precyzja',nazwa,miara,ocz,wyn)
  o('400 m w tempie 5:00/km','czas odcinka',120,wolaj(W.oblicz,{metry:400,tempo:300})?.czas)
  o('7,5 km w tempie 5:30/km','czas biegu 41:15',2475,wolaj(W.oblicz,{metry:7500,tempo:330})?.czas)
  o('7,5 km w 41:15','tempo 5:30/km',330,wolaj(W.oblicz,{metry:7500,czas:2475})?.tempo)
  const tb=(m,c,r)=>(x=>typeof x==='number'?Math.round(x*1e6)/1e6:x)(wolaj(R.tempoBiegu,{metry:m,czas:c,ruch:r})),kb=(m,c,r)=>Math.round(K.tempoBiegu({metry:m,czas:c,ruch:r})*1e6)/1e6
  for(const [nazwa,m,c,r] of [['7315 m w 40:00, ruch 37:30',7315,2400,2250],['półmaraton 21 097,5 m w 1:45:00',21097.5,6300,null],['półmaraton 21 097 m w 1:44:59',21097,6299,null],['maraton 42 195 m w 3:30:00',42195,12600,null],['maraton 42 195 m w 2:59:59',42195,10799,10790],
    ['5 km w 19:45',5000,1185,null],['bieg 45 s na 200 m',200,45,null],['bieg 59 s na 250 m',250,59,58],['bieg 3:12:40 na 30 km z postojami 9:55',30000,11560,10965],['100 km w 9:59:59',100000,35999,null],['1 km w 2:59',1000,179,null],['3333 m w 16:40',3333,1000,null],
    ['bieżnia 8 km w 40:00',8000,2400,2400],['stadion 12,5 okrążenia w 19:59',5000,1199,1199],['wynik z setnymi 42:30,12 na 10 km',10000,2550.12,null],['wynik z setnymi 1:44:59,12',21097.5,6299.12,null]]){
    o(nazwa,'tempo biegu (s/km, 6 miejsc)',kb(m,c,r),tb(m,c,r))
    o(nazwa,'tempo w zestawieniu (całe s/km)',(z=>[z.calkowite.tempo,z.wRuchu.tempo,z.zastepcze.tempo])(K.zbior([bieg('2026-12-07',m,c,r)])),(z=>z?.calkowite?[z.calkowite.tempo,z.wRuchu.tempo,z.zastepcze.tempo]:z)(wolaj(R.pomiarTempa,[bieg('2026-12-07',m,c,r)])))
  }
  o('5 km w 19:45','tempo 3:57/km w eksporcie','3:57',wolaj(E.wierszeTreningow,[bieg('2026-12-07',5000,1185,null)])?.[0]?.[6])
  o('7315 m w 40:00, ruch 37:30','eksport: km, minuty, minuty ruchu, tempo',[7.315,40,37.5,'5:08'],(x=>Array.isArray(x)?x[0].slice(3,7):x)(wolaj(E.wierszeTreningow,[bieg('2026-12-07',7315,2400,2250)])))
  o('tempo 4:59,6 nie staje się 4:60','eksport','5:00',wolaj(E.wierszeTreningow,[bieg('2026-12-07',10000,2996,null)])?.[0]?.[6])
  o('półmaraton','21 097 m liczy się jako półmaraton, 21 096 m nie',[true,false,true,false],typeof RK.naDystansie==='function'?[RK.naDystansie(21097,21097.5),RK.naDystansie(21096,21097.5),RK.naDystansie(21519,21097.5),RK.naDystansie(21520,21097.5)]:'!brak funkcji')
  o('maraton','42 195 m liczy się, 42 194 m nie',[true,false],typeof RK.naDystansie==='function'?[RK.naDystansie(42195,42195),RK.naDystansie(42194,42195)]:'!brak funkcji')
  const wyniki=[{metry:10000,setne:255012,dzien:'2026-10-04',zrodlo:'zawody',nazwa:'Dycha'},{metry:10000,setne:255100,dzien:'2026-11-08',zrodlo:'trening'},{metry:10000,setne:240000,dzien:'2026-11-20',zrodlo:'bieżnia'},{metry:5000,setne:118500,dzien:'2026-09-01',zrodlo:'zawody',nazwa:'Piątka'},{metry:21097,setne:629912,dzien:'2026-10-18',zrodlo:'zawody',nazwa:'Połówka'}]
  const z=wolaj(RK.zestaw,wyniki,DZIS),kl=m=>Array.isArray(z)?Object.fromEntries(Object.entries(z.find(x=>x.metry===m)?.klasy??{}).map(([k,v])=>[k,v.zyciowy.setne])):z
  o('wynik zawodów 42:30,12','rekordy 10 km: zawody, trening i bieżnia stoją osobno, setne bez zmiany',{zawody:255012,trening:255100,'bieżnia':240000},kl(10000))
  o('półmaraton 1:44:59,12 na 21 097 m','rekord z setnymi bez zaokrąglenia',{zawody:629912},kl(21097.5))
  o('5 km w 19:45 na zawodach','rekord 5 km',{zawody:118500},kl(5000))
  // Odcinki i interwały z przerwami: sumy z wierszy, tempo z sum.
  const odc=[{rodzajOdcinka:'powtorzenie',ile:6,metry:400,czas:96},{rodzajOdcinka:'przerwa',ile:5,metry:200,czas:90},{rodzajOdcinka:'miedzyczas',ile:1,metry:1000,czas:245}]
  o('6 × 400 m w 1:36 z przerwą 200 m w 1:30 i kilometrem 4:05','sumy odcinków',{metry:4400,czas:1271},(x=>typeof x==='object'?{metry:x.metry,czas:x.czas}:x)(wolaj(W.odcinki,odc,{metry:10000,czas:3600})))
  const rozne=[bieg('2026-12-07',400,96,96),bieg('2026-12-07',1000,300,300),bieg('2026-12-07',3000,960,900),bieg('2026-12-07',200,31,null)]
  o('odcinki 400 m, 1 km, 3 km i 200 m','tempo całości to suma czasów przez sumę dystansów, nie średnia temp',K.zbior(rozne).calkowite,wolaj(R.pomiarTempa,rozne)?.calkowite??wolaj(R.pomiarTempa,rozne))
  o('odcinki 400 m, 1 km, 3 km i 200 m','średnia arytmetyczna temp daje inny wynik niż suma przez sumę',true,Math.round(rozne.reduce((n,x)=>n+x.czas*1000/x.metry,0)/4)!==K.zbior(rozne).calkowite.tempo)
  const postoje=Array.from({length:12},(_,i)=>bieg('2026-12-'+String(i+1).padStart(2,'0'),5000+i*250,1800+i*97,1700+i*83))
  o('12 biegów z postojami','czas postojów to różnica sum czasu całkowitego i ruchu',K.zbior(postoje).postoje,wolaj(R.pomiarTempa,postoje)?.postoje??wolaj(R.pomiarTempa,postoje))
  o('trening bez dystansu','nie ma tempa, czas zostaje w obciążeniu',[null,45],[typeof R.tempoZPomiaru==='function'?R.tempoZPomiaru(bieg('2026-12-07',null,1800,null)):'!brak funkcji',wolaj(F.punkty,bieg('2026-12-07',null,1800,null))])
  o('trening bez GPS (wpis ręczny bez czasu ruchu)','tempo z czasu całkowitego, bieg liczony jako bez pomiaru ruchu',[330,1,0],(x=>x?.calkowite?[x.calkowite.tempo,x.bezPomiaruRuchu.biegow,x.wRuchu.biegow]:x)(wolaj(R.pomiarTempa,[C()])))
  o('punkty obciążenia','59 s spokojnie to 1 punkt, 20 s to 1 punkt, 19 s to 0',[1,1,0],[59,20,19].map(s=>wolaj(F.punkty,bieg('2026-12-07',200,s,null))))
  o('punkty obciążenia','1:00:30 w tempie (waga 3,5) to 212 punktów',212,wolaj(F.punkty,bieg('2026-12-07',12000,3630,null,{rodzaj:'Tempo'})))
  // Złączone części jednego treningu: tempo z sum części.
  const cz=[{...bieg('2026-12-07',5000,1500,1450),id:'a'},{...bieg('2026-12-07',5000,1500,1450),id:'b'}]
  const zl=wolaj(X.wykonanie,{plan:[{id:1,wersja:1,data:'2026-12-07',typ:'Spokojny',metry:10000}],wpisy:cz,czesci:[{id:'reczny/b',do:'reczny/a'}],dzis:DZIS}),wy=zl?.jednostki?.[0]?.wykonanie
  o('trening z dwóch części 5 km (25:00, ruch 24:10 każda)','złączone wykonanie: 10 km, 50:00, ruch 48:20',{metry:10000,sekundy:3000,ruch:2900},wy?{metry:wy.metry,sekundy:wy.sekundy,ruch:wy.ruch}:zl)
  o('trening z dwóch części 5 km (25:00, ruch 24:10 każda)','tempo złączonego wykonania 4:50/km',290,wy?Math.round(wolaj(R.tempoBiegu,{...wy,czas:wy.sekundy})):zl)
  const cz2=[cz[0],{...cz[1],ruch:null}],zl2=wolaj(X.wykonanie,{plan:[{id:1,wersja:1,data:'2026-12-07',typ:'Spokojny',metry:10000}],wpisy:cz2,czesci:[{id:'reczny/b',do:'reczny/a'}],dzis:DZIS}),wy2=zl2?.jednostki?.[0]?.wykonanie
  o('trening z dwóch części, druga bez pomiaru ruchu','złączone wykonanie nie ma czasu ruchu, tempo 5:00/km z czasu całkowitego',[null,300],wy2?[wy2.ruch??null,Math.round(wolaj(R.tempoBiegu,{...wy2,czas:wy2.sekundy}))]:zl2)
  // Własności na danych losowych (ziarno stałe).
  const r=los(20261229),cal=(a,b)=>a+Math.floor(r()*(b-a+1)),wl=(nazwa,miara,ocz,wyn)=>dodaj('Własności',nazwa,miara,ocz,wyn)
  const losowe=n=>Array.from({length:n},(_,i)=>{const m=cal(1,42195),c=cal(Math.ceil(m/7),m),tryb=r();return bieg('2026-12-'+String(1+i%22).padStart(2,'0'),r()<.08?null:m,c,tryb<.5?cal(Math.ceil(c*.6),c):tryb<.7?null:tryb<.8?0:undefined,{rodzaj:['Spokojny','Spokojny','Długi','Tempo','Interwały'][cal(0,4)],id:'l'+i})})
  for(let i=1;i<=40;i++){
    const l=losowe(cal(1,25)),b=l,ref=K.zbior(b)
    wl('zbiór losowy '+i,'kontrakt tempa zgodny z kalkulatorem',ref,wolaj(R.pomiarTempa,b))
    const tas=[...l].sort(()=>r()-.5)
    wl('zbiór losowy '+i,'kolejność wpisów nie zmienia miesiąca',J(miesiac(l)),J(miesiac(tas)))
    wl('zbiór losowy '+i,'kolejność wpisów nie zmienia kontraktu',J(wolaj(R.pomiarTempa,l)),J(wolaj(R.pomiarTempa,tas)))
    wl('zbiór losowy '+i,'ponowne przeliczenie daje to samo',J([miesiac(l),wolaj(F.profil,l,DZIS)]),J([miesiac(structuredClone(l)),wolaj(F.profil,structuredClone(l),DZIS)]))
    wl('zbiór losowy '+i,'miesiąc zgodny z kalkulatorem',[K.sumyBiegow(l),K.tempoSpokojne(l),K.obciazenie(l)],(m=>[m?.bieg,m?.tempoSpokojne,m?.obciazenie])(miesiac(l)))
    wl('zbiór losowy '+i,'brak pomiaru nie staje się pomiarem',l.filter(x=>x.metry>0&&x.ruch>0).length,wolaj(R.pomiarTempa,b)?.wRuchu?.biegow)
    // Podział każdego biegu na dwa odcinki zachowuje sumy i tempo.
    const pol=l.filter(x=>x.metry>1&&x.czas>1&&x.ruch>1).flatMap(x=>{const m=cal(1,x.metry-1),c=cal(1,x.czas-1),ru=Math.min(c,cal(1,x.ruch-1)),c2=x.czas-c,r2=x.ruch-ru;return r2>c2?[x]:[{...x,metry:m,czas:c,ruch:ru,id:x.id+'a'},{...x,metry:x.metry-m,czas:c2,ruch:r2,id:x.id+'b'}]}),cal0=l.filter(x=>x.metry>1&&x.czas>1&&x.ruch>1)
    const sumy=z=>z?.calkowite?[z.calkowite.metry,z.calkowite.sekundy,z.calkowite.tempo,z.wRuchu.sekundy,z.wRuchu.tempo]:z
    wl('zbiór losowy '+i,'podział biegów na odcinki zachowuje sumy i tempo',sumy(K.zbior(cal0)),sumy(wolaj(R.pomiarTempa,pol)))
    // Korekta: po zamianie wpisu wynik jest taki, jakby starej wartości nigdy nie było.
    const po=l.map((x,j)=>j?x:{...x,metry:(x.metry??5000)+1000,czas:x.czas+600,ruch:null})
    wl('zbiór losowy '+i,'korekta usuwa wpływ poprzedniej wartości',[K.sumyBiegow(po),K.zbior(po)],[miesiac(po)?.bieg,wolaj(R.pomiarTempa,po)])
    // Wycofany trening (nie ma go na liście aktywnych) nie zostawia śladu.
    wl('zbiór losowy '+i,'usunięcie wpisu daje wynik jak bez niego',[K.sumyBiegow(l.slice(1)),K.obciazenie(l.slice(1))],(m=>[m?.bieg,m?.obciazenie])(miesiac(l.slice(1))))
    // Zepsucie losowego pola nie daje NaN ani Infinity i nie zmienia wkładu pozostałych wpisów.
    const zly=Object.values(ZLE)[cal(0,Object.keys(ZLE).length-1)][0],ze=l.map((x,j)=>j===l.length-1?{...x,...zly}:x)
    wl('zbiór losowy '+i,'zepsuty wpis: bez NaN i Infinity, miesiąc zgodny z kalkulatorem',[[],K.sumyBiegow(ze),K.tempoSpokojne(ze),K.obciazenie(ze),K.zbior(ze)],(m=>[zepsute({m,p:wolaj(F.profil,ze,DZIS),k:wolaj(R.pomiarTempa,ze),t:wolaj(R.tempoOkresu,ze),d:wolaj(D.podsumujImporty,ze)}),m?.bieg,m?.tempoSpokojne,m?.obciazenie,wolaj(R.pomiarTempa,ze)])(miesiac(ze)))
  }
  return w
}
if(import.meta.url==='file://'+process.argv[1]){const w=obliczenia();console.log(w.length,'sprawdzeń, zgodnych',w.filter(x=>x.zgodne).length);if(process.argv[2])for(const x of w.filter(x=>!x.zgodne).slice(0,+process.argv[2]))console.log(x.nr,x.warstwa,'|',x.nazwa,'|',x.miara,'\n   oczekiwane',x.oczekiwane.slice(0,300),'\n   wynik     ',x.wynik.slice(0,300))}
