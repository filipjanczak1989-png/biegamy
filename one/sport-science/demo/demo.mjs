// Demonstrator centrum analiz sportowych. Tylko obraz: liczby przychodzą gotowe z serwera (centrum.mjs), tu nie ma żadnego wzoru sportowego.
// Parametry adresu do odbioru: z (zawodnik), karta, widok (prosty|pelny), skala, miara, sesja, prez, od, do.
import {el,wykres,KOLORY} from '/signature.mjs'
import {pokaz} from '/sports-story/prezentacje.mjs'
import {modelKarty,rysujKarte,zegar} from '/sports-story/karty.mjs'
const host=document.getElementById('demo'),q=new URLSearchParams(location.search)
const stan={z:q.get('z')??'marek',karta:q.get('karta')??'przeglad',widok:q.get('widok')??'prosty',skala:q.get('skala')??'tydzien',miara:q.get('miara')??'dystans',sesja:q.get('sesja'),prez:q.get('prez')??'sezon'}
const pl=(v,n=0)=>v.toLocaleString('pl-PL',{minimumFractionDigits:n,maximumFractionDigits:n}),km=m=>pl(m/1000,m>=100000?0:1),dzien=d=>Number(d.slice(8))+'.'+d.slice(5,7)+(d.slice(0,4)!=='2026'?'.'+d.slice(2,4):''),zakres=o=>o?.od&&o.do?dzien(o.od)+(o.do!==o.od?' – '+dzien(o.do):''):''
// Jednostka mówi, jak pokazać liczbę. Brak to „brak”, nigdy zero.
const postac=f=>f.wartosc===null?null:f.jednostka==='m'?[f.nazwa.includes('podej')?pl(f.wartosc):km(f.wartosc),f.nazwa.includes('podej')?'m':'km']:f.jednostka==='s'?[zegar(f.wartosc),'']:f.jednostka==='s/km'?[(f.wartosc<0?'−':'')+zegar(Math.abs(f.wartosc)),'/km']:[(f.wartosc<0?'−':'')+pl(Math.abs(f.wartosc),Number.isInteger(f.wartosc)?0:1),({'pkt/dzień':'pkt','średnia/odchylenie':'','% na 90 dni':'%','s/km na miesiąc':'s/km'})[f.jednostka]??f.jednostka]
function kafel(p,nazwa,f,{opis=null,klasa=''}={}){
  const k=el(p,'div','','sc-kafel '+klasa+(f.wartosc===null?' sc-brak':''))
  el(k,'span',nazwa)
  const b=el(k,'b'),w=postac(f)
  if(w){b.append(w[0]);if(w[1])el(b,'small',w[1])}else b.textContent='brak'
  el(k,'i',f.wartosc===null?f.powodBraku:opis??(f.kompletnosc.stan==='częściowe'?'z '+pl(f.kompletnosc.pokrycie*100)+'% danych':zakres(f.okres)))
  if(f.wartosc!==null&&f.kompletnosc.stan==='częściowe'){const z=el(k,'span','niepełne dane','sc-znak');z.dataset.stan='częściowe'}
  return k
}
const liczba=(nazwa,wartosc,jednostka='',okres=null)=>({nazwa,wartosc,jednostka,okres,kompletnosc:{stan:wartosc===null?'brak':'pełne'},powodBraku:wartosc===null?'brak danych':null})
function tabela(p,glowa,wiersze,{opisowe=[]}={}){
  const t=el(el(p,'div','','sc-tabela'),'table'),h=el(el(t,'thead'),'tr'),b=el(t,'tbody')
  for(const x of glowa)el(h,'th',x).scope='col'
  for(const w of wiersze){const r=el(b,'tr');w.forEach((x,i)=>{const c=el(r,i?'td':'th',x===null||x===undefined?'—':String(x),opisowe.includes(i)?'sc-opisowa':'');if(!i)c.scope='row'})}
  return t
}
const wyjasnij=(p,prosto,pelnie=null)=>{el(p,'p',prosto,'sc-wyjasnienie sc-prosty');if(pelnie)el(p,'p',pelnie,'sc-wyjasnienie sc-pelny')}
const wart=f=>f.wartosc
const zmianaProc=f=>f.zmiana?.procent===null||f.zmiana?.procent===undefined?null:(f.zmiana.procent>=0?'+':'−')+Math.abs(f.zmiana.procent)+'% wobec poprzedniego okresu'

function przeglad(p,c){
  const t=c.przeglad.tydzien,d=c.przeglad.dni28,o=c.obciazenie
  el(p,'p',t.biegow?'Ten tydzień: '+km(t.dystans.wartosc)+' km w '+t.biegow+(t.biegow===1?' biegu':' biegach')+'.':'W tym tygodniu nie ma jeszcze biegu.','sc-zdanie')
  const k=el(p,'div','','sc-kafle')
  kafel(k,'Ten tydzień',t.dystans)
  kafel(k,'Ostatnie 28 dni',d.dystans,{opis:zmianaProc(c.przeglad.wobec28.dystans)??zakres(d.okres)})
  kafel(k,'Tempo, 28 dni',d.tempoCalkowite,{opis:'łączny czas ÷ łączny dystans'})
  kafel(k,'Forma (42 dni)',o.dlugoterminowe,{opis:'średnie dzienne obciążenie'})
  kafel(k,'Świeżość',o.bilans,{opis:o.bilans.podstawa})
  kafel(k,'Plan: jednostki, 28 dni',d.plan?d.plan.rozliczenie.jednostki.realizacja:liczba('plan',null,'%',d.okres),{opis:d.plan?d.plan.wykonane+' z '+d.plan.minelo+' jednostek':null})
  kafel(k,'Plan: dystans, 28 dni',d.plan?d.plan.rozliczenie.dystans.realizacja:liczba('plan',null,'%',d.okres),{opis:d.plan&&d.plan.rozliczenie.dystans.plan!==null?km(d.plan.rozliczenie.dystans.wykonano)+' z '+km(d.plan.rozliczenie.dystans.plan)+' km':null})
  kafel(k,'Sezon',c.przeglad.sezon.dystans,{opis:zmianaProc(c.przeglad.wobecSezonu.dystans)??'od '+dzien(c.przeglad.sezon.okres.od)})
  wyjasnij(p,'Forma to średnie obciążenie z ostatnich sześciu tygodni: rośnie, gdy trenujesz regularnie. Świeżość mówi, czy ostatni tydzień był cięższy niż zwykle (wartość ujemna) czy lżejszy (dodatnia). To opis treningu, a nie ocena zdrowia.')
  const tyg=c.statystyki.tydzien
  wykres(p,{tytul:'Kilometry tydzień po tygodniu',opis:'km',x:tyg.map(x=>x.okres.od),etykieta:d=>'tydzień od '+dzien(d),krotko:dzien,serie:[{nazwa:'Dystans',kolor:KOLORY.forma,rodzaj:'slupek',wartosci:tyg.map(x=>x.dystans.wartosc===null?0:x.dystans.wartosc/1000)}],wartosc:v=>pl(v,1)+' km',osY:v=>pl(v),niepelny:tyg.map((x,i)=>x.trwa?i:-1).filter(i=>i>=0)})
  const dwa=el(p,'div','','sc-dwa'),a=el(dwa,'section'),b=el(dwa,'section')
  el(a,'h3','Sygnały do rozmowy')
  const NAZWY={'szybki wzrost kilometrów':s=>'Kilometry z 7 dni ('+km(s.metry)+' km) są ponad 30% wyższe niż średnia czterech tygodni ('+km(s.srednia)+' km).','nagła przerwa':s=>'Po regularnych treningach ostatni wpis jest z '+dzien(s.ostatni)+'.','kilka ciężkich treningów':s=>s.ile+' z '+s.ocen+' ostatnich treningów ocenionych jako ciężkie.','zmęczenie wyraźnie nad formą':s=>'Świeżość '+pl(s.tsb,1)+' jest poniżej progu '+s.prog+'.','mało zróżnicowany tydzień':s=>'Monotonia '+pl(s.monotonia,1)+': dni tygodnia były do siebie bardzo podobne.'}
  if(o.sygnaly.length){const l=el(a,'ul','','sc-lista');for(const s of o.sygnaly){const li=el(l,'li');el(li,'b',s.rodzaj[0].toUpperCase()+s.rodzaj.slice(1));li.append(NAZWY[s.rodzaj]?.(s)??'')}}
  else el(a,'p','Brak sygnałów: objętość, świeżość i regularność mieszczą się w zwykłym zakresie.','sc-stan')
  el(b,'h3','Na ile ufać tym liczbom')
  const dz=c.dziennik,w=d.wiarygodnosc,l=el(b,'ul','','sc-lista')
  el(l,'li','W analizie '+dz.wAnalizie+' z '+dz.zapisow+' zapisów ('+zakres({od:dz.od,do:dz.do})+').')
  const pom=[[dz.pominiete.starszeWersje,'starsze wersje poprawionych wpisów'],[dz.pominiete.usuniete,'usunięte'],[dz.pominiete.duplikaty,'oznaczone jako duplikat'],[dz.pominiete.tenSamBieg,'ten sam bieg z drugiego źródła']].filter(x=>x[0])
  el(l,'li',pom.length?'Pominięte: '+pom.map(x=>x[0]+' × '+x[1]).join(', ')+'.':'Nic nie zostało pominięte.')
  el(l,'li','Ostatnie 28 dni: '+(w.bezDystansu?w.bezDystansu+' biegów bez dystansu, ':'')+(w.bezPomiaruRuchu?w.bezPomiaruRuchu+' bez pomiaru czasu ruchu, ':'')+'źródła: GPS '+w.zrodla.gps+', sprzęt '+w.zrodla.sprzet+', ręcznie '+w.zrodla.recznie+'.')
  if(d.tetnoSrednie.wartosc===null)el(l,'li','Tętno: brak pomiaru. Wskaźniki oparte na tętnie nie są liczone.')
}
const MIARY={dystans:['Dystans','km',x=>x.dystans.wartosc===null?null:x.dystans.wartosc/1000,v=>pl(v,1)+' km','slupek'],czas:['Czas','h',x=>x.czasCalkowity.wartosc===null?null:x.czasCalkowity.wartosc/3600,v=>zegar(v*3600),'slupek'],
  tempo:['Tempo','min/km',x=>x.tempoCalkowite.wartosc===null?null:x.tempoCalkowite.wartosc/60,v=>zegar(v*60)+'/km','linia'],tetno:['Tętno','ud./min',x=>x.tetnoSrednie.wartosc,v=>pl(v)+' ud./min','linia'],
  obciazenie:['Obciążenie','pkt',x=>x.obciazenie.wartosc,v=>pl(v)+' pkt','slupek'],podejscia:['Podejścia','m',x=>x.podejscia.wartosc,v=>pl(v)+' m','slupek']}
const SKALE={dzien:'Dni',tydzien:'Tygodnie',miesiac:'Miesiące',sezon:'Sezony',rok:'Lata',zakres:'Własny zakres'}
const SROD={bieg:'Bieg w terenie',zawody:'Zawody',bieżnia:'Bieżnia mechaniczna',stadion:'Stadion',spacer:'Spacer',world:'BiegaMy World',inne:'Inne aktywności'}
function okresSzczegoly(p,s,por){
  const k=el(p,'div','','sc-kafle')
  kafel(k,'Dystans',s.dystans,{opis:por?zmianaProc(por.dystans):null});kafel(k,'Czas całkowity',s.czasCalkowity);kafel(k,'Czas ruchu',s.czasRuchu);kafel(k,'Tempo całkowite',s.tempoCalkowite);kafel(k,'Tempo w ruchu',s.tempoWRuchu)
  kafel(k,'Tętno średnie',s.tetnoSrednie);kafel(k,'Kadencja',s.kadencja);kafel(k,'Podejścia',s.podejscia);kafel(k,'Najdłuższy bieg',s.najdluzszy);kafel(k,'Obciążenie',s.obciazenie)
  if(por?.tempo.zmiana)el(p,'p','Tempo wobec poprzedniego okresu: '+por.tempo.zmiana.kierunek+(por.tempo.zmiana.widoczna?' o '+zegar(Math.abs(por.tempo.wartosc))+'/km':' (różnica poniżej sekundy)')+', podstawa: '+(por.tempo.podstawa==='ruch'?'czas ruchu':'czas całkowity')+' w obu okresach.','sc-wyjasnienie')
  const dwa=el(p,'div','','sc-dwa'),a=el(dwa,'section'),b=el(dwa,'section')
  el(a,'h3','Gdzie i jak')
  tabela(a,['Rodzaj','Treningi','Dystans','Czas'],Object.entries(s.srodowiska).filter(([,x])=>x.ile).map(([n,x])=>[SROD[n],x.ile,x.metry?km(x.metry)+' km':'—',x.sekundy?zegar(x.sekundy):'—']))
  el(a,'p','Do kilometrów biegowych liczą się bieg w terenie, zawody, bieżnia i stadion. Spacer, inne aktywności i BiegaMy World stoją osobno.','sc-wyjasnienie')
  el(b,'h3','Intensywność')
  if(s.strefy.tetno.sekundy){const x=s.strefy.tetno.sekundy,r=x.reduce((n,y)=>n+y,0),pas=el(b,'div','','sc-strefy');pas.setAttribute('role','img');pas.setAttribute('aria-label','Czas w strefach tętna');x.forEach(v=>{el(pas,'span').style.flex=String(Math.max(v,0))});const l=el(b,'ul','','sc-legenda');x.forEach((v,i)=>el(l,'li','Strefa '+(i+1)+': '+zegar(v)+' ('+pl(r?v/r*100:0)+'%)'));el(b,'p','Czas w strefach tętna z '+s.strefy.tetno.biegow+' biegów z pomiarem'+(s.strefy.tetno.pokrycie<.98?' ('+pl(s.strefy.tetno.pokrycie*100)+'% biegów okresu)':'')+'.','sc-wyjasnienie')}
  else el(b,'p','Strefy tętna: brak ('+s.strefy.tetno.powod+').','sc-stan')
  if(s.strefy.rodzaj.sekundy){const r=s.strefy.rodzaj;tabela(b,['Według rodzaju treningu','Czas','Udział'],[['Lekko',zegar(r.sekundy.lekko),r.procent.lekko+'%'],['Średnio',zegar(r.sekundy.srednio),r.procent.srednio+'%'],['Mocno',zegar(r.sekundy.mocno),r.procent.mocno+'%']])}
  else el(b,'p','Podział według rodzaju treningu: brak ('+s.strefy.rodzaj.powod+').','sc-stan sc-pelny')
  if(s.plan){const R=s.plan.rozliczenie,pr=f=>f.wartosc===null?'—':pl(f.wartosc,1)+'%';el(p,'h3','Plan kontra wykonanie')
    tabela(p,['Jednostki, które minęły','Wykonane','W tym z niepełnym dystansem','Niewykonane','Przed nami','Realizacja jednostek'],[[R.jednostki.minelo,R.jednostki.wykonane,R.jednostki.wTymNiepelnyDystans,R.jednostki.niewykonane,R.jednostki.przedNami,pr(R.jednostki.realizacja)]])
    tabela(p,['Kilometry w planie','Kilometry wykonane','Realizacja dystansu','Jednostki bez celu w metrach'],[[R.dystans.plan===null?'—':km(R.dystans.plan)+' km',R.dystans.wykonano===null?'—':km(R.dystans.wykonano)+' km',pr(R.dystans.realizacja),R.dystans.bezCeluWMetrach]])
    el(p,'p','To dwie różne liczby: 5 km z planowanych 8 km to jedna wykonana jednostka i 62,5% dystansu.','sc-wyjasnienie')}
  else el(p,'p','Plan kontra wykonanie: w tym okresie nie ma planu.','sc-stan')
}
function statystyki(p,c){
  const g=el(p,'div','','ss-grupa');g.setAttribute('role','group');g.setAttribute('aria-label','Skala czasu')
  for(const [k,n] of Object.entries(SKALE)){const b=el(g,'button',n);b.type='button';b.setAttribute('aria-pressed',String(stan.skala===k));b.onclick=()=>{stan.skala=k;rysuj()}}
  if(stan.skala==='zakres'){
    const f=el(p,'form','','sc-zakresdat'),od=el(el(f,'label','Od'),'input'),ko=el(el(f,'label','Do'),'input'),b=el(f,'button','Policz'),wynik=el(p,'div')
    od.type=ko.type='date';od.value=q.get('od')??'2026-09-01';ko.value=q.get('do')??c.dzis;od.max=ko.max=c.dzis;od.required=ko.required=true;b.type='submit'
    const licz=async()=>{wynik.replaceChildren();if(od.value>ko.value){el(wynik,'p','Data „od” musi być wcześniejsza niż „do”.','sc-stan').setAttribute('role','alert');return}
      const r=await fetch('/sport-science/api/okres?z='+stan.z+'&od='+od.value+'&do='+ko.value);if(!r.ok){el(wynik,'p','Nie udało się policzyć tego zakresu.','sc-stan').setAttribute('role','alert');return}
      const d=await r.json();el(wynik,'h2',zakres(d.podsumowanie.okres)+' · '+d.podsumowanie.dni+' dni');wynik.dataset.gotowe='1';okresSzczegoly(wynik,d.podsumowanie,d.porownanie)}
    f.onsubmit=e=>{e.preventDefault();licz()};licz();return
  }
  const l=c.statystyki[stan.skala],wyb=el(el(p,'div','','sc-pasek'),'label','Pokaż '),sel=el(wyb,'select')
  for(const [k,[n]] of Object.entries(MIARY)){const o=el(sel,'option',n);o.value=k;o.selected=k===stan.miara}
  sel.onchange=()=>{stan.miara=sel.value;rysuj()}
  const [nazwa,jedn,f,fmt,rodzaj]=MIARY[stan.miara],w=l.map(f)
  if(w.some(v=>v!==null))wykres(p,{tytul:nazwa+': '+SKALE[stan.skala].toLowerCase(),opis:jedn,x:l.map(x=>x.etykieta),etykieta:e=>stan.skala==='tydzien'?'tydzień od '+dzien(e):stan.skala==='dzien'?dzien(e):e,krotko:e=>/^\d{4}-\d{2}-\d{2}$/.test(e)?dzien(e):e.replace('sezon ','').replace(/^20(\d\d)-/,'$1-'),
    serie:[{nazwa,kolor:KOLORY.forma,rodzaj,wartosci:rodzaj==='slupek'?w.map(v=>v??0):w}],wartosc:fmt,osY:v=>stan.miara==='tempo'?zegar(v*60):pl(v,stan.miara==='czas'?1:0),odwrotnie:stan.miara==='tempo',niepelny:l.map((x,i)=>x.trwa?i:-1).filter(i=>i>=0)})
  else el(p,'p',nazwa+': brak pomiaru w tych okresach ('+(l.at(-1)?.[{tetno:'tetnoSrednie',podejscia:'podejscia'}[stan.miara]]?.powodBraku??'brak danych')+').','sc-stan')
  tabela(p,['Okres','Biegi','Dystans','Czas','Tempo','Tętno','Podejścia','Obciążenie','Dane'],[...l].reverse().map(x=>[(stan.skala==='tydzien'||stan.skala==='dzien'?zakres(x.okres):x.etykieta)+(x.trwa?' · trwa':''),x.biegow,x.dystans.wartosc===null?'—':km(x.dystans.wartosc)+' km',x.czasCalkowity.wartosc===null?'—':zegar(x.czasCalkowity.wartosc),x.tempoCalkowite.wartosc===null?'—':zegar(x.tempoCalkowite.wartosc)+'/km',x.tetnoSrednie.wartosc??'—',x.podejscia.wartosc===null?'—':pl(x.podejscia.wartosc)+' m',x.obciazenie.wartosc??'—',x.niepelny?'od pierwszego wpisu':x.tetnoSrednie.kompletnosc.stan==='częściowe'?'tętno z '+pl(x.tetnoSrednie.kompletnosc.pokrycie*100)+'% czasu':x.biegow?'pełne':'—']))
  const ost=l.at(-1);if(ost){el(p,'h2','Bieżący okres: '+(stan.skala==='tydzien'||stan.skala==='dzien'?zakres(ost.okres):ost.etykieta));okresSzczegoly(p,ost,null)}
}
function obciazenie(p,c){
  const o=c.obciazenie,k=el(p,'div','','sc-kafle')
  kafel(k,'Długoterminowe (42 dni)',o.dlugoterminowe,{opis:'forma'});kafel(k,'Krótkoterminowe (7 dni)',o.krotkoterminowe,{opis:'zmęczenie'});kafel(k,'Świeżość',o.bilans,{opis:o.bilans.podstawa})
  kafel(k,'7 dni wobec 4 tygodni',o.wobecCzterechTygodni,{opis:o.wobecCzterechTygodni.zmiana?o.wobecCzterechTygodni.zmiana.teraz+' pkt wobec średnio '+o.wobecCzterechTygodni.zmiana.wczesniej+' pkt':null});kafel(k,'Kilometry: tydzień do tygodnia',o.objetosc,{opis:o.objetosc.zmiana?km(o.objetosc.zmiana.teraz)+' km wobec '+km(o.objetosc.zmiana.wczesniej)+' km':null})
  kafel(k,'Monotonia',o.monotonia,{klasa:'sc-pelny',opis:'powyżej 2: bardzo podobne dni'});kafel(k,'Obciążenie × monotonia',o.strain,{klasa:'sc-pelny'})
  wyjasnij(p,'Obciążenie to minuty treningu pomnożone przez wagę rodzaju (spokojny bieg 1,5, tempo 3,5, interwały 4,5). Forma to średnia z sześciu tygodni, zmęczenie z jednego. Gdy zmęczenie jest wyżej niż forma, świeżość jest ujemna: zwykle po cięższym tygodniu.','Punkty = minuty ruchu × waga rodzaju. Forma i zmęczenie to średnie wykładnicze o stałych 42 i 7 dni, świeżość to ich różnica. Monotonia = średnia ÷ odchylenie standardowe dziennych punktów z 7 dni (najwyżej 4). Wzory i ograniczenia: METODY.md. Żadna z tych liczb nie jest oceną zdrowia.')
  if(o.seria.length){
    wykres(p,{tytul:'Forma i zmęczenie',opis:'punkty na dzień',x:o.seria.map(x=>x.dzien),etykieta:dzien,serie:[{nazwa:'Forma (42 dni)',kolor:KOLORY.forma,rodzaj:'linia',wartosci:o.seria.map(x=>x.ctl)},{nazwa:'Zmęczenie (7 dni)',kolor:KOLORY.druga,rodzaj:'linia',wartosci:o.seria.map(x=>x.atl)}],wartosc:v=>pl(v,1)+' pkt'})
    wykres(p,{tytul:'Świeżość',opis:'forma minus zmęczenie',x:o.seria.map(x=>x.dzien),etykieta:dzien,serie:[{nazwa:'Świeżość',kolor:KOLORY.forma,rodzaj:'linia',wartosci:o.seria.map(x=>x.tsb)}],wartosc:v=>pl(v,1)+' pkt',odniesienie:{wartosc:0,opis:'Linia zera: zmęczenie równe formie.'}})
  }else el(p,'p','Forma nie jest liczona: '+o.dlugoterminowe.powodBraku+'.','sc-stan')
  const t=o.tygodnie.slice(-16)
  wykres(p,{tytul:'Obciążenie tygodniowe',opis:'punkty',x:t.map(x=>x.od),etykieta:d=>'tydzień od '+dzien(d),krotko:dzien,serie:[{nazwa:'Punkty',kolor:KOLORY.forma,rodzaj:'slupek',wartosci:t.map(x=>x.punkty)}],wartosc:v=>pl(v)+' pkt',niepelny:t.map((x,i)=>x.trwa?i:-1).filter(i=>i>=0)})
  const dwa=el(p,'div','','sc-dwa'),a=el(dwa,'section'),b=el(dwa,'section')
  el(a,'h3','Regularność i zmiany objętości')
  const l=el(a,'ul','','sc-lista'),r=o.regularnosc
  el(l,'li',r.stan==='policzone'?'Dni treningowe w tygodniu: '+pl(r.teraz,1)+' w ostatnich '+r.tygodni+' tygodniach, wcześniej '+pl(r.wczesniej,1)+'.':'Regularność: za mało pełnych tygodni (jest '+r.jest+', trzeba '+r.trzeba+').')
  for(const x of o.bloki.slice(-3))el(l,'li',(x.rodzaj==='budowanie'?'Budowanie':'Schodzenie')+' objętości: '+x.tygodni+' tygodnie, '+zakres(x)+' ('+x.metry.map(m=>km(m)).join(' → ')+' km).')
  for(const x of o.przerwy)el(l,'li','Przerwa: '+x.tygodni+' tygodni bez treningu, '+zakres(x)+'. Przed nią średnio '+(x.przed===null?'—':km(x.przed))+' km w tygodniu, po niej '+x.po.map(m=>km(m)).join(', ')+' km.')
  if(!o.bloki.length&&!o.przerwy.length)el(l,'li','Bez dłuższych bloków rosnącej albo malejącej objętości i bez przerw.')
  el(b,'h3','Regeneracja i samopoczucie')
  if(o.regeneracja.sen){const kk=el(b,'div','','sc-kafle');kafel(kk,'Sen, 7 dni',{...o.regeneracja.sen.tydzien,wartosc:o.regeneracja.sen.tydzien.wartosc===null?null:o.regeneracja.sen.tydzien.wartosc*60,jednostka:'s'},{opis:o.regeneracja.sen.wczesniej.wartosc===null?null:'wcześniej '+zegar(o.regeneracja.sen.wczesniej.wartosc*60)});kafel(kk,'HRV, 7 dni',o.regeneracja.hrv.tydzien,{opis:o.regeneracja.hrv.wczesniej.wartosc===null?null:'wcześniej '+o.regeneracja.hrv.wczesniej.wartosc+' ms'});kafel(kk,'Tętno spoczynkowe',o.regeneracja.tetno.tydzien,{opis:o.regeneracja.tetno.wczesniej.wartosc===null?null:'wcześniej '+o.regeneracja.tetno.wczesniej.wartosc});el(b,'p','Pomiary wpisane przez zawodnika. Widzi je tylko on; trener i Wiesław dopiero po osobnej zgodzie.','sc-wyjasnienie')}
  else el(b,'p','Sen, HRV i tętno spoczynkowe: '+o.regeneracja.powod+'.','sc-stan')
  el(b,'p',o.odczucia.ocen!==undefined?'Samopoczucie po treningach (14 dni): '+o.odczucia.ocen+' ocen, w tym '+o.odczucia.ciezkich+' „ciężko”.':'Samopoczucie: '+o.odczucia.powod+'.','sc-stan')
}
function forma(p,c){
  const f=c.forma,t=f.trend,k=el(p,'div','','sc-kafle')
  kafel(k,'Trend wydolności',t.efektywnosc,{opis:'na 90 dni, ze spokojnych biegów z tętnem'});kafel(k,'Tempo spokojnych',t.tempoSpokojnych.trend,{opis:'zmiana na miesiąc; ujemna to szybciej'});kafel(k,'Tempo progowe',f.prog.tempo,{opis:f.prog.tempo.zakres?zegar(f.prog.tempo.zakres.od)+'–'+zegar(f.prog.tempo.zakres.do)+'/km':null})
  kafel(k,'Wydolność: 6 tygodni do 6 tygodni',f.tempoDoTetna.zmiana,{klasa:'sc-pelny',opis:f.tempoDoTetna.zmiana.zmiana?'tempo '+zegar(f.tempoDoTetna.teraz.tempo)+' przy '+f.tempoDoTetna.teraz.tetno+' ud./min, wcześniej '+zegar(f.tempoDoTetna.wczesniej.tempo)+' przy '+f.tempoDoTetna.wczesniej.tetno:null})
  wyjasnij(p,'Wydolność rośnie, gdy to samo tętno wystarcza na szybszy bieg. Liczymy to tylko ze spokojnych biegów z pomiarem tętna. Bez tętna zostaje samo tempo spokojnych biegów miesiąc po miesiącu.','Efektywność tlenowa = prędkość (m/s) ÷ tętno × 1000, tylko biegi spokojne, regeneracyjne i długie, tętno 80–200, tempo 2:30–12:00/km. Trend: regresja liniowa, % na 90 dni, od 5 punktów. Tempo progowe: tempo utrzymywane przez godzinę, wzór Riegela z najlepszego świeżego wyniku.')
  if(t.punkty.length>=2)wykres(p,{tytul:'Prędkość na uderzenie serca w spokojnych biegach',opis:'wyżej to lepiej',x:t.punkty.map(x=>x.dzien),etykieta:dzien,serie:[{nazwa:'Efektywność',kolor:KOLORY.forma,rodzaj:'linia',wartosci:t.punkty.map(x=>x.ef)}],wartosc:v=>pl(v,2),dodatkowo:i=>zegar(t.punkty[i].tempo)+'/km przy '+t.punkty[i].tetno+' ud./min'})
  else el(p,'p','Wykres wydolności: '+t.efektywnosc.powodBraku+'.','sc-stan')
  const m=t.tempoSpokojnych.miesiace.filter(x=>x.tempo!==null)
  if(m.length>=2)wykres(p,{tytul:'Tempo spokojnych biegów miesiąc po miesiącu',opis:'min/km, wyżej to szybciej',x:m.map(x=>x.od.slice(0,7)),serie:[{nazwa:'Tempo',kolor:KOLORY.forma,rodzaj:'linia',wartosci:m.map(x=>x.tempo/60)}],wartosc:v=>zegar(v*60)+'/km',osY:v=>zegar(v*60),odwrotnie:true,niepelny:m.map((x,i)=>x.trwa?i:-1).filter(i=>i>=0),dodatkowo:i=>m[i].biegow+' biegów, podstawa: '+(m[i].podstawa==='ruch'?'czas ruchu':'czas całkowity')})
  el(p,'h2','Na jaki wynik można dziś liczyć')
  const pr=f.prognozy,sek=pr.flatMap(x=>x.prognoza.zakres?[x.prognoza.zakres.od/x.metry,x.prognoza.zakres.do/x.metry]:[]),mn=Math.min(...sek),mx=Math.max(...sek)
  for(const x of pr){
    const w=el(p,'div','','sc-prognoza');el(w,'b',x.dystans)
    if(x.prognoza.wartosc===null){el(w,'span','brak prognozy','sc-czas').style.opacity='.6';el(w,'p',x.prognoza.powodBraku+'.')}
    else{const z=x.prognoza.zakres,c2=el(w,'span',zegar(z.od)+' – '+zegar(z.do),'sc-czas');el(c2,'small','tempo '+zegar(z.od/x.metry*1000)+'–'+zegar(z.do/x.metry*1000)+'/km');const pas=el(w,'div','','sc-zakres'),s=el(pas,'span');s.style.left=(mx>mn?(z.od/x.metry-mn)/(mx-mn)*100:0)+'%';s.style.width=Math.max(1.5,mx>mn?(z.do-z.od)/x.metry/(mx-mn)*100:100)+'%'
      el(w,'p','Źródło: '+x.prognoza.zrodlo.replace(/(\d+) s \(/,(_,n)=>zegar(Number(n))+' (')+'. '+x.ograniczenia.map(o=>o[0].toUpperCase()+o.slice(1)).join('. ')+'.')}
    if(x.wynik)el(w,'p','Najlepszy świeży wynik na tym dystansie: '+zegar(x.wynik.czas)+' ('+dzien(x.wynik.dzien)+', '+x.wynik.skad+').')
  }
  el(p,'p','Prognoza to przedział z jednego świeżego wyniku (najwyżej 183 dni), a nie obietnica. Paski pokazują tempo: im dalej w prawo, tym wolniej; im szerszy pasek, tym większa niepewność.','sc-wyjasnienie')
  if(f.prog.strefy){el(p,'h3','Strefy tempa od tempa progowego');tabela(p,['Strefa','Od','Do'],f.prog.strefy.map(s=>['Strefa '+s.strefa,s.wolniej?zegar(s.wolniej)+'/km':'wolniej',s.szybciej?zegar(s.szybciej)+'/km':'szybciej']))}
  el(p,'h3','Biegi ciągłe: dryf tętna i ekonomia')
  if(f.ciagle.length){tabela(p,['Dzień','Rodzaj','Dystans','Dryf tętna','Metry na uderzenie','Długość kroku'],[...f.ciagle].reverse().map(x=>[dzien(x.dzien),x.rodzaj,km(x.metry)+' km',x.dryf.wartosc===null?'brak':pl(x.dryf.wartosc,1)+'%',x.ekonomia.wartosc===null?'brak':pl(x.ekonomia.wartosc,2)+' m',x.krok.wartosc===null?'brak':pl(x.krok.wartosc,2)+' m']));el(p,'p','Dryf: o ile procent spadł stosunek prędkości do tętna między pierwszą a drugą połową biegu. Kilka procent w długim biegu to zwykły obraz zmęczenia i ciepła.','sc-wyjasnienie')}
  else el(p,'p','Dryf tętna i ekonomia: żaden bieg z ostatnich 90 dni nie ma okrążeń z tętnem.','sc-stan')
}
function interwaly(p,c){
  const l=c.interwaly
  if(!l.length){el(p,'p','W dzienniku nie ma treningu z odcinkami. Analiza powstaje z okrążeń zegarka albo z odcinków wykrytych w pliku treningu.','sc-stan');return}
  const a=l.find(x=>x.dzien===stan.sesja)??l.at(-1),wyb=el(el(p,'div','','sc-pasek'),'label','Trening '),sel=el(wyb,'select')
  for(const x of [...l].reverse()){const o=el(sel,'option',dzien(x.dzien)+' · '+x.powtorzenia.length+' × '+(x.powtorzenia[0]?.metry??'?')+' m'+(x.plan?.stan==='niedokończony'?' · niedokończony':''));o.value=x.dzien;o.selected=x===a}
  sel.onchange=()=>{stan.sesja=sel.value;rysuj()}
  if(a.plan&&a.plan.stan!=='zgodny')el(p,'p',a.plan.stan==='niedokończony'?'Trening niedokończony: '+a.plan.jest+' z '+a.plan.plan+' powtórzeń ('+a.plan.ukonczono+'%). Zrobione powtórzenia są porównane z planem, brakujących '+a.plan.brakuje+' nie udajemy.':'Powtórzeń było więcej niż w planie: '+a.plan.jest+' zamiast '+a.plan.plan+'.','sc-stan').setAttribute('role','status')
  const k=el(p,'div','','sc-kafle')
  kafel(k,'Tempo powtórzeń',a.tempo,{opis:'łączny czas ÷ łączny dystans'});kafel(k,'W założonym tempie',a.wCelu,{opis:a.wCelu.zmiana?'z '+a.wCelu.zmiana.wszystkich+'; szybciej '+a.wCelu.zmiana.szybciej+', wolniej '+a.wCelu.zmiana.wolniej:null});kafel(k,'Ostatnie wobec pierwszego',a.pierwszeOstatnie,{opis:a.pierwszeOstatnie.zmiana?zegar(a.pierwszeOstatnie.zmiana.wczesniej)+' → '+zegar(a.pierwszeOstatnie.zmiana.teraz)+'/km':null})
  kafel(k,'Rozrzut tempa',a.stabilnosc,{opis:'mniej to równiej'});kafel(k,'Średnia przerwa',a.odpoczynek.czas);kafel(k,'Spadek tętna w przerwie',a.odpoczynek.spadek);kafel(k,'Spadek po minucie',a.odpoczynek.spadekMinuta,{klasa:'sc-pelny'});kafel(k,'Tętno: ostatnie − pierwsze',a.tetno,{klasa:'sc-pelny'})
  const r=a.powtorzenia.filter(x=>x.tempo),cel=a.wCelu.zakres
  if(r.length>=2)wykres(p,{tytul:'Tempo każdego powtórzenia',opis:'min/km, wyżej to szybciej',x:r.map(x=>String(x.nr)),etykieta:n=>'powtórzenie '+n,krotko:n=>n,serie:[{nazwa:'Tempo',kolor:KOLORY.forma,rodzaj:'linia',wartosci:r.map(x=>x.tempo/60)}],wartosc:v=>zegar(v*60)+'/km',osY:v=>zegar(v*60),odwrotnie:true,...(cel?{odniesienie:{wartosc:(cel.od+cel.do)/120,opis:'Linia: środek założonego tempa '+zegar(cel.od)+'–'+zegar(cel.do)+'/km.'}}:{}),dodatkowo:i=>r[i].tetno?'tętno '+r[i].tetno+' ud./min':null})
  tabela(p,['Nr','Dystans','Czas','Tempo','Wobec celu','Wobec poprzedniego','Tętno','Przerwa','Spadek tętna'],a.powtorzenia.map(x=>[x.nr,x.metry?x.metry+' m':'—',zegar(x.czas),x.tempo?zegar(x.tempo)+'/km':'—',x.wobecCelu===null?'—':x.wobecCelu===0?'w celu':(x.wobecCelu<0?'szybciej o ':'wolniej o ')+pl(Math.abs(x.wobecCelu),1)+' s',x.wobecPoprzedniego===null?'—':Math.abs(x.wobecPoprzedniego)<.05?'0,0 s':(x.wobecPoprzedniego>0?'+':'−')+pl(Math.abs(x.wobecPoprzedniego),1)+' s',x.tetno??'—',x.przerwa?zegar(x.przerwa.czas):'—',x.przerwa?.spadek??'—']))
  const dwa=el(p,'div','','sc-dwa'),lewa=el(dwa,'section'),prawa=el(dwa,'section')
  el(lewa,'h3','Podobne treningi z historii')
  if(a.podobne.length)tabela(lewa,['Dzień','Powtórzenia','Tempo','Rozrzut','Dziś wobec tamtego'],a.podobne.map(x=>[dzien(x.dzien),x.powtorzen,zegar(x.tempo)+'/km',pl(x.rozrzut,1)+'%',x.roznicaTempa===null?'—':(x.roznicaTempa<0?'szybciej o ':'wolniej o ')+pl(Math.abs(x.roznicaTempa),1)+' s/km']))
  else el(lewa,'p','Brak wcześniejszego treningu o podobnej długości powtórzeń.','sc-stan')
  el(prawa,'h3','Co widać w liczbach')
  const li=el(prawa,'ul','','sc-lista');for(const x of a.pytania){const i=el(li,'li');el(i,'b',x.pytanie);i.append(x.obserwacja)}
  if(!a.pytania.length)el(li,'li','Za mało powtórzeń z tempem, żeby opisać serię.')
}
function wieslaw(p,c){
  const w=c.wieslaw
  el(p,'p','Te same liczby, które widać w centrum, jako uporządkowane dane dla Wiesława. Każda ma źródło, jednostkę, zakres dat i poziom kompletności, a brak ma powód. Zdania układa Wiesław; tu ich nie ma.','sc-wyjasnienie')
  for(const [k,x] of Object.entries(w.pytania)){
    const d=el(p,'details','','sc-pytanie'),s=el(d,'summary');d.open=k===(q.get('pytanie')??'formaRosnie');d.dataset.pytanie=k
    el(s,'span',x.pytanie);const z=el(s,'span',x.stan,'sc-znak');z.dataset.stan=x.stan
    tabela(d,['Liczba','Wartość','Jednostka','Zakres','Kompletność','Źródło albo powód braku'],x.fakty.map(f=>[f.nazwa,f.wartosc===null?'brak':typeof f.wartosc==='number'?pl(f.wartosc,Number.isInteger(f.wartosc)?0:1)+(f.zakres?.od!==undefined?' ('+f.zakres.od+'–'+f.zakres.do+')':''):f.wartosc,f.jednostka,f.okres?zakres(f.okres):'—',f.kompletnosc.stan+(f.kompletnosc.pokrycie!==null&&f.kompletnosc.stan==='częściowe'?' '+pl(f.kompletnosc.pokrycie*100)+'%':''),f.wartosc===null?f.powodBraku:f.zrodlo]),{opisowe:[0,5]})
    if(x.czynniki?.length){const l=el(d,'ul','','sc-lista');for(const cz of x.czynniki)el(l,'li',cz.kod+': '+Object.entries(cz).filter(([n])=>n!=='kod').map(([n,v])=>n+' '+v).join(', '));el(d,'p',x.zastrzezenie[0].toUpperCase()+x.zastrzezenie.slice(1)+'. Nie znamy: '+x.nieZnamy.join('; ')+'.','sc-wyjasnienie')}
    const surowe=el(d,'details');el(surowe,'summary','Dane w formacie kontraktu');el(surowe,'pre',JSON.stringify(k==='prezentacjaSezonu'?x.prezentacja:x,null,1).slice(0,6000))
  }
}
function historia(p,c){
  el(p,'p','Prezentacje i karty My Running Story zasilone liczbami centrum analiz.','sc-wyjasnienie')
  const g=el(p,'div','','ss-grupa'),N={sezon:'Sezon',forma:'Rozwój formy',dni30:'Ostatnie 30 dni'};g.setAttribute('role','group');g.setAttribute('aria-label','Prezentacja')
  for(const [k,n] of Object.entries(N)){const b=el(g,'button',n);b.type='button';b.setAttribute('aria-pressed',String(stan.prez===k));b.onclick=()=>{stan.prez=k;rysuj()}}
  pokaz(el(p,'div'),c.story.prezentacje[stan.prez],{wykres,kolor:KOLORY.forma})
  el(p,'h2','Karty do udostępnienia')
  const kk=el(p,'div','','sc-karty'),jasny=document.getElementById('ds-jasny').checked
  for(const [rodzaj,dane] of Object.entries(c.story.karty)){const m=modelKarty({rodzaj,dane,format:'4:5',motyw:jasny?'jasny':'ciemny'});if(m.stan==='brak danych')continue;const f=el(kk,'figure'),cv=el(f,'canvas');cv.width=m.w;cv.height=m.h;rysujKarte(cv.getContext('2d'),m);cv.setAttribute('role','img');cv.setAttribute('aria-label','Karta: '+rodzaj);el(f,'figcaption',{tydzien:'Tydzień',miesiac:'Ostatnie 30 dni',interwaly:'Ostatnie interwały'}[rodzaj])}
  const a=el(p,'a','Otwórz studio kart i prezentacji','sc-link');a.href='/sports-story/demo/index.html'
}
const KARTY={przeglad:['Przegląd',przeglad],statystyki:['Statystyki',statystyki],obciazenie:['Obciążenie',obciazenie],forma:['Forma',forma],interwaly:['Interwały',interwaly],wieslaw:['Wiesław',wieslaw],historia:['Historia',historia]}
let lista=null
const pamiec=new Map
async function dane(){if(!pamiec.has(stan.z)){const r=await fetch('/sport-science/api/centrum?z='+stan.z);if(!r.ok)throw Error('brak danych');pamiec.set(stan.z,await r.json())}return pamiec.get(stan.z)}
async function rysuj(){
  host.dataset.widok=stan.widok;host.dataset.gotowe='';host.replaceChildren()
  let c
  try{lista??=await (await fetch('/sport-science/api/zawodnicy')).json();c=await dane()}catch{el(host,'p','Nie udało się wczytać danych. Uruchom demonstrator poleceniem: node one/sport-science/demo/serwer.mjs','sc-stan').setAttribute('role','alert');return}
  const pas=el(host,'div','','sc-pasek'),sel=el(el(pas,'label','Zawodnik '),'select')
  for(const z of lista.zawodnicy){const o=el(sel,'option',z.nazwa);o.value=z.klucz;o.selected=z.klucz===stan.z}
  sel.onchange=()=>{stan.z=sel.value;stan.sesja=null;rysuj()}
  const g=el(pas,'div','','ss-grupa');g.setAttribute('role','group');g.setAttribute('aria-label','Poziom szczegółów')
  for(const [k,n] of [['prosty','Prosto'],['pelny','Szczegółowo']]){const b=el(g,'button',n);b.type='button';b.setAttribute('aria-pressed',String(stan.widok===k));b.onclick=()=>{stan.widok=k;rysuj()}}
  el(host,'p',lista.zawodnicy.find(z=>z.klucz===stan.z).opis+' Stan na '+dzien(c.dzis)+'.','sc-kto')
  const zak=el(host,'div','','ss-zakladki');zak.setAttribute('role','tablist')
  for(const [k,[n]] of Object.entries(KARTY)){const b=el(zak,'button',n);b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',String(stan.karta===k));b.onclick=()=>{stan.karta=k;rysuj()}}
  const pole=el(host,'section');pole.setAttribute('role','tabpanel');pole.setAttribute('aria-label',KARTY[stan.karta][0])
  KARTY[stan.karta][1](pole,c)
  host.dataset.gotowe='1'
}
document.getElementById('ds-jasny').addEventListener('change',()=>{if(stan.karta==='historia')rysuj()})
globalThis.demoNauka={stan,rysuj}
rysuj()
