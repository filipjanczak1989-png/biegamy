import test from 'node:test'
import assert from 'node:assert/strict'
import {proba} from './scenariusze.mjs'
import {indeks,most} from './os.mjs'
import {dopasuj} from './dopasuj.mjs'
const index=x=>indeks(x.raw,x.ref,x.opcje)
const make=n=>index(proba(n))
test('Oś pomiaru · siódmy, punkt i po siedmiu',()=>{
 const x=proba(2),copy=structuredClone(x)
 const a=index(x),km=a.events.get('km-7')
 assert.deepEqual([km.od,km.do,km.odM,km.doM],[1500,1750,6000,7000])
 assert.equal(a.punkt('urzadzenie',7300),1825)
 assert.equal(a.po(7000).a,1750)
 assert.equal(a.punkt('zegar',x.raw.utc+1500000),1500)
 assert.equal(a.punkt('probka',1500),1500)
 assert.deepEqual(x,copy)
 assert.equal(make(20).events.get('km-8').doM,7390)
})
test('Postój 60 s · wybór pierwszej chwili na płaskim liczniku',()=>{
 const a=make(6)
 assert.equal(a.punkt('ruch',1250),1250)
 assert.equal(a.punkt('ruch',1251),1311)
 assert.equal(a.punkt('czas',1251),1251)
})
test('Braki nie stają się zerami ani łącznikiem',()=>{
 const b=make(11)
 assert(!b.osie.gps&&b.events.get('km-4')&&!b.p.p.slad)
 assert(!make(13).l.some(q=>q.tetno!==undefined))
 assert(!make(10).osie.gps)
 assert(!make(19).osie.urzadzenie)
 assert(!make(18).l[555].lat)
 assert.equal(make(14).events.get('km-7').os,'korekta')
 assert.throws(()=>make(17),/podsumowanie/)
 const x=proba(1);x.raw.probki.splice(400,200)
 assert.throws(()=>index(x).punkt('czas',456))
 x.raw.probki[2].t=0
 assert.throws(()=>index(x))
 assert.throws(()=>make(16).punkt('probka',601),/Jednoczesny/)
})
test('Trzecia wizyta na stadionie i trzecie powtórzenie',()=>{
 const a=make(7),r=a.events.get('lap-3')
 assert.equal(r.od,200);assert.equal(r.do,300)
 assert.equal(make(5).events.get('powt-3').odM,3500)
 for(let i=0;i<5;i++)assert(Math.abs(a.l[i*100].lat-a.l[r.a].lat)<1e-8)
})
test('Zmiana konta, sesji, treningu, źródła, zgody, starej rozmowy i wersji',()=>{
 const x=make(2),ref={...x.session,dostep:true,zgodaAnaliza:true,wieslaw:true},m=most(x,()=>ref)
 const k=m.link('km-7')
 assert.throws(()=>m.link('brak'));assert.throws(()=>m.link('km-3','javascript:'))
 for(const field of Object.keys(ref)){
  const prev=ref[field];ref[field]=prev===true?false:'inna'
  assert.throws(()=>m.otworz(k));ref[field]=prev
 }
 m.wybierz(x.events.get('km-7'))
 const q=m.pytanie()
 assert.deepEqual(Object.keys(q),['v','epoka','od','koniec','odM','doM','os','rodzaj','obliczenia'])
 m.wybierz(x.events.get('km-6'));assert(!m.aktualne(q.epoka))
 assert.throws(()=>most(x,()=>ref).otworz(k))
 assert.equal(m.otworz(m.link('km-6','nastepny')).z.a,1500)
 m.wyczysc();assert.throws(()=>m.otworz(k))
})
test('Prywatne strefy na każdym okrążeniu, także pośrodku',()=>{
 const x=proba(15)
 x.opcje.strefy.push({...x.raw.probki[250],promien:100,sol:11})
 const a=index(x)
 for(let i=0;i<=2500;i+=250)assert.equal(a.l[i].lat,undefined)
 assert(!a.osie.gps)
 assert.equal(dopasuj(a,a).stan,'brak wiarygodnego GPS')
 assert(!JSON.stringify(a.lista).match(/"(lat|lon)"/))
})
test('Podobieństwo nie potwierdza identyczności',()=>{
 const a=make(1),b=proba(1)
 for(const q of b.raw.probki)q.lat+=.00003
 assert.equal(dopasuj(a,index(b)).zgodne,201)
 const rev=b.raw.probki.map(q=>[q.lat,q.lon]).reverse()
 b.raw.probki.forEach((q,i)=>{[q.lat,q.lon]=rev[i]})
 assert.equal(dopasuj(a,index(b)).kierunek,-1)
 assert.equal(dopasuj(a,make(10)).stan,'brak wiarygodnego GPS')
 assert.equal(dopasuj(a,make(7)).stan,'brak dopasowania')
})
test('Kontrolowane uszkodzenia · niezależne wartości z konstrukcji pomiaru',()=>{
 const x=make(2),z=x.events.get('km-7')
 const cases=[
 ['kilometr',z,'odM',7000,6000],['próbka',z,'a',1501,1500],
 ['trening',z,'trening','bieg-1','bieg-2'],['ruch',{r:make(6).osie.ruch[1311]},'r',1311,1251],
 ['oś',z,'os','gps','urzadzenie'],['wersja',z,'wersja','0','1'],
 ['okrążenie',make(7).events.get('lap-3'),'a',100,200],
 ['luka',make(10).l[1700],'lat',0,undefined],['korekta',make(14).events.get('km-7'),'a',1500,1457]]
 for(const [name,good,field,bad,expected] of cases){
  const check=o=>assert.equal(o[field],expected)
  check(good)
  const copy=structuredClone(good);copy[field]=bad
  assert.throws(()=>check(copy),assert.AssertionError);console.log('Wykryto',name)
 }
})
test('Zdarzenie o identycznym ID z drugiej karty nie jest lokalnym zaznaczeniem',()=>{
 const a=make(2),b=make(2),m=most(a,()=>({...a.session,dostep:true,zgodaAnaliza:true,wieslaw:true}))
 assert.throws(()=>m.wybierz(b.events.get('km-7')))
 const k=m.link('km-7')
 a.events.set('km-7',b.events.get('km-7'))
 assert.throws(()=>m.otworz(k))
 assert.deepEqual(a.miejsce('urzadzenie',7301),{os:'urzadzenie',i:1826,t:1826,zadano:7301,pomiar:7304})
})
import {zTelefonu} from './telefon.mjs'
test('Native Run 0.4 · zestaw z trasą, podsumowanie i niespójny plik',()=>{
 const trening={czas:20,metry:80,utc:1735782900000,jakosc:'pełna'}
 const x={v:1,typ:'biegamy-trening',trening,slad:{v:1,probki:Array.from({length:21},(_,i)=>[i,i*4,0,i*4/111195,null]),przerwy:[[7,10,'przerwa']],okrazenia:[[0,15],[15,20]]}}
 const p=zTelefonu(x),a=indeks(p,proba(1).ref)
 assert.equal(a.events.get('lap-2').odM,60)
 assert.equal(a.l[8].lat,undefined)
 assert.equal(a.l[0].wys,undefined)
 assert.equal(a.osie.ruch,undefined)
 assert.equal(zTelefonu({v:1,typ:'biegamy-podsumowanie',trening}).probki.length,0)
 trening.metry++
 assert.throws(()=>zTelefonu(x))
})
test('Utrata danych · odwrócona godzina, cofnięty licznik, brak pomiaru i nieruchomy odbiornik',()=>{
 const x=proba(1)
 for(const q of x.raw.probki){q.lon=0;q.lat=0;q.wys=9999;delete q.kad}
 const a=index(x)
 assert(!a.p.porownywalna);assert(!a.l[0].wys&&!a.l[0].kad)
 const y=proba(3)
 y.raw.probki[10].d=0
 assert(!index(y).osie.urzadzenie)
 y.raw.probki[10].t=1
 assert.throws(()=>index(y))
 const duze=proba(1)
 duze.raw.probki.forEach(q=>q.d/=2)
 assert(!index(duze).p.porownywalna)
 duze.raw.metry=5000
 assert(!index(duze).p.porownywalna)
})
import {zPliku} from '../zrodla.mjs'
test('GPX bez zegara nie wytwarza tempa',()=>{
 const body='<gpx><trk><trkseg>'+Array.from({length:100},(_,i)=>'<trkpt lat="0" lon="'+i/50000+'"/>').join('')+'</trkseg></trk></gpx>'
 assert.throws(()=>zPliku(new TextEncoder().encode(body),'bez.gpx'))
})
