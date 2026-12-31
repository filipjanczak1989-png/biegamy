// Testy Sports Brain V (Fair Play): jeden wysiłek, dopuszczenie do rekordów i klasyfikacji, przeliczenie dawnych, źródło liczby. Dane zmyślone.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {przeglad,podzielNaWysilki,najlepszy,zostaja,sladSprzeczny,dopuszczenie,wkladAkcji,rekordyWysilkow,ranking,porownajRankingi,stanPomiaru,naDystansie,dzienLokalny} from './zasady-wysilku.mjs'
import {zrodloLiczby,wolnoZDziennika} from './zrodlo-liczby.mjs'
import {sezon,akcje,KONIEC,losuj} from './symulator-sezonu.mjs'
import {policz,porownajZWzorcem,doPythona,CHWILE_REKORDOW,dzis146} from './odbior/fair-play.mjs'
import {zmierzZrodlo} from './odbior/pomiar-zrodla.mjs'
import {kontrakt,PRZYPADKI,wynikPrzypadku} from './odbior/generuj-sb5.mjs'
import {wedlugZasad} from './pomiary.mjs'
import {zamknij,przelicz,odwolaj,rozpatrz,zgody,obowiazuje,czyPrzeliczac} from './zamkniecie-akcji.mjs'
import {rozlicz100} from './odbior/sto-akcji.mjs'
import {stoAkcji} from './symulator-sezonu.mjs'
const tu=p=>fileURLToPath(new URL(p,import.meta.url)),U=Date.UTC(2026,5,7,6),b=(id,metry,czas,o={})=>({id,zapisano:U+9e6,utc:U,czas,ruch:null,metry,zrodlo:'sprzet',dyscyplina:'bieg',miejsce:'teren',luki:0,slad:null,poprawki:[],...o}),CZ={od:'2026-06-01',do:'2026-06-30'}
const rek=(l,o)=>przeglad(l,o)[0].czesci[0].rekord.stan,nag=(l,o)=>przeglad(l,o)[0].doKlasyfikacji[0].klasyfikacja.stan
const mieszaj=(l,r)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(r.u()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

test('granice nakładania: 120 s wchodzi, 121 s i styk końca z początkiem nie', ()=>{
  const n=(o,c=60)=>podzielNaWysilki([b('a',200,60),b('b',200,c,{utc:U+o})]).length
  assert.equal(n(120000),1);assert.equal(przeglad([b('a',200,60),b('b',200,60,{utc:U+120000})])[0].dziennik.length,1);assert.equal(n(120001),2)
  assert.equal(podzielNaWysilki([b('a',2000,600),b('b',2000,600,{utc:U+600000})]).length,2);assert.equal(podzielNaWysilki([b('a',2000,600),b('b',2000,600,{utc:U+599999})]).length,1)
  assert.equal(podzielNaWysilki([b('a',2000,600),b('c',2000,600,{utc:U+1000000}),b('b',2000,600,{utc:U+500000})]).length,1,'połączone przez środkowy')
})
test('wybór pomiaru: pełniejszy, potem źródło, potem bliżej mediany, potem id; kolejność podania bez znaczenia', ()=>{
  const w=l=>najlepszy(l).id
  assert.equal(w([b('zeg',9000,2700),b('tel',10050,3000,{zrodlo:'gps'})]),'tel');assert.equal(w([b('zeg',9850,2950),b('tel',10050,3000,{zrodlo:'gps'})]),'zeg')
  assert.equal(w([b('zeg',9900,2940),b('tel',10050,3000,{zrodlo:'gps'})]),'zeg','dokładnie 2 punkty procentowe');assert.equal(w([b('zeg',9900,2939),b('tel',10050,3000,{zrodlo:'gps'})]),'tel')
  assert.equal(w([b('zeg',10000,3000,{luki:200}),b('tel',10050,3000,{zrodlo:'gps'})]),'tel','luki obniżają pokrycie')
  assert.equal(w([b('a',10400,3000),b('c',10000,3000),b('d',10010,3000)]),'d');assert.equal(w([b('b',10000,3000),b('a',10000,3000)]),'a')
})
test('F16 i F20: aktywność zostaje w dzienniku, rekord i klasyfikacja czekają; granica 300 m i 25%', ()=>{
  for(const slad of [0,10000]){const l=[b('z',5000,1500,{slad})],w=przeglad(l);assert.deepEqual(w[0].dziennik,['z']);assert.equal(rek(l),'do wyjaśnienia');assert.equal(nag(l),'do wyjaśnienia');assert.deepEqual(wkladAkcji(w,CZ),{metry:0,czeka:[{id:'z',metry:5000,powody:['slad']}]});assert.deepEqual(rekordyWysilkow(w),{})}
  const s=(metry,slad,miejsce='teren')=>sladSprzeczny({metry,slad,miejsce})
  assert.equal(s(1200,900),true);assert.equal(s(1200,901),false);assert.equal(s(5000,3750),true);assert.equal(s(5000,3751),false);assert.equal(s(1000,701),false);assert.equal(s(3750,5000),true)
  assert.equal(s(5000,0,'bieżnia'),false);assert.equal(s(5000,0,'stadion'),true);assert.equal(s(5000,null),false)
})
test('F16: drugi pomiar potwierdza w granicy 2%, ale nie ręczny ani sam sprzeczny', ()=>{
  const z=b('z',5000,1500,{slad:0}),t=(m,o={})=>rek([z,b('t',m,1500,{zrodlo:'gps',...o})])
  assert.equal(t(5100),'dopuszczony');assert.equal(t(5101),'do wyjaśnienia');assert.equal(t(5000,{zrodlo:'recznie'}),'do wyjaśnienia');assert.equal(t(5000,{slad:10000}),'do wyjaśnienia')
})
test('kto wyjaśnia: osoba własny rekord, organizator klasyfikację; jedno nie zastępuje drugiego', ()=>{
  const l=[b('z',5000,1500,{slad:0})],J=new Set(['z']);assert.equal(rek(l,{potwierdzone:J}),'dopuszczony');assert.equal(nag(l,{potwierdzone:J}),'do wyjaśnienia');assert.equal(rek(l,{zgodaOrganizatora:J}),'do wyjaśnienia');assert.equal(nag(l,{zgodaOrganizatora:J}),'dopuszczony')
  assert.deepEqual(przeglad(l,{potwierdzone:J})[0].czesci[0].rekord,{stan:'dopuszczony',powody:['slad'],wyjasnil:'osoba'})
})
test('prędkość, ręczna korekta, trenażer i sporna dyscyplina', ()=>{
  assert.equal(rek([b('z',7800,1000)]),'dopuszczony');assert.equal(rek([b('z',7801,1000)]),'do wyjaśnienia');assert.equal(rek([b('z',400,1000)]),'dopuszczony');assert.equal(rek([b('z',399,1000)]),'do wyjaśnienia')
  const p=m=>[b('z',10000,3000,{poprawki:[{zapisano:U+9e7,typ:'dystans',metry:m}]})];assert.equal(nag(p(10200)),'dopuszczony');assert.equal(nag(p(10201)),'do wyjaśnienia');assert.equal(nag(p(8000)),'dopuszczony');assert.equal(rek(p(10201)),'dopuszczony')
  const r=b('r',25000,3600,{dyscyplina:'rower',miejsce:'trenażer'});assert.equal(rek([r]),'nie dotyczy');assert.equal(nag([r],{zgodaOrganizatora:new Set(['r'])}),'nie dotyczy')
  const w=przeglad([r,b('t',25000,3600,{zrodlo:'gps'})]);assert.equal(w.length,2,'rower nie wypiera biegu');assert.deepEqual(wkladAkcji(w,CZ),{metry:0,czeka:[{id:'t',metry:25000,powody:['dyscyplina']}]})
})
test('klasyfikacja: jeden wysiłek raz; wybór dłuższego urządzenia ani oznaczenie „osobny” nic nie dodaje bez organizatora', ()=>{
  const l=[b('zeg',10020,3001),b('tel',10110,3003,{zrodlo:'gps'})],m=o=>wkladAkcji(przeglad(l,o),CZ)
  assert.equal(m({}).metry,10020);assert.equal(m({wybory:new Set(['tel'])}).metry,10020);assert.deepEqual(przeglad(l,{wybory:new Set(['tel'])})[0].dziennik,['tel'])
  const o={decyzje:{tel:'osobny'}};assert.equal(m(o).metry,10020);assert.equal(m(o).czeka[0].metry,10110);assert.equal(m({...o,zgodaOrganizatora:new Set(['tel'])}).metry,20130);assert.equal(przeglad(l,o)[0].dziennik.length,2)
  assert.equal(rekordyWysilkow(przeglad(l,o))['10 km|trening'].id,'zeg');assert.equal(wkladAkcji(przeglad(l),{...CZ,limitDniaM:8000}).metry,8000)
})
test('części po zmianie urządzenia liczą się obie, a usunięcie źródła odsłania drugi pomiar i da się cofnąć', ()=>{
  const l=[b('zeg',6000,1800),b('tel',4000,1200,{zrodlo:'gps',utc:U+1860000})];assert.equal(wkladAkcji(przeglad(l),CZ).metry,10000)
  const t=U+9e7,k=[b('zeg',10020,3001,{poprawki:[{zapisano:t,typ:'wycofaj'},{zapisano:t+9e7,typ:'przywroc'}]}),b('tel',10110,3003,{zrodlo:'gps'})],m=c=>wkladAkcji(przeglad(k,{chwila:c}),CZ).metry
  assert.equal(m(t-1),10020);assert.equal(m(t),10110);assert.equal(m(t+9e7),10020);assert.equal(m(U),0,'przed importem nic nie ma')
})
test('rekordy: czas całkowity, pełny maraton, oficjalny wynik tylko od organizatora, bieżnia osobno', ()=>{
  const r=(l,z)=>rekordyWysilkow(przeglad(l),z)
  assert.equal(r([b('z',5000,1500,{ruch:1400})])['5 km|trening'].czas,1500);assert.deepEqual(r([b('z',42194,14400)]),{});assert.ok(r([b('z',42195,14400)])['maraton|trening']);assert.equal(naDystansie(21097,21097.5),true);assert.equal(naDystansie(5101,5000),false);assert.equal(naDystansie(5100,5000),true)
  const m=r([b('z',42900,14410)],[{id:'o',dzien:'2026-06-07',nominalny:42195,czas:14395}]);assert.equal(m['maraton|zawody'].czas,14395);assert.equal(m['maraton|trening'].czas,14410)
  const x=r([b('z',5000,1500),b('y',5000,1400,{utc:U+9e6,miejsce:'bieżnia'})]);assert.equal(x['5 km|trening'].czas,1500);assert.equal(x['5 km|bieżnia'].czas,1400)
})
test('dzień lokalny decyduje o akcji, także przy zmianie czasu', ()=>{
  assert.equal(dzienLokalny(Date.UTC(2026,5,30,21,59)),'2026-06-30');assert.equal(dzienLokalny(Date.UTC(2026,5,30,22)),'2026-07-01');assert.equal(dzienLokalny(Date.UTC(2026,11,31,22,59)),'2026-12-31');assert.equal(dzienLokalny(Date.UTC(2026,11,31,23)),'2027-01-01')
})
test('miejsca: remis 1, 1, 3; przeliczenie pokazuje, kto wchodzi i wypada, a powtórzone nic nie zmienia', ()=>{
  const a=ranking([{id:'a',metry:10},{id:'b',metry:10},{id:'c',metry:5},{id:'d',metry:0}]);assert.deepEqual(a.map(x=>x.miejsce),[1,1,3])
  const n=ranking([{id:'a',metry:10},{id:'b',metry:4},{id:'c',metry:5},{id:'e',metry:7}]),p=porownajRankingi(a,n);assert.deepEqual(p.wchodza,['e']);assert.deepEqual(p.wypadaja,['b']);assert.equal(p.zmienioneMiejsca,2);assert.deepEqual(porownajRankingi(n,n),{zmiany:[],zmienioneMiejsca:0,wchodza:[],wypadaja:[]})
})
test('kolejność importu: 40 osób, trzy kolejności i przetasowana lista dają ten sam wynik; w 1.4.6 nie', ()=>{
  const l=akcje().map(a=>({...a,chwile:[Infinity]})),k=['losowa','zegarek','telefon'].map(kolejnosc=>sezon({ile:40,kolejnosc})),w=k.map(x=>JSON.stringify(policz(x,l,[Infinity])));assert.equal(w[0],w[1]);assert.equal(w[0],w[2])
  const r=losuj(5);assert.equal(JSON.stringify(policz(k[0].map(o=>({...o,pomiary:mieszaj(o.pomiary,r)})),l,[Infinity])),w[0])
  assert.ok(k[0].some((o,i)=>dzis146(k[1][i]).reduce((n,p)=>n+p.metry,0)!==dzis146(k[2][i]).reduce((n,p)=>n+p.metry,0)))
})
test('niezmienniki na symulatorze: zostawione pomiary się nie nakładają, nic nie ginie, klasyfikacja nie przekracza sumy wysiłku', ()=>{
  for(const o of sezon({ile:15}))for(const w of przeglad(o.pomiary)){const z=w.czesci.map(c=>c.pomiar);for(let i=1;i<z.length;i++)assert.ok(z[i].utc>=z[i-1].utc+z[i-1].czas*1000&&z[i].utc-z[i-1].utc>120000);assert.equal(z.length+w.odlozone.length,w.pomiarow);assert.equal(w.doKlasyfikacji.length,z.length)}
})
test('niezależny wzorzec w Pythonie: samokontrola i 25 osób z dwóch ziaren bez rozbieżności', ()=>{
  const py=a=>spawnSync('python3',['-I',tu('odbior/fair-play-wzorzec.py'),...a],{encoding:'utf8',maxBuffer:1e9}),s=py(['--samokontrola']);assert.equal(s.status,0,s.stdout+s.stderr)
  const d=mkdtempSync(join(tmpdir(),'fp-'));try{for(const ziarno of [2026,77]){const l=akcje(),os=sezon({ile:25,ziarno}),w=policz(os,l),we=join(d,'we'),wy=join(d,'wy');writeFileSync(we,[JSON.stringify({akcje:l,chwileRekordow:CHWILE_REKORDOW}),...os.map(doPythona)].join('\n')+'\n');const r=py([we]);assert.equal(r.status,0,r.stderr);writeFileSync(wy,r.stdout);const p=porownajZWzorcem(w,wy);assert.ok(p.sprawdzen>1500);assert.equal(p.rozbieznosci,0,JSON.stringify(p.przyklady))}}finally{rmSync(d,{recursive:true})}
})
test('przypadki odbioru z przyjętych zasad (pomiary.mjs) mają ten sam wynik w nowym wzorcu', ()=>{
  const g={zrodlo:'gps'};for(const [opis,l,o={}] of [['zegarek 42 195, telefon 42 192',[b('z',42195,14400),b('t',42192,14400,g)]],['zegarek 42 192, telefon 42 195',[b('z',42192,14400),b('t',42195,14400,g)]],['wybór telefonu',[b('z',42195,14400),b('t',42192,14400,g)],{wybory:new Set(['t'])}],['zegarek rozładowany',[b('z',35020,12000),b('t',42260,14400,g)]],
    ['trzy urządzenia, dwa osobne',[b('a',10010,3000),b('c',10000,3000,g),b('d',10050,3000,g)],{decyzje:{c:'osobny',d:'osobny'}}],['organizator uznaje jeden',[b('a',10010,3000),b('c',10000,3000,g),b('d',10050,3000,g)],{decyzje:{c:'osobny',d:'osobny'},zgodaOrganizatora:new Set(['c'])}],['rano i wieczorem',[b('a',10000,3000),b('w',8000,2400,{utc:U+36e6})]]]){
    const s=wedlugZasad(l,o),n=przeglad(l,o);assert.deepEqual(n.map(w=>w.dziennik[0]),s.biegi.map(x=>x.zostaje),opis);assert.equal(wkladAkcji(n,CZ).metry,s.akcja.metry,opis);assert.equal(wkladAkcji(n,CZ).czeka.length,s.akcja.czekaja.length??s.akcja.czekaja,opis);assert.equal(!!rekordyWysilkow(n)['maraton|trening'],s.biegi[0].dystansZTreningu,opis)}
})
test('źródło liczby: bank zamrożony nietknięty; żadnego pytania hipotetycznego ani niejasnego nie kieruje do dziennika', ()=>{
  const [h,p]=readFileSync(tu('odbior/bank-zrodlo/ZAMROZENIE.sha256'),'utf8').trim().split(/\s+/);assert.equal(createHash('sha256').update(readFileSync(tu('odbior/bank-zrodlo/'+p))).digest('hex'),h)
  const z=zmierzZrodlo(tu('odbior/bank-zrodlo/'+p)).suma,r=zmierzZrodlo(tu('odbior/bank-zrodlo/robocza.jsonl')).suma;assert.equal(z.dziennikBezProsby,0);assert.ok(z.trafnych>=179,JSON.stringify(z));assert.equal(r.trafnych,r.pytan)
})
test('J17-04: hipoteza i zmieniony przykład zostają przy liczbach z rozmowy', ()=>{
  const z=(t,p)=>zrodloLiczby(t,{poprzednie:p}).zrodlo
  assert.equal(z('Maszeruję 4,5 km/h przez godzinę. Ile to kilometrów?'),'pytanie');assert.equal(z('A ile to km/h?','pytanie'),'poprzednie');assert.equal(z('A ile to km/h?'),'niejasne');assert.equal(z('Zmieńmy przykład: teraz 6 km/h.','pytanie'),'pytanie');assert.equal(z('A ile to km/h?','dziennik'),'niejasne')
  assert.equal(wolnoZDziennika('Jaka była prędkość mojego ostatniego biegu?'),true);assert.equal(z('Czy wczoraj biegłem szybciej niż 5:30?'),'dziennik');assert.equal(wolnoZDziennika('Gdybym wczoraj biegł 12 km/h, ile to na kilometr?'),false)
})
test('akcja zamknięta: wszystkie kombinacje blokady, pomiaru, odwołania, podpisu i zdarzenia po zamknięciu', ()=>{
  // Oczekiwania wypisane ręcznie z punktu 7 specyfikacji. Osoba „a” ma badany pomiar, „b” stałe 8 km.
  const POMIAR={czysty:[{},10000,10000],'F16':[{slad:0},0,10000],'F20':[{slad:20000},0,10000],poprawka:[{metry:9000,poprawki:[{zapisano:U+9.1e6,typ:'dystans',metry:10000}]},0,10000],rower:[{dyscyplina:'rower'},0,0]}
  const PODPIS={pelny:{},'bez przyczyny':{przyczyna:' '},'bez autora':{autor:undefined},'bez daty':{data:undefined},'wsteczny':{data:1}},Z0=U+864e5*30,podpis={przyczyna:'nowe zasady',autor:'organizator',data:Z0+1};let n=0
  for(const zamrozona of [false,true])for(const regulamin of ['pozwala','zabrania','niesprawdzony'])for(const [rodzaj,[o,wchodzi,poZgodzie]] of Object.entries(POMIAR))for(const odwolanie of ['brak','złożone','uwzględnione','odrzucone'])for(const [np,zmiana] of Object.entries(PODPIS))for(const potem of ['nic','wycofany','późny drugi bieg']){
    n++;const gdzie=[zamrozona,regulamin,rodzaj,odwolanie,np,potem].join(' | '),p=b('p',10000,3000,o);if(potem==='wycofany')p.poprawki=[...p.poprawki,{zapisano:Z0,typ:'wycofaj'}]
    const l=[p,...(potem==='późny drugi bieg'?[b('q',3000,900,{utc:U+36e6,zapisano:Z0})]:[])],ogl=ranking([{id:'a',metry:10000},{id:'b',metry:8000}]),blokada=zamrozona?'zamrozona':regulamin==='pozwala'?null:regulamin
    let a=zamknij({nazwa:'x',zamrozona,regulamin},ogl,U+864e5);const wersja0=JSON.stringify(a.wersje[0]);assert.equal(czyPrzeliczac(a),blokada,gdzie)
    if(odwolanie!=='brak'){a=odwolaj(a,{osoba:'a',pomiar:'p'},{...podpis,autor:'a',data:Z0-9});assert.deepEqual(obowiazuje(a),ogl,'samo odwołanie nic nie zmienia')
      if(odwolanie==='uwzględnione'&&blokada){assert.throws(()=>rozpatrz(a,1,true,{...podpis,data:Z0-8}),{powod:blokada},gdzie)}
      else if(odwolanie!=='złożone')a=rozpatrz(a,1,odwolanie==='uwzględnione',{...podpis,data:Z0-8})}
    const licz=()=>[{id:'a',metry:wkladAkcji(przeglad(l,{zgodaOrganizatora:zgody(a)}),CZ).metry},{id:'b',metry:8000}],w={...podpis,...zmiana}
    if(blokada||np!=='pelny'){assert.throws(()=>przelicz(a,licz(),w),{powod:blokada??(np==='wsteczny'?'kolejnosc':'wpis')},gdzie);assert.equal(a.wersje.length,1);continue}
    const m=(potem==='wycofany'?0:odwolanie==='uwzględnione'?poZgodzie:wchodzi)+(potem==='późny drugi bieg'?3000:0),k=przelicz(a,licz(),w),na=obowiazuje(k).find(x=>x.id==='a')
    assert.equal(na?.metry??0,m,gdzie);assert.equal(na?.miejsce??null,m===0?null:m>8000?1:2,gdzie);assert.equal(k.wersje.length,m===10000?1:2,gdzie);assert.equal(JSON.stringify(k.wersje[0]),wersja0,gdzie);assert.equal(przelicz(k,licz(),{...w,data:Z0+2}),k,'powtórzenie')
    if(m!==10000){const d=k.dziennik.at(-1);assert.deepEqual([d.typ,d.przyczyna,d.autor,d.data,d.wersja],['przeliczenie','nowe zasady','organizator',Z0+1,1])}
  }
  assert.equal(n,2*3*5*4*5*3)
})
test('odwołanie: można rozpatrzyć raz, brak podpisu i nieznany numer są odrzucane', ()=>{
  const w={przyczyna:'x',autor:'o',data:5},a=odwolaj(zamknij({nazwa:'x',regulamin:'pozwala'},[],1),{osoba:'a',pomiar:'p'},w),k=rozpatrz(a,1,true,w);assert.deepEqual([...zgody(k)],['p']);assert.deepEqual([...zgody(a)],[]);assert.throws(()=>rozpatrz(k,1,false,w),{powod:'odwolanie'});assert.throws(()=>rozpatrz(a,2,true,w),{powod:'odwolanie'});assert.throws(()=>rozpatrz(a,1,true,{...w,autor:''}),{powod:'wpis'});assert.throws(()=>odwolaj(a,{osoba:'a',pomiar:'q'},{...w,przyczyna:''}),{powod:'wpis'})
  assert.equal(czyPrzeliczac(zamknij({nazwa:'x'},[],1)),'niesprawdzony','domyślnie trzeba sprawdzić regulamin')
})
test('sto akcji na 30 osobach: ogłoszone wyniki nietknięte, każdy wpis podpisany, powtórzenie nic nie dopisuje', ()=>{
  const {wynik:s}=rozlicz100(sezon({ile:30}),stoAkcji());assert.deepEqual([s.akcji,s.przeliczone,s.zamrozone,s.regulaminZabrania,s.regulaminNiesprawdzony],[100,94,1,3,2]);assert.deepEqual([s.ogloszoneNaruszone,s.powtorzenieDopisalo,s.wpisyBezPodpisu],[0,0,0]);assert.ok(s.uwzglednionych>0)
})
test('kontrakt 1.4.7 pochodzi z kodu i pomiarów, a zapisany pomiar nie ma rozbieżności', ()=>{
  const k=JSON.parse(readFileSync(tu('kontrakt-fair-play.json'),'utf8'));assert.deepEqual(k,JSON.parse(JSON.stringify(kontrakt())));assert.equal(k.symulacja.wzorzec.rozbieznosci,0);assert.ok(k.symulacja.wzorzec.sprawdzen>29000);assert.equal(k.symulacja.dane.osob,500);assert.equal(k.symulacja.kolejnosc.nowe.osobyZInnymWynikiem,0);assert.equal(k.przypadki.length,PRZYPADKI.length);for(const x of Object.values(k.symulacja100.wzorzec)){assert.equal(x.rozbieznosci,0);assert.ok(x.sprawdzen>100000)}
})
