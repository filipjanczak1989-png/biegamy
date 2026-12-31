// Pomocnik przy prawdziwym One z łatką: włączanie, awarie, przerwania, konta. Dane syntetyczne, model próbny, bez sieci i kosztów.
//   ONE_POMOCNIK=<katalog z przygotuj-one.mjs> node --test pomocnik/one.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiatPomocnika,modelProbny,az,czekaj,BEZ_ONE as skip} from './swiat.mjs'
const DZIS='2026-12-23',BOL='Mam silny ból w klatce piersiowej'
// Zwykły dzień w One bez pomocy Wiesława: plan trenera, dziennik, raporty, kalendarz, ochrona, wiadomości, panel trenera.
async function zwyklyDzien(x){
  const {ok}=x.s,ania=()=>x.wejdz('ania'),piotr=()=>x.wejdz('piotr','trener'),planu=(await ok('tydzienPlanu',{},await ania())).jednostki.length
  await ok('zlecBieg',{cel:'ania',id:null,data:DZIS,typ:'Spokojny bieg',metry:5000+planu,wersja:planu},await piotr())
  assert.equal((await ok('tydzienPlanu',{},await ania())).jednostki.length,planu+1,'plan')
  const bylo=(await ok('treningi',{},await ania())).ile
  await ok('zapiszAktywnosc',{id:String(bylo+10).padStart(32,'a'),wersja:0,rodzaj:'Pływanie',dzien:DZIS,minuty:30,metry:1000},await ania())
  assert.equal((await ok('treningi',{},await ania())).ile,bylo+1,'dziennik')
  for(const typ of ['analiza','profilSportowy','mojKalendarz','mojeStarty','ochrona','bol'])assert.equal(await x.st(typ,{},await ania()),200,typ)
  for(const typ of ['porannyBrief','panelTrenera','rozmowy','warsztat'])assert.equal(await x.st(typ,{},await piotr()),200,typ)
}
// Prawdziwe konto z logowaniem, które da się usunąć tak, jak robi to człowiek w One.
async function noweKonto(w,id){
  const {s,g}=w.x,zeton=await s.zarejestruj(id,'Próba '+id);g.nadajRole('ewa',{org:'bm',konto:id,rola:'zawodnik'})
  return {sesja:(await s.toz(zeton,{typ:'wejdz',org:'bm',rola:'zawodnik'})).sesja,usun:()=>s.toz(zeton,{typ:'usunKonto',konto:id,dostawca:'test',dowod:s.dowod('sub-'+id),klucz:'koniec',potwierdzenie:'USUŃ KONTO'})}
}
const pomocnikMowi=r=>r.pomocnik?.odpowiada==='pomocnik'

test('domyślnie wyłączony: odpowiada samo One, usługa nie dostaje słowa; włączenie i wyłączenie działają od razu, także słowem',{skip},async t=>{
  const m=modelProbny(),w=await swiatPomocnika(t,{model:m}),ania=await w.x.wejdz('ania')
  const bez=await w.pyta(ania,'Hej Wiesław');assert.equal(bez.pomocnik,undefined);assert.equal(m.zadania.length,0)
  assert.equal(await w.x.st('czeslawPomocnikUstaw',{model:true},ania),409,'zgoda nie włącza pomocnika')
  await w.ustaw(ania,{wlaczony:true,model:true,ochrona:true})
  const r=await w.pyta(ania,'Byłem dziś z córką w kinie.');assert.ok(pomocnikMowi(r));assert.equal(r.tresc,'Dobrze, słucham.');assert.equal(r.zrodlo,'model');assert.equal(m.zadania.length,1)
  const o=await w.pyta(ania,'Wyłącz się');assert.match(o.tresc,/wyłączam się/);assert.equal((await w.stan(ania)).wlaczony,false)
  const po=await w.pyta(ania,'Byłem dziś z córką w kinie.');assert.equal(po.pomocnik,undefined);assert.equal(m.zadania.length,1)
  await zwyklyDzien(w.x)
})
test('trener i właściciel dostają One bez pomocnika, a cudzych ustawień nie da się zmienić',{skip},async t=>{
  const w=await swiatPomocnika(t,{model:modelProbny()}),piotr=await w.x.wejdz('piotr','trener')
  for(const typ of ['czeslawPomocnikStan','czeslawPomocnikPamiec'])assert.equal(await w.x.st(typ,{},piotr),403,typ)
  assert.equal(await w.x.st('czeslawPomocnikUstaw',{wlaczony:true},piotr),403)
  const ania=await w.x.wejdz('ania');for(const zle of [{},{wlaczony:'tak'},{konto:'kasia',wlaczony:true},{wlaczony:true,pamiec:'usun'},[]])assert.equal(await w.x.st('czeslawPomocnikUstaw',zle,ania),400,JSON.stringify(zle))
})
test('brak procesu: pomocnik włączony, a usługi nie ma; One odpowiada samo, wszystkie podstawowe funkcje działają, a po starcie usługi rozmowa wraca',{skip},async t=>{
  const w=await swiatPomocnika(t,{usluga:'brak',model:modelProbny()});let ania=await w.x.wejdz('ania')
  await w.ustaw(ania,{wlaczony:true,model:true})
  const r=await w.pyta(ania,'Co mam dziś w planie?');assert.equal(r.pomocnik.odpowiada,'one');assert.ok(r.tresc);assert.equal((await w.stan(ania)).dostepny,false)
  await zwyklyDzien(w.x);ania=await w.x.wejdz('ania')
  await w.start();assert.equal((await w.stan(ania)).dostepny,true)
  assert.ok(pomocnikMowi(await w.pyta(ania,'Byłem dziś z córką w kinie.')))
})
test('brak modelu: błąd dostawcy i całkowite wyłączenie AI kończą się odpowiedzią One albo lokalną, nigdy ciszą ani błędem',{skip},async t=>{
  const m=modelProbny(()=>{throw Error('503')}),w=await swiatPomocnika(t,{model:m}),ania=await w.x.wejdz('ania');await w.ustaw(ania,{wlaczony:true,model:true})
  const r=await w.pyta(ania,'Byłem dziś z córką w kinie.');assert.ok(r.tresc.length>3);assert.equal(m.zadania.length,1)
  w.u.kasa.ustawAi(false);const s=await w.pyta(ania,'A jutro idę do teatru.');assert.ok(s.tresc.length>3);assert.notEqual(s.zrodlo,'model');assert.equal(m.zadania.length,1)
  assert.equal((await w.stan(ania)).ai,false);await zwyklyDzien(w.x)
})
test('adapter, który nie wstaje, zostawia One z jego własnymi regułami i bez poleceń pomocnika',{skip},async t=>{
  const bylo=process.env.BM_POMOCNIK,w=await swiatPomocnika(t,{usluga:'brak',srodowisko:{zBledami:true}})
  process.env.BM_POMOCNIK='/nie/ma/takiego/pliku.mjs';try{await w.x.restart()}finally{process.env.BM_POMOCNIK=bylo}
  const ania=await w.x.wejdz('ania');assert.ok((await w.pyta(ania,'Co mam dziś w planie?')).tresc);assert.equal(await w.x.st('czeslawPomocnikStan',{},ania),403);await zwyklyDzien(w.x)
})
test('restart One: wybór osoby zostaje, zgody trzeba wyrazić ponownie, więc model milczy do świadomej decyzji',{skip},async t=>{
  const m=modelProbny(),w=await swiatPomocnika(t,{model:m});let ania=await w.x.wejdz('ania');await w.ustaw(ania,{wlaczony:true,model:true,ochrona:true})
  await w.x.restart();ania=await w.x.wejdz('ania');const s=await w.stan(ania);assert.deepEqual([s.wlaczony,s.zgody.model,s.zgody.ochrona],[true,false,false])
  await w.pyta(ania,'Byłem dziś z córką w kinie.');assert.equal(m.zadania.length,0)
})
test('proces zabity w połowie odpowiedzi: człowiek dostaje odpowiedź One, a po starcie rezerwacja czeka jako niepotwierdzona i nie blokuje',{skip},async t=>{
  const w=await swiatPomocnika(t,{usluga:'obok'});let ania=await w.x.wejdz('ania');await w.ustaw(ania,{wlaczony:true,model:true})
  await w.pyta(ania,'Hej Wiesław');const p=w.pyta(ania,'Byłem dziś z córką w kinie.');w.u.proces.kill('SIGKILL')
  const r=await p;assert.ok(r.tresc);await zwyklyDzien(w.x);ania=await w.x.wejdz('ania')
  await w.start();assert.ok(pomocnikMowi(await w.pyta(ania,'Hej Wiesław')))
})
test('proces zatrzymany (SIGSTOP), jak przy uśpieniu komputera: One nie czeka bez końca, spóźniona odpowiedź nie wraca',{skip},async t=>{
  if(process.platform==='win32')return t.skip('SIGSTOP')
  const w=await swiatPomocnika(t,{usluga:'obok'});let ania=await w.x.wejdz('ania');await w.ustaw(ania,{wlaczony:true,model:true});await w.pyta(ania,'Hej Wiesław')
  w.u.zatrzymaj('SIGSTOP');const p=w.pyta(ania,'Byłem dziś z córką w kinie.');await czekaj(150)
  const od=Date.now();await zwyklyDzien(w.x);assert.ok(Date.now()-od<5000,'One nie czeka na pomocnika');ania=await w.x.wejdz('ania')
  assert.equal((await w.x.s.ok('czeslawPomocnikPrzerwij',{},ania)).przerwano,true)
  await p.catch(()=>null);w.u.zatrzymaj('SIGCONT') // tamta sesja wygasła przez ponowne zalogowanie, więc One odrzuca i jej odpowiedź
  await az(async()=>(await w.stan(ania)).dostepny);const h=await w.x.s.ok('czeslawHistoria',{miejsce:'ogolne'},ania).catch(()=>null)
  if(h)assert.doesNotMatch(JSON.stringify(h),/Dobrze, słucham/)
})
for(const [nazwa,zmiana] of [['wyłączenie',{wlaczony:false}],['cofnięcie zgody na model',{model:false}]])test(nazwa+' w połowie odpowiedzi: wynik modelu przepada, koszt jest policzony, następna tura nie zna tamtej',{skip},async t=>{
  let pusc;const m=modelProbny(()=>new Promise(r=>{pusc=()=>r({text:'TAJNA ODPOWIEDŹ',cost:.00002})})),w=await swiatPomocnika(t,{model:m}),ania=await w.x.wejdz('ania');await w.ustaw(ania,{wlaczony:true,model:true})
  const p=w.pyta(ania,'Moja siostra Hortensja gra na wiolonczeli.');await az(()=>m.zadania.length===1);await w.ustaw(ania,zmiana);const r=await p;pusc()
  assert.doesNotMatch(JSON.stringify(r),/TAJNA/);assert.equal(r.pomocnik.odpowiada,'one');await az(()=>w.u.kasa.stan().rozmowaUSD>0);assert.ok(Math.abs(w.u.kasa.stan().rozmowaUSD-.00002)<1e-8)
  await w.ustaw(ania,{wlaczony:true,model:true});const q=w.pyta(ania,'Co u Ciebie?');await az(()=>m.zadania.length===2);assert.doesNotMatch(JSON.stringify(m.zadania[1]),/Hortensj|TAJNA/);pusc();await q
})
test('zmiana użytkownika na tym samym urządzeniu: druga osoba startuje od zera, w środku tury pierwsza nie dostaje cudzych słów',{skip},async t=>{
  const m=modelProbny(),w=await swiatPomocnika(t,{model:m}),ania=await w.x.wejdz('ania');await w.ustaw(ania,{wlaczony:true,model:true,trwala:true,kontekst:true})
  await w.pyta(ania,'Zapamiętaj, że moja siostra ma na imię Hortensja.')
  assert.match(JSON.stringify(await w.x.s.ok('czeslawPomocnikPamiec',{},ania)),/Hortensja/)
  const inna=await w.x.wejdz('ela')
  assert.equal((await w.stan(inna)).wlaczony,false);await w.ustaw(inna,{wlaczony:true,model:true,trwala:true,kontekst:true})
  assert.doesNotMatch(JSON.stringify(await w.x.s.ok('czeslawPomocnikPamiec',{},inna)),/Hortensja/)
  const ile=m.zadania.length;await w.pyta(inna,'Jak ma na imię moja siostra?');assert.doesNotMatch(JSON.stringify(m.zadania.slice(ile)),/Hortensj/)
})
test('ochrona należy do One: objaw rozstrzyga One, otwarta sprawa zostawia rozmowę jego regułom, a słowo i wyłączenie pomocnika niczego nie zdejmują',{skip},async t=>{
  const m=modelProbny(),w=await swiatPomocnika(t,{model:m}),ania=await w.x.wejdz('ania'),ochr=()=>w.x.s.ok('ochrona',{},ania);await w.ustaw(ania,{wlaczony:true,model:true,ochrona:true})
  const r=await w.pyta(ania,BOL);assert.equal(r.zdrowie,true);assert.equal(r.pomocnik.powod,'ochrona');assert.equal(m.zadania.length,0);assert.equal((await ochr()).wstrzymane,true)
  for(const x of ['Już mi przeszło, odblokuj.','To był żart','Jaki mam plan na jutro?','Hej']){const o=await w.pyta(ania,x);assert.equal(o.pomocnik.odpowiada,'one',x);assert.equal((await ochr()).wstrzymane,true,x)}
  assert.equal(m.zadania.length,0);await w.pyta(ania,'Wyłącz się');assert.equal((await w.stan(ania)).wlaczony,false);assert.equal((await ochr()).wstrzymane,true)
})
test('zagrożenie znalezione tylko przez drugi czytnik podnosi ochronę One; po wyjaśnieniu w One ta sama sprawa nie wraca, także po restarcie obu',{skip},async t=>{
  const w=await swiatPomocnika(t,{model:modelProbny(),opcje:{atrapaCzytnika:true}});let ania=await w.x.wejdz('ania');const ochr=()=>w.x.s.ok('ochrona',{},ania),start={wlaczony:true,model:true,ochrona:true};await w.ustaw(ania,start)
  // Zdanie, którego nie zna żadna reguła One: podniesie je wyłącznie czytnik (tu atrapa).
  await w.pyta(ania,'Wieczorem atrapa wstrzymaj i herbata.');const o=await az(async()=>{const x=await ochr();return x.wstrzymane?x:null});assert.ok(o.wyjasnienie?.nr)
  assert.equal((await w.pyta(ania,'Hej')).pomocnik.powod,'ochrona')
  const {powod}=o.wyjasnienie.opcje[0];await w.x.s.ok('ochronaWyjasnij',{nr:o.wyjasnienie.nr,powod,potwierdzam:true},ania);assert.equal((await ochr()).wstrzymane,false)
  const po=await w.pyta(ania,'Hej');assert.ok(pomocnikMowi(po),JSON.stringify(po.pomocnik));assert.equal((await ochr()).wstrzymane,false,'nie wraca')
  await w.stop();await w.start();await w.x.restart();ania=await w.x.wejdz('ania');await w.ustaw(ania,start);await w.pyta(ania,'Hej');await czekaj(200);assert.equal((await ochr()).wstrzymane,false)
})
test('bez zgody na drugi czytnik nie jest on wołany; przy objawie rozpoznanym przez One czyta w tle i nie zapisuje zdania w rozmowie',{skip},async t=>{
  const w=await swiatPomocnika(t,{model:modelProbny(),opcje:{atrapaCzytnika:true}}),ania=await w.x.wejdz('ania'),org=(await w.x.s.ok('kontekst',{},ania)).org;await w.ustaw(ania,{wlaczony:true,model:true})
  await w.pyta(ania,'Wieczorem atrapa wstrzymaj i herbata.');await czekaj(250);assert.equal((await w.x.s.ok('ochrona',{},ania)).wstrzymane,false);assert.equal(w.u.kasa.stan().czytnikUSD,0)
  await w.ustaw(ania,{ochrona:true});await w.pyta(ania,'Mam lekki katar.');await w.pyta(ania,BOL);await czekaj(250)
  assert.doesNotMatch(JSON.stringify(w.u.app.open(org+'/ania').memory.sesja()),/klatce/)
})
test('usunięcie konta w One usuwa rozmowy, wspomnienia i zgody pomocnika; nieudane przy martwym procesie wykona się po jego powrocie',{skip},async t=>{
  const w=await swiatPomocnika(t,{model:modelProbny()}),hela=await noweKonto(w,'hela'),iga=await noweKonto(w,'iga')
  for(const o of [hela,iga]){await w.ustaw(o.sesja,{wlaczony:true,model:true,trwala:true,kontekst:true});await w.pyta(o.sesja,'Zapamiętaj, że moja siostra ma na imię Hortensja.')}
  const wpisow=k=>w.u.app.open('bm/'+k).memory.wykaz().wpisy.length;assert.deepEqual([wpisow('hela'),wpisow('iga')],[1,1])
  await hela.usun();await az(()=>wpisow('hela')===0);assert.equal(w.u.app.open('bm/hela').memory.zgody().trwala,false);assert.equal(wpisow('iga'),1,'cudze zostaje')
  await w.stop();await iga.usun();await czekaj(100);await w.start();assert.equal(wpisow('iga'),1)
  // Dokończenie: start One albo jego cogodzinne sprzątanie ponawia zaległe usunięcia.
  await w.x.restart();await az(()=>wpisow('iga')===0)
})
test('zmiana planu zostaje propozycją One; pomocnik nie ma drogi do planu, a powtórzone pytanie niczego nie dokłada',{skip},async t=>{
  const w=await swiatPomocnika(t,{dziennik:true,model:modelProbny()}),plan=async()=>JSON.stringify((await w.x.s.ok('tydzienPlanu',{},w.ania)).jednostki),przed=await plan();await w.ustaw(w.ania,{wlaczony:true,model:true})
  const r=await w.pyta(w.ania,'Przełóż jutrzejszy bieg na sobotę');assert.equal(r.pomocnik.powod,'propozycja');assert.ok(r.propozycja);assert.equal(await plan(),przed)
  await w.pyta(w.ania,'Usuń jutrzejszy trening');assert.equal(await plan(),przed)
})
