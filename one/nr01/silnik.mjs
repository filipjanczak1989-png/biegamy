// NR-01, laboratorium. Silnik pomiaru biegu z próbek GPS: dystans, czasy, tempa, okrążenia, wysokość, czujniki i jakość danych.
// Czysty reduktor bez importów, zegara, sieci i ekranu: krok(stan, zdarzenie) zwraca nowy stan i fakty, które z tego zdarzenia wynikły.
// Stan jest zwykłym obiektem JSON, więc zapis po każdym zdarzeniu i wznowienie po zabiciu procesu to JSON.stringify i JSON.parse.
// Jednostki: czas w ms, dystans w metrach, tempo w s/km, prędkość w m/s. Opis zdarzeń i decyzji: KONTRAKT.md.
export const WERSJA=1
export const USTAWIENIA=Object.freeze({
  dokladnoscMax:30,        // m; gorsza próbka nie liczy dystansu
  dokladnoscDobra:15,      // m; gorsza liczy dystans jako ograniczony
  predkoscMax:12,          // m/s; szybciej między dwiema próbkami to skok, a nie bieg
  potwierdzenieSkoku:3,    // tyle zgodnych próbek w nowym miejscu przenosi ślad bez dopisania dystansu
  krokMin:2,               // m; mniejsze przesunięcie od kotwicy to szum
  udzialDokladnosci:.5,    // próg ruchu = max(krokMin, udział × gorsza dokładność z pary)
  progPostojuM:8,          // m; tyle trzeba się oddalić, żeby wyjść z postoju
  postojMs:10000,          // tyle bez ruchu przy dobrym sygnale to postój
  predkoscMarszu:.7,       // m/s; wolniej niż to nie umiemy odróżnić od stania bez prędkości z odbiornika
  predkoscRuchu:.6,        // m/s; prędkość z odbiornika powyżej tej wartości nie pozwala ogłosić postoju
  lukaKrotkaMs:5000,       // do tej przerwy próbki sąsiadują
  lukaMostMs:60000,        // do tej przerwy cięciwa wchodzi do dystansu jako ograniczona; dłuższa nie wchodzi wcale
  brakSygnaluMs:10000,     // tyle bez dobrej próbki to utrata sygnału
  oknoTempaMs:30000,       // tempo wygładzone
  oknoChwiloweMs:6000,     // tempo chwilowe bez prędkości z odbiornika
  rozruchUtcMaxMs:43200000,// po restarcie telefonu przerwę bierzemy z UTC, jeśli mieści się w 12 h
  zmianaZegaraMs:2000,     // przesunięcie UTC względem czasu monotonicznego ponad tę wartość to zmiana zegara
  czujnikMs:5000,          // tyle trzyma ostatni odczyt tętna i kadencji
  wysDokladnoscMax:20,     // m; gorsza wysokość nie wchodzi do przewyższeń
  wysProg:3,               // m; mniejsza zmiana wysokości to szum
  lukiMax:200,             // tyle luk pamiętamy pojedynczo, reszta tylko w licznikach
})
export const TYPY=Object.freeze(['start','probka','tik','czujnik','okrazenie','pauza','wznow','stop','kontekst'])
const R=6371000,RAD=Math.PI/180
// Odległość po kuli o promieniu 6 371 000 m, bez wysokości. Ten sam wzór co w lapy.mjs i przebieg.mjs.
export function odleglosc(a,b){
  const h=Math.sin((b.lat-a.lat)*RAD/2)**2+Math.cos(a.lat*RAD)*Math.cos(b.lat*RAD)*Math.sin((b.lon-a.lon)*RAD/2)**2
  return 2*R*Math.asin(Math.sqrt(Math.min(1,h)))
}
const liczba=x=>typeof x==='number'&&Number.isFinite(x)
const calkowita=x=>Number.isSafeInteger(x)&&x>=0
export function nowy(ustawienia={}){
  return {wersja:WERSJA,u:{...USTAWIENIA,...ustawienia},faza:'gotowy',nr:-1,rozruch:null,mono:null,utc:null,przes:null,startUtc:null,
    t:0,czas:0,pauzy:0,postoje:0,bezPomiaru:0,odProbkiRuch:0,odProbkiPostoj:0,odRuchu:0,czasWznowienia:0,
    m:0,ograniczone:{slabaDokladnosc:0,most:0},ostatniaOgraniczona:null,
    ostatnia:null,kotwica:null,kotwicaRuch:0,kotwicaLuka:false,kandydaci:[],postoj:null,sygnal:'szukam',utrataOd:null,
    okno:[[0,0]],kmSlad:[[0,0]],kilometry:[],okrazenia:[],okrOd:{m:0,czas:0,ruch:0},
    wys:{ref:null,wygl:null,wzrost:0,spadek:0,probek:0,sumaDokl:0,zDokl:0,min:null,max:null,baro:0},
    tetno:{wartosc:null,wiek:0,suma:0,ms:0,max:null,min:null,odrzucone:0},kadencja:{wartosc:null,wiek:0,suma:0,ms:0,max:null,min:null,odrzucone:0},
    jakosc:{probek:0,przyjete:0,odrzucone:{bledna:0,dokladnosc:0,skok:0,duplikat:0,cofniecie:0},powtorzone:0,bledneZdarzenia:0,cofnieteZdarzenia:0,
      luki:[],lukiIle:0,lukiMs:0,przeskoki:0,zmianyZegara:[],rozruchy:[],postojow:0}}
}
export const ruch=s=>s.czas-s.postoje-s.bezPomiaru
const progRuchu=(s,p)=>{
  const prog=Math.max(s.u.krokMin,s.u.udzialDokladnosci*Math.max(s.kotwica.dok,p.dok))
  return s.postoj?Math.max(s.u.progPostojuM,2*prog):prog
}
function luka(s,rodzaj,od,koniec,prosta){
  s.jakosc.lukiIle++;s.jakosc.lukiMs+=koniec-od
  if(rodzaj==='przeskok')s.jakosc.przeskoki++
  if(s.jakosc.luki.length<s.u.lukiMax)s.jakosc.luki.push({rodzaj,od,do:koniec,prosta:Math.round(prosta*100)/100})
  s.ostatniaOgraniczona=ruch(s)
}
// Czas płynie przy każdym zdarzeniu. Stoper (czas) stoi w pauzie. Każda milisekunda stopera trafia do ruchu, postoju albo czasu bez pomiaru.
function uplyw(s,dt){
  s.t+=dt
  if(s.faza==='pauza'){s.pauzy+=dt;return}
  s.czas+=dt
  if(!s.ostatnia)s.bezPomiaru+=dt
  else if(s.postoj){s.postoje+=dt;s.odProbkiPostoj+=dt}
  else{s.odProbkiRuch+=dt;s.odRuchu+=dt}
  for(const c of [s.tetno,s.kadencja])if(c.wartosc!==null){
    const wazne=Math.max(0,Math.min(dt,s.u.czujnikMs-c.wiek))
    c.suma+=c.wartosc*wazne;c.ms+=wazne;c.wiek+=dt
    if(c.wiek>=s.u.czujnikMs)c.wartosc=null
  }
}
// Czas od ostatniej dobrej próbki, którego nie umiemy przypisać: po długiej luce i po przeskoku nie jest ani ruchem, ani postojem.
function bezPomiaru(s){
  s.bezPomiaru+=s.odProbkiRuch+s.odProbkiPostoj;s.postoje-=s.odProbkiPostoj
  s.odProbkiRuch=s.odProbkiPostoj=0
}
function przerwijSlad(s){
  s.ostatnia=s.kotwica=null;s.kandydaci=[];s.postoj=null;s.odRuchu=s.odProbkiRuch=s.odProbkiPostoj=0;s.kotwicaLuka=false
}
function nadzor(s,fakty){
  if(s.faza!=='trwa')return
  const u=s.u,cisza=s.ostatnia?s.czas-s.ostatnia.czas:s.czas-s.czasWznowienia
  if(s.sygnal!=='brak'&&cisza>=u.brakSygnaluMs){
    s.sygnal='brak';s.utrataOd=s.czas-cisza
    fakty.push({typ:'utrata_sygnalu',odCzas:s.utrataOd,odStartu:!s.ostatnia})
  }
  // Postój: dobre próbki przychodzą, a kotwica nie drgnęła. Liczy się wstecz, od ostatniego ruchu.
  if(!s.postoj&&s.ostatnia&&s.sygnal==='jest'&&cisza<=u.lukaKrotkaMs&&!(s.ostatnia.predkosc>=u.predkoscRuchu)){
    const prog=Math.max(u.krokMin,u.udzialDokladnosci*Math.max(s.kotwica.dok,s.ostatnia.dok))
    if(s.odRuchu>=Math.max(u.postojMs,1500*prog/u.predkoscMarszu)){
      s.postoj={odCzas:s.czas-s.odRuchu};s.postoje+=s.odRuchu;s.odProbkiPostoj+=s.odProbkiRuch;s.odProbkiRuch=0;s.odRuchu=0;s.jakosc.postojow++
      fakty.push({typ:'postoj_poczatek',odCzas:s.postoj.odCzas})
    }
  }
}
function wysokosc(s,z){
  if(!liczba(z.wysokosc)||Math.abs(z.wysokosc)>9000||s.postoj)return
  const dok=liczba(z.dokladnoscWys)&&z.dokladnoscWys>=0?z.dokladnoscWys:null,w=s.wys
  if(dok!==null&&dok>s.u.wysDokladnoscMax)return
  w.probek++;if(dok!==null){w.zDokl++;w.sumaDokl+=dok}
  if(z.zrodloWys==='baro')w.baro++
  w.wygl=w.wygl===null?z.wysokosc:w.wygl+.2*(z.wysokosc-w.wygl)
  w.min=w.min===null?w.wygl:Math.min(w.min,w.wygl);w.max=w.max===null?w.wygl:Math.max(w.max,w.wygl)
  if(w.ref===null){w.ref=w.wygl;return}
  const prog=Math.max(s.u.wysProg,.5*(dok??2*s.u.wysProg)),d=w.wygl-w.ref
  if(d>=prog){w.wzrost+=d;w.ref=w.wygl}else if(d<=-prog){w.spadek-=d;w.ref=w.wygl}
}
function czujniki(s,z){
  for(const [pole,c,min,max] of [['tetno',s.tetno,30,240],['kadencja',s.kadencja,1,300]]){
    if(z[pole]===undefined||z[pole]===null)continue
    if(!Number.isInteger(z[pole])||z[pole]<min||z[pole]>max){c.odrzucone++;continue}
    c.wartosc=z[pole];c.wiek=0;c.max=c.max===null?z[pole]:Math.max(c.max,z[pole]);c.min=c.min===null?z[pole]:Math.min(c.min,z[pole])
  }
}
function przesun(s,p,d,fakty){
  const u=s.u
  if(s.postoj){fakty.push({typ:'postoj_koniec',odCzas:s.postoj.odCzas,ms:p.czas-s.postoj.odCzas});s.postoj=null}
  const m0=s.m,m1=m0+d,r0=s.kotwicaRuch,r1=ruch(s)-(s.czas-p.czas)
  for(let km=Math.floor(m0/1000)+1;km*1000<=m1;km++){
    const rK=r0+(km*1000-m0)/d*(r1-r0),cK=p.czas-(r1-rK),pop=s.kilometry.at(-1)
    const wpis={km,czas:Math.round(cK),ruch:Math.round(rK),odcinekCzas:Math.round(cK)-(pop?.czas??0),odcinekRuch:Math.round(rK)-(pop?.ruch??0)}
    s.kilometry.push(wpis);fakty.push({typ:'kilometr',...wpis})
  }
  s.m=m1
  if(s.kotwicaLuka){s.ograniczone.most+=d;luka(s,'most',s.kotwica.czas,p.czas,d)}
  else if(Math.max(s.kotwica.dok,p.dok)>u.dokladnoscDobra){s.ograniczone.slabaDokladnosc+=d;s.ostatniaOgraniczona=r1}
  s.kotwica=p;s.kotwicaRuch=r1;s.kotwicaLuka=false;s.odRuchu=Math.min(s.odRuchu,s.czas-p.czas)
  s.okno.push([r1,m1]);while(s.okno.length>2&&s.okno[1][0]<=r1-2*u.oknoTempaMs)s.okno.shift()
  if(m1-s.kmSlad.at(-1)[1]>=20){s.kmSlad.push([r1,m1]);while(s.kmSlad.length>2&&s.kmSlad[1][1]<=m1-1000)s.kmSlad.shift()}
}
function probka(s,z,fakty){
  const u=s.u,j=s.jakosc
  j.probek++
  if(!liczba(z.lat)||!liczba(z.lon)||Math.abs(z.lat)>90||Math.abs(z.lon)>180||z.lat===0&&z.lon===0||!liczba(z.dokladnosc)||z.dokladnosc<0){j.odrzucone.bledna++;return}
  if(z.dokladnosc>u.dokladnoscMax){j.odrzucone.dokladnosc++;return}
  // Próbka niesie czas pomiaru. Dostarczona z opóźnieniem (paczka z Androida) jest liczona w swoim czasie, o ile nie cofa śladu.
  const p={lat:z.lat,lon:z.lon,dok:z.dokladnosc,czas:s.czas-(s.mono-z.mono),predkosc:liczba(z.predkosc)&&z.predkosc>=0?z.predkosc:null}
  if(p.czas<s.czasWznowienia||s.ostatnia&&p.czas<s.ostatnia.czas){j.odrzucone.cofniecie++;return}
  const przyjmij=()=>{
    j.przyjete++;s.ostatnia=p;s.kandydaci=[]
    const zalegle=s.czas-p.czas;s.odProbkiRuch=Math.min(s.odProbkiRuch,zalegle);s.odProbkiPostoj=Math.min(s.odProbkiPostoj,zalegle)
    if(s.sygnal!=='jest'){
      if(s.sygnal==='brak')fakty.push({typ:'odzyskanie_sygnalu',odCzas:s.utrataOd,ms:p.czas-s.utrataOd})
      s.sygnal='jest';s.utrataOd=null
    }
    wysokosc(s,z)
  }
  if(!s.ostatnia){
    // Pierwsza dobra próbka po starcie albo wznowieniu: czas do niej jest już policzony jako bez pomiaru.
    przyjmij();s.kotwica=p;s.kotwicaRuch=ruch(s);s.odRuchu=0;return
  }
  const dt=p.czas-s.ostatnia.czas
  if(dt===0){j.odrzucone.duplikat++;return}
  const d0=odleglosc(s.ostatnia,p)
  if(d0-s.ostatnia.dok-p.dok>u.predkoscMax*dt/1000){
    // Skok. Jedna próbka w innym miejscu to błąd odbiornika. Kilka zgodnych ze sobą to prawdziwe nowe miejsce: przenosimy ślad, dystansu nie dopisujemy.
    j.odrzucone.skok++
    const pop=s.kandydaci.at(-1)
    s.kandydaci=pop&&p.czas>pop.czas&&odleglosc(pop,p)-pop.dok-p.dok<=u.predkoscMax*(p.czas-pop.czas)/1000?[...s.kandydaci,p]:[p]
    if(s.kandydaci.length>=u.potwierdzenieSkoku){
      const od=s.ostatnia.czas
      bezPomiaru(s);luka(s,'przeskok',od,p.czas,d0)
      if(s.postoj){fakty.push({typ:'postoj_koniec',odCzas:s.postoj.odCzas,ms:od-s.postoj.odCzas});s.postoj=null}
      przyjmij();s.kotwica=p;s.kotwicaRuch=ruch(s);s.odRuchu=0;s.kotwicaLuka=false
    }
    return
  }
  if(dt>u.lukaMostMs){
    // Długa luka: nie wiemy, którędy i jak szybko. Cięciwę zapisujemy przy luce, do dystansu nie wchodzi.
    const od=s.ostatnia.czas
    bezPomiaru(s);luka(s,'brak',od,p.czas,d0)
    if(s.postoj){fakty.push({typ:'postoj_koniec',odCzas:s.postoj.odCzas,ms:od-s.postoj.odCzas});s.postoj=null}
    przyjmij();s.kotwica=p;s.kotwicaRuch=ruch(s);s.odRuchu=0;s.kotwicaLuka=false
    return
  }
  if(dt>u.lukaKrotkaMs)s.kotwicaLuka=true
  const d=odleglosc(s.kotwica,p),prog=progRuchu(s,p)
  przyjmij()
  if(d>=prog)przesun(s,p,d,fakty)
}
// Jedno zdarzenie. Zdarzenie z numerem już widzianym nic nie zmienia, więc ponowne dostarczenie jest bezpieczne.
export function krok(stan,z){
  const s=structuredClone(stan),fakty=[],wynik={stan:s,fakty,przyjete:false}
  if(!z||typeof z!=='object'||!TYPY.includes(z.typ)||!calkowita(z.nr)||!calkowita(z.mono)){s.jakosc.bledneZdarzenia++;return wynik}
  if(z.nr<=s.nr){s.jakosc.powtorzone++;return wynik}
  if(s.faza==='koniec'||s.faza==='gotowy'&&z.typ!=='start'||s.faza!=='gotowy'&&z.typ==='start'){s.nr=z.nr;s.jakosc.bledneZdarzenia++;return wynik}
  const utc=calkowita(z.utc)?z.utc:null,rozruch=z.rozruch??s.rozruch
  if(z.typ==='start'){
    Object.assign(s,{nr:z.nr,faza:'trwa',rozruch,mono:z.mono,utc,startUtc:utc,przes:utc===null?null:utc-z.mono})
    wynik.przyjete=true;fakty.push({typ:'start',utc});return wynik
  }
  let dt
  if(rozruch!==s.rozruch){
    // Telefon uruchomił się ponownie: czas monotoniczny liczy od nowa. Przerwę znamy tylko z zegara UTC i tak ją oznaczamy.
    const zUtc=utc!==null&&s.utc!==null?utc-s.utc:null,pewne=zUtc!==null&&zUtc>=0&&zUtc<=s.u.rozruchUtcMaxMs
    dt=pewne?zUtc:0
    s.jakosc.rozruchy.push({t:s.t,ms:dt,podstawa:pewne?'utc':'nieznana'})
    s.rozruch=rozruch;s.przes=null
  }else{
    dt=z.mono-s.mono
    if(dt<0&&z.typ!=='probka'){s.nr=z.nr;s.jakosc.cofnieteZdarzenia++;return wynik}
  }
  s.nr=z.nr;wynik.przyjete=true
  if(dt>=0){
    s.mono=z.mono
    if(utc!==null){
      const przes=utc-z.mono
      if(s.przes!==null&&Math.abs(przes-s.przes)>s.u.zmianaZegaraMs)s.jakosc.zmianyZegara.push({t:s.t+dt,ms:przes-s.przes})
      s.przes=przes;s.utc=utc
    }
    uplyw(s,dt)
  }
  if(z.typ==='pauza'){
    if(s.faza==='trwa'){s.faza='pauza';przerwijSlad(s);s.sygnal='szukam';s.utrataOd=null;fakty.push({typ:'pauza'})}
  }else if(z.typ==='wznow'){
    if(s.faza==='pauza'){s.faza='trwa';s.czasWznowienia=s.czas;fakty.push({typ:'wznowienie'})}
  }else if(s.faza==='trwa'){
    if(z.typ==='probka'||z.typ==='czujnik')czujniki(s,z)
    if(z.typ==='probka')probka(s,z,fakty)
    nadzor(s,fakty)
    if(z.typ==='okrazenie'){
      const o={nr:s.okrazenia.length+1,m:s.m-s.okrOd.m,czas:s.czas-s.okrOd.czas,ruch:ruch(s)-s.okrOd.ruch}
      if(o.czas>0){s.okrazenia.push(o);s.okrOd={m:s.m,czas:s.czas,ruch:ruch(s)};fakty.push({typ:'okrazenie',...o})}
    }
  }
  if(z.typ==='stop'){
    if(s.faza==='trwa'&&s.ostatnia&&s.czas-s.ostatnia.czas>s.u.lukaMostMs){const od=s.ostatnia.czas;bezPomiaru(s);luka(s,'brak',od,s.czas,0)}
    s.faza='koniec';fakty.push({typ:'stop'})
  }
  return wynik
}
// Tempo z okna śladu w czasie ruchu, od chwili odRuch (początek etapu) i nie dalej niż okno wstecz. Bez dość danych: null.
export function tempoOkna(s,oknoMs,odRuch=0,minMs=10000,minM=20){
  const r1=ruch(s),m1=s.m,r0=Math.max(r1-oknoMs,odRuch),punkty=s.okno
  if(r1-r0<minMs||punkty[0][0]>r0)return null
  let i=punkty.length-1
  while(i>0&&punkty[i][0]>r0)i--
  const [ra,ma]=punkty[i],[rb,mb]=punkty[i+1]??[r1,m1],m0=rb>ra?ma+(r0-ra)/(rb-ra)*(mb-ma):ma
  return m1-m0>=minM?(r1-r0)/(m1-m0):null
}
const srednia=c=>c.ms>0?Math.round(c.suma/c.ms):null
// Odczyt dla pozostałych warstw. Każde tempo jest liczbą albo null; null znaczy „nie wiem”, nigdy zero.
export function odczyt(s){
  const r=ruch(s),m=s.m,pewny=s.faza==='trwa'&&s.sygnal==='jest'&&!s.postoj,km=s.kmSlad
  let ostatniKm=null
  if(m>=1000&&km[0][1]<=m-1000){
    let i=km.length-1
    while(i>0&&km[i][1]>m-1000)i--
    const [ra,ma]=km[i],[rb,mb]=km[i+1]??[s.kotwicaRuch,m]
    ostatniKm=(s.kotwicaRuch-(mb>ma?ra+(m-1000-ma)/(mb-ma)*(rb-ra):ra))/1000
  }
  const v=s.ostatnia?.predkosc,w=s.wys,ogr=s.ograniczone.slabaDokladnosc+s.ograniczone.most,okr={m:m-s.okrOd.m,czas:s.czas-s.okrOd.czas,ruch:r-s.okrOd.ruch}
  const swieze=s.ostatniaOgraniczona!==null&&r-s.ostatniaOgraniczona<s.u.oknoTempaMs
  return {faza:s.faza,sygnal:s.sygnal,postoj:!!s.postoj,
    metry:m,metryOgraniczone:ogr,
    czas:{uplynelo:s.t,calkowity:s.czas,ruch:r,postoje:s.postoje,pauzy:s.pauzy,bezPomiaru:s.bezPomiaru},
    tempo:{chwilowe:!pewny?null:v>=s.u.predkoscRuchu?1000/v:tempoOkna(s,s.u.oknoChwiloweMs,0,3000,5),
      wygladzone:pewny?tempoOkna(s,s.u.oknoTempaMs):null,ostatniKm,
      okrazenie:okr.m>0?okr.ruch/okr.m:null,calkowite:m>0?s.czas/m:null,wRuchu:m>0?r/m:null,zPomiaru:m>0?(s.czas-s.bezPomiaru)/m:null},
    okrazenie:okr,kilometry:s.kilometry,okrazenia:s.okrazenia,
    wysokosc:{wzrost:Math.round(w.wzrost),spadek:Math.round(w.spadek),min:w.min,max:w.max,
      jakosc:!w.probek?'brak':w.probek>=.8*s.jakosc.przyjete&&w.zDokl>=.8*w.probek&&w.sumaDokl/w.zDokl<=8?'dobra':'ograniczona',zrodlo:!w.probek?null:w.baro>=.8*w.probek?'baro':'gps'},
    tetno:{teraz:s.tetno.wartosc,srednie:srednia(s.tetno),max:s.tetno.max,pokrycieMs:s.tetno.ms},
    kadencja:{teraz:s.kadencja.wartosc,srednia:srednia(s.kadencja),max:s.kadencja.max,pokrycieMs:s.kadencja.ms},
    // Wiarygodność teraz: 'pełna', 'ograniczona' (słaba dokładność albo świeża luka) lub 'brak' (nie ma sygnału). Warstwy wyżej nie oceniają tempa bez 'pełna'.
    wiarygodnosc:s.faza!=='trwa'||s.sygnal!=='jest'?'brak':swieze||s.ostatnia.dok>s.u.dokladnoscDobra||s.kotwicaLuka?'ograniczona':'pełna',
    jakosc:{...s.jakosc,pokrycie:s.czas>0?1-s.bezPomiaru/s.czas:null,udzialOgraniczonych:m>0?ogr/m:0,
      // Ocena całości: 'pełna' bez luk i z dobrym sygnałem, 'ograniczona' gdy część dystansu albo czasu jest niepewna, 'słaba' gdy ponad piąta część.
      ocena:m<=0?'brak':(ogr/m>.2||s.bezPomiaru/s.czas>.2)?'słaba':(ogr/m>.02||s.bezPomiaru/s.czas>.02||s.jakosc.rozruchy.length)?'ograniczona':'pełna'}}
}
