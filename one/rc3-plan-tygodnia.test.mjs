import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {DatabaseSync} from 'node:sqlite'
import {SRODA,swiat} from './convergence/swiat-fit.mjs'
import {serwer} from './serwer.mjs'

// Tydzień trenera i ręczny bieg z RA3-tydzien w całym złożeniu: wersje, dzień wolny, kopia, cofnięcie i świeżość ekranu.
const H=3600000,DOBA=24*H,PON=Date.parse('2026-12-28T12:00Z'),dzien=(i,pon=PON)=>new Date(pon+i*DOBA).toISOString().slice(0,10)
const siedem=(pon=PON,zmien={})=>['Spokojny bieg','Trening siłowy','Rower','Regeneracja','Dzień wolny','Długi bieg','Dzień wolny'].map((typ,i)=>({data:dzien(i,pon),typ,opis:'Dzień '+i,
  ...(i===0||i===5?{metry:i?15000:5000}:{metry:null,minuty:typ==='Dzień wolny'?null:30+i}),...zmien[i]}))
const jeden=(i,w={})=>({cel:'ania',id:null,data:dzien(i),typ:'Spokojny bieg',metry:4000,...w})
async function trener(x){
  const tr=await x.wejdz('piotr','trener'),zlec=q=>x.st('zlecBieg',q,tr),stan=async(cel='ania')=>(await x.s.ok('historiaBiegow',{cel,kalendarz:true},tr)).biegi
  return {tr,zlec,stan,tydzien:(q={})=>zlec({cel:'ania',wersja:0,tydzien:siedem(),...q}),decyzja:(id,wersja,d,cel='ania')=>x.st('decyzjaBiegu',{cel,id,wersja,decyzja:d},tr)}
}

test('tydzień zapisuje się raz i w całości: powtórka, inny opis, nieaktualny ekran i zajęte dni',async t=>{
  const x=await swiat(t),{tydzien,stan,decyzja}=await trener(x)
  for(const zle of [siedem(PON+DOBA),siedem(PON,{3:{data:dzien(4)}}),siedem(PON,{4:{minuty:10}}),siedem(PON,{1:{minuty:1441}}),siedem(PON,{1:{metry:100}}),
    siedem(PON,{1:{odcinki:[{rodzaj:'Bieg',metry:1000,powtorzenia:1,przerwa:0,tempo:null}]}}),siedem(PON,{0:{obcy:1}}),
    ...['x'.repeat(601),' spacja',String.fromCharCode(7)+'dzwonek','tab'+String.fromCharCode(9)+'ulator'].map(opis=>siedem(PON,{2:{opis}}))])
    assert.equal(await tydzien({tydzien:zle}),400,JSON.stringify(zle).slice(0,300))
  assert.equal((await stan()).wersja,0,'odrzucony tydzień nie zostawia ani jednego dnia')
  assert.equal(await tydzien({tydzien:siedem(PON,{1:{minuty:1440},2:{opis:'Pierwsza linia\nDruga linia'}})}),200)
  assert.equal(await tydzien({tydzien:siedem(PON,{1:{minuty:1440},2:{opis:'Pierwsza linia\nDruga linia'}})}),200,'odpowiedź zgubiona po drodze')
  assert.equal((await stan()).plan.length,7)
  for(const zmiana of [{2:{opis:'Inny opis'}},{1:{minuty:20}}])assert.equal(await tydzien({tydzien:siedem(PON,{1:{minuty:1440},2:{opis:'Pierwsza linia\nDruga linia'},...zmiana})}),409,'inna treść to nie powtórka')
  assert.equal(await tydzien({tydzien:siedem(PON+7*DOBA)}),409,'następny tydzień ze starego ekranu')
  assert.equal(await tydzien({wersja:7}),409,'ten tydzień ma już plan')
  for(const [i,w] of (await stan()).plan.entries())assert.equal(await decyzja(w.id,7+i,'odwołano'),200)
  assert.equal(await tydzien({wersja:14}),200,'odwołany tydzień można zaplanować od nowa')
  assert.deepEqual((await stan()).plan.map(w=>[w.typ,w.metry,w.minuty??null,w.opis]),siedem().map(w=>[w.typ,w.metry,w.minuty??null,w.opis]))
})

test('dzień wolny i trening wykluczają się w obie strony, a odwołany wpis nie blokuje niczego',async t=>{
  const x=await swiat(t),{tydzien,zlec,stan,decyzja}=await trener(x)
  await tydzien()
  assert.equal(await zlec(jeden(4,{wersja:7})),409,'bieg w dniu wolnym')
  assert.equal(await zlec(jeden(0,{wersja:7,typ:'Dzień wolny',metry:null,minuty:null})),409,'dzień wolny w dniu biegu')
  assert.equal(await zlec(jeden(4,{wersja:7,id:5,typ:'Dzień wolny',metry:null,minuty:null,opis:'Odpocznij naprawdę'})),200,'sam siebie dzień wolny nie blokuje')
  assert.equal(await decyzja(5,8,'odwołano'),200)
  assert.equal(await zlec(jeden(4,{wersja:9})),200)
  assert.equal(await decyzja(5,10,'przywrócono'),409,'w tym dniu jest już bieg')
  assert.equal(await zlec(jeden(1,{wersja:10,typ:'Rower',metry:null,minuty:45})),200,'dwa treningi jednego dnia to zwykła rzecz')
  assert.deepEqual((await stan()).plan.filter(w=>w.data===dzien(4)).map(w=>w.typ),['Spokojny bieg'])
})

test('kopia tygodnia niesie opis i minuty, omija dzień wolny odbiorcy, a cofnięcie zostawia ślad w historii',async t=>{
  const x=await swiat(t),{tr,tydzien,zlec,stan}=await trener(x),kopiuj=(q={})=>x.s.post('kopiujBiegi',{cel:'ania',wersja:7,id:[1,2,3,4,5,6,7],dni:7,doKogo:[{cel:'ela',wersja:0}],...q},tr)
  await tydzien()
  assert.equal(await zlec({...jeden(9),cel:'ela',wersja:0,typ:'Dzień wolny',metry:null,minuty:null}),200)
  assert.equal((await kopiuj({doKogo:[{cel:'ela',wersja:1}]})).s,409,'odbiorca ma wtedy dzień wolny')
  const {nr}=(await kopiuj({dni:14,doKogo:[{cel:'ela',wersja:1}]})).j
  const ela=async()=>(await stan('ela'))
  assert.deepEqual((await ela()).plan.filter(w=>w.data>=dzien(14)).map(w=>[w.data,w.typ,w.metry,w.minuty??null,w.opis]),siedem(PON+14*DOBA).map(w=>[w.data,w.typ,w.metry,w.minuty??null,w.opis]))
  assert.equal((await x.s.post('cofnijKopie',{cel:'ania',nr},tr)).s,200)
  const po=await ela()
  assert.deepEqual([po.plan.length,po.odwolane.length],[1,7])
  assert.deepEqual(po.odwolane.map(w=>w.opis).sort(),siedem().map(w=>w.opis),'odwołany trening zachowuje słowa trenera')
})

test('dwa treningi jednego dnia, także co do metra równe, dają się skopiować, a ten sam blok nie wchodzi drugi raz',async t=>{
  const x=await swiat(t),{tr,zlec,stan}=await trener(x),rower=minuty=>({typ:'Rower',metry:null,minuty})
  const kopiuj=(q={})=>x.st('kopiujBiegi',{cel:'ania',wersja:4,id:[1,2,3,4],dni:7,doKogo:[{cel:'ela',wersja:1}],...q},tr)
  for(const [wersja,w] of [{metry:10000},{metry:10000},rower(30),rower(45)].entries())assert.equal(await zlec(jeden(1,{wersja,...w})),200)
  assert.equal(await zlec({...jeden(8,{wersja:0,...rower(20)}),cel:'ela'}),200)
  assert.equal(await kopiuj(),200)
  assert.deepEqual((await stan('ela')).plan.map(w=>w.metry??w.minuty).sort((a,b)=>a-b),[20,30,45,10000,10000],'inny czas to inny trening')
  assert.equal(await kopiuj({id:[1],doKogo:[{cel:'ela',wersja:5}]}),409,'ten bieg jest tam już zaplanowany')
})

test('trening bez biegu nie zalicza się biegiem, a ręczny bieg od razu widać w planie i w społeczności',async t=>{
  const x=await swiat(t),{zlec}=await trener(x),ania=await x.wejdz('ania'),utc=SRODA-3*H,sroda='2026-12-23'
  await zlec(jeden(0,{wersja:0,data:sroda,typ:'Rower',metry:null,minuty:60}))
  await zlec(jeden(0,{wersja:1,data:sroda,metry:5000}))
  const sygnaly=()=>{const db=new DatabaseSync(x.s.pliki.heritage,{readOnly:true});try{return db.prepare("SELECT count(*) n FROM heritage_sygnaly WHERE konto='ania'").get().n}finally{db.close()}}
  assert.deepEqual([(await x.sport(ania)).maksimum,sygnaly()],[0,1])
  await x.s.ok('zapiszReczny',{utc,czas:1500,metry:5000,wersja:0,potwierdzam:true},ania)
  assert.equal(sygnaly(),0,'skrzynka nie pokazuje zdarzeń policzonych przed tym biegiem')
  assert.equal((await x.sport(ania)).maksimum,5000,'bez restartu i bez odświeżania')
  const {realizacja,biegi}=await x.s.ok('historiaSerii',{},ania)
  assert.equal(biegi.plan.length,2)
  assert.deepEqual(realizacja.map(w=>w.wykonanie?.metry),[5000],'rower nie ma wyniku w kilometrach')
  // Poprawka ręcznego wpisu trzyma się tych samych granic co nowy wpis.
  const {wersja,wpisy:[w]}=await x.dziennik(ania),popraw=q=>x.st('koryguj',{id:w.id,dostawca:'reczny',wersja,...q},ania)
  assert.notEqual(await popraw({operacja:'opis',opis:{nazwa:'',czas:4*3600,ruch:null}}),200,'bieg nie może skończyć się w przyszłości')
  const dawny={utc:utc-3*DOBA,czas:1500,metry:3000,wersja,potwierdzam:true}
  for(const zle of [{czas:172801},{utc:Date.UTC(1999,0,1)},{potwierdzam:undefined}])assert.equal(await x.st('zapiszReczny',{...dawny,...zle},ania),400)
  assert.equal(await x.st('zapiszReczny',{...dawny,wersja:0},ania),409,'dziennik zmienił się od otwarcia ekranu')
  assert.equal(await x.st('zapiszReczny',dawny,ania),200)
})

test('polecenie z ekranu sprzed zmiany uprawnień nie przechodzi po ich przywróceniu, a kalendarz nie przyjmuje niczego ponad prośbę',async t=>{
  const x=await swiat(t),{tr}=await trener(x),zgoda={org:'bm',odbiorca:'piotr',zakresy:['plan']}
  for(const nadmiar of [{od:1},{przed:null}])assert.equal(await x.st('historiaBiegow',{cel:'ania',kalendarz:true,...nadmiar},tr),403)
  x.g.cofnijZgody('ania',zgoda)
  x.g.udzielZgody('ania',{...zgoda,tekst:'proba-zgody'})
  assert.equal(await x.st('zlecBieg',{cel:'ania',wersja:0,tydzien:siedem()},tr),401,'cofnięcie zgody zamyka otwarty ekran trenera')
  assert.equal(await (await trener(x)).tydzien(),200,'po nowym wejściu trener ma dostęp')
  const ania=await x.wejdz('ania'),{rewizja}=await x.s.ok('kontekst',{},ania)
  assert.equal((await x.s.surowe('zapiszReczny',{utc:SRODA-3*H,czas:1500,metry:5000,wersja:0,potwierdzam:true},ania,rewizja-1)).s,409)
  assert.equal((await x.dziennik(ania)).wpisy.length,0)
})

test('laboratorium bez kont nie zapisuje biegów z ręki ani z pliku',async t=>{
  const http=serwer().listen(0,'127.0.0.1')
  t.after(()=>{http.close();http.closeAllConnections()})
  await once(http,'listening')
  const origin='http://127.0.0.1:'+http.address().port,v1=async(typ,q,sesja,rewizja)=>fetch(origin+'/v1',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})})
  const sesja=await (await v1('demo',{konto:'b2'})).json(),{rewizja}=await (await v1('kontekst',{},sesja)).json()
  assert.equal((await v1('zapiszReczny',{utc:Date.now()-H,czas:600,metry:2000,wersja:0,potwierdzam:true},sesja,rewizja)).status,403)
  assert.equal((await v1('zapiszGpx',{lapy:[],wersja:0,potwierdzam:true},sesja,rewizja)).status,403)
})
