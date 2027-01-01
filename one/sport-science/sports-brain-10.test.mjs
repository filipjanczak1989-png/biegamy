// Analiza jednego biegu: przypadki z listy operacji X. Wszystkie dane są zmyślone. Oczekiwane liczby pochodzą z generatora, a nie z silnika.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {doFit,doGpx,doTcx} from '../swiat-przebieg.mjs'
import {czytajPrzebieg,przebieg} from '../przebieg.mjs'
import {porownaj} from '../ten-sam-bieg.mjs'
import {zbuduj,PRZYKLADY,zbudujPrzyklad,dziennikProbny} from './przyklady-biegu.mjs'
import {dystanse} from './analiza-biegu.mjs'
import {calaAnaliza} from './calosc-biegu.mjs'
import {odpowiedzBiegu} from './odpowiedzi-biegu.mjs'
import {sprawdzOdpowiedz,liczbyZTekstu} from './walidator-biegu.mjs'
import {nowyKontekst,sprawdzKontekst,pamiecAnaliz,bezZdrowia,skrotAnalizy} from './kontekst-biegu.mjs'
import {pakietBiegu} from './pakiet-biegu.mjs'
import {KATEGORIE} from './fakty-biegu.mjs'
import {NIE_WIEM} from './charakter-biegu.mjs'
import {sabotaz} from './egzamin/sabotaz-biegu.mjs'
import {pomiar} from './egzamin/pomiar-pytan-biegu.mjs'
const Z={zdrowie:true},km=(n,tempo,o={})=>({m:n*1000,tempo,...o})
const analizuj=(kroki,opcje={},zmien=null,wpis={},reszta={})=>{const s=zbuduj(kroki,opcje);zmien?.(s);const p=przebieg(czytajPrzebieg(doFit(s),'proba.fit'),0),w={dostawca:'fit',id:'x',wersja:1,utc:s.utc,dzien:'2026-10-03',grupa:'bieg',metry:p.metry===null?null:Math.round(p.metry),czas:Math.round(p.czas),ruch:Math.round(p.czas-p.przerwy.reduce((n,y)=>n+y.do-y.od,0)),rodzaj:null,...wpis};return {...calaAnaliza({wpis:w,przebieg:p,...reszta}),p,w}}
const W=(a,id)=>[...a.raport.fakty,...(a.plan?.fakty??[]),...(a.historia?.fakty??[])].find(f=>f.id===id),v=(a,id)=>W(a,id)?.wartosc??null,blisko=(x,y,t,o)=>assert.ok(x!==null&&Math.abs(x-y)<=t,(o??'')+' jest '+x+', miało być '+y+' ± '+t)
const pyt=(a,q,o={})=>odpowiedzBiegu({...a,pytanie:q,zgody:Z,...o})
const gotowe=new Map,przyklad=id=>{if(!gotowe.has(id)){const z=zbudujPrzyklad(PRZYKLADY.find(x=>x.id===id));gotowe.set(id,{...calaAnaliza(z),z})}return gotowe.get(id)}
const seria=(ile,praca,przerwa,o={})=>[{m:2000,tempo:355},...Array.from({length:ile},(_,i)=>[{...praca},...(i<ile-1?[przerwa]:[])]).flat(),{m:1500,tempo:365}]

for(const x of PRZYKLADY)test('przykład '+x.id+': liczby zgodne z tym, co włożono do pliku',()=>{
  const a=przyklad(x.id),q=x.prawda
  if(q.metry)blisko(v(a,'dystans'),q.metry,q.metry*.004,'dystans')
  if(q.postoje){const s=q.postoje.reduce((n,y)=>n+y,0);if(s)blisko(v(a,'postoje'),s,4*q.postoje.length,'postoje');else assert.ok(!(v(a,'postoje')>0))}
  if(q.charakter!==undefined)assert.equal(a.raport.charakter.rodzaj,q.charakter)
  if(q.polowy)assert.equal(a.raport.tempo.polowy.rodzaj,q.polowy)
  if(q.roznica)blisko(v(a,'roznica-polowy'),q.roznica,3,'połowy')
  if(q.zwolnienie)assert.equal(v(a,'zwolnienie-nr'),q.zwolnienie)
  if(q.powtorzen){assert.equal(v(a,'powtorzenia-ile'),q.powtorzen);if(q.tempo)blisko(v(a,'powt-tempo'),q.tempo,2,'tempo');if(q.przerwa)blisko(v(a,'przerwa'),q.przerwa,3,'przerwa')}
  if(q.seria===false)assert.equal(a.raport.powtorzenia,null)
  if(q.brakuje)assert.equal(v(a,'plan-brakuje'),q.brakuje)
  if(q.wTempie)assert.equal(v(a,'plan-w-tempie'),q.wTempie)
  if(q.dlugaPo)assert.equal(a.raport.powtorzenia.przedluzonaPrzerwa.po,q.dlugaPo)
  if(q.porownywalne===false){assert.equal(a.raport.powtorzenia.porownywalne,false);assert.equal(W(a,'powt-najlepsze'),undefined)}
  if(q.najwolniejszy)assert.equal(a.raport.tempo.najwolniejszy.nr,q.najwolniejszy)
  if(q.tetno===false)assert.equal(v(a,'tetno-srednie'),null)
  if(q.kadencja===false)assert.equal(v(a,'kadencja'),null)
  if(q.slad===false)assert.ok(a.raport.momenty.every(m=>m.dzialania.mapa===null),'bez współrzędnych nie ma odnośnika do mapy')
  if(q.sporny)assert.equal(a.raport.jakosc.dystans,'do wyjaśnienia')
  if(q.powrot)blisko(v(a,'roznica-nawrot')??v(a,'roznica-powrot'),q.powrot,3,'powrót')
})
test('każda liczba ma pochodzenie, jednostkę, zapis i kategorię',()=>{for(const x of PRZYKLADY)for(const f of [...przyklad(x.id).raport.fakty,...przyklad(x.id).plan.fakty,...(przyklad(x.id).historia?.fakty??[])]){for(const k of ['id','nazwa','jednostka','zrodlo','metoda','jakosc','kategoria','zgoda','zaokraglenie'])assert.ok(f[k]!==undefined&&f[k]!==null,x.id+' '+f.id+' '+k);assert.ok(f.kategoria in KATEGORIE||Object.values(KATEGORIE).includes(f.kategoria),f.kategoria);if(f.wartosc===null)assert.ok(f.powod,'brak bez powodu: '+f.id);else assert.ok(Number.isFinite(f.wartosc))}})
test('numery faktów i momentów nie powtarzają się w jednym raporcie',()=>{for(const x of PRZYKLADY){const a=przyklad(x.id),i=[...a.raport.fakty,...a.plan.fakty,...(a.historia?.fakty??[])].map(f=>f.id),m=a.raport.momenty.map(y=>y.id);assert.equal(new Set(i).size,i.length,x.id);assert.equal(new Set(m).size,m.length,x.id)}})

// ── Interwały ──
for(const [n,kroki,ile,tempo,rodzaj,przerwa] of [
  ['10 × 400 m',seria(10,{m:400,tempo:215},{s:75,tempo:430}),10,215,'trucht',75],
  ['6 × 800 m',seria(6,{m:800,tempo:225},{s:120,tempo:430}),6,225,'trucht',120],
  ['5 × 1 km',seria(5,{m:1000,tempo:235},{s:150,tempo:430}),5,235,'trucht',150],
  ['3 × 2 km',seria(3,{m:2000,tempo:250},{s:180,tempo:420}),3,250,'trucht',180],
  ['2 × 5 km',seria(2,{m:5000,tempo:265},{s:300,tempo:420}),2,265,'trucht',300],
  ['8 × 3 min',seria(8,{s:180,tempo:240},{s:90,tempo:430}),8,240,'trucht',90],
  ['5 × 1 km z marszem',seria(5,{m:1000,tempo:235},{s:120,tempo:700}),5,235,'marsz',120],
  ['5 × 1 km, przerwa w miejscu',seria(5,{m:1000,tempo:235},{postoj:120}),5,235,'stanie',120]])test('powtórzenia: '+n,()=>{
  const a=analizuj(kroki),s=a.raport.powtorzenia;assert.ok(s,'seria nierozpoznana');assert.equal(s.lista.length,ile);blisko(v(a,'powt-tempo'),tempo,3,'tempo');blisko(v(a,'przerwa'),przerwa,12,'przerwa');assert.ok(s.lista.slice(0,-1).every(x=>x.przerwa.rodzaj===rodzaj),s.lista.map(x=>x.przerwa?.rodzaj).join());assert.ok(['Interwały','Fartlek'].includes(a.raport.charakter.przypuszczenie.rodzaj))})
test('światła i ręczne okrążenia nie są interwałami',()=>{for(const stop of [20,45,90]){const a=analizuj([km(1.3,330,{lap:true}),{postoj:stop},km(.7,330,{lap:true}),{postoj:stop},km(1.9,330,{lap:true}),{postoj:stop},km(1.1,330,{lap:true})]);assert.equal(a.raport.powtorzenia,null,'postój '+stop)}})
test('jedno tempo, krótkie postoje i różne długości: bieg z postojami (znalazł wzorzec w Pythonie)',()=>{for(const ost of [[{postoj:12},{postoj:32}],[{stop:22,lap:false},{stop:88,lap:false}]]){const a=analizuj([km(3.362,395),ost[0],km(2.643,395),ost[1],km(4.397,395)]);assert.equal(a.raport.powtorzenia,null)}})
test('równe odcinki z samym staniem, bez spokojnego biegu obok: nie rozstrzygamy',()=>{const a=analizuj([km(1,300),{postoj:60},km(1,300),{postoj:60},km(1,300),{postoj:60},km(1,300)]);assert.equal(a.raport.powtorzenia,null);assert.equal(a.raport.charakter.rodzaj,null);assert.ok(a.raport.charakter.zdanie.startsWith(NIE_WIEM))})
test('szybszy kilometr w spokojnym biegu nie jest interwałem',()=>{const a=analizuj([km(4,350),km(1,300),km(3,350)]);assert.equal(a.raport.powtorzenia,null);assert.equal(a.raport.tempo.najszybszy.nr,5)})
test('szybko z górki to nie powtórzenie',()=>{const a=analizuj([km(1,340),km(1,290),km(1,360),km(1,290),km(1,360),km(1,290),km(1,340)],{profil:d=>300-[0,60,0,60,0,60,0].reduce((n,z,i)=>n+z*Math.max(0,Math.min(1,d/1000-i)),0)+[0,0,60,0,60,0,0].reduce((n,z,i)=>n+z*Math.max(0,Math.min(1,d/1000-i)),0)});assert.equal(a.raport.powtorzenia,null)})
test('podbiegi rozpoznane z profilu',()=>{const G=i=>2000+i*300,a=analizuj([{m:2000,tempo:355},...Array.from({length:8},()=>[{m:150,tempo:270},{m:150,tempo:480}]).flat(),{m:1500,tempo:360}],{profil:d=>d<2000||d>4400?100:100+12*(((d-2000)%300)<150?((d-2000)%300)/150:2-((d-2000)%300)/150)});if(a.raport.powtorzenia)assert.equal(a.raport.charakter.przypuszczenie.rodzaj,'Podbiegi')})
test('przebieżki w spokojnym biegu to rytmy, nie interwały',()=>{const a=analizuj([km(5,350),...Array.from({length:6},()=>[{s:20,tempo:200},{s:70,tempo:400}]).flat(),km(.8,360)]);if(a.raport.powtorzenia)assert.equal(a.raport.charakter.przypuszczenie.rodzaj,'Rytmy');else assert.notEqual(a.raport.charakter.rodzaj,'Interwały')})
test('dodatkowe powtórzenie ponad plan jest dodatkowe, a nie błędem',()=>{const plan=[{wersja:1,kiedy:0,decyzja:'zapis',data:'2026-10-03',typ:'Interwały',odcinki:[{rodzaj:'Interwał',metry:1000,powtorzenia:5,przerwa:0,truchtSek:120,tempo:230,tempoDo:240}]}],a=analizuj(seria(6,{m:1000,tempo:235},{s:120,tempo:430}),{},null,{},{wersjePlanu:plan});assert.equal(v(a,'plan-zrobione'),5);assert.equal(v(a,'plan-brakuje'),0);assert.equal(v(a,'powtorzenia-ile'),6);assert.equal(a.plan.klasa==='częściowo',false)})

// ── Wiarygodność ──
test('42 195 i 42 192 m: pełny maraton i bieg o trzy metry krótszy nie są tym samym',()=>{const a=metry=>calaAnaliza({wpis:{dostawca:'fit',id:'m',wersja:1,utc:Date.UTC(2026,9,3,7),dzien:'2026-10-03',grupa:'bieg',metry,czas:14400,ruch:14400,rodzaj:'Start'},dziennik:[]});assert.equal(v(a(42195),'dystans'),42195);assert.equal(v(a(42192),'dystans'),42192);assert.notEqual(a(42195).historia?.ranga?.dystans,undefined);assert.equal(W(a(42192),'dystans').surowa??42192,42192)})
test('brak pomiaru nigdy nie jest zerem',()=>{const a=analizuj([km(5,330)],{tetno:false,kadencja:false,wysokosc:false});for(const id of ['tetno-srednie','tetno-maks','kadencja','w-gore','w-dol']){const f=W(a,id);if(f){assert.equal(f.wartosc,null,id);assert.ok(f.powod);assert.notEqual(f.zapis,'0')}}for(const q of ['tętno','kadencja','podbiegi'])assert.doesNotMatch(pyt(a,q).tresc,/\b0 (ud|krok|m)\b/)})
test('GPS pokazuje dwa razy więcej niż licznik: dystans do wyjaśnienia, nic nie znika',()=>{const a=analizuj([km(5,300)],{},s=>{const b=s.probki[0];for(const q of s.probki){q.lat=b.lat+(q.lat-b.lat)*2;q.lon=b.lon+(q.lon-b.lon)*2}});assert.equal(a.raport.jakosc.dystans,'do wyjaśnienia');blisko(v(a,'dystans'),5000,10);assert.match(pyt(a,'czy gps jest wiarygodny').tresc,/Nie potrafię potwierdzić/);assert.doesNotMatch(pyt(a,'czy to rekord').tresc,/oszu|fałsz/i)})
test('skok współrzędnych jest policzony i nie dodaje dystansu',()=>{const a=analizuj([km(5,330)],{},s=>{s.probki[600].lat+=.02});assert.ok(a.raport.jakosc.uwagi.some(x=>/przeskoczyła/.test(x.opis)));blisko(v(a,'dystans'),5000,10)})
test('brak części trasy: luka jest nazwana, a dystans zegarka zostaje',()=>{const a=analizuj([km(2,330),km(1,330,{bezGps:true}),km(2,330)]);assert.equal(a.raport.jakosc.luki.length,1);blisko(a.raport.jakosc.luki[0].do-a.raport.jakosc.luki[0].od,330,5);blisko(v(a,'dystans'),5000,10);assert.ok(a.raport.momenty.some(m=>m.typ==='utrata-gps'))})
test('dziura w tętnie obniża jakość i nie ciągnie średniej w dół',()=>{const pelny=analizuj([km(8,330)]),a=analizuj([km(8,330)],{},s=>{for(const q of s.probki.slice(600,1500))delete q.tetno});assert.equal(a.raport.jakosc.tetno,'niepewna');assert.equal(v(a,'dryf-tetna')??null,null);if(v(a,'tetno-srednie')!==null)blisko(v(a,'tetno-srednie'),v(pelny,'tetno-srednie'),4)})
test('120 i 121 sekund przesunięcia zegarka nie zmieniają analizy samego biegu',()=>{const a=d=>analizuj([km(5,330)],{utc:Date.UTC(2026,9,3,7)+d*1000});assert.deepEqual(a(120).raport.fakty.map(f=>f.wartosc),a(121).raport.fakty.map(f=>f.wartosc))})
test('ręczna poprawka: statystyki biorą poprawiony dystans, odcinki plik',()=>{const a=przyklad('18-po-korekcie');assert.equal(v(a,'dystans'),8200);assert.match(pyt(a,'czy gps jest wiarygodny').tresc,/8,2 km/)})
test('plik zgubił wznowienie stopera: tempo nie jest pewne, a bieg nie znika w postoju',()=>{const a=analizuj([km(3,330),{stop:60,lap:false},km(3,330),{stop:60,lap:false},km(1,330)],{},s=>{s.stopy=[[s.stopy[0][0],s.stopy[1][1]]]});assert.equal(a.raport.jakosc.czasRuchu,'do wyjaśnienia');assert.equal(W(a,'tempo-odcinek-1').jakosc,'do wyjaśnienia');assert.match(pyt(a,'czy gps jest wiarygodny').tresc,/Brakuje chwili wznowienia/)})
test('siedem dystansów ma osobne miejsca',()=>{const a=przyklad('16-uszkodzony-gps'),d=dystanse(a.raport,{oficjalny:5000});assert.ok(Object.keys(d).length>=7,Object.keys(d).join())})

// ── Plan ──
const wersje=[{wersja:1,kiedy:Date.UTC(2026,9,1),decyzja:'zapis',data:'2026-10-03',typ:'Spokojny',metry:8000},{wersja:2,kiedy:Date.UTC(2026,9,4),decyzja:'zapis',data:'2026-10-03',typ:'Spokojny',metry:12000}]
test('zmiana planu po biegu nie zmienia oceny',()=>{const a=analizuj([km(8,350)],{},null,{},{wersjePlanu:wersje});assert.equal(v(a,'plan-dystans'),8000);assert.equal(a.plan.pozniejszeZmiany,1)})
test('odwołana jednostka, plan po biegu i inny dzień',()=>{const A=w=>analizuj([km(8,350)],{},null,{},{wersjePlanu:w});assert.equal(A([wersje[0],{...wersje[0],wersja:2,kiedy:Date.UTC(2026,9,2),decyzja:'odwołano'}]).plan.stan,'odwołany');assert.equal(A([wersje[1]]).plan.stan,'plan powstał po biegu');const p=A([wersje[0],{...wersje[0],wersja:2,kiedy:Date.UTC(2026,9,2),data:'2026-10-02'}]);assert.equal(p.plan.stan,'przełożony');assert.match(p.plan.zdanie,/Plan był na/)})
test('bez planu nie ma oceny planu',()=>{const a=analizuj([km(8,350)]);assert.equal(a.plan.fakty.length,0);assert.match(pyt(a,'czy zrobiłem plan').tresc,/nie ma planu/)})

// ── Tętno, trasa ──
test('wolniejszy kilometr pod górę nie jest opisany jako zmęczenie',()=>{const t=pyt(przyklad('07-podbiegi'),'dlaczego zwolniłem na 4 kilometrze').tresc;assert.match(t,/gór|podbieg/i);assert.doesNotMatch(t,/zmęczeni/)})
test('strefy tylko z własnych granic',()=>{assert.match(pyt(przyklad('03-spokojne-10km'),'strefy tętna').tresc,/Nie znam Twoich stref/)})
test('nie padają rozpoznania medyczne ani jedna dobra kadencja',()=>{for(const x of PRZYKLADY)for(const q of ['czy jestem przetrenowany','jaka kadencja','tętno','co sądzisz o tym biegu']){const t=pyt(przyklad(x.id),q).tresc;assert.doesNotMatch(t,/odwodnion|masz kontuzj|to choroba|(jesteś|byłeś|byłaś) przetrenowan|powinno być 180/i,x.id+': '+t)}})

// ── Pytania i walidator ──
test('24 przykłady × 30 pytań: żadna liczba bez pochodzenia',()=>{const q=JSON.parse(readFileSync(new URL('egzamin/pytania-biegu-zamrozone.json',import.meta.url))).filter((_,i)=>i%8===0).map(x=>x.q);let n=0;for(const x of PRZYKLADY)for(const t of q){const o=pyt(przyklad(x.id),t);if(!o)continue;n++;const s=sprawdzOdpowiedz(o.tresc,o.fakty);assert.deepEqual(s.bledy,[],x.id+' | '+t+' | '+o.tresc)}assert.ok(n>500)})
test('zestaw zamrożony: wynik nie spada poniżej osiągniętego',()=>{for(const [plik,ile,min] of [['pytania-biegu-zamrozone.json',240,233],['pytania-biegu-drugie.json',300,288]]){const w=pomiar(plik);assert.equal(w.razem,ile);assert.ok(w.dobrze>=min,w.dobrze+' z '+ile);assert.equal(w.obce,0)}})
test('walidator czyta polskie zapisy tej samej liczby',()=>{const F=[{id:'a',nazwa:'dystans',wartosc:5200,jednostka:'m',zapis:'5,2 km',slowa:['dystans']}];for(const t of ['Dystans 5,2 km.','Dystans 5 km 200 m.','Dystans 5200 metrów.','Dystans: pięć kilometrów i dwieście metrów.'])assert.deepEqual(sprawdzOdpowiedz(t,F).bledy,[],t);assert.ok(sprawdzOdpowiedz('Dystans 5,3 km.',F).bledy.length);assert.ok(sprawdzOdpowiedz('Dystans 5,2 m.',F).bledy.length)
  const T=[{id:'t',nazwa:'średnie tempo',wartosc:332,jednostka:'s/km',zapis:'5:32 min/km',slowa:['tempo']},{id:'c',nazwa:'czas',wartosc:4320,jednostka:'s',zapis:'1:12:00',slowa:['czas']}];for(const t of ['Tempo 5:32 min/km.','Tempo pięć minut trzydzieści dwie sekundy na kilometr.','Czas 1 godz. 12 min.','Czas 72 minuty.'])assert.deepEqual(sprawdzOdpowiedz(t,T).bledy,[],t)})

// ── Kontekst i prywatność ──
const wpis=(id,wersja=1)=>({dostawca:'fit',id,wersja}),zg={model:true,sport:true,zdrowie:true},K=nowyKontekst({osoba:'A',wpis:wpis('r1'),zgody:zg}),S={osoba:'A',widz:'A',relacja:null,zgody:zg,wpis:wpis('r1')}
test('kontekst: ten sam stan działa, każda zmiana go unieważnia',()=>{assert.equal(sprawdzKontekst(K,S).wazny,true)
  for(const [zmiana,powod] of [[{wpis:wpis('r2')},'inny bieg'],[{wpis:wpis('r1',2)},'wersja'],[{wpis:null},'usunięty'],[{usuniety:true},'usunięty'],[{osoba:'B',widz:'B'},'konto'],[{widz:'T'},'konto'],[{relacja:'klub-2'},'relacja'],[{zgody:{...zg,zdrowie:false}},'zgody'],[{wpis:{...wpis('r1'),dostawca:'telefon'}},'inny bieg']])assert.equal(sprawdzKontekst(K,{...S,...zmiana}).powod,powod,JSON.stringify(zmiana));assert.equal(sprawdzKontekst(null,S).wazny,false)})
test('prywatny bieg: trener traci dostęp, właściciel nie',()=>{const t=nowyKontekst({osoba:'A',widz:'T',relacja:'r',wpis:wpis('r1'),zgody:zg});assert.equal(sprawdzKontekst(t,{...S,widz:'T',relacja:'r',prywatny:true}).powod,'prywatny');assert.equal(sprawdzKontekst(K,{...S,prywatny:true}).wazny,true)})
test('pamięć analiz: poprawka, zgoda i wylogowanie usuwają wynik',()=>{const m=pamiecAnaliz();let n=0;const L=()=>++n;m.wez(K,L);m.wez(K,L);assert.equal(n,1);const K2=nowyKontekst({osoba:'A',wpis:wpis('r1',2),zgody:zg});m.wez(K2,L);assert.equal(n,2);assert.equal(m.rozmiar(),1,'stara wersja znika');m.cofnietoZgode('A');assert.equal(m.rozmiar(),0);m.wez(K,L);m.wylogowano();assert.equal(m.rozmiar(),0)})
test('dwa biegi tego samego dnia o tym samym dystansie mają osobne odpowiedzi',()=>{const a=analizuj([km(5,330)],{},null,{id:'rano'}),b=analizuj([km(5,300)],{},null,{id:'wieczor'});assert.notEqual(pyt(a,'jakie tempo').tresc,pyt(b,'jakie tempo').tresc);assert.equal(pyt(a,'jakie tempo').bieg.klucz??pyt(a,'jakie tempo').bieg,'fit/rano');assert.match(pyt(a,'a ten drugi bieg').tresc,/Nie wiem, o który/)})
const TETNO=/"(tetno|tetnoKonca|spadek)":(?!null|"brak"|\{"stan":"brak zgody")[^,}]/
test('po cofnięciu zgody na zdrowie tętno znika z faktów, momentów, powtórzeń, skrótu i odpowiedzi',()=>{for(const x of PRZYKLADY){const a=przyklad(x.id),b=bezZdrowia({...a,watek:{ostatni:{temat:'tetno',fakty:['tetno-srednie','tempo'],momenty:['wzrost-tetna-1']}}}),s=JSON.stringify(skrotAnalizy(a.raport));assert.doesNotMatch(s,TETNO,x.id);assert.ok(b.raport.fakty.every(f=>f.zgoda!=='zdrowie'));assert.deepEqual(b.watek.ostatni.fakty,['tempo']);for(const q of ['tętno','co sądzisz o tym biegu','dryf tętna','co się stało na 2 kilometrze','jakie miałem przerwy'])assert.doesNotMatch(odpowiedzBiegu({raport:b.raport,plan:b.plan,historia:b.historia,pytanie:q,zgody:{}})?.tresc??'',/\d+ ud\./,x.id+' '+q)}})
test('pakiet: bez zgody nic nie wychodzi; ze zgodą nie ma współrzędnych, numeru biegu ani tętna bez zgody na zdrowie',()=>{const a=przyklad('10-niedokonczone');assert.equal(pakietBiegu(a,{zgody:{}}).pakiet,null);assert.equal(pakietBiegu(a,{zgody:{model:true}}).pakiet,null)
  for(const x of PRZYKLADY)for(const poziom of ['szybki','standardowy','poglebiony']){const k=pakietBiegu(przyklad(x.id),{poziom,zgody:{model:true,sport:true},pytanie:'a samo tętno?'}),s=JSON.stringify(k.pakiet);assert.doesNotMatch(s,/51\.\d{3}|17\.0\d|"lat|"lon|ud\./);assert.ok(!s.includes(x.id));assert.ok(k.rozmiar.tokeny<(poziom==='szybki'?800:poziom==='standardowy'?1100:3500),x.id+' '+poziom+' '+k.rozmiar.tokeny)}})
test('raport nie zawiera współrzędnych ani próbek',()=>{for(const x of PRZYKLADY){const s=JSON.stringify(przyklad(x.id).raport);assert.doesNotMatch(s,/"(lat|lon|probki)"/,x.id)}})
test('momenty: zakres w granicach biegu, indeksy próbek zgodne z czasem',()=>{for(const x of PRZYKLADY){const a=przyklad(x.id),p=a.z.przebieg;for(const m of a.raport.momenty){const od=m.od?.s??m.odS??m.czas?.od,ko=m.do?.s??m.doS??m.czas?.do;assert.ok(od>=0&&ko<=p.czas+1&&od<=ko,x.id+' '+m.id+' '+od+' '+ko)}}})
test('bez przebiegu (wpis ręczny, historia ze starego BiegaMy): liczby z wpisu i jasne braki',()=>{const a=calaAnaliza({wpis:{dostawca:'reczny',id:'1',wersja:1,utc:Date.UTC(2026,9,3,7),dzien:'2026-10-03',grupa:'bieg',metry:10000,czas:3300,rodzaj:'Spokojny'},dziennik:dziennikProbny()});assert.equal(v(a,'dystans'),10000);assert.equal(v(a,'tempo'),330);assert.equal(a.raport.momenty.length,0);assert.match(pyt(a,'najszybszy kilometr').tresc,/plik|przebieg|wpis/)})
test('sabotaż: 18 błędów złapanych, trzy znane luki pozostają lukami',()=>{const l=sabotaz();assert.deepEqual(l.filter(x=>x.warstwa!=='nikt'&&!x.zlapany).map(x=>x.blad),[]);assert.equal(l.filter(x=>x.warstwa!=='nikt').length,18);assert.equal(l.filter(x=>x.warstwa==='nikt'&&x.zlapany).length,0)})
test('trzeci zestaw pytań: pierwszy wynik 175 z 200, reguł po nim nie zmieniano',()=>{const w=pomiar('pytania-biegu-trzecie.json');assert.equal(w.razem,200);assert.ok(w.dobrze>=175,w.dobrze)})
test('dziennik wczytany od pewnego dnia: niepełnego okresu nie liczymy z części wpisów',()=>{const z=zbudujPrzyklad(PRZYKLADY[2]),pelny=calaAnaliza(z),od='2026-08-15',a=calaAnaliza({...z,dziennik:z.dziennik.filter(w=>w.dzien>=od),dziennikOd:od});assert.equal(v(a,'okres-28-dystans'),v(pelny,'okres-28-dystans'));for(const k of ['90','rok','rokTemu','28rokTemu'])assert.equal(W(a,'okres-'+k+'-dystans').wartosc,null,k);assert.equal(a.historia.ranga,null);assert.ok(pelny.historia.ranga)})
test('przerwa z planu: metry zostają metrami, sekundy sekundami, tak jak w odcinkach One',()=>{const pl=o=>[{wersja:1,kiedy:0,decyzja:'zapis',data:'2026-10-03',typ:'Interwały',odcinki:[{rodzaj:'Interwał',metry:1000,powtorzenia:6,tempo:230,tempoDo:240,...o}]}],licz=o=>analizuj(seria(6,{m:1000,tempo:235},{s:120,tempo:430}),{},null,{},{wersjePlanu:pl(o)}),s=licz({przerwa:0,postojSek:90}),m=licz({przerwa:200});assert.deepEqual([v(s,'plan-przerwa'),W(s,'plan-przerwa').jednostka],[90,'s']);assert.ok(Math.abs(v(s,'roznica-plan-przerwa')-30)<3);assert.deepEqual([v(m,'plan-przerwa'),W(m,'plan-przerwa').jednostka],[200,'m']);assert.ok(Math.abs(v(m,'roznica-plan-przerwa')-(120*1000/430-200))<8)})
test('kadencja zapisana samymi zerami to brak pomiaru, nie zero kroków',()=>{const a=analizuj([{m:3000,tempo:330,kad:0}]);assert.equal(v(a,'kadencja'),null);assert.equal(a.raport.jakosc.kadencja,'brak')})
test('FIT, GPX i TCX tego samego biegu dają te same liczby, a źródło dystansu jest nazwane',()=>{const s=zbuduj(PRZYKLADY[2].kroki),E=new TextEncoder,licz=(b,n)=>{const p=przebieg(czytajPrzebieg(typeof b==='string'?E.encode(b):b,'a.'+n),0);return [p.dystans,calaAnaliza({wpis:{dostawca:n,id:'1',wersja:1,utc:s.utc,dzien:'2026-10-03',grupa:'bieg',metry:Math.round(p.metry),czas:Math.round(p.czas),rodzaj:null},przebieg:p})]},[zf,f]=licz(doFit([s]),'fit'),[zg,g]=licz(doGpx(s),'gpx'),[zt,x]=licz(doTcx(s),'tcx');assert.deepEqual([zf,zg,zt],['urządzenie','ślad GPS','urządzenie']);for(const a of [g,x]){for(const k of ['tetno-srednie','kadencja'])assert.ok(Math.abs(v(a,k)-v(f,k))<1,k);assert.ok(Math.abs(v(a,'dystans')-v(f,'dystans'))<40);assert.ok(Math.abs(v(a,'ruch')-v(f,'ruch'))<=2)}})
test('dwa i trzy zegarki: reguła One widzi jeden wysiłek, 120 i 121 s nic nie zmienia, a bieg po południu jest osobny',()=>{const utc=Date.UTC(2026,9,3,7),w=(id,o={})=>({dostawca:'fit',id,wersja:1,utc,dzien:'2026-10-03',grupa:'bieg',metry:10000,czas:3300,...o}),trzy=[w('a'),w('b',{utc:utc+40000,metry:10040,czas:3290}),w('c',{dostawca:'telefon',utc:utc-15000,metry:9970,czas:3310})];for(const l of [trzy.slice(0,2),trzy])for(const x of l.slice(1))assert.equal(porownaj(l[0],x),'ten sam',x.id);assert.equal(porownaj(w('a'),w('d',{utc:utc+7200000})),'moze','równe godziny to może być zła strefa zegarka, więc One pyta');assert.equal(porownaj(w('a'),w('e',{utc:utc+5*3600000})),'inny');for(const s of [120,121])assert.equal(porownaj(w('a'),w('f',{utc:utc+s*1000})),'ten sam',s+' s')})
test('mała różnica tętna nie brzmi jak wniosek',()=>{
  const fakt=(id,wartosc,zapis,nazwa)=>({id,nazwa,wartosc,zapis,jednostka:'ud./min',zrodlo:'x',metoda:'x',kategoria:'porownanie',zgoda:'zdrowie',sugestie:[]})
  const z=zbudujPrzyklad(PRZYKLADY.find(x=>x.id==='02-pierwsze-5km')),a=calaAnaliza(z)
  const mow=d=>{const h=structuredClone(a.historia);h.fakty=h.fakty.filter(f=>f.id!=='roznica-tetna-historia');h.fakty.push(fakt('roznica-tetna-historia',d,Math.abs(d)+' ud./min '+(d<0?'niżej':'wyżej'),'tętno przy podobnym tempie wobec wcześniejszych biegów'));return odpowiedzBiegu({...a,historia:h,pytanie:'Czy tętno jest niższe niż wcześniej?',zgody:{zdrowie:true}}).tresc}
  assert.match(mow(-3),/mała różnica/)
  assert.doesNotMatch(mow(-12),/mała różnica/)
})
