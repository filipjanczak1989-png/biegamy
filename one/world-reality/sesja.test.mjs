// Silnik treningu na nagraniu trasy. Oczekiwane liczby policzone ręcznie z prędkości i czasu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {osFilmu,nastawFilm,nowaSesja,start,pauza,wznow,zakoncz,krok,obraz,podsumowanie,replay,czujnikLab,TRENINGI,naPoziomie,czasTreningu,PROWADZACY,KONTRAKT} from './sesja.mjs'
import {szlaki} from '../world/trasy.mjs'
const Z=new URL('./zasoby/',import.meta.url),trasa=id=>JSON.parse(readFileSync(new URL(id+'.json',Z)))
// Prosta trasa: 100 m w 40 s (2,5 m/s), potem 100 m w 20 s (5 m/s).
const PROSTA={id:'p',nazwa:'p',dlugosc:200,petla:true,klucze:[{t:0,d:0},{t:40,d:100},{t:60,d:200}]}
const biegnij=(s,sek,wejscie,dt=.25)=>{for(let i=0;i<Math.round(sek/dt);i++)krok(s,dt,typeof wejscie==='function'?wejscie(s):wejscie);return s}
const ruszona=(o={})=>{const s=start(nowaSesja({trasa:PROSTA,...o}));biegnij(s,3,{tryb:'symulacja',reczna:0});return s}

test('oś nagrania: dystans wyznacza sekundę filmu, także po zawinięciu pętli',()=>{
  const o=osFilmu(PROSTA)
  assert.deepEqual([o.czas(0),o.czas(50),o.czas(100),o.czas(150),o.czas(250),o.dystans(50),o.predkosc(10),o.predkosc(150)],[0,20,40,50,20,150,2.5,5])
  assert.equal(o.okrazenie(450),2)
  assert.throws(()=>osFilmu({...PROSTA,klucze:[{t:0,d:0},{t:5,d:300},{t:4,d:200}]}),RangeError)
})
test('sześć szlaków World ma nagrania o tych samych identyfikatorach i nazwach',()=>{
  const pliki=readdirSync(Z).filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5)).sort()
  assert.deepEqual(pliki,szlaki.map(s=>s.id).sort())
  for(const s of szlaki){const t=trasa(s.id),o=osFilmu(t);assert.equal(t.nazwa,s.nazwa);assert.equal(t.kontrakt,'biegamy-trasa-filmowa-v1');assert.equal(t.dlugosc,400);assert.ok(Math.abs(o.czasTrwania-t.film.czas)<.05)
    assert.ok(readdirSync(Z).includes(t.film.plik));assert.match(t.pochodzenie,/bez cudzych materiałów/)}
})
test('nastawa filmu: tempo odtwarzania to prędkość biegacza przez prędkość nagrania',()=>{
  const o=osFilmu(PROSTA)
  // 5 m/s na odcinku nagranym przy 2,5 m/s: dwa razy szybciej. 2,5 m/s na odcinku nagranym przy 5 m/s: o połowę wolniej.
  assert.equal(nastawFilm(o,{d:50,v:5,czasFilmu:20,graj:true}).tempo,2)
  assert.equal(nastawFilm(o,{d:150,v:2.5,czasFilmu:50,graj:true}).tempo,.5)
  // Film spóźniony o pół sekundy przyspiesza o 30%, spóźniony o 3 s skacze.
  const sp=nastawFilm(o,{d:50,v:2.5,czasFilmu:19.5,graj:true});assert.equal(sp.skok,null);assert.ok(Math.abs(sp.tempo-1.3)<1e-9)
  assert.equal(nastawFilm(o,{d:50,v:2.5,czasFilmu:17,graj:true}).skok,20)
  // Postój i pauza zatrzymują film; uchyb przez szew pętli liczy się krótszą drogą.
  assert.deepEqual([nastawFilm(o,{d:50,v:0,czasFilmu:20,graj:true}).pauza,nastawFilm(o,{d:50,v:3,czasFilmu:20,graj:false}).pauza],[true,true])
  assert.ok(Math.abs(nastawFilm(o,{d:1,v:2.5,czasFilmu:59.9,graj:true}).uchyb-.5)<1e-9)
})
test('odliczanie, zmiana tempa, pauza i wznowienie',()=>{
  const s=start(nowaSesja({trasa:PROSTA}))
  assert.equal(obraz(s).odliczanie,3)
  biegnij(s,3,{tryb:'symulacja',reczna:3});assert.deepEqual([s.faza,s.d,s.t],['bieg',0,0])
  // 10 s po 3 m/s i 10 s po 4 m/s to 70 m w 20 s.
  biegnij(s,10,{tryb:'symulacja',reczna:3});biegnij(s,10,{tryb:'symulacja',reczna:4})
  assert.deepEqual([Math.round(s.d*10)/10,s.t],[70,20])
  pauza(s);biegnij(s,15,{tryb:'symulacja',reczna:4})
  assert.deepEqual([s.faza,Math.round(s.d),s.czas.pauzy,obraz(s).predkosc],['pauza',70,15,0])
  wznow(s);biegnij(s,5,{tryb:'symulacja',reczna:4})
  const p=podsumowanie(zakoncz(s))
  assert.deepEqual([p.dystans.razem,p.czas.calkowity,p.czas.ruch,p.czas.pauzy,p.tempoSrednie],[90,40,25,15,278])
  assert.deepEqual(p.zdarzenia.map(z=>z.rodzaj),['start','pauza','wznowienie','koniec'])
  // Skończonej sesji nic już nie zmienia.
  krok(s,.5,{tryb:'symulacja',reczna:5});assert.equal(podsumowanie(s).dystans.razem,90)
  assert.throws(()=>krok(ruszona(),2,{tryb:'symulacja',reczna:1}),RangeError)
})
test('kilometry realne i symulowane liczą się osobno',()=>{
  const s=ruszona(),c=czujnikLab({szum:0})
  // 20 s z pomiarem 3 m/s, potem 10 s sterowania ręcznego 3 m/s.
  biegnij(s,20,x=>({tryb:'pomiar',pomiar:c.probka(x.t,3)}));biegnij(s,10,{tryb:'symulacja',reczna:3})
  const p=podsumowanie(zakoncz(s))
  assert.deepEqual([p.dystans.razem,p.dystans.realne,p.dystans.symulowane,p.dystans.udzialRealnych,p.doStatystyk.metry],[90,60,30,66.7,60])
  assert.match(p.doStatystyk.uwaga,/nie wchodzą do statystyk/)
  assert.equal(p.dystans.realne+p.dystans.symulowane,p.dystans.razem)
})
test('utrata pomiaru: 8 s podtrzymania jako metry symulowane, potem film staje; po odzyskaniu nic nie jest nadrabiane',()=>{
  const s=ruszona(),c=czujnikLab({szum:0})
  biegnij(s,10,x=>({tryb:'pomiar',pomiar:c.probka(x.t,3)}))
  assert.equal(Math.round(s.realne),30)
  c.wlacz(false)
  // Krok trwa 0,25 s. Ostatnia próbka została przyjęta w kroku kończącym się w 9,25 s: do 11,25 s to nadal pomiar, do 19,25 s podtrzymanie, potem postój.
  biegnij(s,1,x=>({tryb:'pomiar',pomiar:c.probka(x.t,3)}));assert.equal(s.faza,'bieg')
  biegnij(s,4,x=>({tryb:'pomiar',pomiar:c.probka(x.t,3)}));assert.deepEqual([s.faza,obraz(s).zrodlo],['utrata','symulacja'])
  biegnij(s,14,x=>({tryb:'pomiar',pomiar:c.probka(x.t,3)}))
  // Realne: 11,25 s × 3 m/s = 33,75 m. Symulowane: 8 s × 3 m/s = 24 m.
  assert.deepEqual([s.faza,s.v,s.realne,s.symulowane,s.d],['wstrzymana',0,33.75,24,57.75])
  biegnij(s,5,x=>({tryb:'pomiar',pomiar:c.probka(x.t,3)}));assert.equal(s.d,57.75)
  c.wlacz(true);biegnij(s,10,x=>({tryb:'pomiar',pomiar:c.probka(x.t,3)}))
  const p=podsumowanie(zakoncz(s))
  assert.deepEqual(s.zdarzenia.filter(z=>z.rodzaj!=='start'&&z.rodzaj!=='koniec').map(z=>z.rodzaj),['utrata pomiaru','film wstrzymany','pomiar odzyskany'])
  // Po odzyskaniu 10 s × 3 m/s = 30 m realnych. Dystans z czasu ciszy nie wraca.
  assert.deepEqual([p.dystans.realne,p.dystans.symulowane,p.dystans.razem,p.czas.calkowity],[63.8,24,87.8,44])
  assert.equal(s.zdarzenia.find(z=>z.rodzaj==='pomiar odzyskany').podtrzymano,24)
  // Bez pomiaru od 11,25 s do 34 s: 22,75 s (liczone krokami: 22,8 po zaokrągleniu), z czego postój od 19,25 s do 34 s.
  assert.deepEqual([s.czas.bezPomiaru,s.czas.postoj],[22.75,14.75])
  // Cisza w czasie pauzy nie jest utratą pomiaru.
  const q=ruszona(),k=czujnikLab({szum:0});biegnij(q,5,x=>({tryb:'pomiar',pomiar:k.probka(x.t,3)}));pauza(q);biegnij(q,30,{tryb:'pomiar'});wznow(q);biegnij(q,1,x=>({tryb:'pomiar',pomiar:k.probka(x.t,3)}))
  assert.deepEqual([q.faza,q.czas.bezPomiaru],['bieg',0])
})
test('trening strukturalny: kroki na czas i na dystans, ocena tempa, koniec po ostatnim kroku',()=>{
  const tr={id:'t',nazwa:'t',kroki:[{nazwa:'A',rodzaj:'praca',metry:100,tempo:{od:240,do:260}},{nazwa:'P',rodzaj:'przerwa',sekundy:10,tempo:null},{nazwa:'B',rodzaj:'praca',sekundy:20,tempo:{od:300,do:340}}]}
  const s=ruszona({trening:tr,prowadzacy:'lab-a'})
  // 100 m po 4 m/s (4:10/km, w celu) to 25 s; przerwa 10 s postoju; 20 s po 2,5 m/s (6:40/km, za wolno) to 50 m.
  biegnij(s,25,{tryb:'symulacja',reczna:4});assert.deepEqual([s.krok.nr,obraz(s).krok.nazwa],[1,'P'])
  biegnij(s,10,{tryb:'symulacja',reczna:0});assert.equal(obraz(s).krok.wobec,null)
  biegnij(s,10,{tryb:'symulacja',reczna:2.5});assert.deepEqual([obraz(s).krok.wobec,obraz(s).krok.zostalo.sekundy],['za wolno',10])
  biegnij(s,30,{tryb:'symulacja',reczna:2.5})
  const p=podsumowanie(s)
  assert.deepEqual([s.faza,p.czas.calkowity,p.dystans.razem,p.zdarzenia.at(-1).powod],['koniec',55,150,'trening wykonany'])
  assert.deepEqual(p.kroki.map(k=>[k.stan,k.sekundy,k.metry,k.tempo,k.wCelu]),[['wykonany',25,100,250,100],['wykonany',10,0,null,null],['wykonany',20,50,400,0]])
  // Prowadzący: 25 s po 4 m/s (środek 4:10/km), 10 s truchtu 8:00/km, 20 s po 3,125 m/s (5:20/km) = 100 + 20,8 + 62,5 m.
  assert.equal(p.prowadzacy.roznica,33.3)
  // Przerwana sesja oznacza resztę kroków jako pominięte.
  const u=ruszona({trening:tr});biegnij(u,5,{tryb:'symulacja',reczna:4});zakoncz(u)
  assert.deepEqual(podsumowanie(u).kroki.map(k=>k.stan),['przerwany','pominięty','pominięty'])
})
test('poziom przesuwa widełki, a czas treningu z odcinkami na dystans jest przedziałem',()=>{
  const t=TRENINGI.find(x=>x.id==='3x400')
  assert.deepEqual(naPoziomie(t,'lagodny').kroki[1].tempo,{od:286,do:308})
  assert.deepEqual(naPoziomie(t,'standard').kroki[1].tempo,t.kroki[1].tempo)
  assert.throws(()=>naPoziomie(t,'x'),RangeError)
  // 120 + 2 × 60 + 90 s kroków na czas, 1200 m w 4:15–4:35/km: 306–330 s. Przerwy to 120 s i nie są czasem treningu.
  assert.deepEqual(czasTreningu(t),{przerwy:120,calosc:null,zakres:{od:636,do:660}})
  assert.deepEqual(czasTreningu(TRENINGI.find(x=>x.id==='progresja')),{przerwy:0,calosc:540,zakres:null})
  assert.deepEqual(PROWADZACY.map(p=>p.id),['brak','lab-a','lab-b','lab-c'])
  assert.ok(PROWADZACY.every(p=>!/filip|kasia|wies/i.test(p.nazwa)))
})
test('Replay odtwarza przebieg z zapisu: dystans, fazy i źródła',()=>{
  const s=ruszona({prowadzacy:'lab-b'}),c=czujnikLab({szum:0})
  biegnij(s,10,x=>({tryb:'pomiar',pomiar:c.probka(x.t,3)}));pauza(s);biegnij(s,5,{tryb:'pomiar'});wznow(s);biegnij(s,10,{tryb:'symulacja',reczna:4});zakoncz(s)
  const r=replay(s.zapis)
  assert.equal(r.czasTrwania,25)
  assert.deepEqual([Math.round(r.w(5).d),r.w(12).faza,Math.round(r.w(12).d),Math.round(r.w(20).d),r.w(20).zrodlo,Math.round(r.w(99).d)],[15,'pauza',30,50,'symulacja',70])
  assert.deepEqual(r.pasma().map(p=>p.rodzaj),['postój','pomiar','pauza','symulacja'])
  assert.ok(r.w(20).p>0)
  assert.throws(()=>replay([]),RangeError)
  assert.equal(podsumowanie(s).kontrakt,KONTRAKT)
})
test('czujnik laboratoryjny daje jedną próbkę na sekundę i jest powtarzalny',()=>{
  const a=czujnikLab({ziarno:3}),b=czujnikLab({ziarno:3}),x=[],y=[]
  for(let t=0;t<10;t+=.25){const p=a.probka(t,3),q=b.probka(t,3);if(p!==undefined)x.push(p);if(q!==undefined)y.push(q)}
  assert.equal(x.length,10);assert.deepEqual(x,y);assert.ok(x.every(v=>Math.abs(v-3)<=.09001))
})
