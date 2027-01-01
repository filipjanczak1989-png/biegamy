// Źródła śladu dla map i analizy: plik FIT, GPX, TCX, strumienie Intervals.icu i dziennik natywnego biegu (native-run-v1).
// Każde źródło trafia do tej samej postaci, którą liczy przebieg.mjs. Tu nie ma sieci, bazy ani ekranu: niczego nie pobieramy i niczego nie zapisujemy.
// Zasada jak w przebieg.mjs: czego źródło nie zapisało, tego nie ma. Brak pomiaru to brak, nie zero.
import {czytajPrzebieg,przebieg,odleglosc} from '../przebieg.mjs'
import {luki} from './analiza.mjs'

function wymagaj(ok,opis){
  if(!ok)throw Object.assign(Error(opis),{kod:400})
}
const liczba=x=>typeof x==='number'&&Number.isFinite(x)
// Dziura w zapisie, przez którą człowiek się przemieścił, nie jest postojem: zapis zgubił sygnał, a bieg trwał.
// Plik GPX i TCX nie mówią, czy stoper stał, więc rozstrzyga ruch: co najmniej 20 m i średnio 0,5 m/s przez dziurę.
// Taka dziura wraca do czasu ruchu i zostaje opisana jako luka zapisu. Tempo chwilowe w jej środku pozostaje nieznane.
export function rozdzielLuki(p){
  if(p.metry===null)return {...p,lukiZapisu:[]}
  const l=p.probki,lukiZapisu=[],przerwy=[]
  for(const x of p.przerwy){
    const a=l.findLast(q=>q.t<=x.od+.5),b=l.find(q=>q.t>=x.do-.5),m=a&&b?b.d-a.d:0
    if(p.format!=='FIT'&&p.format!=='native-run-v1'&&x.skad==='stoper'&&a&&b&&!l.some(q=>q.t>a.t&&q.t<b.t)&&m>=20&&m/(b.t-a.t)>=.5)lukiZapisu.push({od:a.t,do:b.t,metry:m})
    else przerwy.push(x)
  }
  return {...p,przerwy,lukiZapisu}
}
// Odcinek bez położenia, na którego końcach człowiek jest w dwóch różnych miejscach, nie jest postojem ani ruchem o znanym dystansie.
// Zostaje poza czasem ruchu, ale z podpisem 'brak pomiaru', żeby nikt nie wziął go za odpoczynek.
function bezPomiaru(p){
  if(p.dystans!=='ślad GPS'&&p.format!=='native-run-v1')return p
  const zL=luki(p).filter(q=>q.prosta>=30),przerwy=[]
  for(const x of p.przerwy){
    const q=x.skad==='brak ruchu'&&zL.find(q=>q.od<x.do&&q.do>x.od)
    if(!q){przerwy.push(x);continue}
    if(q.od-x.od>=10)przerwy.push({od:x.od,do:q.od,skad:'brak ruchu'})
    przerwy.push({od:Math.max(x.od,q.od),do:Math.min(x.do,q.do),skad:'brak pomiaru'})
    if(x.do-q.do>=10)przerwy.push({od:q.do,do:x.do,skad:'brak ruchu'})
  }
  return {...p,przerwy}
}
const opis=(p,zrodlo,dystans,dodatki={})=>({...bezPomiaru(rozdzielLuki(p)),zrodlo,zrodloDystansu:dystans??(p.dystans==='urządzenie'?'urządzenie':p.dystans==='ślad GPS'?'ślad GPS':null),...dodatki})

// ── Plik ──
export function zPliku(bajty,nazwa='',nr=0){
  const plik=czytajPrzebieg(bajty,nazwa)
  return opis(przebieg(plik,nr),'plik '+plik.format,null,{czesci:plik.czesci})
}

// ── Intervals.icu ──
// Wejście to odpowiedź, którą One już umie dostać od dostawcy: opis aktywności, strumienie i (gdy są) interwały. Tego modułu nie obchodzi, kto i kiedy je pobrał.
// Strumień latlng ma szerokości w `data`, a długości w `data2`. Pozostałe strumienie mają po jednej wartości na próbkę.
const SPORT={Run:'bieg',TrailRun:'bieg',VirtualRun:'bieg',Walk:'marsz',Hike:'marsz',Ride:'rower',VirtualRide:'rower',Swim:'pływanie'}
export function zIntervals({aktywnosc={},strumienie,interwaly=[]}){
  wymagaj(Array.isArray(strumienie),'Brakuje strumieni aktywności.')
  const s=Object.fromEntries(strumienie.map(x=>[x.type,x])),czas=s.time?.data
  wymagaj(Array.isArray(czas)&&czas.length>=2,'Aktywność nie ma osi czasu, więc nie ma przebiegu.')
  const pole=(n,i)=>{const v=s[n]?.data?.[i];return liczba(v)?v:undefined}
  const probki=[],stopy=[]
  for(let i=0;i<czas.length;i++){
    if(!liczba(czas[i]))continue
    const lat=pole('latlng',i),lon=liczba(s.latlng?.data2?.[i])?s.latlng.data2[i]:undefined,x={t:czas[i]}
    if(lat!==undefined&&lon!==undefined){x.lat=lat;x.lon=lon}
    for(const [n,k] of [['distance','d'],['altitude','wys'],['heartrate','tetno'],['cadence','kad'],['watts','moc'],['temp','temp']]){const v=pole(n,i);if(v!==undefined)x[k]=v}
    // Dziura w czasie bez przyrostu dystansu to zatrzymany zapis. Dziura z dystansem to zapis, który trwał bez próbek: zostaje luką, nie postojem.
    const p=probki.at(-1)
    if(p&&x.t-p.t>10&&!(x.d-p.d>.5*(x.t-p.t)))stopy.push([p.t,x.t])
    probki.push(x)
  }
  wymagaj(probki.length>=2,'Aktywność nie ma przebiegu.')
  const utc=/(?:Z|[+-]\d{2}:?\d{2})$/i.test(aktywnosc.start_date)?Date.parse(aktywnosc.start_date):NaN,lapy=[]
  for(const x of interwaly){
    const a=czas[x.start_index],b=czas[Math.min(czas.length-1,x.end_index)]
    if(liczba(a)&&liczba(b)&&b>a)lapy.push({od:a,do:b,rodzaj:{WORK:'praca',RECOVERY:'przerwa',WARMUP:'rozgrzewka',COOLDOWN:'schłodzenie'}[x.type]??'z zegarka',...(x.type==='WORK'?{przerwa:false,zKroku:true}:['RECOVERY','WARMUP','COOLDOWN'].includes(x.type)?{przerwa:true,zKroku:true}:{})})
  }
  const surowe={format:'Intervals.icu',utc:Number.isFinite(utc)?utc:0,probki,stopy,lapy,czesci:[{od:probki[0].t,do:probki.at(-1).t,dyscyplina:SPORT[aktywnosc.type]??'nieznana'}]}
  return opis(przebieg({nazwa:aktywnosc.name??'',format:surowe.format,bezStrefy:!Number.isFinite(utc),surowe}),'Intervals.icu')
}

// ── Natywny bieg ──
// Dziennik native-run-v1 ma położenia, pauzy, okrążenia i przerwy pomiaru, ale dystansu nie ma: liczy go silnik.
// Dlatego bierzemy silnik z zewnątrz (native-run/wzorzec/silnik.mjs albo jego zgodny odpowiednik) i to jego metry są dystansem śladu.
// Silnik potwierdza ruch z opóźnieniem i dopisuje metry porcjami, więc jego licznik nie mówi, w której sekundzie metr powstał.
// Dzielimy je między próbki w oknach około minuty, proporcjonalnie do drogi po odczytach liczonej z progiem (co najmniej 5 m albo dokładność odczytu),
// żeby drżenie odbiornika na postoju nie dostało ani metra. Suma zawsze równa się wynikowi silnika.
export function zNativeRun(zdarzenia,{silnik,nazwa='Bieg z telefonu'}={}){
  wymagaj(Array.isArray(zdarzenia)&&zdarzenia.length>=2,'Dziennik biegu jest pusty.')
  wymagaj(silnik&&typeof silnik.nowy==='function'&&typeof silnik.krok==='function'&&typeof silnik.wynik==='function','Do dziennika natywnego biegu potrzebny jest silnik native-run-v1.')
  const stan=silnik.nowy(),probki=[],stopy=[],lapy=[],przerwyPomiaru=[],licznik=[],droga=[],wezel=[]
  let start=null,pauzaOd=null,okrOd=0,koniec=0,kotwica=null,h=0
  const razem=()=>{const w=silnik.wynik(stan).stan;return (w.metryZmierzone??0)+(w.metrySzacowane??0)}
  for(const e of zdarzenia){
    silnik.krok(stan,e)
    const t=e.t/1000
    koniec=Math.max(koniec,t)
    if(e.typ==='start')start=e
    else if(e.typ==='pauza')pauzaOd??=t
    else if(e.typ==='wznow'&&pauzaOd!==null){stopy.push([pauzaOd,t]);pauzaOd=null}
    else if(e.typ==='okrazenie'){if(t>okrOd)lapy.push({od:okrOd,do:t,rodzaj:'ręczne'});okrOd=t}
    else if(e.typ==='przerwa')przerwyPomiaru.push({od:e.od/1000,do:e.do/1000,powod:e.powod??null})
    else if(e.typ==='polozenie'||e.typ==='takt'){
      // Odczyt bez sensu nie jest położeniem. Słaby odczyt zostaje na mapie jako punkt o znanej niepewności: o metrach i tak rozstrzyga silnik.
      let x=probki.at(-1)
      const ma=e.typ==='polozenie'&&liczba(e.lat)&&liczba(e.lon)&&!(e.lat===0&&e.lon===0)
      if(!x||t>x.t){x={t};probki.push(x);licznik.push(0);wezel.push(false)}
      else if(!(ma&&x.lat===undefined&&x.t===t)){licznik[licznik.length-1]=razem();continue}
      if(ma){
        Object.assign(x,{lat:e.lat,lon:e.lon,dokl:e.dokl},liczba(e.wys)?{wys:e.wys}:{})
        if(!kotwica){kotwica=x;wezel[wezel.length-1]=true}
        else{const m=odleglosc(kotwica,x);if(m>Math.max(5,e.dokl??5)){h+=m;kotwica=x;wezel[wezel.length-1]=true}}
      }
      licznik[licznik.length-1]=razem();droga[probki.length-1]=h
    }
  }
  if(pauzaOd!==null&&koniec>pauzaOd)stopy.push([pauzaOd,koniec])
  if(lapy.length&&koniec>okrOd)lapy.push({od:okrOd,do:koniec,rodzaj:'ręczne'})
  const w=silnik.wynik(stan)
  wymagaj(start&&probki.filter(x=>x.lat!==undefined).length>=2,'W dzienniku nie ma śladu: za mało położeń.')
  licznik[licznik.length-1]=razem()
  // Drżenie odbiornika na postoju też potrafi przekroczyć próg. Krok drogi liczy się tylko wtedy, gdy w ciągu 12 s przed nim albo po nim
  // silnik dopisał metry: gdzie silnik stoi, tam droga po odczytach też stoi.
  {
    let odjete=0,a=0,b=0,poprz=0
    for(let i=0;i<probki.length;i++){
      const krok=droga[i]-poprz;poprz=droga[i]
      while(probki[a].t<probki[i].t-12)a++
      while(b<probki.length-1&&probki[b+1].t<=probki[i].t+12)b++
      if(krok>0&&!(licznik[b]>licznik[a])){odjete+=krok;wezel[i]=false}
      droga[i]-=odjete
    }
  }
  // Droga z progiem rośnie skokami co kilka metrów. Między skokami rozkładamy ją równo w czasie, żeby tempo chwilowe nie miało schodków.
  // Wyjątek: gdy odczyty przez ponad 15 s zostają przy kotwicy, człowiek stał. Wtedy droga stoi aż do ostatniego takiego odczytu.
  for(let a=wezel.indexOf(true),b;a>=0&&(b=wezel.indexOf(true,a+1))>0;a=b){
    let c=b-1
    while(c>a&&probki[c].lat===undefined)c--
    const od=probki[c].t-probki[a].t>15?c:a
    for(let i=a+1;i<b;i++)droga[i]=i<=od?droga[a]:droga[a]+(droga[b]-droga[a])*(probki[i].t-probki[od].t)/(probki[b].t-probki[od].t)
  }
  for(let a=0;a<probki.length-1;){
    let b=a+1
    while(b<probki.length-1&&(probki[b].t-probki[a].t<60||!wezel[b]))b++
    const dm=licznik[b]-licznik[a],dh=droga[b]-droga[a],dt=probki[b].t-probki[a].t
    for(let i=a;i<=b;i++)probki[i].d=licznik[a]+dm*(dh>0?(droga[i]-droga[a])/dh:(probki[i].t-probki[a].t)/dt)
    a=b
  }
  const surowe={format:'native-run-v1',utc:start.utc??0,probki,stopy,lapy,czesci:[{od:0,do:koniec,dyscyplina:/marsz|spacer/i.test(start.rodzaj??'')?'marsz':'bieg'}]}
  const p=przebieg({nazwa,format:surowe.format,bezStrefy:!liczba(start.utc),surowe})
  return opis(p,'telefon (native-run-v1)','silnik Native Run',{natywny:{stan:w.stan,jakosc:w.szczegoly?.jakosc??null,luki:w.szczegoly?.luki??null},przerwyPomiaru,plan:start.plan??null})
}

// Rozpoznanie po zawartości, dla ekranu z jednym polem „wczytaj”.
export function zCzegokolwiek(wejscie,opcje={}){
  if(wejscie instanceof Uint8Array)return zPliku(wejscie,opcje.nazwa)
  if(Array.isArray(wejscie)&&wejscie[0]?.typ==='start')return zNativeRun(wejscie,opcje)
  if(wejscie&&Array.isArray(wejscie.strumienie))return zIntervals(wejscie)
  wymagaj(false,'Nie rozpoznaję tego źródła. Umiem FIT, GPX, TCX, strumienie Intervals.icu i dziennik native-run-v1.')
}
