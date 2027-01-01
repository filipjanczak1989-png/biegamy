// NR-01. Wzorzec silnika Native Run w JavaScript, napisany z kontraktu native-run-v1, bez zaglądania do Kotlina.
// Czysta funkcja bez importów, zegara i plików: licz(zdarzenia) → {stan, komunikaty, szczegoly}. Te same zdarzenia dają ten sam wynik.
// Stan pośredni jest zwykłym obiektem JSON (nowy, krok), więc silnik można też prowadzić zdarzenie po zdarzeniu.
// Jednostki: czas w ms, dystans w metrach, tempo w s/km. Opis algorytmów i uzasadnienie progów: ALGORYTMY.md.
export const WERSJA='native-run-v1/wzorzec-1'
export const PROGI=Object.freeze({
  promien:6371008.8,     // m, średni promień Ziemi
  doklMax:30,            // m; gorszy odczyt nie jest pomiarem (kontrakt, sekcja 7)
  doklDobra:15,          // m; gorszy liczy dystans jako ograniczony
  predkoscMax:12,        // m/s; szybciej między dwoma odczytami to skok (kontrakt)
  skokZapas:3,           // tyle odchyleń szumu dopuszczamy ponad sumę dokładności, zanim uznamy skok
  skokPotwierdzenie:3,   // tyle zgodnych odczytów w nowym miejscu przenosi ślad bez dopisania dystansu
  krokMin:4,             // m; przesunięcie liczy się od max(4 m, połowa dokładności) (kontrakt)
  krokSzum:8,            // … i nie mniej niż tyle odchyleń szumu położenia po uśrednieniu
  spoczynekMs:5000,      // po tylu bez przesunięcia ruszenie z miejsca wymaga półtora progu (droga i tak liczy się od kotwicy)
  krokLamanej:6,         // między kotwicą a odczytem, który potwierdził ruch, droga idzie przez odczyty odległe o tyle odchyleń szumu
  lamanaMin:.5,          // m; … i nie bliższe niż tyle
  usrednianieOd:.5,      // m; od takiego szumu położenie to średnia z odczytów z ostatnich 2,5 s
  usrednianieMs:2500,
  lagiSzumu:[4,8],       // szum skorelowany w czasie (dryf) widać dopiero w trzeciej różnicy odczytów odległych o tyle próbek
  oknoKorelacji:60,      // z tylu reszt na każdy odstęp
  korelacjaOd:2,         // dryf uznajemy za zmierzony, gdy wariancja na dłuższym odstępie przekracza tyle razy wariancję sąsiednich odczytów
  oknoDryfuM:25,         // m; dryf oceniamy tylko na oknach nie dłuższych niż tyle
  dryfMax:.7,            // dryf przyjęty do rachunku najwyżej tyle zgłaszanej dokładności (odchylenie na oś)
  korelacjaMnoznik:2.5,  // wariancja różnicy dwóch położeń wobec wariancji z trzeciej różnicy (rachunek w ALGORYTMY.md)
  ruszenieDaleko:2,      // koniec postoju potwierdza oddalenie o tyle promieni postoju…
  ruszenieOsiadlMs:20000,// …albo pozostanie poza promieniem przez tyle
  nawrotSzum:.75,        // nawrót: najdalszy z dwóch–trzech odczytów przy czubku jest zawyżony średnio o tyle odchyleń szumu
  ruszenieWsteczMs:10000, // ruszenie liczymy od ostatniego odczytu przy środku postoju, o ile nie jest starszy niż tyle od ostatniego odczytu w promieniu
  rozrzutPostoju:3,      // promień postoju to co najmniej tyle odchyleń odczytów zebranych na tym postoju
  predkoscDryfu:.5,      // m/s; po chwili bez ruchu oddalanie wolniejsze niż tyle czeka na potwierdzenie
  postojZapasMs:2500,    // zapas na opóźnienie średniej i potwierdzenia, zanim brak przesunięcia uznamy za postój
  dryfOd:1.5,            // m; rozrzut odczytów na postoju, od którego jakość jest ograniczona
  oknoSzumu:25,          // z tylu ostatnich reszt liczymy szum
  gestoMs:6000,          // odczyty nie rzadsze niż to służą do oceny szumu
  lukaMs:10000,          // dłuższa przerwa między dobrymi odczytami to luka: prosta idzie do dystansu szacowanego
  lukaMaxMs:600000,      // przez dłuższą lukę nie szacujemy nic (kontrakt: do 10 minut)
  brakSygnaluMs:15000,   // komunikat o braku sygnału (kontrakt, sekcja 8)
  oknoTempaMs:30000,     // tempo chwilowe (kontrakt)
  oknoKrotkieMs:6000,    // odchylenie tempa musi potwierdzić także krótkie okno: biegacz, który już wrócił do zakresu, nie dostaje uwagi
  oknoTerazMs:4000,      // w chwili uwagi ostatnie 4 s też muszą być poza zakresem
  tempoMinMs:10000,      // tyle danych w oknie, żeby podać tempo
  tempoMinM:20,          // … i tyle metrów
  tempoSwiezeMs:10000,   // starsze ostatnie przesunięcie nie daje tempa chwilowego
  postojMs:10000,        // tyle bez przesunięcia przy dobrym sygnale to postój
  predkoscMarszu:.7,     // m/s; wolniejszego ruchu nie odróżniamy od stania
  tempoPozaMs:10000,     // tyle poza zakresem, zanim padnie komunikat (kontrakt)
  tempoPowtorkaMs:60000, // powtórka najwcześniej po tylu (kontrakt)
  tempoNaOdcinek:2,      // najwyżej tyle komunikatów w jedną stronę na odcinek (kontrakt)
  tempoPowrotMs:5000,    // tyle w zakresie, żeby powiedzieć „w tempie”
  ekstrapolacjaMs:3000,  // o tyle najwyżej przedłużamy ostatnie przesunięcie przy podziale dystansu na odcinki na czas
  zapowiedzMs:10000,     // „koniec odcinka za” przed końcem odcinka na czas
  zapowiedzM:50,         // … i na metry; przy krótkim odcinku połowa odcinka
  czujnikMs:5000,        // odczyt tętna i kadencji jest ważny tyle; dłuższa cisza to brak danych, nie zero
  wysDoklMax:20,         // m; gorsza wysokość nie wchodzi do przewyższeń
  wysProg:3,             // m; mniejsza zmiana wysokości to szum
})
const P=PROGI,RAD=Math.PI/180
// Odległość po kuli (haversine), bez wysokości.
export function odleglosc(a,b){
  const h=Math.sin((b.lat-a.lat)*RAD/2)**2+Math.cos(a.lat*RAD)*Math.cos(b.lat*RAD)*Math.sin((b.lon-a.lon)*RAD/2)**2
  return 2*P.promien*Math.asin(Math.sqrt(Math.min(1,h)))
}
// Wektor z a do b w metrach, w płaszczyźnie stycznej. Służy tylko do oceny szumu na odcinkach kilku metrów.
const wektor=(a,b)=>[(b.lon-a.lon)*RAD*P.promien*Math.cos((a.lat+b.lat)/2*RAD),(b.lat-a.lat)*RAD*P.promien]
export function nowy(){
  return {stan:'nowa',nr:0,t:0,aktywny:0,plan:null,czujniki:{tetno:{suma:0,ms:0,max:null,ost:null,odA:0},kadencja:{suma:0,ms:0,max:null,ost:null,odA:0}},
    m:0,szac:0,ograniczone:0,ostatnia:null,przedostatnia:null,trzecia:null,wPauzie:null,swieze:[],srodek:null,kotwica:null,lamana:[],lamanaD:0,stoi:null,oknoOd:0,okrCzeka:null,pauzaT:null,dPop:0,kandydaci:[],reszty:[],szum2:0,hist:[],resztyK:{},szumK:{},lagMs:{},bliskoA:null,bliskoD:0,kier:null,wyprz:0,dryfPostoju:0,ruszeniaOdrzucone:0,wolneOdrzucone:0,
    odczytA:null,odA:0,lukaOtwarta:false,brakZgloszony:false,luki:0,lukiSzacowane:0,lukiBezSzacunku:0,przeskoki:0,
    postoje:0,bezPomiaru:0,odRuchu:0,odProbkiRuch:0,odProbkiPostoj:0,postoj:false,postojow:0,
    slad:[[0,0]],kotwicaA:0,kotwicaRuch:0,ostatniaLukaA:null,
    kilometry:[],okrazenia:[],okrOd:{a:0,m:0,ruch:0},
    etap:0,etapOd:{a:0,m:0,ruch:0},zapowiedz:false,odcinki:[],planKoniec:false,
    tempo:{kier:null,od:null,ostatni:null,ile:{'za-szybko':0,'za-wolno':0},zgloszone:false,wZakresieOd:null},
    przerwy:[],wys:{wygl:null,kier:0,lo:null,hi:null,od:null,ekstr:null,wzrost:0,spadek:0,probek:0},
    licznik:{odczytow:0,przyjete:0,bledne:0,slabe:0,skoki:0,duplikaty:0,powtorzone:0},komunikaty:[]}
}
const ruch=s=>s.aktywny-s.postoje-s.bezPomiaru
const razem=s=>s.m+s.szac
// Zanim zbierze się pięć reszt, próg ruchu bierze szum z dokładności zgłaszanej przez odbiornik (połowa promienia).
// Poprawka długości używa tylko szumu zmierzonego: bez pomiaru niczego nie odejmujemy.
const szum=s=>s.reszty.length>=5?Math.sqrt(s.szum2):(s.ostatnia?.dokl??0)/2
// Dryf: część wariancji różnicy dwóch położeń odległych o dt, której nie widać w sąsiednich odczytach. Rośnie z odstępem aż do nasycenia.
function korelacja(s,dt){
  if(s.reszty.length<5)return 0
  const v1=s.szum2,pkt=[[s.lagMs[1]??1000,v1]]
  for(const k of P.lagiSzumu)if(s.szumK[k]!==undefined)pkt.push([s.lagMs[k],Math.max(s.szumK[k],pkt.at(-1)[1])])
  let w=pkt.at(-1)[1]
  for(let i=1;i<pkt.length;i++)if(dt<=pkt[i][0]){const [t0,w0]=pkt[i-1],[t1,w1]=pkt[i];w=t1>t0?w0+Math.min(1,Math.max(0,(dt-t0)/(t1-t0)))*(w1-w0):w1;break}
  return w>P.korelacjaOd*v1?Math.min(P.korelacjaMnoznik*(w-v1),2*(P.dryfMax*(s.ostatnia?.dokl??0))**2):0
}
// Odchylenie błędu położenia widziane na odstępie dt: szum sąsiednich odczytów (maleje z uśrednianiem) i dryf (nie maleje).
const blad=(s,n,dt)=>Math.sqrt(szum(s)**2/n+korelacja(s,dt)/2)
const prog=(s,p)=>Math.max(P.krokMin,Math.max(s.kotwica.dokl,p.dokl)/2,P.krokSzum*blad(s,p.n,p.a-s.kotwica.a))
// Postój: suma odczytów względem punktu odniesienia, z której wychodzi środek i rozrzut.
const stoiDodaj=(k,q)=>{const [x,y]=wektor(k.ref,q);k.x+=x;k.y+=y;k.xx+=x*x;k.yy+=y*y;k.n++}
const stoiSrodek=k=>({lat:k.ref.lat+k.y/k.n/(RAD*P.promien),lon:k.ref.lon+k.x/k.n/(RAD*P.promien*Math.cos(k.ref.lat*RAD))})
const stoiRozrzut=k=>k.n>=10?Math.sqrt(Math.max(0,(k.xx+k.yy)/k.n-(k.x*k.x+k.y*k.y)/(k.n*k.n))/2):0
// Szum w poprzek kierunku ruchu wydłuża każdą cięciwę średnio o wariancję różnicy położeń przez 2d, więc odejmujemy go przed dopisaniem.
// Błąd wzdłuż ruchu znosi się między kolejnymi cięciwami, bo koniec jednej jest początkiem następnej.
// Dwie średnie z nakładających się odczytów mają wspólny błąd, który w różnicy znika: liczymy tylko odczyty, którymi się różnią.
const cieciwa=(s,d,a,b)=>Math.sqrt(Math.max(0,d*d-s.szum2*(1/a.n+1/b.n-2*Math.max(0,a.i-b.i+b.n)/(a.n*b.n))-korelacja(s,Math.abs(b.a-a.a))))
// Położenie do pomiaru: przy czystym sygnale sam odczyt, przy zaszumionym średnia z ostatnich odczytów (i średnia ich czasów).
function srodek(s){
  const l=s.szum2>=P.usrednianieOd**2?s.swieze:s.swieze.slice(-1),n=l.length,sr=k=>l.reduce((x,p)=>x+p[k],0)/n
  return {lat:sr('lat'),lon:sr('lon'),a:sr('a'),dokl:Math.max(...l.map(p=>p.dokl)),n,i:s.licznik.przyjete}
}
const powiedz=(s,kod,dane)=>s.komunikaty.push({t:s.t,a:s.aktywny,kod,...(dane?{dane}:{})})
export const KODY=Object.freeze(['kilometr','brak-sygnalu','sygnal-wrocil','za-szybko','za-wolno','w-tempie','koniec-odcinka-za','odcinek','koniec-planu','pauza','wznowienie','przerwa','koniec'])
// Czas aktywny płynie przy każdym zdarzeniu, gdy trening trwa. Każda jego milisekunda trafia do ruchu, postoju albo czasu bez pomiaru.
function uplyw(s,dt){
  s.aktywny+=dt
  if(!s.ostatnia)s.bezPomiaru+=dt
  else if(s.postoj){s.postoje+=dt;s.odProbkiPostoj+=dt}
  else{s.odProbkiRuch+=dt;s.odRuchu+=dt}
}
// Czas od ostatniego dobrego odczytu, którego nie umiemy przypisać: przez lukę nie jest ani ruchem, ani postojem.
function bezPomiaru(s){
  s.bezPomiaru+=s.odProbkiRuch+s.odProbkiPostoj;s.postoje-=s.odProbkiPostoj
  s.odProbkiRuch=s.odProbkiPostoj=0
}
// Dopisanie dystansu: kilometry, odcinki planu i ślad do tempa. a1 i r1 to czas aktywny i czas ruchu w chwili końca przyrostu.
function dopisz(s,d,a1,r1,szacowane){
  if(d<=0)return
  const m0=razem(s),m1=m0+d,a0=s.kotwicaA,r0=s.kotwicaRuch
  const wChwili=m=>{const f=(m-m0)/d;return {a:a0+f*(a1-a0),ruch:r0+f*(r1-r0)}}
  if(szacowane)s.szac+=d;else s.m+=d
  for(let km=Math.floor(m0/1000)+1;km*1000<=m1;km++){
    const x=wChwili(km*1000),pop=s.kilometry.at(-1)
    s.kilometry.push({nr:km,czasAktywnyMs:Math.round(x.a)-(pop?.odStartuMs??0),czasRuchuMs:Math.round(x.ruch)-(pop?.ruchOdStartuMs??0),odStartuMs:Math.round(x.a),ruchOdStartuMs:Math.round(x.ruch),szacowany:szacowane})
    powiedz(s,'kilometr',{nr:km})
  }
  // Odcinki na metry: próg może wypaść między dwoma odczytami, więc chwilę przejścia interpolujemy, a nadmiar przechodzi na następny odcinek.
  for(let o=s.plan?.odcinki[s.etap];o&&o.metry!==undefined&&s.etapOd.m+o.metry<=m1;o=s.plan.odcinki[s.etap]){
    // Kawałek mógł się zacząć przed początkiem odcinka (odcinek na czas skończył się w jego trakcie): chwila przejścia nie może go wyprzedzić.
    const kres=s.etapOd.m+o.metry,x=wChwili(Math.max(kres,m0))
    koniecOdcinka(s,{a:Math.max(x.a,s.etapOd.a),m:kres,ruch:Math.max(x.ruch,s.etapOd.ruch)})
  }
  s.kotwicaA=a1;s.kotwicaRuch=r1
  s.slad.push([a1,m1]);while(s.slad.length>2&&s.slad[1][0]<=a1-2*P.oknoTempaMs)s.slad.shift()
}
function koniecOdcinka(s,x){
  const o=s.plan.odcinki[s.etap],od=s.etapOd
  // Początek odcinka mógł wyprzedzić policzony dystans (podział na odcinki na czas); odcinek nie może mieć ujemnej długości.
  x.m=Math.max(x.m,od.m)
  s.odcinki.push({nr:s.etap+1,rodzaj:o.rodzaj,metry:o.metry!==undefined?o.metry:x.m-od.m,czasAktywnyMs:o.sekundy!==undefined?o.sekundy*1000:Math.round(x.a-od.a),czasRuchuMs:Math.min(Math.round(x.a-od.a),Math.max(0,Math.round(x.ruch-od.ruch))),odStartuMs:Math.round(x.a),tMs:Math.round(s.t-(s.aktywny-x.a))})
  s.etap++;s.etapOd=x;s.zapowiedz=false
  s.tempo={kier:null,od:null,ostatni:null,ile:{'za-szybko':0,'za-wolno':0},zgloszone:false,wZakresieOd:null}
  if(s.plan.odcinki[s.etap])powiedz(s,'odcinek',{nr:s.etap+1,rodzaj:s.plan.odcinki[s.etap].rodzaj,po:o.rodzaj})
  else{s.planKoniec=true;powiedz(s,'koniec-planu',{po:o.rodzaj})}
}
// Droga od kotwicy przez punkty pośrednie do odczytu q. Na zakręcie i na nawrocie to więcej niż prosta od kotwicy.
function droga(s,od,q,przez){
  let m=0,pop=od
  for(const x of [...przez,q]){m+=cieciwa(s,odleglosc(pop,x),pop,x);pop=x}
  return m
}
// Domknięcie śladu: kawałek od kotwicy do ostatniego dobrego odczytu wchodzi do pomiaru przed luką, pauzą, okrążeniem i końcem.
// Przy zaszumionym sygnale kawałek krótszy od połowy progu szumu jest drżeniem, nie drogą.
// Kiedy zaczęło się ruszenie z postoju i ile czasu postoju trzeba oddać ruchowi. Ruch zaczął się po ostatnim odczycie przy środku postoju;
// gdy takiego dawno nie było (środek leżał z boku), po ostatnim odczycie wewnątrz promienia. Oddajemy dokładnie tyle, ile od tej chwili
// przybyło postoju: czas bez pomiaru w środku postoju nie był postojem i nie staje się ruchem.
function ruszenieOd(s,k){
  const zR=k.wR!==null&&!(k.wA!==null&&k.wR-k.wA<=P.ruszenieWsteczMs),a=zR?k.wR:k.wA,p=zR?k.wRP:k.wP
  const caly=Math.max(0,s.postoje-k.odP)
  return a===null||a<k.odA?[k.odA,caly]:[a,Math.min(caly,Math.max(0,s.postoje-p))]
}
function domknij(s){
  if(s.postoj){
    // Trening kończy się w trakcie odchodzenia z miejsca postoju: liczymy je, gdy oddalenie jest wyraźne i szybsze niż dryf.
    const k=s.stoi,q=s.srodek,c={...stoiSrodek(k),dokl:s.kotwica.dokl,a:s.kotwica.a,n:k.n,i:-1e9},d=odleglosc(c,q),[odA,oddaj]=ruszenieOd(s,k)
    const odchodzi=k.wyj?.pozaA!=null&&q.a>odA&&d>=P.predkoscDryfu*(q.a-odA)/1000
    const zOgonem=ogonPostoju(s)
    if(odchodzi){
      const od=zOgonem?c:k.pocz,przyrost=cieciwa(s,odleglosc(od,q),od,q)
      s.postoje-=oddaj;s.kotwicaA=odA;s.kotwicaRuch=ruch(s)-oddaj
      s.odProbkiRuch+=s.odProbkiPostoj;s.odProbkiPostoj=0
      s.postoj=false;s.stoi=null
      dopisz(s,przyrost,q.a,ruch(s)-Math.min(oddaj,s.aktywny-q.a),false)
      s.kotwica=q;s.lamana=[];s.lamanaD=0;s.dPop=0;s.odRuchu=s.aktywny-q.a
    }
    return
  }
  if(!s.ostatnia||s.ostatnia.a===s.kotwica.a)return
  const q=s.srodek
  if(odleglosc(s.kotwica,q)<P.krokSzum/2*Math.sqrt(s.szum2/q.n+korelacja(s,q.a-s.kotwica.a)/2))return
  // Średnia z ostatnich odczytów jest o ułamek sekundy za biegaczem; ostatni kawałek prowadzi do samego odczytu.
  const p=s.ostatnia,przyrost=droga(s,s.kotwica,p,q.n>1?[...s.lamana,q]:s.lamana)
  if(przyrost>0){
    dopisz(s,przyrost,p.a,ruch(s)-s.odProbkiRuch,false)
    s.kotwica=p;s.lamana=[];s.lamanaD=0;s.dPop=0;s.odRuchu=s.odProbkiRuch
  }
}
// Dojście do miejsca postoju: kawałek od ostatniego przesunięcia do środka postoju był krótszy niż próg ruchu, ale biegacz go przebył.
// Liczymy go, gdy środek postoju leży od kotwicy dalej, niż tłumaczy rozrzut odczytów na tym postoju.
function ogonPostoju(s){
  const k=s.stoi
  if(!k?.od)return false
  const d=odleglosc(k.od,stoiSrodek(k))
  const jest=d>=Math.max(2*P.lamanaMin,2*Math.SQRT2*stoiRozrzut(k),blad(s,k.od.n,P.lukaMaxMs)*2)
  if(jest)dopisz(s,Math.sqrt(Math.max(0,d*d-s.szum2/k.od.n)),k.odA,ruch(s),false)
  k.od=null
  return jest
}
function przerwijSlad(s){
  s.ostatnia=s.przedostatnia=s.trzecia=s.kotwica=s.srodek=s.stoi=s.okrCzeka=s.bliskoA=s.kier=null;s.wyprz=0;s.swieze=[];s.hist=[];s.lamana=[];s.lamanaD=0;s.kandydaci=[];s.dPop=0;s.postoj=false;s.odRuchu=s.odProbkiRuch=s.odProbkiPostoj=0
  s.odA=s.aktywny;s.odczytA=null;s.lukaOtwarta=false;s.brakZgloszony=false;s.slad=[[s.aktywny,razem(s)]];s.kotwicaA=s.aktywny;s.kotwicaRuch=ruch(s);s.oknoOd=s.aktywny
}
// Szum położenia mierzymy na danych. Z czterech równo odległych odczytów bierzemy trzecią różnicę: znosi ruch po prostej i po łuku,
// zostaje sam błąd odbiornika. Przy nierównych odstępach: odchylenie środkowego z trzech odczytów od prostej między sąsiadami.
// Mediana z okna nie reaguje na ostry zakręt ani pojedynczy błąd.
function ocenSzum(s,p){
  const c=s.ostatnia,b=s.przedostatnia,a=s.trzecia
  if(!b||p.a-c.a>P.gestoMs||c.a-b.a>P.gestoMs)return
  const d1=p.a-c.a,d2=c.a-b.a,d3=a?b.a-a.a:0
  let r2
  if(a&&Math.max(d1,d2,d3)<=1.25*Math.min(d1,d2,d3)){
    const [x1,y1]=wektor(a,b),[x2,y2]=wektor(a,c),[x3,y3]=wektor(a,p),rx=x3-3*x2+3*x1,ry=y3-3*y2+3*y1
    r2=(rx*rx+ry*ry)/20
  }else{
    const f=d2/(d1+d2),[x,y]=wektor(b,p),[cx,cy]=wektor(b,c),rx=cx-f*x,ry=cy-f*y
    r2=(rx*rx+ry*ry)/(1+f*f+(1-f)*(1-f))
  }
  s.reszty.push(r2);if(s.reszty.length>P.oknoSzumu)s.reszty.shift()
  if(s.reszty.length>=5){const u=[...s.reszty].sort((q,w)=>q-w);s.szum2=u[u.length>>1]/Math.LN2/2}
  s.lagMs[1]=d1
}
// Dryf: ta sama trzecia różnica na odczytach odległych o kilka próbek, ale tylko jej składowa w poprzek kierunku ruchu.
// Łuk o stałym promieniu i zmiana prędkości dają trzecią różnicę wzdłuż ruchu, więc w poprzek zostaje błąd odbiornika.
function ocenDryf(s){
  const h=s.hist,n=h.length
  for(const k of P.lagiSzumu){
    if(n<3*k+1)continue
    const p=h[n-1],c=h[n-1-k],b=h[n-1-2*k],a=h[n-1-3*k],d1=p.a-c.a,d2=c.a-b.a,d3=b.a-a.a
    if(Math.max(d1,d2,d3)>1.25*Math.min(d1,d2,d3)||d1>k*P.gestoMs)continue
    const [x1,y1]=wektor(a,b),[x2,y2]=wektor(a,c),[x3,y3]=wektor(a,p),rx=x3-3*x2+3*x1,ry=y3-3*y2+3*y1,l2=x3*x3+y3*y3
    // Na oknie dłuższym niż kilkanaście metrów zmiana kształtu trasy (narożnik, wejście w łuk) wygląda jak dryf: takich okien nie bierzemy.
    if(Math.hypot(x1,y1)+Math.hypot(x2-x1,y2-y1)+Math.hypot(x3-x2,y3-y2)>P.oknoDryfuM)continue
    const t=s.resztyK[k]??=[]
    t.push(l2>0?(rx*y3-ry*x3)**2/l2/20:(rx*rx+ry*ry)/40);if(t.length>P.oknoKorelacji)t.shift()
    // Mediana kwadratu jednej składowej o rozkładzie normalnym to 0,4549 wariancji.
    if(t.length>=10){const u=[...t].sort((q,w)=>q-w);s.szumK[k]=u[u.length>>1]/.4549;s.lagMs[k]=(p.a-a.a)/3}
  }
}
// Przewyższenia liczymy między potwierdzonymi dołkami i szczytami: zmiana kierunku liczy się dopiero po cofnięciu o próg, więc szum nie nabija metrów.
function wysokosc(s,e){
  if(typeof e.wys!=='number'||s.postoj||e.wysDokl>P.wysDoklMax)return
  const w=s.wys,kres=Math.max(P.wysProg,.5*(e.wysDokl??0))
  w.probek++;w.wygl=w.wygl===null?e.wys:w.wygl+.1*(e.wys-w.wygl)
  const x=w.wygl
  if(w.kier===0){
    w.lo=Math.min(w.lo??x,x);w.hi=Math.max(w.hi??x,x)
    if(x-w.lo>=kres){w.kier=1;w.od=w.lo;w.ekstr=x}else if(w.hi-x>=kres){w.kier=-1;w.od=w.hi;w.ekstr=x}
  }else if(w.kier===1){
    if(x>w.ekstr)w.ekstr=x
    else if(w.ekstr-x>=kres){w.wzrost+=w.ekstr-w.od;w.kier=-1;w.od=w.ekstr;w.ekstr=x}
  }else if(x<w.ekstr)w.ekstr=x
  else if(x-w.ekstr>=kres){w.spadek+=w.od-w.ekstr;w.kier=1;w.od=w.ekstr;w.ekstr=x}
}
// Nawrót. Gdy nowy kawałek drogi zawraca o ponad 120° względem poprzedniego, biegacz doszedł do czubka nawrotu i wrócił.
// Kierunki bierzemy z całych kawałków (każdy dłuższy od progu ruchu), więc szum ich nie odwraca.
// Dochodzi droga do czubka i z powrotem: tyle, ile surowe odczyty sięgnęły za kotwicę, bez tego, co już jest w drodze,
// i bez poprawki na szum (najdalszy z kilku odczytów jest zawyżony).
function nawrot(s,q){
  const [x,y]=wektor(s.kotwica,q),l=Math.hypot(x,y)
  let dod=0
  if(s.kier&&l>0&&(x*s.kier[0]+y*s.kier[1])/l<-.5){
    let wDrodze=0
    for(const w of s.lamana){const [wx,wy]=wektor(s.kotwica,w);wDrodze=Math.max(wDrodze,wx*s.kier[0]+wy*s.kier[1])}
    dod=2*Math.max(0,s.wyprz-P.nawrotSzum*szum(s)-wDrodze)
  }
  const [zx,zy]=wektor(s.lamana.at(-1)??s.kotwica,q),z=Math.hypot(zx,zy)
  s.kier=z>=l/2&&z>0?[zx/z,zy/z]:l>0?[x/l,y/l]:null;s.wyprz=0
  // Nowa kotwica jest średnią z ostatnich odczytów, więc najświeższe z nich już ją wyprzedzają.
  if(s.kier)for(const r of s.swieze){const [rx,ry]=wektor(q,r);s.wyprz=Math.max(s.wyprz,rx*s.kier[0]+ry*s.kier[1])}
  return dod
}
function polozenie(s,e){
  const l=s.licznik
  l.odczytow++;s.odczytA=s.aktywny
  if(e.lat===0&&e.lon===0){l.bledne++;return}
  if(e.dokl>P.doklMax){l.slabe++;return}
  const p={lat:e.lat,lon:e.lon,dokl:e.dokl,a:s.aktywny,predkosc:e.predkosc??null,n:1,i:l.przyjete+1}
  const przyjmij=()=>{
    l.przyjete++;s.hist.push({lat:p.lat,lon:p.lon,a:p.a});if(s.hist.length>3*P.lagiSzumu.at(-1)+1)s.hist.shift();s.trzecia=s.przedostatnia;s.przedostatnia=s.ostatnia;s.ostatnia=p;s.kandydaci=[];s.swieze=[...s.swieze.filter(x=>x.a>=p.a-P.usrednianieMs).slice(-2),p];s.srodek=srodek(s);s.odProbkiRuch=s.odProbkiPostoj=0;s.odA=p.a
    if(s.brakZgloszony){powiedz(s,'sygnal-wrocil');s.brakZgloszony=false}
    s.lukaOtwarta=false
    wysokosc(s,e)
  }
  const odNowa=()=>{s.swieze=[];s.hist=[];s.bliskoA=null;s.kier=null;s.wyprz=0;przyjmij();s.przedostatnia=s.trzecia=null;s.kotwica=s.srodek;s.lamana=[];s.lamanaD=0;s.stoi=s.okrCzeka=null;s.dPop=0;s.odRuchu=0;s.kotwicaA=p.a;s.kotwicaRuch=ruch(s);s.slad.push([p.a,razem(s)])}
  if(!s.ostatnia){
    // Pierwszy dobry odczyt po starcie, wznowieniu albo przerwie. Czas do niego jest już policzony jako bez pomiaru.
    if(p.a-s.odA>P.lukaMs&&!s.lukaOtwarta){s.luki++;s.lukiBezSzacunku++}
    odNowa();return
  }
  const dt=p.a-s.ostatnia.a
  if(dt<=0){l.duplikaty++;return}
  const d0=odleglosc(s.ostatnia,p)
  if(d0-s.ostatnia.dokl-p.dokl-P.skokZapas*szum(s)>P.predkoscMax*dt/1000){
    // Skok. Pojedynczy odczyt w innym miejscu to błąd odbiornika i znika bez śladu. Kilka zgodnych ze sobą to nowe miejsce: ślad przenosimy, dystansu nie dopisujemy.
    l.skoki++
    const pop=s.kandydaci.at(-1)
    s.kandydaci=pop&&odleglosc(pop,p)-pop.dokl-p.dokl<=P.predkoscMax*(p.a-pop.a)/1000?[...s.kandydaci,p]:[p]
    if(s.kandydaci.length>=P.skokPotwierdzenie){domknij(s);bezPomiaru(s);s.przeskoki++;s.postoj=false;s.ostatniaLukaA=p.a;odNowa()}
    return
  }
  if(dt>P.lukaMs){
    // Luka: nie wiemy, którędy i jak szybko. Prosta między odczytami jest osobną liczbą, a jej czas nie jest ani ruchem, ani postojem.
    if(!s.lukaOtwarta)s.luki++
    domknij(s);bezPomiaru(s);s.postoj=false
    s.kotwicaA=s.ostatnia.a;s.kotwicaRuch=ruch(s)
    if(dt<=P.lukaMaxMs){s.lukiSzacowane++;dopisz(s,d0,p.a,ruch(s),true)}else s.lukiBezSzacunku++
    s.ostatniaLukaA=p.a;odNowa();return
  }
  ocenSzum(s,p)
  przyjmij()
  ocenDryf(s)
  const q=s.srodek,k=s.stoi
  // Okrążenie wciśnięte między dwoma odczytami: jego granica leży na odcinku między nimi, proporcjonalnie do czasu.
  if(s.okrCzeka){
    const c=s.okrCzeka,f=Math.min(1,Math.max(0,(s.okrOd.a-c.a)/(p.a-c.a))),dod=s.postoj?0:f*odleglosc(c,p)
    s.okrazenia.at(-1).metry+=dod;s.okrOd.m+=dod;s.okrCzeka=null
  }
  if(s.postoj){
    // Na postoju punktem odniesienia jest środek odczytów z postoju: dryf odbiornika wokół niego nie jest ruchem.
    // Promień postoju: próg ruchu, zgłaszana dokładność i rozrzut odczytów zmierzony na tym postoju.
    const baza={...stoiSrodek(k),dokl:s.kotwica.dokl,a:s.kotwica.a,n:k.n,i:-1e9}
    const d=odleglosc(baza,q),r=Math.max(1.5*prog(s,q),q.dokl,P.rozrzutPostoju*stoiRozrzut(k))
    if(d<r/2){
      // Wycieczka, która wróciła, była dryfem: jej odczyty też opisują rozrzut tego postoju.
      if(k.wyj){for(const x of ['x','y','xx','yy','n'])k[x]+=k.wyj[x];if(k.wyj.daleko)s.ruszeniaOdrzucone++;k.wyj=null}
      k.wA=q.a;k.wP=s.postoje-(s.aktywny-q.a);stoiDodaj(k,q);s.dryfPostoju=Math.max(s.dryfPostoju,stoiRozrzut(k))
      return
    }
    // Odczyty dalej niż pół promienia nie przesuwają środka: inaczej środek szedłby za wolnym piechurem.
    k.wyj??={ref:k.ref,x:0,y:0,xx:0,yy:0,n:0,pozaA:null,daleko:false}
    stoiDodaj(k.wyj,q)
    if(d>=r){k.wyj.pozaA??=q.a;k.wyj.daleko=true}else{k.wyj.pozaA=null;k.wR=q.a;k.wRP=s.postoje-(s.aktywny-q.a)}
    // Ruszenie potwierdza dopiero coś, czego dryf nie robi: oddalenie o dwa promienie albo pozostanie poza promieniem.
    // Droga liczy się wtedy wstecz, od środka postoju, więc wolny marsz nie traci ani metra.
    if(d<P.ruszenieDaleko*r&&!(k.wyj.pozaA!==null&&q.a-k.wyj.pozaA>=P.ruszenieOsiadlMs))return
    // Bez policzonego dojścia do postoju drogę prowadzimy od ostatniego przesunięcia, nie od środka.
    const zOgonem=ogonPostoju(s),od=zOgonem?baza:k.pocz,przyrost=cieciwa(s,odleglosc(od,q),od,q)
    const [odA,oddaj]=ruszenieOd(s,k)
    // Kto przeszedł kawałek i znowu stoi, ten skończył ruch, gdy wyszedł poza promień: reszta czasu należy do następnego postoju.
    const doA=d<P.ruszenieDaleko*r?Math.max(odA,k.wyj.pozaA):q.a
    s.postoje-=oddaj;s.kotwicaA=odA;s.kotwicaRuch=ruch(s)-oddaj
    if(Math.max(s.kotwica.dokl,q.dokl)>P.doklDobra)s.ograniczone+=przyrost
    s.postoj=false;s.stoi=null;s.oknoOd=q.a
    dopisz(s,przyrost,doA,ruch(s)-Math.min(oddaj,s.aktywny-doA),false)
    s.kotwica=q;s.lamana=[];s.lamanaD=0;s.dPop=0;s.odRuchu=s.aktywny-doA;s.bliskoA=q.a;s.bliskoD=0
    return
  }
  const d=odleglosc(s.kotwica,q),kres=prog(s,q)*(s.odRuchu>=P.spoczynekMs?1.5:1),dPop=s.dPop
  s.dPop=d
  // Nawrót: średnia z kilku odczytów ścina jego czubek, a próg ruchu gubi drogę za kotwicą i z powrotem.
  // Pamiętamy, jak daleko za kotwicę w dotychczasowym kierunku sięgnęły surowe odczyty.
  if(s.kier){const [x,y]=wektor(s.kotwica,p);s.wyprz=Math.max(s.wyprz,x*s.kier[0]+y*s.kier[1])}
  if(d<kres/2||s.bliskoA===null){s.bliskoA=q.a;s.bliskoD=d}
  // Przesunięcie liczy się, gdy odczyt odszedł od kotwicy dalej niż szum, a poprzedni odczyt też już odchodził (jeden odstający odczyt nie rusza kotwicy).
  if(d>=kres&&(dPop>=kres/2||d>=2*kres)){
    // Po chwili bez ruchu oddalanie wolniejsze od marszu jest nieodróżnialne od dryfu: czekamy na postój albo na wyraźne oddalenie.
    if(s.odRuchu>=P.spoczynekMs&&d<P.ruszenieDaleko*kres&&d-s.bliskoD<P.predkoscDryfu*(q.a-s.bliskoA)/1000){s.wolneOdrzucone++;return}
    const przyrost=droga(s,s.kotwica,q,s.lamana)+nawrot(s,q)
    if(Math.max(s.kotwica.dokl,q.dokl)>P.doklDobra)s.ograniczone+=przyrost
    dopisz(s,przyrost,q.a,ruch(s)-(p.a-q.a),false)
    s.kotwica=q;s.lamana=[];s.lamanaD=0;s.dPop=0;s.odRuchu=p.a-q.a;s.bliskoA=q.a;s.bliskoD=0
  }else if(d-s.lamanaD>=Math.max(P.lamanaMin,P.krokLamanej*blad(s,q.n,q.a-(s.lamana.at(-1)?.a??s.kotwica.a)))){s.lamana.push(q);s.lamanaD=d}
}
// Odcinki na czas, zapowiedź końca odcinka, utrata sygnału, postój i komunikaty o tempie. Wołane po każdym zdarzeniu, gdy trening trwa.
function nadzor(s){
  const a=s.aktywny
  for(let o=s.plan?.odcinki[s.etap];o&&o.sekundy!==undefined&&s.etapOd.a+o.sekundy*1000<=a;o=s.plan.odcinki[s.etap]){
    const kres=s.etapOd.a+o.sekundy*1000,[a1,m1]=s.slad.at(-1),[a0,m0]=s.slad.at(-2)??[a1,m1]
    // Dystans w chwili zmiany odcinka: to, co policzone, plus droga od ostatniego przesunięcia z jego prędkością, najwyżej przez 3 s.
    // To tylko podział między odcinki: suma dystansu się nie zmienia.
    const ogon=s.ostatnia&&!s.postoj&&a1>a0&&kres>a1&&kres-a1<=P.ekstrapolacjaMs?(m1-m0)/(a1-a0)*(kres-a1):0
    koniecOdcinka(s,{a:kres,m:razem(s)+ogon,ruch:ruch(s)-(a-kres)})
  }
  const o=s.plan?.odcinki[s.etap]
  if(o&&!s.zapowiedz){
    const zostalo=o.sekundy!==undefined?s.etapOd.a+o.sekundy*1000-a:s.etapOd.m+o.metry-razem(s)
    if(zostalo<=(o.sekundy!==undefined?Math.min(P.zapowiedzMs,o.sekundy*500):Math.min(P.zapowiedzM,o.metry/2))){s.zapowiedz=true;powiedz(s,'koniec-odcinka-za',o.sekundy!==undefined?{ms:Math.round(zostalo)}:{metry:Math.round(zostalo)})}
  }
  const cisza=a-s.odA
  if(cisza>P.lukaMs&&!s.lukaOtwarta){s.lukaOtwarta=true;s.luki++;if(!s.ostatnia)s.lukiBezSzacunku++}
  if(cisza>=P.brakSygnaluMs&&!s.brakZgloszony){s.brakZgloszony=true;powiedz(s,'brak-sygnalu')}
  // Postój: dobre odczyty przychodzą, a kotwica nie drgnęła. Liczy się wstecz, od ostatniego przesunięcia.
  if(!s.postoj&&s.ostatnia&&cisza<=P.lukaMs&&!(s.ostatnia.predkosc>=P.predkoscMarszu)&&s.odRuchu>=Math.max(P.postojMs,1500*prog(s,s.srodek)/P.predkoscMarszu+P.postojZapasMs)){
    // Postój zaczął się przy ostatnim przesunięciu. Granice okrążenia i odcinka postawione później dostały ten czas jako ruch: cofamy go.
    for(const g of [s.okrOd,s.etapOd])g.ruch-=Math.max(0,Math.min(s.odRuchu,g.a-(a-s.odRuchu)))
    s.kier=null;s.wyprz=0
    s.postoj=true;s.stoi={ref:{lat:s.kotwica.lat,lon:s.kotwica.lon},x:0,y:0,xx:0,yy:0,n:0,od:s.kotwica,pocz:s.kotwica,odA:a-s.odRuchu,odP:s.postoje,wA:null,wP:null,wR:null,wRP:null,wyj:null}
    for(const h of s.hist)if(h.a>=s.kotwica.a)stoiDodaj(s.stoi,h)
    if(!s.stoi.n)stoiDodaj(s.stoi,s.kotwica)
    s.lamana=[];s.lamanaD=0;s.postojow++;s.postoje+=s.odRuchu;s.odProbkiPostoj+=s.odProbkiRuch;s.odProbkiRuch=0;s.odRuchu=0
  }
  ocenTempo(s,o)
}
// Tempo z okna śladu, liczone do ostatniego przesunięcia (czas i dystans z tych samych cięciw) i nie dalej wstecz niż odA (początek odcinka).
function tempoOkna(s,odA=0,okno=P.oknoTempaMs,minMs=P.tempoMinMs,minM=P.tempoMinM){
  const [a1,m1]=s.slad.at(-1)
  if(!s.ostatnia||s.postoj||s.aktywny-s.odA>P.lukaMs||s.aktywny-a1>P.tempoSwiezeMs)return null
  const a0=Math.max(a1-okno,odA,s.ostatniaLukaA??0,s.oknoOd),l=s.slad
  if(a1-a0<minMs||l[0][0]>a0)return null
  let i=l.length-1
  while(i>0&&l[i][0]>a0)i--
  const [aa,ma]=l[i],[ab,mb]=l[i+1]??l[i],m0=ab>aa?ma+(a0-aa)/(ab-aa)*(mb-ma):ma
  return m1-m0>=minM?(a1-a0)/(m1-m0):null
}
// Komunikaty o tempie (kontrakt, sekcja 8): dopiero po 10 s poza zakresem, powtórka po 60 s, najwyżej dwa na odcinek w jedną stronę, po powrocie jedno „w tempie”.
// Tempo oceniamy z danych tego odcinka, więc rozgrzewka nie zaniża tempa pierwszego powtórzenia. Bez pewnego pomiaru nie oceniamy wcale.
function ocenTempo(s,o){
  const x=s.tempo,a=s.aktywny
  if(!o?.tempo)return
  const tempo=tempoOkna(s,s.etapOd.a)
  if(tempo===null){x.kier=null;x.od=null;x.wZakresieOd=null;return}
  const strona=t=>t<o.tempo[0]?'za-szybko':t>o.tempo[1]?'za-wolno':null,krotkie=tempoOkna(s,s.etapOd.a,P.oknoKrotkieMs,.8*P.oknoKrotkieMs,P.tempoMinM/4)
  // Odchylenie liczy się, gdy widać je i w oknie 30 s, i w ostatnich 10 s.
  const kier=strona(tempo)&&(krotkie===null||strona(krotkie)===strona(tempo))?strona(tempo):null,wZakresie=!strona(tempo)
  if(kier){
    x.wZakresieOd=null
    if(x.kier!==kier){x.kier=kier;x.od=a}
    const teraz=tempoOkna(s,s.etapOd.a,P.oknoTerazMs,.8*P.oknoTerazMs,P.tempoMinM/6)
    if(a-x.od>=P.tempoPozaMs&&x.ile[kier]<P.tempoNaOdcinek&&(x.ostatni===null||a-x.ostatni>=P.tempoPowtorkaMs)&&(teraz===null||strona(teraz)===kier)){
      x.ile[kier]++;x.ostatni=a;x.zgloszone=true;powiedz(s,kier,{tempo:Math.round(tempo),zakres:o.tempo,sygnal:s.srodek.dokl>P.doklDobra||s.ostatniaLukaA!==null&&a-s.ostatniaLukaA<P.oknoTempaMs?'ograniczony':'dobry'})
    }
  }else{
    x.kier=null;x.od=null
    if(x.zgloszone&&wZakresie){
      x.wZakresieOd??=a
      if(a-x.wZakresieOd>=P.tempoPowrotMs){x.zgloszone=false;x.wZakresieOd=null;powiedz(s,'w-tempie',{tempo:Math.round(tempo)})}
    }
  }
}
// Jedno zdarzenie dziennika. Kształt zdarzeń sprawdza czytnik kontraktu (zdarzenia.mjs); tu jest tylko matematyka.
const ZAKRES={tetno:[30,240],kadencja:[0,300]}
// Tętno i kadencja: średnia ważona czasem aktywnym, tylko z okresów, w których odczyt był świeży.
function czujnik(s,e){
  for(const k of ['tetno','kadencja']){
    if(e[k]===undefined)continue
    const c=s.czujniki[k],dt=s.aktywny-c.odA
    if(c.ost!==null&&dt<=P.czujnikMs){c.suma+=c.ost*dt;c.ms+=dt}
    c.ost=Number.isFinite(e[k])&&e[k]>=ZAKRES[k][0]&&e[k]<=ZAKRES[k][1]?e[k]:null;c.odA=s.aktywny
    if(c.ost!==null)c.max=Math.max(c.max??0,c.ost)
  }
}
export function krok(s,e){
  // To samo zdarzenie dostarczone drugi raz (ten sam albo wcześniejszy numer) nie zmienia niczego.
  if(typeof e.nr==='number'){if(e.nr<=s.nr){s.licznik.powtorzone++;return s};s.nr=e.nr}
  if(s.stan==='wycofana')return s
  if(e.typ==='start'){s.stan='trwa';s.plan=e.plan;return s}
  const dt=e.t-s.t
  s.t=e.t
  if(e.typ==='wycofaj'){s.stan='wycofana';return s}
  if(s.stan==='zakonczona')return s
  if(e.typ==='przerwa'){
    // Pomiar nie działał: ani czas, ani dystans nie wchodzą do wyniku. Ślad zaczyna się od nowa, bez prostej przez przerwę.
    if(s.stan==='trwa'){domknij(s);bezPomiaru(s)}
    s.przerwy.push({od:e.od,do:e.do,ms:e.do-e.od,powod:e.powod,zegar:e.zegar})
    if(s.stan==='trwa')przerwijSlad(s)
    powiedz(s,'przerwa');return s
  }
  if(s.stan==='trwa')uplyw(s,dt)
  if(e.typ==='pauza'){
    if(s.stan==='trwa'){domknij(s);s.stan='pauza';s.pauzaT=e.t;powiedz(s,'pauza')}
  }else if(e.typ==='wznow'){
    if(s.stan==='pauza'){
      s.stan='trwa';przerwijSlad(s);powiedz(s,'wznowienie')
      // Odczyt z tej samej chwili co wznowienie jest pierwszym punktem nowego śladu: wiemy, gdzie biegacz ruszył.
      if(s.wPauzie?.t===e.t)polozenie(s,s.wPauzie)
      s.wPauzie=null
    }
  }else if(s.stan==='pauza'){
    if(e.typ==='polozenie'){
      // Odczyt z chwili wciśnięcia pauzy należy jeszcze do biegu.
      if(e.t===s.pauzaT&&s.ostatnia){polozenie(s,e);domknij(s)}
      s.pauzaT=null;s.wPauzie=e
    }
  }else if(s.stan==='trwa'){
    if(e.typ==='polozenie')polozenie(s,e)
    if(e.typ==='czujnik')czujnik(s,e)
    if(e.typ==='okrazenie'){
      domknij(s)
      // Granica poprzedniego okrążenia mogła wyprzedzić policzony dystans (interpolacja między odczytami); okrążenie nie może mieć ujemnej długości.
      const czas=s.aktywny-s.okrOd.a,o={nr:s.okrazenia.length+1,metry:Math.max(0,razem(s)-s.okrOd.m),czasAktywnyMs:czas,czasRuchuMs:Math.min(czas,Math.max(0,ruch(s)-s.okrOd.ruch))}
      if(o.czasAktywnyMs>0){
        s.okrazenia.push(o);s.okrOd={a:s.aktywny,m:Math.max(razem(s),s.okrOd.m),ruch:ruch(s)}
        s.okrCzeka=s.ostatnia&&s.aktywny-s.ostatnia.a<=P.gestoMs?{lat:s.srodek.lat,lon:s.srodek.lon,a:s.srodek.a}:null
      }
    }
    if(e.typ==='zakoncz'){
      domknij(s)
      if(s.aktywny-s.odA>P.lukaMs){if(!s.lukaOtwarta){s.lukaOtwarta=true;s.luki++};bezPomiaru(s)}
    }else nadzor(s)
  }
  if(e.typ==='zakoncz'){s.stan='zakonczona';powiedz(s,'koniec')}
  return s
}
const zaokr=(x,miejsc=1)=>x===null?null:Math.round(x*10**miejsc)/10**miejsc
// Stan do pokazania (kontrakt, sekcja 7) i szczegóły dla pozostałych warstw. Brak danych to null, nigdy zero.
export function wynik(s){
  if(s.stan==='wycofana')return {stan:{stan:'wycofana',czasCalkowityMs:null,czasAktywnyMs:null,czasRuchuMs:null,metryZmierzone:null,metrySzacowane:null,tempoSrednie:null,tempoChwilowe:null,sygnal:null,kilometry:[],okrazenia:[],odcinki:[],przerwy:[]},komunikaty:[],szczegoly:null}
  const trwa=s.stan==='trwa',cisza=s.aktywny-s.odA,m=razem(s),r=ruch(s)
  const sygnal=s.stan==='pauza'?null:s.ostatnia&&cisza<=P.lukaMs?'dobry':s.odczytA!==null&&s.aktywny-s.odczytA<=P.lukaMs?'slaby':'brak'
  const o=s.plan?.odcinki[s.etap]
  return {
    stan:{stan:s.stan,czasCalkowityMs:s.t,czasAktywnyMs:s.aktywny,czasRuchuMs:s.m>0?r:null,
      metryZmierzone:zaokr(s.m,2),metrySzacowane:zaokr(s.szac,2),tempoSrednie:m>0?zaokr(s.aktywny/m):null,tempoChwilowe:trwa?zaokr(tempoOkna(s)):null,sygnal,
      kilometry:s.kilometry,okrazenia:s.okrazenia.map(x=>({...x,metry:zaokr(x.metry,2)})),odcinki:s.odcinki.map(x=>({...x,metry:zaokr(x.metry,2)})),przerwy:s.przerwy},
    komunikaty:s.komunikaty.map(k=>k.kod),
    szczegoly:{wersja:WERSJA,komunikaty:s.komunikaty,
      czas:{ruchMs:r,postojeMs:s.postoje,bezPomiaruMs:s.bezPomiaru},
      // Tempa: z ostatnich 6 s, z 30 s (to samo co tempoChwilowe w stanie), ostatniego pełnego kilometra, bieżącego okrążenia, w ruchu i z samego czasu z pomiarem.
      tempo:{chwilowe:trwa?zaokr(tempoOkna(s,0,P.oknoKrotkieMs,.8*P.oknoKrotkieMs,P.tempoMinM/4)):null,wygladzone:trwa?zaokr(tempoOkna(s)):null,
        ostatniKilometr:s.kilometry.length?zaokr(s.kilometry.at(-1).czasAktywnyMs/1000):null,okrazenie:m-s.okrOd.m>=P.tempoMinM?zaokr((s.aktywny-s.okrOd.a)/(m-s.okrOd.m)):null,
        wRuchu:s.m>0?zaokr(r/s.m):null,zPomiaru:s.m>0?zaokr((s.aktywny-s.bezPomiaru)/s.m):null},
      odcinek:o?{nr:s.etap+1,rodzaj:o.rodzaj,metry:zaokr(m-s.etapOd.m,2),czasAktywnyMs:s.aktywny-s.etapOd.a,tempo:trwa?zaokr(tempoOkna(s,s.etapOd.a)):null,cel:o.tempo??null}:null,
      planWykonany:s.planKoniec,postoj:s.postoj,postojow:s.postojow,
      luki:{razem:s.luki,szacowane:s.lukiSzacowane,bezSzacunku:s.lukiBezSzacunku,przeskoki:s.przeskoki},
      czujniki:Object.fromEntries(['tetno','kadencja'].map(k=>{const c=s.czujniki[k];return [k,c.ms>0?{srednia:zaokr(c.suma/c.ms),max:c.max,pokrycie:zaokr(c.ms/s.aktywny,3)}:null]})),
      wysokosc:{wzrost:Math.round(s.wys.wzrost+(s.wys.kier===1?s.wys.ekstr-s.wys.od:0)),spadek:Math.round(s.wys.spadek+(s.wys.kier===-1?s.wys.od-s.wys.ekstr:0)),jakosc:!s.wys.probek?'brak':s.wys.probek>=.8*s.licznik.przyjete?'dobra':'ograniczona'},
      // Jakość całości: 'pełna', 'ograniczona' (część dystansu szacowana albo ze słabych odczytów, luki, przerwy) albo 'słaba' (ponad piąta część).
      jakosc:{...s.licznik,szum:zaokr(szum(s),2),dryf:zaokr(Math.sqrt(korelacja(s,P.lukaMaxMs)/2),2),dryfPostoju:zaokr(s.dryfPostoju,2),ruszeniaOdrzucone:s.ruszeniaOdrzucone,wolneOdrzucone:s.wolneOdrzucone,metryOgraniczone:zaokr(s.ograniczone,2),pokrycie:s.aktywny>0?zaokr(1-s.bezPomiaru/s.aktywny,4):null,
        ocena:m<=0?'brak':(s.szac+s.ograniczone)/m>.2||s.bezPomiaru/s.aktywny>.2?'słaba':(s.szac+s.ograniczone)/m>.02||s.bezPomiaru/s.aktywny>.02||s.przerwy.length||s.przeskoki||s.dryfPostoju>=P.dryfOd||s.ruszeniaOdrzucone?'ograniczona':'pełna'}}}
}
export function licz(zdarzenia){
  const s=nowy()
  for(const e of zdarzenia)krok(s,e)
  return wynik(s)
}
