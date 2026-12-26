import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'
import {podsumuj,segmenty,opisBudowy,odcinkiZBudowy,sprawdzBudowe,typBudowy} from './trening.mjs'
import {czytajTrening} from './trening-tekst.mjs'
import {rozpisz} from './odcinki.mjs'

const WZOR='3 km spokojnie + 3 × (4 × 400 m po 78–80 s, przerwa 200 m truchtu między powtórzeniami), przerwa między seriami 3 min + 2 km schłodzenia.'
const wczytaj=t=>{const r=czytajTrening(t);assert.ok(r.ok,t+' → '+r.niezrozumiane.join(' | '));return r.budowa}

test('trening trenera zapisany słowami: seria w serii, zakres czasu, dwie różne przerwy i sumy bez zgadywania',()=>{
  const r=czytajTrening(WZOR),b=r.budowa
  assert.deepEqual(b,{kroki:[{rodzaj:'Spokojny',metry:3000},{powtorz:3,kroki:[{powtorz:4,kroki:[{rodzaj:'Interwał',metry:400,cel:{miara:'czas',od:78,do:80}}],przerwa:{rodzaj:'Trucht',metry:200}}],przerwa:{rodzaj:'Przerwa',sekundy:180}},{rodzaj:'Schłodzenie',metry:2000}]})
  assert.deepEqual([r.niezrozumiane,r.zalozenia],[[],['Przerwę bez podanej formy czytam jako postój, bez dystansu.']])
  const p=podsumuj(b)
  // 3000 + 3×4×400 + 3×3×200 + 2000. Przerw jest o jedną mniej niż powtórzeń, w każdej serii osobno.
  assert.deepEqual(p.dystans,{od:11600,do:11600,pelne:true})
  assert.deepEqual([p.glowna.dystans.od,p.glowna.zPrzerwami.od,p.powtorzen],[4800,6600,12])
  assert.deepEqual(p.glowna.czas,{od:936,do:960,pelne:true})
  // Czasu truchtu i spokojnych kilometrów nikt nie podał, więc suma jest dolną granicą i mówi, czego brakuje.
  assert.deepEqual(p.czas,{od:1296,do:1320,pelne:false,bez:['Spokojny 3 km','Trucht 200 m','Schłodzenie 2 km']})
  assert.deepEqual([p.odpoczynek.od,p.odpoczynek.pelne,p.obciazenie,p.szacunek],[360,false,null,null])
  // Ze spokojnym tempem osoby powstaje osobny szacunek: 6800 m po 5:00/km. Zadane sumy zostają takie same.
  const z=podsumuj(b,{spokojne:300,waga:4.5})
  assert.deepEqual([z.czas,z.szacunek.czas.od,z.szacunek.czas.do,z.obciazenie],[p.czas,1296+2040,1320+2040,{od:250,do:252,szacunek:true}])
})

test('czytanie słów: zapisy z praktyki, a czego nie rozumiemy, to stoi w odpowiedzi dosłownie',()=>{
  const para=[['2 km rozgrzewki, 6x1 km @ 3:40-3:45 p. 90 s trucht, 2 km schłodzenia','2 km rozgrzewki + 6 × 1 km tempo 3:40–3:45/km, przerwa 90 s truchtu + 2 km schłodzenia'],
    ['10 x 30/30','10 × 30 s, przerwa 30 s truchtu'],['fartlek 10x1 min szybko / 1 min wolno','10 × 1 min fartleku, przerwa 1 min truchtu'],
    ['5 km BC1 + 5x100 m przebieżki p. 100 m','5 km spokojnie „BC1” + 5 × 100 m przebieżki, przerwa 100 m truchtu'],
    ['2 x 6 x 200 m po 32-33 s, przerwa 200 m trucht, przerwa między seriami 5 min','2 × (6 × 200 m w 32–33 s, przerwa 200 m truchtu), przerwa między seriami 5 min postoju'],
    ['5x1000 po 3:40, przerwa 2 min','5 × 1 km w 3:40, przerwa 2 min postoju'],['progresja 6 km od 5:00 do 4:30','6 km progresji tempo od 5:00 do 4:30/km'],
    ['1:30 h spokojnie','90 min spokojnie'],['40 min spokojnie, tętno 130–145','40 min spokojnie tętno 130–145'],['12 km w strefie 2','12 km biegu strefa 2'],
    ['3x10 min 250-260 W, przerwa 5 min','3 × 10 min 250–260 W, przerwa 5 min postoju'],['20 min rozgrzewki; 5 x 3 min pod górę RPE 8, przerwa 2 min trucht','20 min rozgrzewki + 5 × 3 min podbiegu RPE 8, przerwa 2 min truchtu'],
    ['piramida 200-400-200 m, przerwa 200 m truchtu','200 m + 200 m truchtu + 400 m + 200 m truchtu + 200 m'],['10 km 85-90% prędkości progowej','10 km biegu 85–90% prędkości progowej']]
  for(const [t,opis] of para)assert.equal(opisBudowy(wczytaj(t)),opis,t)
  // Opis wczytany z powrotem daje tę samą budowę. Same „200 m” na najwyższym poziomie to bieg, bo słowo odcinka zostało w piramidzie.
  for(const [t] of para.filter(([t])=>!t.startsWith('piramida')).concat([[WZOR]])){const b=wczytaj(t);assert.deepEqual(wczytaj(opisBudowy(b)),b,t)}
  for(const [t,co] of [['4 km spokojnie, w tym 6x20 s',/6 × 20/],['zrób co chcesz',/zrób co chcesz/],['8 x 400 m bokiem',/bokiem/],['3 x (400 m',/nawias/],['bieg',/bieg/],['',null]]){
    const r=czytajTrening(t)
    assert.equal(r.ok,false,t)
    if(co)assert.match(r.niezrozumiane.join(' '),co,t)
  }
  assert.match(czytajTrening('15 km w tempie maratonu').zalozenia.join(),/nie podaje liczby/)
  // „Po 4:00” przy dwóch kilometrach mogłoby być czasem całości (2:00/km jest możliwe), przy pięciu już nie.
  assert.deepEqual(wczytaj('5 km po 4:00').kroki[0].cel,{miara:'tempo',od:240,do:240})
})

test('budowa: granice, zakresy, procenty progowe i segmenty do narysowania',()=>{
  for(const [zly,co] of [[{kroki:[]},''],[{kroki:[{rodzaj:'Skok',metry:100}]},''],[{kroki:[{rodzaj:'Bieg',metry:100,sekundy:20}]},''],[{kroki:[{rodzaj:'Bieg',metry:1000,cel:{miara:'czas',od:60,do:70}}]},'1:00/km jest niemożliwe'],
    [{kroki:[{rodzaj:'Bieg',metry:1000,cel:{miara:'tempo',od:300,do:240}}]},'zakres na odwrót'],[{kroki:[{powtorz:1,kroki:[{rodzaj:'Bieg',metry:1}]}]},''],[{kroki:[{powtorz:2,kroki:[{rodzaj:'Bieg',metry:1}],przerwa:{rodzaj:'Interwał',metry:1}}]},''],
    [{kroki:[{powtorz:2,kroki:[{powtorz:2,kroki:[{powtorz:2,kroki:[{powtorz:2,kroki:[{rodzaj:'Bieg',metry:1}]}]}]}]}]},'za głęboko'],[{kroki:[{powtorz:100,kroki:[{powtorz:100,kroki:[{rodzaj:'Bieg',metry:1}]}]}]},'za długo'],
    [{kroki:[{rodzaj:'toString',metry:1}]},''],[{kroki:[{rodzaj:'Bieg',metry:1,cel:{miara:'constructor',od:1,do:1}}]},''],[{kroki:[{rodzaj:'Bieg',metry:1,uwagi:'a\nb'}]},'']])assert.throws(()=>sprawdzBudowe(zly),{kod:400},co+JSON.stringify(zly))
  const b={kroki:[{rodzaj:'Bieg',metry:10000,cel:{miara:'procentTempa',od:80,do:100}}]}
  assert.equal(podsumuj(b).czas.pelne,false,'bez tempa progowego osoby procent nie jest tempem')
  assert.deepEqual(podsumuj(b,{prog:240}).czas,{od:2400,do:3000,pelne:true})
  assert.deepEqual(podsumuj({kroki:[{rodzaj:'Bieg',sekundy:600,cel:{miara:'predkosc',od:12,do:15}}]}).dystans,{od:2000,do:2500,pelne:true})
  const s=segmenty(wczytaj(WZOR))
  // 3 km, dwanaście odcinków, dziewięć truchtów, dwie przerwy między seriami, 2 km.
  assert.deepEqual([s.length,s.filter(x=>x.rola==='przerwa').length,s.at(-2).miejsce],[25,11,[[3,3],[4,4]]])
  assert.ok(Math.abs(s.reduce((n,x)=>n+x.szerokosc,0)-1)<1e-3&&s.every(x=>x.szerokosc>0))
  assert.ok(s.every(x=>x.umowna),'bez pełnego czasu szerokości są umowne')
  assert.equal(segmenty({kroki:[{rodzaj:'Bieg',metry:1000}]})[0].poziom,null,'nie zadano intensywności')
  assert.deepEqual(['10 km spokojnie','6x1 km p. 2 min','2 km rozgrzewki + 5 km spokojnie + 6x100 m przebieżki','4 km tempo 4:00 + 6x100 m przebieżki','20 min progresji + 5 x 1 min pod górę'].map(t=>typBudowy(wczytaj(t))),['Spokojny bieg','Interwały','Rytmy','Rytmy','Trening mieszany'])
})

test('płaska lista dla pomiarów, pliku i zegarka zgadza się z budową co do metra i sekundy',()=>{
  const l=odcinkiZBudowy(wczytaj(WZOR)),r=rozpisz(l)
  assert.deepEqual([l.length,r.metry,r.sekundy],[7,11600,360])
  assert.deepEqual(l[1],{rodzaj:'Interwał',metry:400,powtorzenia:4,przerwa:200,tempo:195,tempoDo:200})
  assert.deepEqual(l[2],{rodzaj:'Przerwa',sekundy:180,powtorzenia:1,przerwa:0,tempo:null})
  // Zakres w s/km zaokrąglamy na zewnątrz, żeby nie zawęzić tego, co zadał trener.
  assert.deepEqual([odcinkiZBudowy(wczytaj('5 x 300 m po 55-56 s, przerwa 1 min'))[0].tempo,odcinkiZBudowy(wczytaj('5 x 300 m po 55-56 s, przerwa 1 min'))[0].tempoDo],[183,187])
  assert.throws(()=>odcinkiZBudowy({kroki:[{rodzaj:'Bieg'}]}),/dystansu albo czasu/)
})

test('plan: struktura od trenera i zawodnika przechodzi przez zapis, zmianę, kopię, szkic, restart i drugą osobę',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s,ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener'),budowa=wczytaj(WZOR),PT='2026-12-25'
  const q={cel:'ania',id:null,wersja:0,data:PT,typ:'Interwały',metry:null,budowa}
  await ok('zlecBieg',q,piotr)
  assert.equal((await ok('zlecBieg',q,piotr)).ponowienie,true)
  const j=(await ok('tydzienPlanu',{},ania)).jednostki.find(w=>w.data===PT)
  assert.deepEqual([j.metry,j.budowa,j.odcinki.length,j.cel],[11600,budowa,7,{metry:11600,sekundy:360}])
  // Ekran nie może podać sum innych niż budowa ani dopisać do niej własnych odcinków.
  assert.equal(await x.st('zlecBieg',{...q,wersja:1,metry:5000,odcinki:[{rodzaj:'Bieg',metry:5000,powtorzenia:1,przerwa:0,tempo:null}]},piotr),400)
  assert.equal(await x.st('zlecBieg',{...q,wersja:1,budowa:{kroki:[{rodzaj:'Bieg'}]}},piotr),400)
  // Zmiana samych uwag w strukturze to też nowa wersja.
  const nowa=structuredClone(budowa);nowa.kroki[0].uwagi='po lesie'
  await ok('zlecBieg',{...q,id:1,wersja:1,budowa:nowa},piotr)
  assert.equal((await ok('tydzienPlanu',{},ania)).jednostki.find(w=>w.data===PT).budowa.kroki[0].uwagi,'po lesie')
  await ok('przesunTrening',{id:1,wersja:2,data:'2026-12-26'},ania)
  await ok('wlasnyTrening',{id:null,wersja:0,data:'2026-12-27',typ:'Spokojny bieg',metry:null,budowa:wczytaj('10 km spokojnie, tętno 130-145')},ania)
  // Rower ma własną strukturę, ale nie dostaje kilometrów biegowych.
  await ok('wlasnyTrening',{id:null,wersja:1,data:'2026-12-27',typ:'Rower',metry:null,minuty:60,budowa:wczytaj('20 km spokojnie + 3 x 5 min 250 W, przerwa 5 min')},ania)
  await x.restart()
  const a2=await x.wejdz('ania'),p2=await x.wejdz('piotr','trener'),l=(await ok('tydzienPlanu',{},a2)).jednostki
  assert.deepEqual(l.map(w=>[w.data,w.typ,w.metry,!!w.budowa]),[['2026-12-26','Interwały',11600,true],['2026-12-27','Spokojny bieg',10000,true],['2026-12-27','Rower',null,true]])
  assert.deepEqual((await ok('raportTreningow',{od:PT,do:'2026-12-27'},a2)).grupy.bieg.plan.metry,21600)
  await ok('kopiujBiegi',{cel:'ania',wersja:3,id:[1],dni:7,doKogo:[{cel:'ela',wersja:0}]},p2)
  assert.deepEqual((await ok('tydzienPlanu',{od:'2026-12-28'},await x.wejdz('ela'))).jednostki.map(w=>[w.data,w.budowa.kroki[0].uwagi]),[['2027-01-02','po lesie']])
  const ID='1'.repeat(32),sz=await ok('nowySzkic',{id:ID,nazwa:'Serie'},p2)
  const w=await ok('jednostkaSzkicu',{id:ID,wersja:sz.wersja,nr:null,jednostka:{dzien:0,typ:'Interwały',metry:null,budowa}},p2)
  assert.deepEqual([w.metry,w.jednostki[0].budowa],[11600,budowa])
})
