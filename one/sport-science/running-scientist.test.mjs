// SPORTS BRAIN IX: dziesięć pytań Filipa, części treningu, strata czasu, podbiegi, porównanie z poprzednim biegiem i pamięć zakresów.
import test from 'node:test'
import assert from 'node:assert/strict'
import {PRZYKLADY,zbudujPrzyklad,zbuduj,dziennikProbny} from './przyklady-biegu.mjs'
import {doFit} from '../swiat-przebieg.mjs'
import {czytajPrzebieg,przebieg,najlepsze as najlepszeOne,czasW} from '../przebieg.mjs'
import {calaAnaliza} from './calosc-biegu.mjs'
import {odpowiedzBiegu} from './odpowiedzi-biegu.mjs'
import {sprawdzOdpowiedz} from './walidator-biegu.mjs'
import {bezZdrowia} from './kontekst-biegu.mjs'
import {miary,licznikZakresow,odciskDanych} from './zakresy-biegu.mjs'
import {PYTANIA_FILIPA} from './egzamin/pytania-filipa.mjs'
const bieg=(kroki,{o={},w={},plan=null,wczesniej=[],znane=null,dziennik=true}={})=>{
  const p=przebieg(czytajPrzebieg(doFit(zbuduj(kroki,o)),'x.fit'),0),wpis={dostawca:'fit',id:'t',wersja:1,utc:p.utc,dzien:'2026-10-03',grupa:'bieg',metry:Math.round(p.metry),czas:Math.round(p.czas),ruch:Math.round(p.czas-p.przerwy.reduce((n,x)=>n+x.do-x.od,0)),rodzaj:null,...w}
  const a=calaAnaliza({wpis,przebieg:p,dziennik:dziennik?[...dziennikProbny(),...wczesniej,wpis]:null,wersjePlanu:plan?[{wersja:1,kiedy:0,decyzja:'zapis',data:'2026-10-03',metry:null,...plan}]:[],znane});return {p,wpis,a,r:a.raport,q:(pytanie,zdrowie=true)=>odpowiedzBiegu({...a,pytanie,zgody:{zdrowie}})}
}
const tekst=o=>o.czesci.map(c=>c.tekst).join(' '),f=(r,id)=>r.fakty.find(x=>x.id===id)?.wartosc??null,blisko=(a,b,t=1.5,m='')=>assert.ok(Math.abs(a-b)<=t,m+' '+a+' wobec '+b)
const seria=(t,{n=6,co=0,przerwa=120,dluzsza=0}={})=>[{m:2000,tempo:350,praca:false},...Array.from({length:n},(_,i)=>[{m:1000,tempo:t+co*i,praca:true},...(i<n-1?[{s:przerwa+(i===2?dluzsza:0),tempo:430,praca:false}]:[])]).flat(),{m:1500,tempo:360,praca:false}]
const gorka=(od,dl,w,zbieg=true)=>d=>120+(d<od?0:d<od+dl?(d-od)/dl*w:!zbieg?w:d<od+2*dl?(1-(d-od-dl)/dl)*w:0)

test('dziesięć pytań Filipa w 24 przykładach: jest odpowiedź, a każda liczba ma źródło',()=>{
  for(const x of PRZYKLADY){const a=calaAnaliza(zbudujPrzyklad(x));for(const q of PYTANIA_FILIPA){const o=odpowiedzBiegu({...a,pytanie:q,zgody:{zdrowie:true}});assert.ok(o?.czesci.length,x.id+' | '+q);const w=sprawdzOdpowiedz(o.tresc,o.fakty);assert.deepEqual(w.bledy,[],x.id+' | '+q+' | '+o.tresc);assert.doesNotMatch(o.tresc,/NaN|undefined|null|Infinity/)}}
})
test('strata czasu: słabszy kilometr i postój stoją osobno, a liczby zgadzają się z rachunkiem',()=>{
  const x=bieg([{m:3000,tempo:330},{m:1000,tempo:372},{postoj:95},{m:2000,tempo:330}]),t=tekst(x.q('Gdzie straciłem najwięcej czasu?'))
  assert.match(t,/postój w \d+\. minucie: 1:35/);assert.match(t,/4\. kilometr, 0:4[12]/);blisko(f(x.r,'strata-2'),42);assert.match(t,/Postój to nie wolniejszy bieg/)
  const rowno=bieg([{m:8000,tempo:330}]);assert.match(tekst(rowno.q('gdzie uciekło najwięcej czasu')),/Nie widzę jednego takiego miejsca/)
})
test('zwolnienie do końca biegu to też strata, chociaż mediana by je ukryła',()=>{
  const x=bieg([{m:3000,tempo:285},{m:5000,tempo:330}]),t=tekst(x.q('Gdzie straciłem najwięcej czasu?'));assert.match(t,/Od 4\. kilometra tempo spadło/);blisko(f(x.r,'strata-zwolnienie'),225,3)
})
test('planowana przerwa, rozgrzewka i schłodzenie nie są stratą ani kryzysem',()=>{
  const s=bieg(seria(240));for(const q of ['Gdzie straciłem najwięcej czasu?','Jak wyglądała końcówka?','Czy zacząłem za szybko?','Najważniejsze'])assert.doesNotMatch(tekst(s.q(q)),/spadło|kryzys formy|zwolni/i,q)
  assert.match(tekst(s.q('Gdzie straciłem najwięcej czasu?')),/Przerwy są częścią tego treningu/)
  const b=bieg([{m:2000,tempo:360},{m:6000,tempo:270},{m:2000,tempo:370}]);assert.equal(b.r.czesci.skad,'przypuszczenie');assert.equal(b.r.tempo.zwolnienie,null);blisko(f(b.r,'glowna-tempo'),270);blisko(f(b.r,'glowna-metry'),6000,60)
  const t=tekst(b.q('Jak wyglądała końcówka?'));assert.match(t,/nie są stratą ani kryzysem/);assert.match(t,/szła równo do końca/);assert.match(tekst(b.q('Dlaczego dziewiąty kilometr był wolniejszy?')),/schłodzenie/)
})
test('plan z jedną częścią główną: silnik porównuje tę część, a nie cały bieg',()=>{
  const plan={typ:'Tempo',odcinki:[{rodzaj:'Rozgrzewka',metry:2000,powtorzenia:1,przerwa:0,tempo:null},{rodzaj:'Bieg',metry:6000,powtorzenia:1,przerwa:0,tempo:265,tempoDo:275},{rodzaj:'Schłodzenie',metry:2000,powtorzenia:1,przerwa:0,tempo:null}]}
  const x=bieg([{m:2000,tempo:360},{m:3000,tempo:262},{m:3000,tempo:280},{m:2000,tempo:370}],{plan});assert.equal(x.r.czesci.skad,'plan');const t=tekst(x.q('Czy trzymałem tempo z planu?'));assert.match(t,/Plan dla tej części: od 4:25 min\/km do 4:35 min\/km\. Tempo się zgadza/);blisko(f(x.r,'roznica-glowna'),18)
  assert.match(tekst(x.q('Czy zacząłem za szybko?')),/mógł być za szybki\. Z pliku nie wiem/)
})
test('bieg ze słabszym środkiem nie jest serią z dwóch powtórzeń',()=>{
  const x=bieg([{m:5000,tempo:330},{m:2000,tempo:395},{m:5000,tempo:330}]);assert.equal(x.r.powtorzenia,null);assert.match(tekst(x.q('Gdzie straciłem najwięcej czasu?')),/kilometry od 6\. do 7\., razem dłużej o 2:/)
  const y=bieg([{m:2000,tempo:360,praca:false},{m:3000,tempo:255,praca:true},{s:240,tempo:420,praca:false},{m:3000,tempo:255,praca:true},{m:2000,tempo:360,praca:false}]);assert.equal(y.r.powtorzenia?.lista.length,2,'2 × 3 km z rozgrzewką zostaje serią')
})
test('siódmy kilometr: najpierw sprawdza, czy był wolniejszy, a przyczyny nie wymyśla',()=>{
  const r=bieg([{m:10000,tempo:330}]);assert.match(tekst(r.q('Dlaczego siódmy kilometr był wolniejszy?')),/nie był wolniejszy/)
  const w=bieg([{m:6000,tempo:330},{m:1000,tempo:355},{m:3000,tempo:330}],{o:{wysokosc:false}}),o=w.q('Dlaczego siódmy kilometr był wolniejszy?'),t=tekst(o);assert.match(t,/Trwał dłużej o 0:2[456]/);assert.ok(o.czesci.some(c=>c.rodzaj==='brak'||c.rodzaj==='granica'),t)
  for(const c of o.czesci)if(c.rodzaj!=='brak'&&c.rodzaj!=='granica')assert.doesNotMatch(c.tekst,/zmęcz|pogod|upał|wiatr|ból|motywac/i)
  assert.match(tekst(bieg(seria(240)).q('Dlaczego siódmy kilometr był wolniejszy?')),/przerwy między powtórzeniami/)
})
test('ostatnie dwa interwały: liczba, różnica i werdykt; bez interwałów mówi o tym najpierw',()=>{
  const x=bieg(seria(238,{co:4}));let t=tekst(x.q('Czy ostatnie dwa interwały były słabsze?'));assert.match(t,/Były wolniejsze o 1[123] s\/km/)
  assert.match(tekst(bieg(seria(240)).q('Czy ostatnie dwa interwały były słabsze?')),/praktycznie to samo tempo/);assert.equal(bieg([{m:9000,tempo:330}]).q('Czy ostatnie dwa interwały były słabsze?').czesci[0].rodzaj,'brak')
})
test('przerwa dłuższa niż w planie jest nazwana po numerze, a suma się zgadza',()=>{
  const plan={typ:'Interwały',odcinki:[{rodzaj:'Rozgrzewka',metry:2000,powtorzenia:1,przerwa:0,tempo:null},{rodzaj:'Interwał',metry:1000,powtorzenia:6,tempo:235,tempoDo:245,przerwa:0,truchtSek:120},{rodzaj:'Schłodzenie',metry:1500,powtorzenia:1,przerwa:0,tempo:null}]},x=bieg(seria(240,{dluzsza:70}),{plan});blisko(f(x.r,'przerwa-nadmiar'),70,3);assert.match(tekst(x.q('Jakie miałem przerwy?')),/Dłuższe po powtórzeniu: 3/)
})
test('10 km tym tempem: przy serii osobno cały bieg i same powtórzenia',()=>{
  const x=bieg(seria(240)),o=x.q('Ile bym pobiegł 10 km tym tempem?');blisko(o.fakty.find(y=>y.id==='hip-praca').wartosc,2400,8);assert.match(tekst(o),/to rachunek, a nie prognoza/i)
  assert.match(tekst(bieg([{m:6000,tempo:330}]).q('Ile bym pobiegł 10 km tym tempem?')),/dłużej niż ten bieg/)
})
test('wysiłek na podbiegach tylko z tętna albo mocy; z samego tempa nie',()=>{
  const k=[{m:2000,tempo:330},{m:800,tempo:390},{m:800,tempo:300},{m:2400,tempo:332}],o={profil:gorka(2000,800,40)},a=bieg(k,{o}),b=bieg(k,{o:{...o,tetno:false}}),q='Czy na podbiegach trzymałem wysiłek?'
  assert.match(tekst(a.q(q)),/^Tempo na podbiegach.*Tak\./);assert.match(tekst(b.q(q)),/wysiłku nie ocenię/);assert.match(tekst(a.q(q,false)),/wysiłku nie ocenię/);assert.doesNotMatch(tekst(a.q(q,false)),/ud\.\/min/);assert.match(tekst(a.q('Jak biegłem zaraz po podbiegu?')),/trasa szła w dół/)
})
test('miesiąc temu: różnica poniżej 3 s/km to brak zmiany, a mało biegów to brak odpowiedzi',()=>{
  assert.match(tekst(bieg([{m:10000,tempo:350}]).q('Czy jestem szybszy niż miesiąc temu?')),/nie widać zmiany.*\(biegów: \d+\)/)
  assert.match(tekst(odpowiedzBiegu({...calaAnaliza({...zbudujPrzyklad(PRZYKLADY[2]),dziennik:[]}),pytanie:'Czy jestem szybszy niż miesiąc temu?',zgody:{}})),/Za mało spokojnych biegów|Nie mam/)
})
test('rekord: trening nie jest oficjalnym wynikiem, a niepełny dystans pokazuje tylko najszybsze odcinki',()=>{
  const d=bieg([{m:10000,tempo:300}]).q('Czy to jest mój rekord?');assert.match(tekst(d),/Oficjalny wynik zawodów i rekordy One liczy osobno/);assert.match(tekst(bieg([{m:8000,tempo:300}]).q('Czy to jest mój rekord?')),/nie ma pełnego dystansu.*Nie jest wynikiem zawodów/)
})
test('co lepiej niż poprzednio: szybszy spokojny bieg to „inaczej”, a z plikiem poprzedniego porównuje też kilometry',()=>{
  const pop=bieg([{m:10000,tempo:352}],{o:{ziarno:9},w:{id:'pop',utc:Date.UTC(2026,8,30,7),dzien:'2026-09-30',rodzaj:'Spokojny'},dziennik:false}),opcje={w:{rodzaj:'Spokojny'},wczesniej:[pop.wpis]},x=bieg([{m:10000,tempo:343}],opcje),t=tekst(x.q('Co zrobiłem lepiej niż poprzednio?'))
  assert.match(t,/Inaczej: tempo/);assert.match(t,/szybciej nie znaczy lepiej/);assert.match(t,/dopóki nie otworzysz jego pliku/);assert.doesNotMatch(t,/Lepiej: tempo/)
  const y=bieg([{m:10000,tempo:343}],{...opcje,znane:k=>k==='fit/pop'?pop.p:null}),u=tekst(y.q('Co zrobiłem lepiej niż poprzednio?'));assert.match(u,/zmienność tempa/);assert.doesNotMatch(u,/dopóki nie otworzysz/);assert.doesNotMatch(tekst(y.q('Co zrobiłem lepiej niż poprzednio?',false)),/tętno przy/)
})
test('moment dla mapy i Wiesława: bieg, wersja danych, sekundy, metry, źródło, jakość, różnice i co da się pokazać',()=>{
  const x=bieg([{m:3000,tempo:330},{m:1000,tempo:372},{m:3000,tempo:330}]),y=bieg([{m:3000,tempo:330},{m:1000,tempo:373},{m:3000,tempo:330}]),m=x.r.momenty.find(q=>q.typ==='strata')
  assert.equal(m.bieg,'fit/t');assert.deepEqual(m.wersja,{bieg:1,dane:odciskDanych(x.p)});assert.notEqual(odciskDanych(x.p),odciskDanych(y.p));blisko(m.odM,3000,5);blisko(m.doM,4000,5);assert.ok(m.doS>m.odS&&m.zrodlo&&m.jakosc==='dobra'&&m.dzialania.wykres&&m.dzialania.mapa);blisko(m.roznice.find(q=>q.co==='czas').wartosc,42)
  for(const q of x.r.momenty)assert.ok(q.wersja.dane===m.wersja.dane&&Array.isArray(q.roznice)&&q.doS>=q.odS,q.id);assert.equal(new Set(x.r.momenty.map(q=>q.id)).size,x.r.momenty.length);assert.doesNotMatch(JSON.stringify(x.r),/"(lat|lon)"/)
})
test('bez zgody na zdrowie nowe części raportu nie mają tętna',()=>{
  const x=bieg([{m:2000,tempo:330},{m:800,tempo:390},{m:3200,tempo:330}],{o:{profil:gorka(2000,800,40,false)}}),r=bezZdrowia({raport:x.r}).raport;assert.ok(x.r.wysilek.ztetna);assert.equal(r.wysilek.ztetna,undefined);assert.equal(r.wysilek.ocena,null);assert.ok(r.trasa.plaskie.every(q=>q.tetno===null));assert.ok(!r.fakty.some(q=>/tetn/.test(q.id)))
})
test('ten sam zakres liczy się raz, a zmiana próbek unieważnia pamięć',()=>{
  const {p}=bieg([{m:5000,tempo:330}]),a=miary(p,100,400),n=licznikZakresow.policzone;assert.equal(miary(p,100,400),a);assert.equal(licznikZakresow.policzone,n);p.probki=p.probki.map(x=>({...x,d:x.d*1.01}));assert.notEqual(miary(p,100,400),a);assert.notEqual(miary(p,100,400).metry,a.metry)
})
test('najszybszy ciągły odcinek zgadza się z próbą każdego początku, także przy lukach i staniu',()=>{
  // Wzorzec: wszystkie początki i końce w próbkach, bez żadnego przyspieszenia.
  const wzor=(p,m)=>{const l=p.probki,start=d=>{let i=0;while(i+1<l.length&&l[i+1].d<=d)i++;const a=l[i],b=l[i+1];return !b||b.d<=a.d?a.t:a.t+(b.t-a.t)*(d-a.d)/(b.d-a.d)};let naj=Infinity;for(const x of l)for(const od of [x.d,x.d-m]){if(od<0||od+m>p.metry+.5)continue;if(l.some((y,i)=>y.skok&&(l[i-1]?.d??0)<od+m&&y.d>od))continue;const t=czasW(p,Math.min(p.metry,od+m))-start(od);if(t>0&&t<naj)naj=t}return naj}
  let z=7;const los=()=>(z=z*16807%2147483647)/2147483647;let ile=0
  for(let i=0;i<300;i++){const l=[];let t=0,d=0;for(let k=0,n=5+los()*70|0;k<n;k++){l.push({t,d,...(k&&los()<.04?{skok:true}:{})});t+=1+los()*6;d+=los()<.2?0:los()*30}const p={probki:l,metry:l.at(-1).d,czas:l.at(-1).t,przerwy:[]};for(const m of [200,400]){if(m>p.metry)continue;const a=najlepszeOne(p,[m])[0]?.czas??Infinity,b=wzor(p,m);assert.ok(a===b||Math.abs(a-b)<1e-6,i+' '+m+' '+a+' '+b);ile++}}
  assert.ok(ile>150)
})
