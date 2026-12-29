// NR-01. Egzamin sportowy wzorca: scenariusze na syntetycznych trasach o znanej długości.
// Każdy scenariusz to trasa, przebieg biegacza, wady odbiornika i warunki z dopuszczalną różnicą. Prawda pochodzi z symulatora, nie z silnika.
// Symulacja sprawdza matematykę silnika. Nie jest dowodem dokładności GPS w telefonie: szum ma tu rozkład, który sami wybraliśmy.
import {licz} from './silnik.mjs'
import {zdarzenia as glos} from './wieslaw.mjs'
import {TRASY,przebieg,odbiornik,dziennik} from './symulator.mjs'
import {rozpisz,WZORCOWY} from './plan.mjs'
export const SCENARIUSZE=[]
// dane: trasa (nazwa albo [nazwa, ...argumenty]), odc (przebieg biegacza), op (opcje odbiornika), plan (odcinki v1), kontekst (dla warstwy głosu),
//   tol (% dystansu, domyślnie 0,5), prawdaM, aktywnyMs, szac ([od, do] metrów szacowanych, domyślnie 0), postojTol (ms), przerob (zmiana zdarzeń),
//   bez (lista domyślnych warunków do pominięcia). warunki(x) dokłada własne: [nazwa, jest, ma, tolerancja] albo [nazwa, prawda/fałsz].
const sc=(id,grupa,opis,dane,warunki=()=>[])=>SCENARIUSZE.push({id,grupa,opis,dane,warunki})
const razem=w=>w.stan.metryZmierzone+w.stan.metrySzacowane
const ile=(w,kod)=>w.komunikaty.filter(k=>k===kod).length
const ileGlos=(g,z)=>g.zdarzenia.filter(k=>k.zdarzenie===z).length
export function przygotuj({dane}){
  const [nazwa,...arg]=[].concat(dane.trasa??'prosta'),bieg=przebieg(dane.odc)
  let zd=dziennik(odbiornik(TRASY[nazwa](...arg),bieg,{ziarno:11,...dane.op}),{plan:dane.plan?{id:'plan',wersja:1,odcinki:dane.plan}:null})
  if(dane.przerob)zd=dane.przerob(zd)
  return {zd,bieg}
}
export function uruchom(s,silnik=licz){
  const {zd,bieg}=przygotuj(s),w=silnik(zd),d=s.dane,bez=d.bez??[]
  const g=w.szczegoly?glos(w.szczegoly.komunikaty,d.kontekst??{celZatwierdzony:true}):{zdarzenia:[],wstrzymane:[]}
  const przerwyMs=zd.filter(z=>z.typ==='przerwa').reduce((n,z)=>n+z.do-z.od,0)
  const prawdaM=d.prawdaM??bieg.metry,aktywnyMs=Math.round(d.aktywnyMs??bieg.ms)-przerwyMs,c=w.szczegoly?.czas
  const lista=[]
  const dodaj=(co,jest,ma,tol=0)=>lista.push(ma===undefined?{co,jest,ok:jest===true}:{co,jest,ma,tol,ok:typeof jest==='number'&&Math.abs(jest-ma)<=tol})
  if(!bez.includes('dystans'))dodaj('dystans',razem(w),prawdaM,prawdaM*(d.tol??.5)/100)
  if(!bez.includes('czas'))dodaj('czas aktywny',w.stan.czasAktywnyMs,aktywnyMs,0)
  if(c)dodaj('ruch + postoje + bez pomiaru = czas aktywny',c.ruchMs+c.postojeMs+c.bezPomiaruMs,w.stan.czasAktywnyMs,0)
  if(!bez.includes('szacowane')){const [od,dok]=d.szac??[0,0];dodaj('dystans szacowany',w.stan.metrySzacowane,(od+dok)/2,(dok-od)/2)}
  if(!bez.includes('postoje')&&c)dodaj('postoje',c.postojeMs,bieg.postojMs,d.postojTol??(bieg.postojMs?10000:5000))
  if(!bez.includes('kilometry'))dodaj('liczba kilometrów zgodna z dystansem',[Math.floor((razem(w)-.02)/1000),Math.floor((razem(w)+.02)/1000)].includes(w.stan.kilometry.length))
  for(const x of s.warunki({w,g,bieg,zd,ile:k=>ile(w,k),glos:z=>ileGlos(g,z)}))dodaj(...x)
  return {id:s.id,grupa:s.grupa,opis:s.opis,ok:lista.every(x=>x.ok),warunki:lista,
    liczby:{prawdaM:Math.round(prawdaM*10)/10,metry:Math.round(razem(w)*10)/10,bladProc:prawdaM?Math.round((razem(w)/prawdaM-1)*10000)/100:null,szacowane:w.stan.metrySzacowane,postojeMs:c?.postojeMs,postojePrawdaMs:bieg.postojMs,jakosc:w.szczegoly?.jakosc.ocena}}
}
const M=60,MARSZ=720,TRUCHT=390,BIEG=300,SZYBKO=240,SPRINT=180
const bieg=(metry,tempo=BIEG)=>[{metry,tempo}]
// ── A. Dystanse: od kilometra marszu do stu kilometrów, czysto i z szumem ─────────────────────────
const DYSTANSE=[['A01','marsz 1 km','prosta',1000,MARSZ],['A02','5 km na bieżni','stadion',5000,BIEG],['A03','10 km w parku','petla',10000,330],['A04','półmaraton','petla',21097.5,345],
  ['A05','maraton','prosta',42195,320],['A06','50 km','petla',50000,400],['A07','100 km','prosta',100000,450]]
for(const [id,nazwa,trasa,m,tempo] of DYSTANSE)sc(id,'dystanse',nazwa+', czysty sygnał',{trasa,odc:bieg(m,tempo)})
DYSTANSE.forEach(([id,nazwa,trasa,m,tempo],i)=>sc('A'+String(i+8).padStart(2,'0'),'dystanse',nazwa+', szum 2 m i dryf 1 m',{trasa,odc:bieg(m,tempo),op:{szum:2,dryf:1,ziarno:20+i},tol:1.5,postojTol:.01*m*tempo}))
sc('A15','dystanse','100 km z dziesięcioma postojami po 90 s na punktach',{trasa:'prosta',odc:Array.from({length:10},()=>[{metry:10000,tempo:420},{postoj:90}]).flat(),postojTol:60000})
// ── B. Prędkości i kształty tras, czysty sygnał ───────────────────────────────────────────────────
sc('B01','trasy','sprint 3:00/km na bieżni, 2 km',{trasa:'stadion',odc:bieg(2000,SPRINT)})
sc('B02','trasy','koło o promieniu 100 m, 4:00/km',{trasa:'kolo',odc:bieg(3000,SZYBKO)})
sc('B03','trasy','kwartał ulic z narożnikami 90°, 5:00/km',{trasa:'kwartal',odc:bieg(3000)})
sc('B04','trasy','agrafka: nawrót o 180° co 500 m',{trasa:'agrafka',odc:bieg(3000,TRUCHT)})
sc('B05','trasy','marsz po pętli parkowej',{trasa:'petla',odc:bieg(2000,MARSZ)})
sc('B06','trasy','zygzak: zakręt o 90° co 40 m, bieg (znane ograniczenie: cięcie zakrętów przy odczycie co sekundę)',{trasa:'zygzak',odc:bieg(2000),tol:5})
sc('B07','trasy','zygzak marszem',{trasa:'zygzak',odc:bieg(1500,MARSZ),tol:5})
sc('B08','trasy','ciasne koło o promieniu 20 m',{trasa:['kolo',20],odc:bieg(1000),tol:1})
sc('B09','trasy','bardzo wolny marsz 20:00/km',{trasa:'prosta',odc:bieg(1000,1200),postojTol:20000})
sc('B10','trasy','mały kwartał 100 m, 4:00/km',{trasa:['kwartal',100],odc:bieg(3000,SZYBKO),tol:1})
// ── C. Szum i dryf ────────────────────────────────────────────────────────────────────────────────
sc('C01','szum','szum 1 m na bieżni',{trasa:'stadion',odc:bieg(5000),op:{szum:1}})
sc('C02','szum','szum 2 m na kwartale',{trasa:'kwartal',odc:bieg(5000),op:{szum:2},tol:1.5})
sc('C03','szum','szum 3 m w parku',{trasa:'petla',odc:bieg(5000,330),op:{szum:3},tol:1.5})
sc('C04','szum','szum 5 m na prostej',{trasa:'prosta',odc:bieg(5000),op:{szum:5},tol:1.5,postojTol:30000})
sc('C05','szum','szum 8 m na prostej',{trasa:'prosta',odc:bieg(5000),op:{szum:8},tol:2,postojTol:60000})
sc('C06','szum','szum 5 m na bieżni',{trasa:'stadion',odc:bieg(5000),op:{szum:5},tol:1.5,postojTol:30000})
sc('C07','szum','dryf 3 m w biegu',{trasa:'prosta',odc:bieg(5000),op:{szum:1,dryf:3},tol:1.5})
sc('C08','szum','dryf 3 m w marszu (znane ograniczenie: powolnego dryfu nie da się odróżnić od marszu)',{trasa:'prosta',odc:bieg(3000,MARSZ),op:{szum:1,dryf:3},tol:6,postojTol:120000})
sc('C09','szum','las: trzy okna po 2 minuty z szumem 6 m i dokładnością 20 m',{trasa:'petla',odc:bieg(5000),op:{szum:1,slabe:[{od:200,do:320,szum:6,dokladnosc:20},{od:600,do:720,szum:6,dokladnosc:20},{od:1000,do:1120,szum:6,dokladnosc:20}]},tol:2,postojTol:30000},
  ({w})=>[['dystans ze słabych odczytów jest oznaczony',w.szczegoly.jakosc.metryOgraniczone>800],['ocena jakości nie jest pełna',w.szczegoly.jakosc.ocena!=='pełna']])
// ── D. Postoje ────────────────────────────────────────────────────────────────────────────────────
const zPostojem=(sek,tempo=BIEG)=>[{metry:1500,tempo},{postoj:sek},{metry:1500,tempo}]
sc('D01','postoje','światła 30 s',{trasa:'kwartal',odc:zPostojem(30)})
sc('D02','postoje','postój 2 minuty, szum 2 m',{trasa:'petla',odc:zPostojem(120),op:{szum:2},tol:1.5,postojTol:15000})
sc('D03','postoje','pięć postojów po 20 s',{trasa:'kwartal',odc:Array.from({length:5},()=>[{metry:600,tempo:BIEG},{postoj:20}]).flat().concat(bieg(600)),postojTol:15000})
sc('D04','postoje','dziesięć minut stania z szumem 3 m i dryfem 3 m',{trasa:'prosta',odc:zPostojem(600),op:{szum:3,dryf:3},tol:2,postojTol:90000})
sc('D05','postoje','wiązanie buta 12 s',{trasa:'prosta',odc:zPostojem(12)})
sc('D06','postoje','zatrzymanie 5 s nie jest postojem',{trasa:'prosta',odc:zPostojem(5)},({w})=>[['bez postoju',w.szczegoly.postojow,0,0]])
sc('D07','postoje','minuta stania przed ruszeniem',{trasa:'prosta',odc:[{postoj:60},...bieg(2000)]})
sc('D08','postoje','minuta stania przed zatrzymaniem zegara',{trasa:'prosta',odc:[...bieg(2000),{postoj:60}]})
sc('D09','postoje','marsz z postojem, szum 2 m',{trasa:'petla',odc:zPostojem(90,MARSZ),op:{szum:2},tol:2,postojTol:25000})
sc('D10','postoje','czas ruchu to czas aktywny bez postoju',{trasa:'prosta',odc:zPostojem(180)},({w,bieg})=>[['czas ruchu',w.stan.czasRuchuMs,bieg.ms-180000,6000],['tempo w ruchu',w.szczegoly.tempo.wRuchu,300,3]])
// ── E. Utrata sygnału ─────────────────────────────────────────────────────────────────────────────
const V=1000/BIEG
sc('E01','sygnał','tunel 20 s na prostej',{odc:bieg(3000),op:{cisza:[{od:300,do:320}]},szac:[60,76]},({w,ile})=>[['jedna luka',w.szczegoly.luki.razem,1,0],['komunikat o braku sygnału',ile('brak-sygnalu'),1,0],['komunikat o powrocie',ile('sygnal-wrocil'),1,0]])
sc('E02','sygnał','tunel 60 s na prostej',{odc:bieg(3000),op:{cisza:[{od:300,do:360}]},szac:[195,210]},({w})=>[['czas tunelu jest bez pomiaru',w.szczegoly.czas.bezPomiaruMs,61000,1500]])
sc('E03','sygnał','pięć minut bez sygnału',{odc:bieg(5000),op:{cisza:[{od:300,do:600}]},szac:[995,1010]},({w})=>[['ocena jakości',w.szczegoly.jakosc.ocena!=='pełna']])
sc('E04','sygnał','jedenaście minut bez sygnału: niczego nie szacujemy',{odc:bieg(5000),op:{cisza:[{od:300,do:960}]},prawdaM:5000-661*V,tol:.5},({w})=>[['luka bez szacunku',w.szczegoly.luki.bezSzacunku,1,0]])
sc('E05','sygnał','pierwszy odczyt dopiero po 40 s',{odc:bieg(3000),op:{cisza:[{od:0,do:40}]},prawdaM:3000-40*V},({w,ile})=>[['czas bez pomiaru',w.szczegoly.czas.bezPomiaruMs,40000,1000],['komunikat o braku sygnału',ile('brak-sygnalu'),1,0]])
sc('E06','sygnał','sygnał znika 30 s przed końcem i nie wraca',{odc:bieg(3000),op:{cisza:[{od:870,do:901}]},prawdaM:3000-31*V,tol:.5},({w})=>[['czas bez pomiaru',w.szczegoly.czas.bezPomiaruMs,31000,1500],['luka policzona',w.szczegoly.luki.razem,1,0]])
sc('E07','sygnał','trzy tunele po 30 s',{odc:bieg(5000),op:{cisza:[{od:200,do:230},{od:600,do:630},{od:1000,do:1030}]},szac:[295,315]},({w,ile})=>[['trzy luki',w.szczegoly.luki.razem,3,0],['trzy komunikaty',ile('brak-sygnalu'),3,0]])
sc('E08','sygnał','tunel na łuku bieżni: prosta jest krótsza od drogi, niczego nie dopisujemy',{trasa:'stadion',odc:bieg(3000),op:{cisza:[{od:100,do:140}]},bez:['dystans','szacowane']},
  ({w})=>[['szacunek nie większy od prawdy',w.stan.metrySzacowane<=41*V+1],['razem nie więcej niż prawda',razem(w)<=3000.5],['razem nie mniej niż prawda bez tunelu',razem(w)>=3000-41*V-15]])
sc('E09','sygnał','postój w tunelu',{odc:[{metry:1000,tempo:BIEG},{postoj:60},{metry:1000,tempo:BIEG}],op:{cisza:[{od:290,do:370}]},szac:[55,80],bez:['postoje']},({w})=>[['czas w tunelu nie jest ani ruchem, ani postojem',w.szczegoly.czas.bezPomiaruMs,81000,1500]])
sc('E10','sygnał','minuta odczytów o dokładności 40 m: to nie jest pomiar',{odc:bieg(3000),op:{slabe:[{od:300,do:360,szum:15,dokladnosc:40}]},szac:[195,210]},({w,ile})=>[['odrzucone słabe odczyty',w.szczegoly.jakosc.slabe,60,0],['komunikat o braku sygnału',ile('brak-sygnalu'),1,0]])
sc('E11','sygnał','wysoka zabudowa: cały bieg z dokładnością 20 m i szumem 6 m',{trasa:'kwartal',odc:bieg(4000),op:{szum:6,dokladnosc:20},tol:3,postojTol:40000},({w})=>[['ocena jakości słaba',w.szczegoly.jakosc.ocena,'słaba']].map(([a,b,c])=>[a,b===c]))
// ── F. Skoki ──────────────────────────────────────────────────────────────────────────────────────
sc('F01','skoki','pojedynczy odczyt 500 m obok',{odc:bieg(3000),op:{skoki:[{t:300,metry:500}]}},({w})=>[['skok odrzucony',w.szczegoly.jakosc.skoki,1,0]])
sc('F02','skoki','dwa odczyty z rzędu 300 m obok i powrót',{odc:bieg(3000),op:{skoki:[{t:300,metry:300,ile:2}]}},({w})=>[['bez przeniesienia śladu',w.szczegoly.luki.przeskoki,0,0]])
sc('F03','skoki','odbiornik przeskakuje na stałe o 400 m: ślad przeniesiony, dystans nie',{odc:bieg(3000),op:{przesuniecie:[{od:300,metry:400}]},prawdaM:3000-3*V,tol:.5},({w})=>[['jedno przeniesienie',w.szczegoly.luki.przeskoki,1,0]])
sc('F04','skoki','skok w czasie postoju',{odc:zPostojem(60),op:{skoki:[{t:470,metry:200}]}})
sc('F05','skoki','dziesięć pojedynczych skoków',{trasa:'petla',odc:bieg(5000),op:{skoki:Array.from({length:10},(_,i)=>({t:100+140*i,metry:150+20*i}))}},({w})=>[['dziesięć odrzuconych',w.szczegoly.jakosc.skoki,10,0]])
sc('F06','skoki','skok o 40 m (40 m/s) przy dobrym sygnale',{odc:bieg(3000),op:{skoki:[{t:500,metry:40,kierunek:[0,1]}]}})
sc('F07','skoki','odczyt 0,0 wstawiony w środek',{odc:bieg(2000),przerob:zd=>zd.map(z=>z.nr===700?{...z,lat:0,lon:0}:z)},({w})=>[['błędny odczyt policzony',w.szczegoly.jakosc.bledne,1,0]])
// ── G. Próbkowanie i dostarczanie ─────────────────────────────────────────────────────────────────
sc('G01','próbkowanie','odczyt co pół sekundy',{trasa:'stadion',odc:bieg(3000),op:{odstep:500}})
sc('G02','próbkowanie','odczyt co 2 s',{trasa:'stadion',odc:bieg(3000),op:{odstep:2000},tol:1})
sc('G03','próbkowanie','odczyt co 4 s na kwartale',{trasa:'kwartal',odc:bieg(3000),op:{odstep:4000},tol:1.5})
sc('G04','próbkowanie','odczyt co 5 s z szumem 2 m',{trasa:'prosta',odc:bieg(5000),op:{odstep:5000,szum:2},tol:1})
sc('G05','próbkowanie','nieregularne odstępy 0,3–3 s',{trasa:'petla',odc:bieg(4000),op:{odstep:r=>300+2700*r(),szum:1},tol:1})
sc('G06','próbkowanie','odczyty przychodzą paczkami co 5 s',{trasa:'prosta',odc:bieg(3000),op:{paczki:{od:200,do:500,co:5}},bez:['dystans','postoje','szacowane']},
  ({w})=>[['dystans nie większy od prawdy',razem(w)<=3001],['dystans z paczek co najmniej bez jednej paczki',razem(w)>=3000-300*V-20]])
sc('G07','próbkowanie','co siódmy odczyt wysłany dwa razy z nowym numerem',{trasa:'stadion',odc:bieg(3000),op:{duplikaty:7}},({w})=>[['duplikaty pominięte',w.szczegoly.jakosc.duplikaty>100]])
sc('G08','próbkowanie','co piąte zdarzenie dostarczone ponownie z tym samym numerem',{trasa:'stadion',odc:bieg(3000),op:{powtorki:5}},({w})=>[['powtórki pominięte',w.szczegoly.jakosc.powtorzone>100]])
sc('G09','próbkowanie','odczyt co 8 s',{trasa:'prosta',odc:bieg(4000),op:{odstep:8000}})
sc('G10','próbkowanie','odczyt co 12 s: każdy odstęp jest luką, cały dystans szacowany',{trasa:'prosta',odc:bieg(4000),op:{odstep:12000},szac:[3900,4010],bez:['postoje']},({w})=>[['ocena jakości słaba',w.szczegoly.jakosc.ocena==='słaba'],['czas ruchu nieznany',w.stan.czasRuchuMs===null]])
// ── H. Zegar, restart, zabity proces ──────────────────────────────────────────────────────────────
sc('H01','zegar','zegar ścienny przestawiony o godzinę do przodu',{odc:bieg(3000),op:{zegar:[{t:300,ms:3600000}]}})
sc('H02','zegar','zegar ścienny cofnięty o godzinę',{odc:bieg(3000),op:{zegar:[{t:300,ms:-3600000}]}})
const przerwy=(w,ileMa,ms)=>[['liczba przerw',w.stan.przerwy.length,ileMa,0],['długość przerw',w.stan.przerwy.reduce((n,p)=>n+p.ms,0),ms,1500*ileMa]]
sc('H03','zegar','restart telefonu: 5 minut przerwy z czasu ściennego',{odc:bieg(5000),op:{martwy:[{od:300,do:600}],restart:[{t:600}]},prawdaM:5000-301*V,tol:.5},({w})=>[...przerwy(w,1,300000),['zegar przerwy',w.stan.przerwy[0].zegar==='utc']])
sc('H04','zegar','proces zabity na 40 s',{odc:bieg(3000),op:{martwy:[{od:300,do:340}]},prawdaM:3000-41*V,tol:.5},({w})=>[...przerwy(w,1,40000),['zegar przerwy',w.stan.przerwy[0].zegar==='monotoniczny']])
sc('H05','zegar','proces zabity w czasie postoju',{odc:zPostojem(120),op:{martwy:[{od:470,do:530}]},bez:['postoje']},({w})=>przerwy(w,1,60000))
sc('H06','zegar','proces zabity dwa razy',{odc:bieg(5000),op:{martwy:[{od:300,do:330},{od:900,do:960}]},prawdaM:5000-92*V,tol:.5},({w})=>przerwy(w,2,90000))
sc('H07','zegar','restart i przestawiony zegar jednocześnie: przerwa nie może być ujemna',{odc:bieg(3000),op:{martwy:[{od:300,do:360}],restart:[{t:360}],zegar:[{t:360,ms:-7200000}]},bez:['dystans','czas']},
  ({w,bieg})=>[['jedna przerwa',w.stan.przerwy.length,1,0],['przerwa nieujemna',w.stan.przerwy[0].ms>=0],['czas aktywny nie większy od rzeczywistego',w.stan.czasAktywnyMs<=bieg.ms],['dystans nie większy od prawdy',razem(w)<=3001]])
// ── I. Pauza ──────────────────────────────────────────────────────────────────────────────────────
const pauza=(od,dok)=>[{t:od,typ:'pauza'},{t:dok,typ:'wznow'}]
sc('I01','pauza','pauza 60 s na stojąco',{odc:zPostojem(60),op:{zdarzenia:pauza(450,510)},aktywnyMs:900000,bez:['postoje']},({w,ile})=>[['postój w pauzie nie jest postojem',w.szczegoly.czas.postojeMs<=3000],['komunikaty',ile('pauza')+ile('wznowienie'),2,0]])
sc('I02','pauza','dwie minuty marszu w pauzie się nie liczą',{odc:[{metry:1500,tempo:BIEG},{sekundy:120,tempo:MARSZ},{metry:1500,tempo:BIEG}],op:{zdarzenia:pauza(450,570)},prawdaM:3000,aktywnyMs:900000})
sc('I03','pauza','podwójna pauza i wznowienie bez pauzy niczego nie psują',{odc:zPostojem(60),op:{zdarzenia:[{t:100,typ:'wznow'},...pauza(450,510),{t:460,typ:'pauza'},{t:600,typ:'wznow'}]},aktywnyMs:900000,bez:['postoje']})
sc('I04','pauza','pauza w tunelu',{odc:zPostojem(60),op:{cisza:[{od:430,do:530}],zdarzenia:pauza(450,510)},aktywnyMs:900000,prawdaM:3000-20*V-20*V,tol:1,bez:['postoje','szacowane']})
sc('I05','pauza','pauza od pierwszej sekundy',{odc:[{postoj:30},...bieg(2000)],op:{zdarzenia:pauza(1,30)},aktywnyMs:601000,bez:['postoje']})
// ── J. Okrążenia ──────────────────────────────────────────────────────────────────────────────────
sc('J01','okrążenia','okrążenie z ręki co 400 m na bieżni',{trasa:'stadion',odc:bieg(4000,SZYBKO),op:{zdarzenia:Array.from({length:9},(_,i)=>({t:(i+1)*96,typ:'okrazenie'}))}},
  ({w})=>[['dziewięć okrążeń',w.stan.okrazenia.length,9,0],...w.stan.okrazenia.map((o,i)=>['okrążenie '+(i+1)+' ma 400 m',o.metry,400,4]),['czas okrążenia',w.stan.okrazenia[4]?.czasAktywnyMs,96000,0]])
sc('J02','okrążenia','okrążenie wciśnięte dwa razy w tej samej chwili liczy się raz',{trasa:'stadion',odc:bieg(2000),op:{zdarzenia:[{t:120,typ:'okrazenie'},{t:120,typ:'okrazenie'}]}},({w})=>[['jedno okrążenie',w.stan.okrazenia.length,1,0]])
sc('J03','okrążenia','okrążenie w czasie pauzy jest pominięte',{odc:zPostojem(60),op:{zdarzenia:[...pauza(450,510),{t:480,typ:'okrazenie'}]},aktywnyMs:900000,bez:['postoje']},({w})=>[['bez okrążeń',w.stan.okrazenia.length,0,0]])
// ── K. Prowadzenie treningu ───────────────────────────────────────────────────────────────────────
const TOL={tolerancja:{szybciej:6,wolniej:6}}
const WZ=rozpisz(WZORCOWY,TOL)
const wzBieg=(rozgrzewka=360)=>[{metry:2000,tempo:rozgrzewka},...Array.from({length:6},(_,i)=>[{metry:800,tempo:236},...(i<5?[{metry:400,tempo:390}]:[])]).flat(),{metry:1050,tempo:375}]
// Biegacz dobiega 50 m za koniec planu: plan kończy komunikat, nie biegacz.
// Końce odcinków planu wobec prawdy z symulatora: odcinki na metry z drogi biegacza, odcinki na sekundy z zegara.
const konce=(plan,bieg,w,tolMs)=>{let m=0,t=0;return plan.map((o,i)=>{if(o.metry!==undefined){m+=o.metry;t=bieg.kiedy(m)}else{t+=o.sekundy*1000;m=bieg.droga(t)};return ['koniec odcinka '+(i+1),w.stan.odcinki[i]?.odStartuMs,t,tolMs]})}
const wzorcowy=(tolMs,tempoTol=3)=>({w,bieg,ile})=>[['trzynaście odcinków',w.stan.odcinki.length,13,0],['pięć przerw',w.stan.odcinki.filter(o=>o.rodzaj==='przerwa').length,5,0],['po ostatnim powtórzeniu jest schłodzenie',w.stan.odcinki[12]?.rodzaj==='schlodzenie'&&w.stan.odcinki[11]?.rodzaj==='praca'],
  ...konce(WZ,bieg,w,tolMs),...w.stan.odcinki.filter(o=>o.rodzaj==='praca').map((o,i)=>['tempo powtórzenia '+(i+1),o.czasAktywnyMs/o.metry,236,tempoTol]),
  ['zapowiedzi zmiany',ile('odcinek'),12,0],['koniec planu raz',ile('koniec-planu'),1,0],['bez uwag o tempie',ile('za-szybko')+ile('za-wolno'),0,0]]
sc('K01','trening','wzorcowy 2 km + 6 × 800 m po 3:56 z 400 m truchtu + 1 km, czysto',{trasa:'stadion',odc:wzBieg(),plan:WZ},wzorcowy(2000))
sc('K02','trening','wzorcowy z szumem 2 m',{trasa:'stadion',odc:wzBieg(),plan:WZ,op:{szum:2},tol:1.5,bez:['dystans','postoje']},({w,bieg,ile})=>[['co najmniej dwanaście odcinków',w.stan.odcinki.length>=12],['pięć przerw',w.stan.odcinki.filter(o=>o.rodzaj==='przerwa').length,5,0],
  ...konce(WZ,bieg,w,12000).slice(0,12),...w.stan.odcinki.filter(o=>o.rodzaj==='praca').map((o,i)=>['tempo powtórzenia '+(i+1),o.czasAktywnyMs/o.metry,236,8]),['dystans',razem(w),9850,150]])
sc('K03','trening','wzorcowy przy odczycie co 4 s: próg między odczytami',{trasa:'prosta',odc:wzBieg(),plan:WZ,op:{odstep:4000}},wzorcowy(2500))
const zPauza=(()=>{const b=wzBieg();b.splice(5,1,{metry:400,tempo:236},{postoj:60},{metry:400,tempo:236});return b})(),pauzaOd=Math.ceil(przebieg(zPauza).kiedy(4800)/1000)
sc('K04','trening','wzorcowy, minuta pauzy w trzecim powtórzeniu',{trasa:'prosta',odc:zPauza,plan:WZ,op:{zdarzenia:pauza(pauzaOd+1,pauzaOd+59)},aktywnyMs:przebieg(zPauza).ms-58000,bez:['postoje']},
  ({w,ile})=>[['trzynaście odcinków',w.stan.odcinki.length,13,0],['trzecie powtórzenie ma 800 m',w.stan.odcinki[5]?.metry,800,0],['czas trzeciego powtórzenia bez pauzy',w.stan.odcinki[5]?.czasAktywnyMs,190800,3000],['koniec planu raz',ile('koniec-planu'),1,0]])
sc('K05','trening','wzorcowy, proces zabity na 40 s w drugim powtórzeniu: plan idzie dalej od miejsca przerwania',{trasa:'prosta',odc:wzBieg(),plan:WZ,op:{martwy:[{od:1100,do:1140}]},prawdaM:9850-41*1000/236,tol:.5},
  ({w,ile})=>[['dwanaście ukończonych odcinków',w.stan.odcinki.length,12,0],['plan nieukończony',w.szczegoly.planWykonany===false],['odcinki mają pełną długość',w.stan.odcinki.every((o,i)=>o.metry===WZ[i].metry)],['jedna przerwa',w.stan.przerwy.length,1,0],['bez końca planu',ile('koniec-planu'),0,0],
    ['schłodzenie w toku, bez dopisanych metrów',w.szczegoly.odcinek?.metry,1050-41*1000/236,12]])
const naCzas=rozpisz([{rodzaj:'Rozgrzewka',sekundy:600},{rodzaj:'Interwał',sekundy:60,powtorzenia:8,truchtSek:60},{rodzaj:'Schłodzenie',sekundy:300}])
sc('K06','trening','na czas: 10 min + 8 × (60 s / 60 s) + 5 min',{trasa:'petla',odc:[{sekundy:600,tempo:360},...Array.from({length:8},(_,i)=>[{sekundy:60,tempo:220},...(i<7?[{sekundy:60,tempo:400}]:[])]).flat(),{sekundy:300,tempo:380}],plan:naCzas},
  ({w,bieg,ile})=>[['siedemnaście odcinków',w.stan.odcinki.length,17,0],['siedem przerw',w.stan.odcinki.filter(o=>o.rodzaj==='przerwa').length,7,0],...konce(naCzas,bieg,w,0),['dystans pierwszego powtórzenia',w.stan.odcinki[1]?.metry,60000/220,2],['dystans rozgrzewki',w.stan.odcinki[0]?.metry,600000/360,2],['koniec planu',ile('koniec-planu'),1,0]])
const naMetry=rozpisz([{rodzaj:'Rozgrzewka',metry:1000},{rodzaj:'Interwał',metry:1000,powtorzenia:3,przerwa:200},{rodzaj:'Schłodzenie',metry:800}])
sc('K07','trening','na dystans: 1 km + 3 × 1000 m z 200 m truchtu + 800 m',{trasa:'kwartal',odc:[{metry:1000,tempo:350},{metry:1000,tempo:250},{metry:200,tempo:420},{metry:1000,tempo:250},{metry:200,tempo:420},{metry:1000,tempo:250},{metry:800,tempo:380}],plan:naMetry},
  ({w,bieg})=>[['siedem odcinków',w.stan.odcinki.length>=6],...konce(naMetry,bieg,w,4000).slice(0,6)])
const fartlek=rozpisz([{rodzaj:'Rozgrzewka',sekundy:300},{rodzaj:'Fartlek',sekundy:120,powtorzenia:6,truchtSek:60},{rodzaj:'Schłodzenie',sekundy:300}])
sc('K08','trening','fartlek 6 × (2 min szybko / 1 min wolno)',{trasa:'petla',odc:[{sekundy:300,tempo:360},...Array.from({length:6},(_,i)=>[{sekundy:120,tempo:250},...(i<5?[{sekundy:60,tempo:380}]:[])]).flat(),{sekundy:300,tempo:380}],plan:fartlek},
  ({w,bieg})=>[['trzynaście odcinków',w.stan.odcinki.length,13,0],...konce(fartlek,bieg,w,0)])
const podbiegi=rozpisz([{rodzaj:'Rozgrzewka',metry:1500},{rodzaj:'Podbieg',metry:200,powtorzenia:8,truchtSek:90},{rodzaj:'Schłodzenie',metry:1000}])
sc('K09','trening','podbiegi 8 × 200 m z 90 s zejścia, z wysokością',{trasa:'agrafka',odc:[{metry:1500,tempo:360},...Array.from({length:8},(_,i)=>[{metry:200,tempo:270},...(i<7?[{sekundy:90,tempo:450}]:[])]).flat(),{metry:1020,tempo:380}],plan:podbiegi,
  op:{wysokosc:d=>{const u=d-1500;if(u<0||u>8*400)return 100;const f=u%400;return 100+(f<200?f:400-f)*.08}}},
  ({w,bieg})=>[['siedemnaście odcinków',w.stan.odcinki.length,17,0],...konce(podbiegi,bieg,w,2500),['osiem podbiegów po 16 m',w.szczegoly.wysokosc.wzrost,128,30]])
const progresja=rozpisz([{rodzaj:'Progresja',metry:2000,tempo:330,tempoDo:350},{rodzaj:'Progresja',metry:2000,tempo:300,tempoDo:320},{rodzaj:'Progresja',metry:2000,tempo:275,tempoDo:295}])
sc('K10','trening','progresja 3 × 2 km, biegacz w zakresie: bez uwag',{trasa:'petla',odc:[{metry:2000,tempo:340},{metry:2000,tempo:310},{metry:2000,tempo:285}],plan:progresja},
  ({w,bieg,ile})=>[...konce(progresja,bieg,w,2500).slice(0,2),['bez uwag o tempie',ile('za-szybko')+ile('za-wolno'),0,0]])
sc('K11','trening','spokojny bieg 5 km z zakresem 5:30–6:10, biegacz po 5:50',{trasa:'petla',odc:bieg(5000,350),plan:rozpisz([{rodzaj:'Bieg',metry:5000,tempo:330,tempoDo:370}])},({ile})=>[['bez uwag o tempie',ile('za-szybko')+ile('za-wolno'),0,0]])
const biegMarsz=rozpisz([{rodzaj:'Bieg',sekundy:240,powtorzenia:10,truchtSek:60}])
sc('K12','trening','bieg z marszem 10 × (4 min biegu / 1 min marszu)',{trasa:'petla',odc:Array.from({length:10},(_,i)=>[{sekundy:240,tempo:380},...(i<9?[{sekundy:60,tempo:700}]:[])]).flat(),plan:biegMarsz},
  ({w,bieg})=>[['dziewiętnaście odcinków',w.stan.odcinki.length,19,0],...konce(biegMarsz,bieg,w,0)])
sc('K13','trening','marsz 3 km jako jeden odcinek',{trasa:'petla',odc:bieg(3000,MARSZ),plan:rozpisz([{rodzaj:'Marsz',metry:3000}]),bez:['dystans']},({w})=>[['dystans',razem(w),3000,15],['najwyżej jeden odcinek',w.stan.odcinki.length<=1]])
sc('K14','trening','biegacz biegnie dalej po końcu planu: plan się kończy, trening nie',{trasa:'prosta',odc:bieg(3000),plan:rozpisz([{rodzaj:'Bieg',metry:1000},{rodzaj:'Bieg',metry:1000}])},
  ({w,ile})=>[['dwa odcinki',w.stan.odcinki.length,2,0],['koniec planu raz',ile('koniec-planu'),1,0],['trening zakończony przez biegacza',w.stan.stan==='zakonczona'&&ile('koniec')===1]])
sc('K15','trening','bardzo wolna rozgrzewka 7:30 nie obciąża oceny pierwszego powtórzenia',{trasa:'stadion',odc:wzBieg(450),plan:WZ},({w,ile})=>[['bez uwagi o zbyt wolnym tempie',ile('za-wolno'),0,0],['tempo pierwszego powtórzenia',w.stan.odcinki[1]?.czasAktywnyMs/800,236,3]])
// ── L. Komunikaty o tempie i filtr bezpieczeństwa ─────────────────────────────────────────────────
const CEL=[{rodzaj:'bieg',metry:20000,tempo:[320,350]}]
const odstepy=(g,z)=>{const t=g.zdarzenia.filter(k=>k.zdarzenie===z).map(k=>k.t);return t.slice(1).every((x,i)=>x-t[i]>=60000)}
sc('L01','komunikaty','cel 5:20–5:50, bieg po 4:10 przez 120 s: historyczny silnik ostrzegał sześć razy',{odc:[{sekundy:120,tempo:250}],plan:CEL},({glos,g})=>[['jedno albo dwa ostrzeżenia',[1,2].includes(glos('powyzej-celu'))],['odstęp co najmniej minuta',odstepy(g,'powyzej-celu')],['bez informacji o wolnym tempie',glos('ponizej-celu'),0,0]])
sc('L02','komunikaty','cel 5:20–5:50, bieg po 5:33: cisza',{odc:[{sekundy:120,tempo:333}],plan:CEL},({glos})=>[['bez uwag',glos('powyzej-celu')+glos('ponizej-celu'),0,0]])
sc('L03','komunikaty','cel 5:20–5:50, bieg po 6:40: informacja, nie polecenie',{odc:[{sekundy:120,tempo:400}],plan:CEL},({glos,g})=>[['jedna albo dwie informacje',[1,2].includes(glos('ponizej-celu'))],['charakter: informacja',g.zdarzenia.filter(z=>z.zdarzenie==='ponizej-celu').every(z=>z.charakter==='informacja')],['pierwsza po 10–45 s',g.zdarzenia.find(z=>z.zdarzenie==='ponizej-celu')?.t,27500,17500]])
sc('L04','komunikaty','tempo skacze wokół granicy co 20 s: bez serii uwag',{odc:Array.from({length:15},(_,i)=>({sekundy:20,tempo:i%2?326:314})),plan:CEL},({glos})=>[['najwyżej dwie uwagi',glos('powyzej-celu')<=2]])
sc('L05','komunikaty','dziesięć minut za szybko: dwie uwagi, nie trzydzieści',{odc:[{sekundy:600,tempo:270}],plan:CEL},({glos})=>[['dokładnie dwie',glos('powyzej-celu'),2,0]])
sc('L06','komunikaty','za szybko, potem powrót do zakresu: jedno potwierdzenie',{odc:[{sekundy:90,tempo:270},{sekundy:120,tempo:335}],plan:CEL},({glos})=>[['uwaga',glos('powyzej-celu')>=1],['jedno potwierdzenie powrotu',glos('w-celu'),1,0]])
sc('L07','komunikaty','za szybko i utrata sygnału: w tunelu o tempie nie mówimy',{odc:[{sekundy:300,tempo:270}],plan:CEL,op:{cisza:[{od:25,do:200}]},bez:['szacowane']},
  ({g,glos})=>[['utrata i powrót',glos('utrata-gps')+glos('powrot-gps'),2,0],['bez uwag w tunelu i 20 s po nim',g.zdarzenia.every(z=>z.zdarzenie!=='powyzej-celu'||z.t<26000||z.t>=220000)]])
sc('L08','komunikaty','sygnał zdrowotny w 30. sekundzie: o tempie już nie mówimy, pomiar trwa',{odc:[{sekundy:300,tempo:400}],plan:CEL,kontekst:{celZatwierdzony:true,sygnaly:[{t:30000,rodzaj:'zdrowie'}]}},
  ({g,w})=>[['żadnej uwagi po sygnale',g.zdarzenia.every(z=>!['powyzej-celu','ponizej-celu','w-celu'].includes(z.zdarzenie)||z.t<30000)],['wstrzymane są w dowodach',g.wstrzymane.some(z=>z.powod==='sygnał zdrowotny')],['pomiar trwa',w.stan.czasAktywnyMs,300000,0]])
sc('L09','komunikaty','nietypowe samopoczucie: nie informujemy o wolnym tempie, zwolnić wolno powiedzieć',{odc:[{sekundy:150,tempo:400},{sekundy:150,tempo:260}],plan:CEL,kontekst:{celZatwierdzony:true,sygnaly:[{t:0,rodzaj:'samopoczucie'}]}},
  ({glos,g})=>[['bez informacji o wolnym tempie',glos('ponizej-celu'),0,0],['uwaga o zbyt szybkim zostaje',glos('powyzej-celu')>=1],['powód w dowodach',g.wstrzymane.some(z=>z.powod==='nietypowe samopoczucie')]])
sc('L10','komunikaty','cel niezatwierdzony: żadnych uwag o tempie',{odc:[{sekundy:200,tempo:250}],plan:CEL,kontekst:{celZatwierdzony:false}},({glos,g})=>[['bez uwag',glos('powyzej-celu')+glos('ponizej-celu'),0,0],['powód w dowodach',g.wstrzymane.some(z=>z.powod==='brak zatwierdzonego celu')]])
sc('L11','komunikaty','wolno przy dokładności 20 m: niepewny GPS nie jest powodem do uwagi',{odc:[{sekundy:200,tempo:400}],plan:CEL,op:{szum:4,dokladnosc:20},tol:5,bez:['postoje']},({glos,g})=>[['bez informacji o wolnym tempie',glos('ponizej-celu'),0,0]])
sc('L12','komunikaty','światła 40 s w biegu z celem: postój nie jest zbyt wolnym tempem',{odc:[{sekundy:120,tempo:335},{postoj:40},{sekundy:120,tempo:335}],plan:CEL},({glos})=>[['bez uwag',glos('powyzej-celu')+glos('ponizej-celu'),0,0]])
sc('L13','komunikaty','przyspieszenie na 8 s: za krótko na uwagę',{odc:[{sekundy:100,tempo:335},{sekundy:8,tempo:250},{sekundy:100,tempo:335}],plan:CEL},({glos})=>[['bez uwag',glos('powyzej-celu'),0,0]])
sc('L14','komunikaty','dwadzieścia odcinków po 30 s, stale za szybko: uwaga nie częściej niż co minutę',{odc:[{sekundy:600,tempo:250}],plan:Array.from({length:20},()=>({rodzaj:'praca',sekundy:30,tempo:[320,350]}))},({g,glos})=>[['odstęp co najmniej minuta',odstepy(g,'powyzej-celu')],['nie więcej niż dziesięć',glos('powyzej-celu')<=10]])
sc('L15','komunikaty','kolejność zdarzeń wzorcowego treningu: start, przygotowania, interwały, koniec',{trasa:'stadion',odc:wzBieg(),plan:WZ},
  ({g,glos})=>[['start pierwszy',g.zdarzenia[0].zdarzenie==='start'],['sześć początków interwału',glos('poczatek-interwalu'),6,0],['sześć końców interwału',glos('koniec-interwalu'),6,0],['trzynaście zapowiedzi',glos('przygotuj-zmiane'),13,0],['dziewięć kilometrów',glos('kilometr'),9,0],['koniec ostatni',g.zdarzenia.at(-1).zdarzenie==='koniec']])
// ── M. Wysokość ───────────────────────────────────────────────────────────────────────────────────
sc('M01','wysokość','płasko z szumem wysokości 2 m: przewyższenie bliskie zera',{odc:bieg(5000),op:{wysokosc:()=>120,szumWys:2}},({w})=>[['wzrost',w.szczegoly.wysokosc.wzrost,0,6],['spadek',w.szczegoly.wysokosc.spadek,0,6]])
sc('M02','wysokość','100 m w górę i 100 m w dół',{odc:bieg(4000),op:{wysokosc:d=>100+(d<2000?d:4000-d)*.05,szumWys:1}},({w})=>[['wzrost',w.szczegoly.wysokosc.wzrost,100,8],['spadek',w.szczegoly.wysokosc.spadek,100,8],['jakość',w.szczegoly.wysokosc.jakosc==='dobra']])
sc('M03','wysokość','dziesięć pagórków po 10 m',{odc:bieg(5000),op:{wysokosc:d=>100+5*(1-Math.cos(d/500*2*Math.PI)),szumWys:.5}},({w})=>[['wzrost',w.szczegoly.wysokosc.wzrost,100,25]])
sc('M04','wysokość','wysokość o dokładności 40 m: nie liczymy przewyższeń',{odc:bieg(3000),op:{wysokosc:d=>100+d*.05,szumWys:10,dokladnoscWys:40}},({w})=>[['wzrost',w.szczegoly.wysokosc.wzrost,0,0],['jakość: brak',w.szczegoly.wysokosc.jakosc==='brak']])
// ── N. Tętno i kadencja ───────────────────────────────────────────────────────────────────────────
sc('N01','czujniki','tętno 150 przez cały bieg',{odc:bieg(2000),op:{tetno:()=>150}},({w})=>[['średnie',w.szczegoly.czujniki.tetno?.srednia,150,0],['pokrycie',w.szczegoly.czujniki.tetno?.pokrycie,1,.01]])
sc('N02','czujniki','pasek tętna gubi połowę odczytów: średnia tylko z czasu z odczytem',{odc:bieg(2000),op:{tetno:t=>t%120<60?140:null}},({w})=>[['średnie',w.szczegoly.czujniki.tetno?.srednia,140,0],['pokrycie',w.szczegoly.czujniki.tetno?.pokrycie,.5,.03]])
sc('N03','czujniki','kadencja 172, tętno rośnie liniowo 120→160',{odc:bieg(3000),op:{kadencja:()=>172,tetno:t=>Math.round(120+40*t/900)}},({w})=>[['kadencja',w.szczegoly.czujniki.kadencja?.srednia,172,0],['tętno średnie',w.szczegoly.czujniki.tetno?.srednia,140,1],['tętno najwyższe',w.szczegoly.czujniki.tetno?.max,160,1]])
sc('N04','czujniki','tętno 300 jest błędem czujnika, a brak czujnika to brak danych',{odc:bieg(2000),op:{tetno:()=>300}},({w})=>[['bez średniej',w.szczegoly.czujniki.tetno===null],['kadencji nie było',w.szczegoly.czujniki.kadencja===null]])
// ── P. Dryf na postoju, wolny marsz, nawroty ──────────────────────────────────────────────────────
// Dryf: błąd odbiornika skorelowany w czasie (AR(1)), o odchyleniu `dryf` na oś i czasie korelacji `dryfCzas`.
const stoi=(sek,op,najwyzej=8)=>[{odc:[{postoj:sek}],op:{szum:.4,...op},prawdaM:0,bez:['dystans','postoje']},({w})=>[['najwyżej '+najwyzej+' m',razem(w)<=najwyzej],['postój',w.szczegoly.czas.postojeMs,sek*1000,30000],['jakość nie jest pełna',w.szczegoly.jakosc.ocena!=='pełna'],['rozrzut na postoju zmierzony',w.szczegoly.jakosc.dryfPostoju>=1]]]
sc('P01','dryf','10 minut stania, dokładność 8 m, dryf 3,5 m',...stoi(600,{dryf:3.5,dryfCzas:30000,dokladnosc:8}))
sc('P02','dryf','30 minut stania, dokładność 3 m, dryf 3 m',...stoi(1800,{dryf:3,dryfCzas:30000,dokladnosc:3}))
sc('P03','dryf','10 minut stania, dokładność 5 m, dryf 3 m o czasie korelacji 60 s',...stoi(600,{dryf:3,dryfCzas:60000,dokladnosc:5}))
sc('P04','dryf','10 minut stania, dokładność 4 m, szybki dryf 2 m (5 s)',...stoi(600,{dryf:2,dryfCzas:5000,dokladnosc:4}))
sc('P05','dryf','30 minut stania, dokładność 8 m, dryf 5 m',...stoi(1800,{dryf:5,dryfCzas:45000,dokladnosc:8}))
const marsz=(v,sek=600)=>[{sekundy:sek,tempo:1000/v}]
sc('P06','dryf','bardzo wolny marsz 0,8 m/s, czysty sygnał',{odc:marsz(.8),postojTol:0},({w})=>[['bez postoju',w.szczegoly.postojow,0,0]])
sc('P07','dryf','bardzo wolny marsz 0,8 m/s, szum 1 m',{odc:marsz(.8),op:{szum:1},tol:2,postojTol:20000})
sc('P08','dryf','bardzo wolny marsz 0,8 m/s, dryf 0,9 m (6 s)',{odc:marsz(.8),op:{szum:.3,dryf:.9,dryfCzas:6000,dokladnosc:3},tol:2.5,postojTol:20000})
sc('P09','dryf','marsz 1 m/s po bieżni, dryf 0,9 m (6 s)',{trasa:'stadion',odc:marsz(1),op:{szum:.3,dryf:.9,dryfCzas:6000,dokladnosc:3},tol:2,postojTol:20000})
// Tuż nad progiem marszu (0,7 m/s) dystans się zgadza, ale część czasu bywa brana za postój: to znane ograniczenie, nie cel.
sc('P10','dryf','marsz 0,75 m/s, dryf 1 m (6 s): dystans mimo fałszywych postojów',{odc:marsz(.75),op:{szum:.3,dryf:1,dryfCzas:6000,dokladnosc:3},tol:3,bez:['postoje']},({w})=>[['postoje poniżej trzeciej części czasu',w.szczegoly.czas.postojeMs<200000]])
sc('P11','dryf','pięć minut stania, potem marsz 0,8 m/s',{odc:[{postoj:300},...marsz(.8,300)],op:{szum:.4,dokladnosc:3},tol:2,postojTol:15000})
sc('P12','dryf','pięć minut stania z dryfem 1,5 m, potem marsz 0,8 m/s',{odc:[{postoj:300},...marsz(.8,300)],op:{szum:.4,dryf:1.5,dryfCzas:30000,dokladnosc:3},tol:4,postojTol:20000})
sc('P13','dryf','pięć razy: postój 90 s i 25 m marszem',{odc:Array.from({length:5},()=>[{postoj:90},{metry:25,tempo:1000}]).flat().concat([{postoj:60}]),op:{szum:.4,dokladnosc:3},tol:3,postojTol:60000})
sc('P14','dryf','sześć razy: postój minuta i 10 m truchtem',{odc:Array.from({length:6},()=>[{postoj:60},{metry:10,tempo:500}]).flat().concat([{postoj:60}]),op:{szum:.4,dokladnosc:3},tol:8,postojTol:40000})
sc('P15','dryf','bieg, trzy minuty stania z dryfem 3,5 m, bieg',{odc:[{sekundy:120,tempo:333.33},{postoj:180},{sekundy:300,tempo:333.33}],op:{szum:.4,dryf:3.5,dryfCzas:30000,dokladnosc:8},tol:2.5,postojTol:15000,bez:['kilometry']})
sc('P16','dryf','osiem razy 50 s biegu i 30 s stania, dryf 1,5 m',{odc:Array.from({length:8},()=>[{sekundy:50,tempo:357},{postoj:30}]).flat(),op:{szum:.4,dryf:1.5,dryfCzas:30000,dokladnosc:3},tol:1.5,postojTol:40000,bez:['kilometry']})
sc('P17','dryf','wahadło 60 m, dziesięć nawrotów, czysty sygnał',{trasa:'wahadlo',odc:bieg(600,1000/3),tol:.5})
sc('P18','dryf','wahadło 60 m, dziesięć nawrotów, szum 1 m',{trasa:'wahadlo',odc:bieg(600,1000/3),op:{szum:1},tol:2.5})
sc('P19','dryf','wahadło 150 m, dryf 1,5 m (3 s) i szum 0,5 m',{trasa:['wahadlo',150],odc:bieg(1800,1000/3),op:{szum:.5,dryf:1.5,dryfCzas:3000,dokladnosc:3},tol:2})
sc('P20','dryf','wahadło 60 m z postojem 20 s na każdym końcu',{trasa:'wahadlo',odc:Array.from({length:10},()=>[{metry:60,tempo:400},{postoj:20}]).flat(),op:{szum:.4,dokladnosc:3},tol:1.5,postojTol:40000})
// ── O. Skrajności i tempo ─────────────────────────────────────────────────────────────────────────
sc('O01','skrajności','bieżnia mechaniczna: ani jednego odczytu',{odc:bieg(3000),op:{cisza:[{od:0,do:100000}]},prawdaM:0,bez:['dystans']},({w,ile})=>[['zero metrów',razem(w),0,0],['czas ruchu nieznany',w.stan.czasRuchuMs===null],['tempo nieznane',w.stan.tempoSrednie===null],['jeden komunikat',ile('brak-sygnalu'),1,0],['ocena: brak',w.szczegoly.jakosc.ocena==='brak']])
sc('O02','skrajności','pięć minut stania z szumem 2 m',{odc:[{postoj:300}],op:{szum:2},prawdaM:0,bez:['dystans','postoje']},({w})=>[['najwyżej 5 m',razem(w)<=5],['postój co najmniej 4 minuty',w.szczegoly.czas.postojeMs>=240000]])
sc('O03','skrajności','trening trzysekundowy',{odc:[{sekundy:3,tempo:BIEG}],bez:['dystans']},({w})=>[['dystans nie większy od prawdy',razem(w)<=10.5],['stan',w.stan.stan==='zakonczona']])
sc('O04','skrajności','wycofany trening nie ma liczb',{odc:bieg(1000),przerob:zd=>[...zd,{...zd.at(-1),nr:zd.at(-1).nr+1,typ:'wycofaj'}],bez:['dystans','czas','szacowane','kilometry']},({w})=>[['stan',w.stan.stan==='wycofana'],['bez metrów',w.stan.metryZmierzone===null],['bez kilometrów',w.stan.kilometry.length,0,0]])
const miedzyczasy=(w,bieg,tol)=>w.stan.kilometry.map(k=>['międzyczas '+k.nr+' km',k.odStartuMs,bieg.kiedy(k.nr*1000),tol])
sc('O05','tempo','bieg narastający 6:00→4:00: międzyczasy kilometrów',{trasa:'petla',odc:[360,340,320,300,280,260,240].map(tempo=>({metry:1000,tempo})).concat({metry:100,tempo:240})},({w,bieg})=>[...miedzyczasy(w,bieg,2500),['siódmy kilometr',w.stan.kilometry[6]?.czasAktywnyMs,240000,3000]])
sc('O06','tempo','druga połowa szybsza: średnie i ostatnie tempo',{odc:[{metry:2500,tempo:330},{metry:2500,tempo:290}]},({w,bieg})=>[['tempo średnie',w.stan.tempoSrednie,310,1.5],...miedzyczasy(w,bieg,1500),['tempo ostatniego kilometra',w.szczegoly.tempo.ostatniKilometr,290,1.5]])
sc('O07','tempo','tempo chwilowe w trakcie biegu po 4:30',{odc:bieg(2000,270),op:{stop:false,szum:1}},({w})=>[['tempo chwilowe',w.stan.tempoChwilowe,270,8],['stan trwa',w.stan.stan==='trwa'],['sygnał dobry',w.stan.sygnal==='dobry'],['tempo z 6 s',w.szczegoly.tempo.chwilowe,270,25],['tempo ostatniego kilometra',w.szczegoly.tempo.ostatniKilometr,270,3],['tempo okrążenia',w.szczegoly.tempo.okrazenie,270,3]])
sc('O08','tempo','tempo chwilowe po zatrzymaniu znika, zamiast rosnąć w nieskończoność',{odc:[{metry:1000,tempo:BIEG},{postoj:40}],op:{stop:false}},({w})=>[['brak tempa chwilowego',w.stan.tempoChwilowe===null],['postój rozpoznany',w.szczegoly.postoj===true]])
