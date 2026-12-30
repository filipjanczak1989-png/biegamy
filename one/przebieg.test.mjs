import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {czytajPrzebieg,przebieg,miary,kilometry,okrazenia,najlepsze,trimp,czasWStrefach,roznice,drzewo} from './przebieg.mjs'
import {podzial,analizaInterwalow,planIWykonanie} from './interwaly.mjs'
import {swiatPrzebiegu,interwaly,doFit,doGpx,doTcx} from './swiat-przebieg.mjs'
const blisko=(a,b,o,t='')=>assert.ok(Math.abs(a-b)<=o,t+' '+a+' wobec '+b)
const odczyt=(b,nr=0)=>przebieg(czytajPrzebieg(b),nr)

test('Ten sam bieg z FIT, GPX i TCX ma te same liczby, a plik mówi, skąd jest dystans',()=>{
  const s=swiatPrzebiegu([{s:1800,v:3},{s:600,v:3.5}]),d=s.probki.at(-1).d
  const [f,g,t]=[doFit(s),doGpx(s),doTcx(s)].map(b=>odczyt(b))
  for(const p of [f,g,t]){
    assert.equal(p.czas,2400)
    blisko(p.metry,d,d*.002,p.format)
    const m=miary(p)
    blisko(m.tempo,2400/d*1000,1)
    blisko(m.tetno.srednia,s.probki.reduce((n,x)=>n+x.tetno,0)/s.probki.length,.5)
    blisko(m.kadencja.srednia,s.probki.reduce((n,x)=>n+x.kad,0)/s.probki.length,1)
  }
  assert.deepEqual([f,g,t].map(p=>p.dystans),['urządzenie','ślad GPS','urządzenie'])
  assert.equal(f.utc,s.utc)
  assert.equal(f.dyscyplina,'bieg')
})
test('Czas ruchu bez postoju: stoper z zegarka i stanie w miejscu bez zatrzymania',()=>{
  const a=odczyt(doFit(swiatPrzebiegu([{s:600,v:3},{s:90,stop:true},{s:600,v:3}],{szum:0})))
  assert.deepEqual([a.czas,Math.round(miary(a).ruch),a.przerwy.length,a.przerwy[0].skad,a.stoper],[1290,1200,1,'stoper',1200])
  blisko(miary(a).tempo,1000/3,1)
  blisko(miary(a).tempoCalkowite,1290/3.6,1)
  const b=odczyt(doFit(swiatPrzebiegu([{s:600,v:3},{s:45,v:0},{s:600,v:3}],{szum:0})))
  assert.deepEqual([b.przerwy.length,b.przerwy[0].skad],[1,'brak ruchu'])
  blisko(miary(b).ruch,1200,2)
  // Światła przez pięć sekund to nie przerwa.
  assert.equal(odczyt(doFit(swiatPrzebiegu([{s:600,v:3},{s:5,v:0},{s:600,v:3}]))).przerwy.length,0)
})
test('Brak pomiaru to brak liczby: bez tętna, bez GPS, bieżnia, plik bez strefy czasowej',()=>{
  const bez=miary(odczyt(doGpx(swiatPrzebiegu([{s:900,v:3}],{tetno:false}))))
  assert.deepEqual([bez.tetno,bez.moc,bez.kadencja],[null,null,null])
  const biezn=odczyt(doTcx(swiatPrzebiegu([{s:900,v:3}],{gps:false,wysokosc:false})))
  assert.deepEqual([biezn.slad,biezn.ma.wysokosc,miary(biezn).wGore],[false,false,null])
  assert.match(biezn.uwagi.join(),/nie ma śladu GPS/)
  blisko(biezn.metry,2700,60)
  const strefa=odczyt(doGpx(swiatPrzebiegu([{s:900,v:3}]),{strefa:false}))
  assert.equal(strefa.utc,null)
  assert.match(strefa.uwagi.join(),/strefy czasowej/)
})
test('Pusty, urwany, podmieniony i niebezpieczny plik kończą się zdaniem, a nie awarią',()=>{
  const s=swiatPrzebiegu([{s:60,v:3}]),f=doFit(s),g=new TextDecoder().decode(doGpx(s)),e=t=>new TextEncoder().encode(t)
  for(const b of [new Uint8Array(),f.slice(0,200),f.map((x,i)=>i===300?x^1:x),e(g.slice(0,900)),e('<html><body>to nie jest trening, tylko strona</body></html>'),e(g.replace('<gpx','<!DOCTYPE x [<!ENTITY a "b">]><gpx')),e('<gpx version="1.1"><rte><rtept lat="1" lon="1"/></rte></gpx>')])
    assert.throws(()=>przebieg(czytajPrzebieg(b)),x=>x.kod===400&&x.message.length>10)
  assert.throws(()=>drzewo('<a>'.repeat(60)),{kod:400})
})
test('Skok GPS zostaje opisany i nie robi rekordu',()=>{
  const s=swiatPrzebiegu([{s:1200,v:3}],{szum:0}),czyste=najlepsze(odczyt(doGpx(s)),[1000])[0]
  blisko(czyste.czas,333.3,1.5)
  s.probki[600].lat+=.01
  const p=odczyt(doGpx(s))
  assert.match(p.uwagi.join(),/przeskoczyła/)
  blisko(najlepsze(p,[1000])[0].czas,333.3,1.5)
})
test('Kilometry sumują się do całości, a ostatni jest oznaczony jako niepełny',()=>{
  const p=odczyt(doFit(swiatPrzebiegu([{s:1500,v:3},{s:60,stop:true},{s:500,v:3.4}]))),k=kilometry(p)
  assert.equal(k.length,7)
  blisko(k.reduce((n,x)=>n+x.metry,0),p.metry,.5)
  blisko(k.reduce((n,x)=>n+x.czas,0),p.czas,.5)
  assert.deepEqual(k.map(x=>!!x.niepelny),[false,false,false,false,false,false,true])
})
test('Najlepszy odcinek leży tam, gdzie był najszybszy bieg, z postojem w środku liczonym jako czas',()=>{
  const p=odczyt(doFit(swiatPrzebiegu([{s:900,v:2.8},{s:250,v:4},{s:900,v:2.8}],{szum:0}))),[a,b]=najlepsze(p,[400,1000])
  blisko(a.czas,100,1);blisko(b.czas,250,1);blisko(b.od,900,2)
  assert.deepEqual(najlepsze(p,[50000]),[])
  const stoi=odczyt(doFit(swiatPrzebiegu([{s:200,v:4},{s:100,v:0},{s:200,v:4}],{szum:0})))
  blisko(najlepsze(stoi,[1500])[0].czas,475,2)
})
test('Przewyższenie bez szumu wysokości, nachylenie z odcinka',()=>{
  const p=odczyt(doFit(swiatPrzebiegu([{s:1000,v:3}],{szum:0,gora:t=>100+t*.09+(t%2)*.6}))),m=miary(p)
  blisko(m.wGore,90,3);assert.equal(m.wDol,0)
  blisko(p.probki[500].nach,3,.8)
})
test('Rower i bieg w jednym pliku to dwie części, każda ze swoim dystansem',()=>{
  const r=swiatPrzebiegu([{s:1800,v:8}],{kadencja:false}),b=swiatPrzebiegu([{s:900,v:3.5}],{utc:r.utc+1900e3,ziarno:3})
  const plik=czytajPrzebieg(doFit([{...r,sport:2},{...b,sport:1}]))
  assert.deepEqual(plik.czesci.map(x=>x.dyscyplina),['rower','bieg'])
  blisko(przebieg(plik,1).metry,3150,40);blisko(przebieg(plik,0).metry,14400,150)
})
test('TRIMP i strefy na przykładzie policzonym ręcznie',()=>{
  // 60 min z tętnem 150, spoczynkowe 50, maksymalne 200: rezerwa 2/3, 60 × 2/3 × 0,64 × e^(1,92 × 2/3) = 92,07.
  const p={czas:3600,metry:null,przerwy:[],ma:{},probki:Array.from({length:3601},(_,t)=>({t,tetno:150}))}
  blisko(trimp(p,{maks:200,spoczynkowe:50}).trimp,25.6*Math.exp(1.28),.1)
  assert.equal(trimp({...p,probki:p.probki.map((x,i)=>i%2?x:{t:x.t})},{maks:200,spoczynkowe:50}).stan,'za mało danych')
  assert.throws(()=>trimp(p,{maks:60,spoczynkowe:50}),{kod:400})
  assert.deepEqual(czasWStrefach(p,'tetno',[120,140,160,180]),{strefy:[0,0,3600,0,0],bez:0})
})
test('Interwały: ten sam podział z kroków zegarka, z okrążeń i z samego tempa',()=>{
  const s=swiatPrzebiegu(interwaly({ile:6,s:220,v:4.5,przerwa:120}))
  const z=[doFit(s,{kroki:true}),doFit(s),doGpx(s)].map(b=>podzial(odczyt(b)))
  assert.deepEqual(z.map(x=>x.skad),['kroki zegarka','okrążenia','tempo'])
  for(const x of z){
    assert.equal(x.powtorzenia.length,6,x.skad)
    for(const y of x.powtorzenia){blisko(y.czas,220,8,x.skad);blisko(y.tempo,222.2,5,x.skad)}
    assert.equal(x.powtorzenia.filter(y=>y.przerwa).length,5)
    blisko(x.powtorzenia[0].przerwa.czas,120,8)
    assert.ok(x.powtorzenia[0].przerwa.spadek>20)
    assert.ok(x.rozgrzewka&&x.schlodzenie)
  }
})
test('Równy bieg i bieg z narastającym tempem to nie interwały',()=>{
  for(const k of [[{s:3600,v:3}],[{s:3000,v:2.8,vDo:3.6}],[{s:1800,v:2.9},{s:300,v:4},{s:900,v:2.9}]])assert.equal(podzial(odczyt(doGpx(swiatPrzebiegu(k)))),null)
})
test('Odpowiedzi na sześć pytań wynikają z liczb, a hipoteza stoi osobno',()=>{
  const zrob=(zmiana,o={})=>podzial(odczyt(doFit(swiatPrzebiegu(interwaly({ile:6,s:220,v:4.6,zmiana,...o}),{szum:0}))))
  const zwalnia=analizaInterwalow(zrob(-.02),{cel:{od:215,do:225}}),n=Object.fromEntries(zwalnia.pytania.map(x=>[x.pytanie,x]))
  // Prędkości 4,6 × (1 − 0,02 i): tempa 217,4, 221,8, 226,5, 231,3, 236,3, 241,5.
  assert.deepEqual([zwalnia.najlepsze,zwalnia.najslabsze],[1,6])
  blisko(zwalnia.nachylenie,4.8,.4)
  assert.deepEqual(zwalnia.powtorzenia.map(x=>Math.sign(Math.round(x.wobecCelu))),[0,0,1,1,1,1])
  assert.match(n['Czy początek był za szybki?'].obserwacja,/szybsze od średniej/)
  assert.match(n['Czy początek był za szybki?'].hipoteza,/mógł/)
  assert.match(n['Czy tempo zgadzało się z założeniem?'].obserwacja,/2 z 6\. Wolniej: 4/)
  assert.match(n['Czy końcówka zwolniła?'].obserwacja,/^Tak/)
  assert.match(n['Jak wyglądały przerwy?'].obserwacja,/2:00/)
  const rowno=analizaInterwalow(zrob(0),{poprzednie:zwalnia})
  assert.match(rowno.pytania.find(x=>x.pytanie.startsWith('Czy końcówka')).obserwacja,/^Nie/)
  assert.match(rowno.pytania.find(x=>x.pytanie.startsWith('Czy jest lepiej')).obserwacja,/szybsze o 1\d s\/km/)
  // Kilometr obok czterystu metrów nie daje się porównać.
  assert.match(analizaInterwalow(zrob(0,{s:87}),{poprzednie:rowno}).pytania.at(-1).obserwacja,/za bardzo się różnią/)
  assert.doesNotMatch(JSON.stringify([zwalnia,rowno]),/kontuzj|przetrenow|chor|serce/i)
})
test('Plan obok wykonania tylko przy zgodnej liczbie powtórzeń',()=>{
  const w=podzial(odczyt(doFit(swiatPrzebiegu(interwaly({ile:5,s:222,v:4.5}),{szum:0})))),o=n=>[{rodzaj:'Rozgrzewka',metry:3000,powtorzenia:1},{rodzaj:'Interwał',metry:1000,powtorzenia:n,tempo:220}]
  assert.deepEqual(planIWykonanie(o(6),w),{zgodne:false,plan:6,jest:5})
  const z=planIWykonanie(o(5),w)
  assert.equal(z.pary.length,5);blisko(z.pary[0].dlugosc,0,.02)
  assert.equal(planIWykonanie([{rodzaj:'Bieg',metry:5000,powtorzenia:1}],w),null)
})
test('Porównanie fragmentów i dwunastogodzinny plik w rozsądnym czasie',()=>{
  const p=odczyt(doFit(swiatPrzebiegu([{s:1200,v:3},{s:1200,v:3.3}],{szum:0,dryf:.1}))),r=roznice(miary(p,0,1200),miary(p,1200,2400))
  blisko(r.tempo,303-333.3,1.5);assert.ok(r.tetno>5);assert.equal(r.moc,null)
  const s=swiatPrzebiegu(Array.from({length:24},(_,i)=>i%2?{s:120,v:0}:{s:3480,v:2.4})),b=doGpx(s),t=performance.now(),d=odczyt(b)
  kilometry(d);najlepsze(d,[1000,5000,10000,42195,50000]);podzial(d)
  assert.equal(d.przerwy.length,12)
  assert.ok(performance.now()-t<6000,'za wolno: '+(performance.now()-t))
})
test('Analiza przebiegu niczego nie wysyła i nie zapisuje',()=>{
  for(const n of ['przebieg.mjs','interwaly.mjs'])assert.doesNotMatch(readFileSync(new URL(n,import.meta.url),'utf8'),/fetch\(|localStorage|indexedDB|XMLHttp|WebSocket|sendBeacon|document\.|api\(/)
})
test('Profil samej trasy z GPX: długość, podejścia odcinkami, brak wysokości to nie zero',async()=>{
  const {profilTrasy}=await import('./przebieg.mjs'),g=(ele,n=201)=>new TextEncoder().encode('<?xml version="1.0"?><gpx><rte>'+Array.from({length:n},(_,i)=>`<rtept lat="${50+i*50/111194.93}" lon="20">${ele?`<ele>${i<=100?i:200-i}</ele>`:''}</rtept>`).join('')+'</rte></gpx>')
  const p=profilTrasy(g(true),5000)
  // 200 odcinków po 50 m, najpierw 100 m w górę, potem 100 m w dół. Próg 3 m zostawia najwyżej jeden stopień.
  assert.ok(Math.abs(p.metry-10000)<=2&&Math.abs(p.wGore-100)<=3&&Math.abs(p.wDol-100)<=3,JSON.stringify(p))
  assert.equal(p.odcinki[0].wDol,0)
  assert.deepEqual([profilTrasy(g(false)).wGore,profilTrasy(g(false)).odcinki[0].wGore],[null,null])
  assert.throws(()=>profilTrasy(new TextEncoder().encode('<gpx></gpx>')),{kod:400})
})

// Cloud II, 7b8c3dae: przy przerwie w staniu rozgrzewka i schłodzenie wchodziły do powtórzeń, a bieg z różnicą temp 10% dostawał siedem „powtórzeń” razem z przerwami.
test('okrążenia ręczne: rozgrzewka i przerwy nie są powtórzeniami',()=>{
  const dziel=o=>{const l=interwaly(o).map(x=>({...x,lap:true}));return podzial(przebieg(czytajPrzebieg(doFit(swiatPrzebiegu(l,{ziarno:11})),'bieg.fit')))}
  const stoi=dziel({ile:5,s:240,v:1000/240,przerwa:90,trucht:0})
  assert.deepEqual([stoi.skad,stoi.powtorzenia.length],['okrążenia',5])
  for(const x of stoi.powtorzenia)assert.ok(Math.abs(x.metry-1000)<15&&Math.abs(x.czas-240)<3)
  assert.equal(dziel({ile:4,s:360,v:1000/285,przerwa:120,trucht:1000/315}),null,'nie wiem, jak był podzielony')
  // Rozgrzewka i schłodzenie po dwa okrążenia tej samej długości co powtórzenia. Skrajnego okrążenia nie zdradza wtedy długość, tylko tempo.
  const spokojne=[{s:240,v:2.7,lap:true},{s:240,v:2.7,lap:true}],serie=[1,2,3,4,5].flatMap(n=>[{s:240,v:1000/240,lap:true},...(n<5?[{s:90,v:0,lap:true}]:[])])
  const w=podzial(przebieg(czytajPrzebieg(doFit(swiatPrzebiegu([...spokojne,...serie,...spokojne],{ziarno:11})),'bieg.fit')))
  assert.equal(w?.powtorzenia.length,5)
  for(const x of w.powtorzenia)assert.ok(Math.abs(x.metry-1000)<15)
  assert.equal(dziel({ile:6,s:220,v:1000/240,przerwa:120,trucht:2.4}).powtorzenia.length,6)
})
