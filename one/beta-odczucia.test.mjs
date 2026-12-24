import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {SYSTEM} from './genesis/genesis.mjs'
import {dokumenty} from './convergence/dokumenty.mjs'
import {zatwierdzenie} from './convergence/fit-probny.mjs'
import {swiat,utc} from './convergence/swiat-fit.mjs'

const BETA={srodowisko:{beta:'Zamknięta Beta'}},H=3600000
const RANO=utc('2026-12-22T07:00:00Z')
const segment=(od,metry,czas)=>[od/1000-Date.UTC(1989,11,31)/1000,czas*1000,null,metry*100,null,null,null,null,null]
const baza=(p,fn)=>{const db=new DatabaseSync(p,{timeout:5000});try{return fn(db)}finally{db.close()}}
const ocena=(w,wersja,wiecej={})=>({dostawca:w.dostawca,id:w.id,feel:'good',comment:'Lekko, ale bolała łydka',wersja,dlaTrenera:true,...wiecej})
async function dziennik(t,opcje=BETA){
  const x=await swiat(t,opcje),{ok}=x.s,ania=await x.wejdz('ania')
  await ok('zapiszReczny',{utc:RANO,metry:5000,czas:1500,wersja:0,potwierdzam:true},ania)
  await ok('zapiszGpx',{lapy:[segment(RANO+5*H,7000,2400)],potwierdzam:true,wersja:1},ania)
  // Trening z zegarka: ten sam zapis, który zostawia adapter, bez planu i bez odcinków.
  baza(x.s.pliki.klub,db=>{
    const w=JSON.parse(db.prepare("SELECT zapis FROM przyjete_importy WHERE dostawca='reczny'").get().zapis)
    const z={...w,id:'zegarek-1',dostawca:'intervals',zrodlo:'sprzet',utc:RANO+9*H,metry:10000,czas:3000,ruch:2990}
    db.prepare('INSERT INTO przyjete_importy(org,konto,dostawca,id,wersja,zapis) VALUES(?,?,?,?,?,?)').run('bm','ania','intervals','zegarek-1',1,JSON.stringify(z))
  })
  return Object.assign(x,{ania,lista:async(sesja,q={})=>(await ok('treningi',q,sesja)).wpisy,piotr:()=>x.wejdz('piotr','trener')})
}

test('odczucia i odpowiedź trenera działają pod każdym biegiem: z ręki, z GPX i z zegarka, bez planu i bez odcinków',async t=>{
  const x=await dziennik(t),{ok}=x.s
  const moje=await x.lista(x.ania)
  assert.deepEqual(moje.map(w=>[w.dostawca,w.metry,w.ocena,w.mozna]),[['intervals',10000,null,true],['gpx',7000,null,true],['reczny',5000,null,true]])
  for(const w of moje){
    await ok('ocenaTreningu',ocena(w,0),x.ania)
    assert.deepEqual(await ok('ocenaTreningu',ocena(w,0),x.ania),{nowy:false},'ponowione żądanie nie tworzy drugiej wersji')
    assert.equal(await x.st('ocenaTreningu',ocena(w,0,{comment:'Inaczej'}),x.ania),409,'nieaktualny ekran')
  }
  const piotr=await x.piotr(),{wpisy,czekaja}=await ok('treningi',{cel:'ania'},piotr)
  assert.equal(czekaja.length,3)
  for(const w of wpisy){
    assert.deepEqual([w.ocena.feel,w.ocena.comment,w.odpowiedzi],['good','Lekko, ale bolała łydka',[]])
    const q={cel:'ania',dostawca:w.dostawca,id:w.id,znacznik:w.znacznik,tekst:'Jutro wolne · '+w.dostawca}
    assert.deepEqual([await ok('odpowiedzTreningu',q,piotr),await ok('odpowiedzTreningu',q,piotr)],[{nowy:true},{nowy:false}])
    assert.equal(await x.st('odpowiedzTreningu',{...q,tekst:'Druga'},piotr),409)
  }
  assert.equal((await ok('treningi',{cel:'ania'},piotr)).czekaja.length,0)
  assert.equal((await ok('powiadomienia',{},x.ania)).podTreningami,3)
  const [w]=await x.lista(x.ania)
  assert.deepEqual(w.odpowiedzi.map(o=>[o.tekst,o.nowa,o.aktualna]),[['Jutro wolne · intervals',true,true]])
  await ok('odczytTreningu',{dostawca:w.dostawca,id:w.id,nr:w.odpowiedzi[0].nr},x.ania)
  assert.equal((await ok('powiadomienia',{},x.ania)).podTreningami,2)
  await x.restart()
  assert.deepEqual((await x.lista(await x.wejdz('ania'))).map(w=>[w.ocena.wersja,w.odpowiedzi.length]),[[1,1],[1,1],[1,1]])
})

test('trener widzi tylko to, co zawodnik pokazał, a historia wpisu i odpowiedzi zostaje',async t=>{
  const x=await dziennik(t),{ok}=x.s,[w]=await x.lista(x.ania)
  await ok('ocenaTreningu',ocena(w,0,{comment:'Tylko dla mnie',dlaTrenera:false}),x.ania)
  const u=async()=>(await ok('treningi',{cel:'ania',dostawca:w.dostawca,id:w.id},await x.piotr())).wpisy[0]
  let widzi=await u()
  assert.deepEqual([widzi.ocena,widzi.znacznik,widzi.odpowiedzi],[null,undefined,[]])
  assert.doesNotMatch(JSON.stringify(await ok('treningi',{cel:'ania'},await x.piotr())),/Tylko dla mnie/)
  await ok('ocenaTreningu',ocena(w,1,{comment:'Dla trenera'}),x.ania)
  const stary=(await u()).znacznik
  await ok('ocenaTreningu',ocena(w,2,{comment:'Poprawka',feel:'bad'}),x.ania)
  const odp=(znacznik,tekst)=>({cel:'ania',dostawca:w.dostawca,id:w.id,znacznik,tekst})
  assert.equal(await x.st('odpowiedzTreningu',odp(stary,'Do starego'),await x.piotr()),409,'odpowiedź do wpisu, którego już nie ma')
  await ok('odpowiedzTreningu',odp((await u()).znacznik,'Zwolnij'),await x.piotr())
  await ok('ocenaTreningu',ocena(w,3,{comment:'Już lepiej'}),x.ania)
  widzi=await u()
  assert.deepEqual([widzi.odpowiedzi.map(o=>[o.tekst,o.aktualna]),!!widzi.znacznik],[[['Zwolnij',false]],true])
  let [ja]=await x.lista(x.ania)
  assert.deepEqual(ja.historia.map(h=>h.comment),['Poprawka','Dla trenera','Tylko dla mnie'])
  // Wycofanie udostępnienia zabiera trenerowi także starsze wersje i jego odpowiedzi.
  await ok('ocenaTreningu',ocena(w,4,{comment:'Już lepiej',dlaTrenera:false}),x.ania)
  widzi=await u()
  assert.deepEqual([widzi.ocena,widzi.odpowiedzi],[null,[]])
  ;[ja]=await x.lista(x.ania)
  assert.deepEqual([ja.ocena.dlaTrenera,ja.odpowiedzi.map(o=>o.tekst)],[false,['Zwolnij']])
})

test('cudze dane, złe role i zepsute żądania dostają odmowę',async t=>{
  const x=await dziennik(t),{ok}=x.s,[w]=await x.lista(x.ania)
  await ok('ocenaTreningu',ocena(w,0),x.ania)
  const ela=await x.wejdz('ela'),tola=await x.wejdz('tola','trener'),piotr=await x.piotr()
  const odp={cel:'ania',dostawca:w.dostawca,id:w.id,znacznik:(await ok('treningi',{cel:'ania'},piotr)).wpisy[0].znacznik,tekst:'Hej'}
  for(const [typ,q,kto,kod] of [['treningi',{cel:'ania'},tola,403],['treningi',{cel:'ania'},ela,403],['odpowiedzTreningu',odp,tola,403],['odpowiedzTreningu',odp,x.ania,403],
    ['ocenaTreningu',ocena(w,0),piotr,403],['ocenaTreningu',ocena(w,0),ela,404],['treningi',{dostawca:w.dostawca,id:w.id},ela,404],['treningi',{},piotr,403],
    ['odczytTreningu',{dostawca:w.dostawca,id:w.id,nr:1},ela,404],['treningi',{od:-1},x.ania,400],['treningi',{od:0,nic:1},x.ania,400],
    ['ocenaTreningu',ocena(w,1,{comment:'x'.repeat(501)}),x.ania,400],['ocenaTreningu',ocena(w,1,{feel:'super'}),x.ania,400],['ocenaTreningu',{...ocena(w,1),konto:'ela'},x.ania,400],
    ['odpowiedzTreningu',{...odp,tekst:'  '},piotr,400],['odpowiedzTreningu',{...odp,tekst:'a\u0000'},piotr,400],['odpowiedzTreningu',{...odp,znacznik:'f'.repeat(64)},piotr,409]])
    assert.equal(await x.st(typ,q,kto),kod,typ+' '+JSON.stringify(q))
  assert.deepEqual(await x.lista(ela),[])
})

test('cofnięta zgoda i zmiana trenera zamykają rozmowę, a nowa zgoda jej sama nie otwiera',async t=>{
  const x=await dziennik(t),{ok}=x.s,[w]=await x.lista(x.ania)
  await ok('ocenaTreningu',ocena(w,0),x.ania)
  const z=(await ok('treningi',{cel:'ania'},await x.piotr())).wpisy[0].znacznik
  await ok('odpowiedzTreningu',{cel:'ania',dostawca:w.dostawca,id:w.id,znacznik:z,tekst:'Dobrze'},await x.piotr())
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
  for(const [typ,q] of [['treningi',{cel:'ania'}],['odpowiedzTreningu',{cel:'ania',dostawca:w.dostawca,id:w.id,znacznik:z,tekst:'Jeszcze'}]])assert.equal(await x.st(typ,q,await x.piotr()),403,typ)
  let ania=await x.wejdz('ania'),[ja]=await x.lista(ania)
  assert.deepEqual([ja.mozna,ja.ocena.dlaTrenera,ja.odpowiedzi.length],[false,false,1],'własna historia zostaje')
  assert.equal(await x.st('ocenaTreningu',ocena(w,1),ania),403)
  await ok('ocenaTreningu',ocena(w,1,{dlaTrenera:false,comment:'Bez trenera'}),ania)
  x.g.rozlaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'piotr',powod:'zmiana'})
  x.g.polaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'tola'})
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'tola',zakresy:['plan','treningi'],tekst:'proba-zgody'})
  const {wpisy}=await ok('treningi',{cel:'ania'},await x.wejdz('tola','trener'))
  assert.doesNotMatch(JSON.stringify(wpisy),/Dobrze|Lekko|Bez trenera/)
  ania=await x.wejdz('ania');[ja]=await x.lista(ania)
  assert.deepEqual([ja.ocena.dlaTrenera,ja.mozna],[false,true])
})

test('wycofany trening znika z rozmowy, ale notatka człowieka zostaje i wraca z treningiem',async t=>{
  const x=await dziennik(t),{ok}=x.s,w=(await x.lista(x.ania)).find(w=>w.dostawca==='reczny')
  await ok('ocenaTreningu',ocena(w,0),x.ania)
  const popraw=async operacja=>ok('koryguj',{wersja:(await x.dziennik(x.ania)).wersja,id:w.id,dostawca:w.dostawca,operacja},x.ania)
  await popraw('wycofaj')
  const r=await ok('treningi',{},x.ania)
  assert.deepEqual([r.ile,r.wycofane.map(n=>n.comment)],[2,['Lekko, ale bolała łydka']])
  assert.equal(await x.st('ocenaTreningu',ocena(w,1),x.ania),404)
  assert.doesNotMatch(JSON.stringify(await ok('treningi',{cel:'ania'},await x.piotr())),/łydka/)
  await popraw('przywroc')
  assert.equal((await x.lista(x.ania)).find(v=>v.id===w.id).ocena.wersja,1)
})

test('bieg z pliku FIT przypisany do planu z odcinkami ma jedną rozmowę: przy odcinkach',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s,ania=await x.wejdz('ania')
  const w=await x.bieg('ania',ania,utc('2026-12-23T07:00:00Z'))
  await x.s.her(ania,zatwierdzenie(w,'k1'))
  const [f]=(await ok('treningi',{},ania)).wpisy
  assert.equal(f.dostawca,'fit')
  assert.deepEqual([f.odcinki.wersja,'ocena' in f],[1,false])
  assert.equal(await x.st('ocenaTreningu',ocena(f,0),ania),409)
})

test('odczucia to dane o zdrowiu: bez zgody serwer ich nie przyjmie, a cofnięcie zgody usuwa je razem z odpowiedziami',async t=>{
  const x=await dziennik(t,{srodowisko:{beta:'Zamknięta Beta',dokumenty:dokumenty()}})
  const {s}=x,{ok}=s
  x.g.powiazKonto(SYSTEM,{konto:'ania',dostawca:'test',podmiot:'sub-ania'})
  const zeton=await s.zetonDla('sub-ania')
  if((await s.toz(zeton,{typ:'ja'})).regulamin===false)await s.toz(zeton,{typ:'przyjmij',regulamin:(await s.wejscie({typ:'dostawcy'})).j.regulamin})
  let ania=await x.wejdz('ania'),r=await ok('treningi',{},ania)
  const w=r.wpisy[0]
  assert.equal(r.zdrowie.odczucia,false)
  assert.equal(await x.st('ocenaTreningu',ocena(w,0),ania),428)
  assert.equal(await x.st('ocenaTreningu',ocena(w,0,{feel:null,comment:'Notatka'}),ania),428)
  assert.equal(await x.st('ocenaTreningu',ocena(w,0,{feel:null,comment:'',dlaTrenera:false}),ania),400,'pusty wpis niczego nie zapisuje')
  const {wersja}=(await s.toz(zeton,{typ:'zdrowie'})).kategorie.find(k=>k.kategoria==='odczucia')
  await s.toz(zeton,{typ:'udzielZdrowie',kategoria:'odczucia',wersja,klucz:'u1'})
  ania=await x.wejdz('ania')
  await ok('ocenaTreningu',ocena(w,0,{comment:'TAJNA-NOTATKA'}),ania)
  let piotr=await x.piotr()
  const z=(await ok('treningi',{cel:'ania'},piotr)).wpisy[0].znacznik
  await ok('odpowiedzTreningu',{cel:'ania',dostawca:w.dostawca,id:w.id,znacznik:z,tekst:'TAJNA-ODPOWIEDZ'},piotr)
  const kopia=JSON.stringify(await s.toz(zeton,{typ:'kopiaDanych',konto:'ania',dostawca:'test',dowod:s.dowod('sub-ania')}))
  assert.match(kopia,/TAJNA-NOTATKA/)
  assert.match(kopia,/TAJNA-ODPOWIEDZ/)
  await s.toz(zeton,{typ:'cofnijZdrowie',kategoria:'odczucia'})
  baza(s.pliki.klub,db=>{for(const t of ['odczucia_treningu','odpowiedzi_treningu'])assert.equal(db.prepare('SELECT count(*) n FROM '+t).get().n,0,t)})
  piotr=await x.piotr()
  assert.doesNotMatch(JSON.stringify(await ok('treningi',{cel:'ania'},piotr)),/TAJNA/)
  const [po]=await x.lista(await x.wejdz('ania'))
  assert.deepEqual([po.metry,po.ocena,po.odpowiedzi],[10000,null,[]],'trening zostaje, słowa znikają')
})
