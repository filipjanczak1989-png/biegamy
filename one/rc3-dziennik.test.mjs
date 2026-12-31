import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {swiat} from './convergence/swiat-fit.mjs'
import {dane,laboratoriumFit} from './dane.mjs'
import {klub} from './klub.mjs'
import {czytajFit,kroki,probnyHash,proponuj} from './lapy.mjs'
import {platforma} from './platforma.mjs'
import {probaFit} from './syntetyczny-fit.mjs'
import {opisPodobnych} from './widok-fit.mjs'

// Drugi trening dnia w dzienniku One. Podobny wpis to pytanie, a nie odmowa: odpowiedź „osobny” zapisuje trening i zostaje przy nim na zawsze.
const H=3600000,DZIEN=Date.parse('2026-03-03T00:00:00Z'),TAK={osobny:true}
function proba(t){
  const plik=join(mkdtempSync(join(tmpdir(),'one-dwa-')),'klub.db')
  let x
  const restart=()=>{
    x?.k.zamknij()
    const k=klub(plik,laboratoriumFit),p=platforma(dane,Date.now,null,null,k.korekty,k.wyniki,k.importy.odczyt),a=p.otworz('b2','bm','zawodnik'),stan=()=>p.wykonaj(a,'porownaj')
    return x={k,p,a,trener:p.otworz('demo','bm','trener'),stan,restart,
      telefon:(id,od,metry,czas,opcje)=>k.importy.telefon(p,a,{id,utc:DZIEN+od*H,strefa:'Europe/Warsaw',metry,czas,ruch:czas},opcje),
      gpx:(od,metry,czas,dodatek={})=>k.importy.gpx(p,a,{lapy:[segment(DZIEN+od*H,metry,czas)],wersja:stan().wersja,potwierdzam:true,...dodatek}),
      reczny:(od,metry,czas,dodatek={})=>k.importy.reczny(p,a,{utc:DZIEN+od*H,metry,czas,wersja:stan().wersja,potwierdzam:true,...dodatek}),
      // Wpis z ręki przeniesiony z BiegaMy.run: znamy dzień i dystans, godzina nic nie znaczy.
      zReki:(id,metry,czas)=>k.importy.zrodlo(p,a,'biegamy',[{id,utc:DZIEN+12*H,strefa:'Europe/Warsaw',metry,czas,ruch:null,zrodlo:'recznie'}]),
      zegarek:(id,od,metry,czas)=>k.importy.zrodlo(p,a,'intervals',[{id,utc:DZIEN+od*H,strefa:'Europe/Warsaw',metry,czas,ruch:czas,zrodlo:'sprzet'}])[0],
      popraw:q=>k.koryguj(p,a,{wersja:stan().wersja,...q}),metry:()=>stan().wpisy.map(w=>w.metry).sort((a,b)=>a-b)}
  }
  t.after(()=>x.k.zamknij())
  return restart()
}
const segment=(utc,metry,czas)=>[(utc-Date.UTC(1989,11,31))/1000,czas*1000,null,metry*100,null,null,null,null,null]
const podobny=(dostawca,wpis,metry)=>e=>{assert.deepEqual([e.kod,e.kolizje],[409,[{dostawca,wpis,dzien:'2026-03-03',metry}]]);return true}

test('dwa równe treningi z urządzeń, rano i wieczorem, wchodzą bez pytania z każdego źródła',t=>{
  const x=proba(t)
  x.telefon('rano',6,10000,3300)
  assert.equal(x.zegarek('i1',11,10000,3300).stan,'zapisana')
  x.gpx(18,10000,3300)
  assert.deepEqual([x.metry(),x.stan().wpisy.some(w=>w.decyzja)],[[10000,10000,10000],false])
  assert.throws(()=>x.telefon('ten-sam',18.01,10050,3290),e=>e.kod===409&&e.kolizje[0].dostawca==='gpx','drugie urządzenie na tej samej trasie to pytanie, a nie cichy drugi zapis')
  assert.equal(x.metry().length,3)
})

test('ten sam bieg z zegarem przestawionym o godzinę: każde źródło pyta, odpowiedź zostaje, a do niej nic się nie liczy dwa razy',t=>{
  const x=proba(t),zegar=(dostawca,wpis,n)=>e=>{assert.deepEqual([e.kod,e.kolizje],[409,[{dostawca,wpis,dzien:'2026-03-03',metry:10000,zegar:n}]]);return true}
  x.telefon('rano',6,10000,3300)
  assert.throws(()=>x.gpx(7,10040,3305),zegar('telefon','rano',1));assert.throws(()=>x.gpx(8,10040,3305),zegar('telefon','rano',2))
  const k=x.zegarek('i1',5,10030,3310);assert.deepEqual([k.stan,k.kolizje],['kolizja',[{dostawca:'telefon',wpis:'rano',dzien:'2026-03-03',metry:10000,zegar:1}]]);assert.deepEqual(x.metry(),[10000])
  // Dwa takie same biegi godzina po godzinie: osoba mówi, że to osobny trening, i nikt nie pyta drugi raz.
  const {id}=x.gpx(7,10040,3305,TAK);assert.deepEqual(x.metry(),[10000,10040]);assert.equal(x.gpx(7,10040,3305).powtorzenie,true);assert.equal(x.k.importy.odczyt('bm','b2').findLast(w=>w.id===id).decyzja.wybor,'osobny')
  assert.equal(x.zegarek('i2',11,10000,3600).stan,'zapisana','inny czas, bez pytania')
  x.telefon('drugi',12.5,8000,2700);x.telefon('trzeci',13.5,8000,2700);assert.equal(x.metry().filter(m=>m===8000).length,2,'jeden telefon: dwa zapisy to dwa biegi')
  assert.equal(opisPodobnych([{dostawca:'telefon',wpis:'rano',dzien:'2026-03-03',metry:10000,zegar:1}]).split(' · ').at(-1),'start różni się o równo 1 godz., dystans i czas się zgadzają');assert.ok(!opisPodobnych([{dostawca:'telefon',wpis:'rano',dzien:'2026-03-03',metry:10000}]).includes('godz.'))
})
test('trening obok wpisu znanego tylko z daty: odmowa mówi, o co chodzi, a osobny zapis pamięta decyzję',t=>{
  const x=proba(t)
  x.zReki('reka',10000,3310)
  assert.throws(()=>x.telefon('rano',6,10040,3300),podobny('biegamy','reka',10000))
  assert.throws(()=>x.gpx(18,9950,3300),podobny('biegamy','reka',10000))
  assert.deepEqual([x.metry(),x.stan().wersja],[[10000],1],'pytanie niczego nie zapisuje')
  for(const zle of [false,null,1,'tak'])assert.throws(()=>x.gpx(18,9950,3300,{osobny:zle}),{kod:400})
  x.telefon('rano',6,10040,3300,TAK)
  const {id}=x.gpx(18,9950,3300,TAK)
  assert.deepEqual(x.metry(),[9950,10000,10040])
  const w=id=>x.k.importy.odczyt('bm','b2').findLast(w=>w.id===id)
  assert.deepEqual([w('rano').decyzja,w(id).decyzja].map(d=>[d.wybor,d.kolizje]),[['osobny',[{dostawca:'biegamy',wpis:'reka',dzien:'2026-03-03',metry:10000}]],['osobny',[{dostawca:'biegamy',wpis:'reka',dzien:'2026-03-03',metry:10000}]]])
  // Ten sam plik i ten sam bieg z telefonu drugi raz: nadal jeden zapis, bez pytania.
  assert.equal(x.gpx(18,9950,3300).powtorzenie,true)
  assert.equal(x.telefon('rano',6,10040,3300).powtorzenie,true)
  // Inny dystans tego samego dnia to nie podobny trening, a zbędne „osobny” niczego nie dopisuje.
  x.telefon('krotki',9,4000,1300,TAK)
  assert.equal(w('krotki').decyzja,undefined)
  assert.equal(x.restart().metry().length,4)
})

test('numer z zegarka bez znanej godziny: wpis z ręki, który stara aplikacja wzbogaciła danymi z zegarka, też jest pytaniem',t=>{
  const x=proba(t),dodaj=(id,dodatek)=>x.k.importy.zrodlo(x.p,x.a,'intervals',[{id,utc:DZIEN+12*H,strefa:'Europe/Warsaw',metry:10000,czas:3300,ruch:null,zrodlo:'sprzet',...dodatek}])[0]
  assert.equal(dodaj('i1',{start:'dzien'}).stan,'zapisana')
  assert.throws(()=>x.telefon('wieczor',18,10000,3300),podobny('intervals','i1',10000))
  for(const zle of ['podany','urzadzenie',1])assert.throws(()=>dodaj('i2',{start:zle}),{kod:400})
  x.telefon('wieczor',18,10000,3300,TAK)
  assert.equal(x.metry().length,2)
})

test('plik FIT i ultra w dwóch częściach: wszystkie podobne wpisy na raz, wybór konkretnego albo osobny bieg',async t=>{
  const bieg=(metry,powtorzenia=1)=>({rodzaj:'Bieg',metry,powtorzenia,tempo:null,przerwa:0}),odcinki=[bieg(3000),{...bieg(1000,6),rodzaj:'Interwał',tempo:205,tempoDo:210,truchtSek:120},bieg(2000)]
  const przygotuj=()=>{
    const x=proba(t),lapy=czytajFit(probaFit())
    x.k.terminy.zapisz(x.p,x.trener,{id:null,wersja:0,cel:'b2',data:'2026-03-03',typ:'Interwały',metry:11000,odcinki})
    x.k.terminy.importFit(x.p,x.a,{plan:1,nr:0,lapy,mapa:proponuj(lapy,kroki(odcinki)),hash:probnyHash})
    const {id}=x.k.terminy.rejestrFit(x.p,x.a).wpisy[0],start=(lapy[0][0]*1000+Date.UTC(1989,11,31)-DZIEN)/H
    x.telefon('czesc-1',start,5000,1700)
    x.telefon('czesc-2',start+1800/3600,7000,1500)
    return {...x,start,ref:{id,wersja:1,plan:1,klucz:'dwie-czesci'}}
  }
  const x=przygotuj(),{klucz,...podglad}=x.ref,info=x.k.importy.podglad(x.p,x.a,podglad)
  assert.deepEqual(info.kolizje.map(w=>w.wpis),['czesc-1','czesc-2'])
  assert.throws(()=>x.k.importy.port(x.p).zatwierdz(x.a,x.ref,()=>{}),{kod:409})
  const q={...x.ref,dziennik:info.dziennik,wybor:'duplikat',dostawca:'telefon',wpis:'czesc-2'}
  for(const zle of [{wpis:'obcy'},{dziennik:info.dziennik-1},{dostawca:'gpx'}])assert.throws(()=>x.k.importy.rozstrzygnij(x.p,x.a,{...q,...zle}),{kod:409})
  assert.deepEqual([x.k.importy.rozstrzygnij(x.p,x.a,q).stan,x.metry()],['duplikat',[5000,7000]])
  const y=przygotuj(),o=y.k.importy.podglad(y.p,y.a,podglad)
  assert.equal(y.k.importy.rozstrzygnij(y.p,y.a,{...y.ref,dziennik:o.dziennik,wybor:'osobny',dostawca:'telefon',wpis:'czesc-1'}).stan,'zatwierdzona')
  assert.deepEqual(y.metry(),[5000,7000,12000])
  // Decyzja obejmuje obie części, więc żadnej nie blokuje poprawka.
  for(const id of ['czesc-1','czesc-2'])await y.popraw({id,dostawca:'telefon',operacja:'dystans',metry:6000})
  assert.deepEqual(y.metry(),[6000,6000,12000])
})

test('poprawka i przywrócenie: nakładanie w czasie odmawia, podobny dzień i dystans pyta, a rozstrzygniętej pary nikt nie rozstrzyga drugi raz',async t=>{
  const x=proba(t)
  x.zReki('reka',10000,3310)
  x.telefon('rano',6,8000,2700)
  await x.popraw({id:'rano',dostawca:'telefon',operacja:'dystans',metry:9900})
  assert.deepEqual(x.metry(),[9900,10000],'poprawiony dystans jest decyzją zawodnika')
  await x.popraw({id:'reka',dostawca:'biegamy',operacja:'dystans',metry:10100})
  // Południe przy wpisie z ręki to umowna godzina, więc nie przeszkadza w poprawianiu biegu, który naprawdę był w południe.
  x.telefon('poludnie',12.1,3000,1000)
  await x.popraw({id:'poludnie',dostawca:'telefon',operacja:'dystans',metry:3100})
  await x.popraw({id:'poludnie',dostawca:'telefon',operacja:'wycofaj'})
  // Dłuższy czas, który wszedłby na drugi bieg z urządzenia, nadal odpada.
  x.telefon('drugi',7,5000,1500)
  await assert.rejects(x.popraw({id:'rano',dostawca:'telefon',operacja:'opis',opis:{nazwa:'',czas:3700,ruch:null}}),{kod:409})
  // Schowany i przywracany wpis pyta tak jak nowy.
  await x.popraw({id:'reka',dostawca:'biegamy',operacja:'wycofaj'})
  const q={id:'reka',dostawca:'biegamy',operacja:'przywroc'}
  await assert.rejects(x.popraw(q),podobny('telefon','rano',9900))
  for(const zle of [{osobny:false},{osobny:'tak'},{osobny:true,operacja:'wycofaj'},{osobny:true,operacja:'dystans',metry:10200}])await assert.rejects(x.popraw({...q,...zle}),{kod:400})
  await x.popraw({...q,...TAK})
  assert.deepEqual(x.metry(),[5000,9900,10100])
  await x.popraw({id:'reka',dostawca:'biegamy',operacja:'wycofaj'})
  await x.popraw(q)
  assert.deepEqual(x.metry(),[5000,9900,10100],'drugi raz bez pytania')
  // Nowe podobieństwo to nowe pytanie, a wcześniejsza decyzja zostaje.
  await x.popraw({id:'reka',dostawca:'biegamy',operacja:'wycofaj'})
  x.telefon('trzeci',15,10300,3400)
  await assert.rejects(x.popraw(q),podobny('telefon','trzeci',10300))
  await x.popraw({...q,...TAK})
  const n=x.restart()
  assert.deepEqual(n.k.importy.odczyt('bm','b2').findLast(w=>w.id==='reka').decyzja.kolizje.map(k=>k.wpis),['rano','trzeci'])
  assert.deepEqual(n.metry(),[5000,9900,10100,10300])
})

test('ręczny wpis w One: godzina z pamięci to za mało, żeby połączyć, i dość, żeby zapytać',async t=>{
  const x=proba(t)
  x.telefon('rano',6,5020,1500)
  // Pomyłka o czterdzieści minut to najpewniej ten sam bieg, a wieczorny o tym samym dystansie to już drugi trening.
  assert.throws(()=>x.reczny(6.7,5000,1500),podobny('telefon','rano',5020))
  assert.equal(x.reczny(18,5000,1500).powtorzenie,false)
  assert.equal(x.reczny(18,5000,1500).powtorzenie,true)
  const {id}=x.reczny(6.7,5000,1500,TAK)
  assert.deepEqual(x.metry(),[5000,5000,5020])
  assert.equal(x.k.importy.odczyt('bm','b2').findLast(w=>w.id===id).decyzja.wybor,'osobny')
  for(const zle of [{osobny:false},{osobny:1},{obcy:1}])assert.throws(()=>x.reczny(12,3000,900,zle),{kod:400})
  assert.equal(x.zegarek('i7',18.2,5010,1490).stan,'kolizja','zegarek obok ręcznego wpisu czeka na decyzję')
  await x.popraw({id,dostawca:'reczny',operacja:'wycofaj'})
  await x.popraw({id,dostawca:'reczny',operacja:'przywroc'})
  assert.equal(x.metry().length,3)
})

test('HTTP: odmowa podaje tylko własny podobny wpis, a inne odmowy nie mówią nic',async t=>{
  const x=await swiat(t),{s}=x,a=await x.wejdz('ania'),ela=await x.wejdz('ela'),rano=Date.parse('2026-12-22T06:00:00Z')
  const plik=(utc,metry,czas=1800)=>({lapy:[segment(utc,metry,czas)],potwierdzam:true}),zapisz=async(q,sesja=a)=>s.post('zapiszGpx',{...q,wersja:(await x.dziennik(sesja)).wersja},sesja)
  const {id}=(await zapisz(plik(rano,5000))).j
  await zapisz(plik(rano,5000),ela)
  const r=await zapisz(plik(rano+60000,5100))
  assert.deepEqual([r.s,r.j],[409,{kolizje:[{dostawca:'gpx',wpis:id,dzien:'2026-12-22',metry:5000}]}])
  assert.deepEqual([(await zapisz({...plik(rano+60000,5100),osobny:true})).s,(await x.dziennik(a)).wpisy.length,(await x.dziennik(ela)).wpisy.length],[200,2,1])
  assert.deepEqual([(await zapisz(plik(rano+12*H,5000))).s,(await x.dziennik(a)).wpisy.length],[200,3],'wieczorny trening tego samego dnia nie pyta o nic')
  // Nieaktualna wersja i zły kształt to zwykłe odmowy, bez wskazówek.
  const zle=await s.post('zapiszGpx',{...plik(rano+20*H,5000),wersja:0},a),ksztalt=await s.post('zapiszGpx',{...plik(rano+20*H,5000),wersja:3,osobny:'tak'},a)
  assert.deepEqual([zle.s,zle.j,ksztalt.s,ksztalt.j],[409,{},400,{}])
})
