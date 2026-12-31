// Ocena wykonania jednostki względem planu i porównywanie liczb (1.4.6, RC15-02 i XIX-02). Moduł bez zależności.
// Dwie zasady. Po pierwsze: stan jednostki („czy trening się odbył”) i realizacja („ile z planu zrobiono”) to osobne fakty.
// Po drugie: porównuje się wartości dokładne, a zaokrągla dopiero zapis. 5601 m z 8000 m to 70,0125%: zapis „70,0%” wygląda jak próg,
// a trening jest ponad progiem. Dlatego klasa powstaje z mnożenia liczb całkowitych, bez dzielenia i bez zaokrąglania.
export const KONTRAKT_OCENY='biegamy-ocena-wykonania-v1'
// Granice jak w One (rodzaje.mjs: CZESC = 70, zespol-trenera.mjs: INNA = [70, 130]). Obie są włączne.
export const GRANICE_WYKONANIA=Object.freeze({czesciowo:70,ponadPlan:130})
export const KLASY=Object.freeze({'brak planu':'jednostka nie ma celu w metrach, w czasie ani w powtórzeniach','niewykonany':'trening się nie odbył','brak pomiaru':'trening się odbył, ale nie ma pomiaru w mierze planu',
  'częściowo':'zrobiono najwyżej 70% planu','wykonany':'zrobiono więcej niż 70% i mniej niż 130% planu','ponad plan':'zrobiono co najmniej 130% planu'})
const dodatnia=n=>typeof n==='number'&&Number.isFinite(n)&&n>0,nieujemna=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0
const lp=(n,m)=>n.toLocaleString('pl-PL',{minimumFractionDigits:0,maximumFractionDigits:m})
// Zapis procentu, który nie przeczy klasie: zwykle jedno miejsce po przecinku, a przy samym progu tyle, żeby było widać, po której stronie leży wartość.
export function zapisProcentu(licznik,mianownik,progi=[GRANICE_WYKONANIA.czesciowo,100,GRANICE_WYKONANIA.ponadPlan]){
  const p=100*licznik/mianownik
  for(let m=1;m<=4;m++){
    const z=Math.round(p*10**m)/10**m
    // Zaokrąglenie nie może przenieść wartości na próg ani przez próg.
    if(progi.every(g=>Math.sign(licznik*100-g*mianownik)===Math.sign(z-g)))return lp(z,m)+'%'
  }
  const g=progi.find(x=>Math.abs(p-x)<1e-3)
  return (p<g?'tuż poniżej ':'tuż powyżej ')+g+'%'
}
const MIARY=['powtorzenia','metry','sekundy']
// plan i wykonanie: {metry?, sekundy?, powtorzenia?}. stan: stan jednostki z One (wykonany, niewykonany, brak danych, zaplanowany); bez niego wynika z pomiaru.
// Miara planu: powtórzenia, gdy plan je ma; potem metry; potem sekundy. To ta, w której trener zadał trening.
export function ocenaWykonania({plan={},wykonanie=null,stan=null}={}){
  const miara=MIARY.find(m=>dodatnia(plan?.[m]))??null,P=miara?plan[miara]:null,W=miara&&wykonanie&&nieujemna(wykonanie[miara])?wykonanie[miara]:null
  const wynik=(klasa,reszta={})=>({kontrakt:KONTRAKT_OCENY,klasa,odbylSie:klasa==='brak planu'?stan==='wykonany'||!!wykonanie:!['niewykonany'].includes(klasa)&&stan!=='zaplanowany',miara,plan:P,wykonano:W,stosunek:null,procent:null,roznica:null,zapis:null,granice:GRANICE_WYKONANIA,...reszta})
  if(!miara)return wynik('brak planu')
  if(stan==='zaplanowany')return wynik('niewykonany',{odbylSie:false,uwaga:'jednostka jest jeszcze przed nami'})
  // Bez stanu z One o tym, czy trening się odbył, mówi sam pomiar: dodatnia liczba w dowolnej mierze.
  const odbyl=stan==='wykonany'||stan===null&&!!wykonanie&&MIARY.some(m=>dodatnia(wykonanie[m]))
  if(stan==='brak danych')return wynik('brak pomiaru',{odbylSie:null,uwaga:'One nie wie, czy trening się odbył'})
  if(!odbyl||W===0&&stan!=='wykonany')return wynik('niewykonany',{odbylSie:false})
  if(W===null||W===0)return wynik('brak pomiaru',{odbylSie:true})
  // Porównanie na liczbach dokładnych: W × 100 wobec progu × P. Żadnego dzielenia przed porównaniem.
  const klasa=W*100<=GRANICE_WYKONANIA.czesciowo*P?'częściowo':W*100>=GRANICE_WYKONANIA.ponadPlan*P?'ponad plan':'wykonany'
  const jedn=miara==='metry'?v=>v%1000===0?lp(v/1000,0)+' km':Math.abs(v)<1000?lp(v,0)+' m':lp(v/1000,3)+' km':miara==='sekundy'?v=>{const x=Math.round(Math.abs(v)),h=Math.floor(x/3600),m=Math.floor(x%3600/60),r=String(x%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+r:m+':'+r}:v=>lp(Math.abs(v),0)
  return wynik(klasa,{stosunek:W/P,procent:100*W/P,roznica:W-P,pelny:W>=P,
    zapis:{plan:jedn(P),wykonano:jedn(W),procent:zapisProcentu(W,P),roznica:W===P?'bez różnicy':(W<P?'−':'+')+jedn(Math.abs(W-P))}})
}
// Porównanie dwóch wartości tej samej wielkości. Znak wynika z wartości dokładnych; zapis różnicy dostaje tyle miejsc, żeby różnica niezerowa nie wyglądała jak zero.
// mniejLepiej: true dla tempa i czasu (mniejsza liczba to szybciej).
export function porownajDokladnie(a,b,{zapis=v=>lp(v,1),zapisRoznicy=(v,m)=>lp(v,m),jednostka='',mniejLepiej=false,tolerancja=0}={}){
  if(![a,b].every(x=>typeof x==='number'&&Number.isFinite(x)))return null
  const r=a-b,znak=Math.abs(r)<=tolerancja?0:Math.sign(r),za=zapis(a),zb=zapis(b)
  let m=Math.abs(Math.abs(r)-Math.round(Math.abs(r)))<1e-9?0:1
  while(m<4&&znak!==0&&Math.round(Math.abs(r)*10**m)===0)m++
  return {znak,roznica:r,wzgledna:b!==0?r/b:null,rowneWZapisie:za===zb,rowne:znak===0,zapisA:za,zapisB:zb,zapisRoznicy:znak===0?'bez różnicy':(r<0?'−':'+')+zapisRoznicy(Math.abs(r),m)+(jednostka?' '+jednostka:''),
    ktory:znak===0?'równe':(znak<0)===mniejLepiej?'a':'b',
    uwaga:znak!==0&&za===zb?'po zaokrągleniu oba zapisy są takie same, ale wartości dokładne się różnią':null}
}
// Przypadki brzegowe z wynikiem policzonym niezależnie (ręcznie, w komentarzu). Ten sam zestaw sprawdza ocena.test.mjs.
export const PRZYPADKI=[
  {opis:'5 km z 8 km',plan:{metry:8000},wykonanie:{metry:5000},klasa:'częściowo',procent:'62,5%'},                         // 5000 ÷ 8000 = 0,625
  {opis:'równo 70%: 5600 m z 8000 m',plan:{metry:8000},wykonanie:{metry:5600},klasa:'częściowo',procent:'70%'},             // próg włączny
  {opis:'metr ponad 70%: 5601 m z 8000 m',plan:{metry:8000},wykonanie:{metry:5601},klasa:'wykonany',procent:'70,01%'},      // 70,0125%: zapis „70,0%” przeczyłby klasie
  {opis:'metr poniżej 70%: 5599 m z 8000 m',plan:{metry:8000},wykonanie:{metry:5599},klasa:'częściowo',procent:'69,99%'},   // 69,9875%
  // Wartości z RC XIX (XIX-02), plan 8000 m. Wydanie 1.4.5 zaokrągla przed porównaniem: 5603 m dostaje tam sygnał, 10 396 m też. Dokładnie żadna z nich nie jest na progu.
  {opis:'RC XIX: 5603 m z 8000 m',plan:{metry:8000},wykonanie:{metry:5603},klasa:'wykonany',procent:'70,04%'},                // 70,0375%
  {opis:'RC XIX: 5604 m z 8000 m',plan:{metry:8000},wykonanie:{metry:5604},klasa:'wykonany',procent:'70,1%'},                 // 70,05%
  {opis:'RC XIX: 10 395 m z 8000 m',plan:{metry:8000},wykonanie:{metry:10395},klasa:'wykonany',procent:'129,9%'},             // 129,9375%
  {opis:'RC XIX: 10 396 m z 8000 m',plan:{metry:8000},wykonanie:{metry:10396},klasa:'wykonany',procent:'129,95%'},            // 129,95%: zapis „130%” przeczyłby klasie
  {opis:'RC XIX: 10 400 m z 8000 m',plan:{metry:8000},wykonanie:{metry:10400},klasa:'ponad plan',procent:'130%'},
  {opis:'7 km z 10 km',plan:{metry:10000},wykonanie:{metry:7000},klasa:'częściowo',procent:'70%'},
  {opis:'7,5 km z 10 km',plan:{metry:10000},wykonanie:{metry:7500},klasa:'wykonany',procent:'75%'},
  {opis:'równo plan',plan:{metry:8000},wykonanie:{metry:8000},klasa:'wykonany',procent:'100%'},
  {opis:'4 m mniej niż plan: 9996 m z 10 000 m',plan:{metry:10000},wykonanie:{metry:9996},klasa:'wykonany',procent:'99,96%'}, // „100,0%” przeczyłoby temu, że zabrakło 4 m
  {opis:'12 km z 10 km',plan:{metry:10000},wykonanie:{metry:12000},klasa:'wykonany',procent:'120%'},
  {opis:'równo 130%: 13 km z 10 km',plan:{metry:10000},wykonanie:{metry:13000},klasa:'ponad plan',procent:'130%'},
  {opis:'metr poniżej 130%: 12 999 m z 10 000 m',plan:{metry:10000},wykonanie:{metry:12999},klasa:'wykonany',procent:'129,99%'},
  {opis:'plan w czasie: 28 min z 40 min',plan:{sekundy:2400},wykonanie:{sekundy:1680},klasa:'częściowo',procent:'70%'},
  {opis:'plan w czasie: 28:01 z 40 min',plan:{sekundy:2400},wykonanie:{sekundy:1681},klasa:'wykonany',procent:'70,04%'},      // 1681 ÷ 2400 = 70,0417%
  {opis:'plan w czasie, bieg ma tylko dystans',plan:{sekundy:2400},wykonanie:{metry:7000},klasa:'brak pomiaru',procent:null},
  {opis:'powtórzenia: 4 z 6',plan:{powtorzenia:6,metry:6000},wykonanie:{powtorzenia:4,metry:4000},klasa:'częściowo',procent:'66,7%'},
  {opis:'powtórzenia: 5 z 6',plan:{powtorzenia:6},wykonanie:{powtorzenia:5},klasa:'wykonany',procent:'83,3%'},
  {opis:'powtórzenia: 7 z 10',plan:{powtorzenia:10},wykonanie:{powtorzenia:7},klasa:'częściowo',procent:'70%'},
  {opis:'powtórzenia: 8 z 6',plan:{powtorzenia:6},wykonanie:{powtorzenia:8},klasa:'ponad plan',procent:'133,3%'},
  {opis:'powtórzenia w planie, w biegu tylko dystans',plan:{powtorzenia:6,metry:6000},wykonanie:{metry:6000},klasa:'brak pomiaru',procent:null},
  {opis:'One oznaczył jako niewykonany',plan:{metry:8000},wykonanie:null,stan:'niewykonany',klasa:'niewykonany',procent:null},
  {opis:'One oznaczył jako wykonany, bez dystansu',plan:{metry:8000},wykonanie:{sekundy:2400},stan:'wykonany',klasa:'brak pomiaru',procent:null},
  {opis:'bieg 0 m',plan:{metry:8000},wykonanie:{metry:0},klasa:'niewykonany',procent:null},
  {opis:'jednostka bez celu',plan:{},wykonanie:{metry:5000},klasa:'brak planu',procent:null},
  {opis:'jednostka przed nami',plan:{metry:6000},wykonanie:null,stan:'zaplanowany',klasa:'niewykonany',procent:null}]
