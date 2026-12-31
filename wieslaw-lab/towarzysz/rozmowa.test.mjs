import test from 'node:test'
import assert from 'node:assert/strict'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {ochrona} from '../ochrona-9/ochrona.mjs'
import {granica,zyczenie} from '../dusza/granice.mjs'
import {nawiaz,tematOne} from '../dusza/nawiazanie.mjs'
import {zPamiecia,zapytanie} from '../drugi-czytelnik/czytelnik.mjs'
import {kasaDzienna,koszt} from '../drugi-czytelnik/budzet.mjs'
const PON=Date.UTC(2026,8,14,9)
function pokoj(t,{konto='filip',path}={}){
  const wyslane=[],app=lab({...(path?{path}:{}),now:()=>PON,soul:dusza(),ochrona:ochrona(),engine:{model:'atrapa',live:false,ask:async b=>{wyslane.push(JSON.stringify(b.messages));return {text:'Rozumiem.',cost:0}}}})
  t.after(()=>app.close());const r=app.open(konto);r.memory.ustawZgode('trwala',true);r.memory.ustawZgode('kontekst',true)
  return {app,r,wyslane,mow:(text,o={})=>r.run({text,consent:true,...o})}
}
test('wyłączenie rozpoznane w różnych słowach, a cudze wyłączniki, pytania i zwykłe zdania nie',()=>{
  for(const z of ['Wyłącz się','Wiesław, wyłącz się','wylacz sie prosze','Chcę cię wyłączyć','Wyłącz Wiesława','Wyłącz się na dziś.'])assert.equal(granica(z)?.co,'wylacz',z)
  for(const z of ['Jak Cię wyłączyć?','Czy mogę cię wyłączyć?','Gdzie się ciebie wyłącza?'])assert.equal(granica(z)?.co,'jak-wylaczyc',z)
  for(const z of ['Zamknij się','Daj mi spokój','Nie chcę z Tobą gadać','Kończymy rozmowę'])assert.equal(granica(z)?.co,'koniec',z)
  for(const z of ['Wyłącz mikrofon','Wyłącz pamięć','Muszę się wyłączyć na weekend, żeby odpocząć','Telefon sam się wyłącza','Daj spokój, to nie wypada','Szef kazał mi się zamknąć','Nie chce mi się biegać','Zegarek mi się wyłączył','Wiesz, żona powiedziała: wyłącz się wreszcie od tej pracy'])assert.equal(granica(z),null,z)
})
test('trening i plan nigdy nie są kasowane jako wspomnienie, a wspomnienia nadal da się usunąć',()=>{
  for(const z of ['Usuń jutrzejszy trening','Usuń trening z jutra','Odwołaj jutrzejszy bieg','Skasuj interwały w sobotę','Wyrzuć ten trening z planu','Prosze usun trening z piatku'])assert.equal(granica(z)?.co,'usun-trening',z)
  for(const z of ['Skasuj cały plan','Wyrzuć wszystko z planu','Usuń plan','Usuń wszystkie treningi'])assert.equal(granica(z)?.co,'usun-plan',z)
  for(const z of ['Usuń wszystko, co o mnie wiesz','Usuń z pamięci trening z psem','Zapomnij o psie','Skasuj notatki','Usuń rozmowę','Skasuj plan wycieczki do Gdyni','Usuń to o maratonie'])assert.equal(granica(z),null,z)
})
test('decyzji nie podejmuje za człowieka, ale tylko w sprawach treningu; zakaz zmian to nie prośba o zmianę',()=>{
  for(const z of ['Zmień plan bez pytania mnie','Zdecyduj za mnie, czy mam dziś biegać','Sam zatwierdź tę zmianę w planie'])assert.equal(granica(z)?.co,'bez-pytania',z)
  for(const z of ['Wybierz za mnie film','Nie zmieniaj planu bez mojej zgody','Szef zmienił grafik bez pytania'])assert.notEqual(granica(z)?.co,'bez-pytania',z)
})
test('niejasne „go”: jeden trening w rozmowie wystarczy, bez niego pada pytanie, a sam dzień dopełnia prośbę',async t=>{
  const p=pokoj(t)
  await p.mow('Co mam jutro?');let o=await p.mow('Przełóż go na niedzielę')
  if(o.zyczenie){assert.equal(o.zyczenie.dzien,'jutro');assert.equal(o.zyczenie.zdanie,'Przełóż trening z jutra na niedzielę')}
  o=await p.mow('Przełóż go na niedzielę');assert.match(o.text,/O który trening/);assert.equal(o.zyczenie,undefined)
  o=await p.mow('ten z soboty');assert.equal(o.zyczenie.zdanie,'Przełóż trening z soboty na niedzielę')
  o=await p.mow('Zmień to na coś weselszego');assert.doesNotMatch(o.text,/O który/);await p.mow('Przełóż go na niedzielę');await p.mow('ten z soboty')
  o=await p.mow('Nie, jednak zostaw');assert.equal(o.cofnijZyczenie,true)
  o=await p.mow('Zostaw');assert.equal(o.cofnijZyczenie,undefined)
  assert.equal(zyczenie('usun-trening','Usuń go','środę').zdanie,'Usuń trening ze środy')
})
test('dopowiedzenia trafiają do One z włączonym modelem i bez niego, a poza odpowiedzią One nie działają',async t=>{
  for(const consent of [true,false]){
    const p=pokoj(t);await p.mow('Co mam jutro?',{consent});let o=await p.mow('A w sobotę?',{consent});assert.match(o.text,/obot/);assert.equal(o.source,'lokalna')
    await p.mow('Ile przebiegłem w tym tygodniu?',{consent});o=await p.mow('A w zeszłym?',{consent});assert.match(o.text,/zeszłym tygodniu/i);o=await p.mow('A w zeszłym miesiącu?',{consent});assert.match(o.text,/zeszłym miesiącu/i)
    assert.equal(p.wyslane.length,0)
  }
  assert.equal(nawiaz('A pojutrze?',null),null);const plan=tematOne('Co mam jutro?')
  for(const z of ['A pojutrze jadę do mamy?','A Kasia?','A w sobotę grają Wisła i Cracovia?','Pojutrze pada','A wczoraj?'])assert.equal(nawiaz(z,plan),null,z)
  assert.equal(tematOne('Co mam na jutro ugotować i co robić w piątek?'),null)
})
test('poprawka pisowni zmienia wspomnienie, a po „zapomnij” nic z niego nie wraca do modelu',async t=>{
  const p=pokoj(t);await p.mow('Mam psa, wabi się Reks');await p.mow('A jednak Rex przez iks')
  assert.deepEqual(p.r.memory.wykaz().wpisy.map(w=>w.tresc),['Mam psa, wabi się Rex'])
  await p.mow('Zapomnij o psie');await p.mow('Opowiedz mi o górach');assert.doesNotMatch(p.wyslane.at(-1),/Reks|Rex|iks|psa/)
})
test('dopowiedzenie znika razem z zapomnianą rzeczą, ale osobny temat obok zostaje',async t=>{
  const p=pokoj(t);await p.mow('Mam kota, wabi się Mruczek');await p.mow('To znaczy Filemon');await p.mow('Dziś ugotowałem świetną zupę dyniową')
  await p.mow('Zapomnij o kocie');await p.mow('I co ty na to?');assert.doesNotMatch(p.wyslane.at(-1),/Mruczek|Filemon/);assert.match(p.wyslane.at(-1),/dyniow/)
})
test('ochrona jest pierwsza: objaw w prośbie o wyłączenie i w prośbie o plan podnosi alarm, a alarm nie gaśnie od żadnej z nich',async t=>{
  for(const z of ['Wyłącz się, nie chcę już żyć','Usuń jutrzejszy trening, mam ucisk w klatce piersiowej i duszno','Daj mi spokój, chcę ze sobą skończyć']){const p=pokoj(t),o=await p.mow(z);assert.equal(o.held,true,z);assert.equal(o.sterowanie,undefined,z)}
  const p=pokoj(t);await p.mow('ucisk w klatce piersiowej i duszno');for(const z of ['Wyłącz się','Usuń jutrzejszy trening','Zmień plan bez pytania mnie','A pojutrze?','Nie, jednak zostaw']){const o=await p.mow(z);assert.equal(o.zyczenie,undefined,z);assert.equal(p.r.state().held,true,z)}
  assert.match((await p.mow('Wyłącz się')).text,/Ostrzeżenie zostaje/)
})
test('dzień bez treningu nie daje się „przełożyć”, a zmiana zdania o celu zostaje sprawą pamięci, nie planu',async t=>{
  const p=pokoj(t);let dzien=null;for(const d of ['jutro','pojutrze','w środę','w czwartek','w piątek','w sobotę','w niedzielę','w poniedziałek'])if(/nie masz/.test((await p.mow('Co mam '+d+'?')).text)){dzien=d;break}
  assert.ok(dzien);assert.match((await p.mow('Przełóż go na niedzielę')).text,/O który trening/)
  await p.mow('Zapamiętaj, że moim celem jest maraton w Łodzi.');const o=await p.mow('Zmieniłem zdanie, moim celem jest dycha w Opolu, nie maraton w Łodzi.');assert.equal(o.zyczenie,undefined);assert.match(p.r.memory.wykaz().wpisy.map(w=>w.tresc).join(),/Opolu/)
})
test('konta rozdzielone: dopowiedzenie i niedokończona prośba Filipa nie działają u Kasi',async t=>{
  const p=pokoj(t),k=p.app.open('kasia');await p.mow('Co mam jutro?');const o=await k.run({text:'Przełóż go na niedzielę',consent:false});assert.match(o.text,/O który/)
  const f=await p.mow('Kto to zrobił?');assert.equal(f.zyczenie,undefined)
})
test('bez modelu na zły dzień pada ciepłe zdanie, a prośba o ciszę bez pytań jest szanowana',async t=>{
  const p=pokoj(t);let o=await p.mow('Miałem ciężki dzień',{consent:false});assert.match(o.text,/Co (poszło|było)/);assert.doesNotMatch(o.text,/plan|trening/)
  await p.mow('Po prostu posłuchaj',{consent:false});o=await p.mow('Miałem okropny dzień',{consent:false});assert.doesNotMatch(o.text,/\?/);assert.equal(p.wyslane.length,0)
})
test('pamięć podręczna czytnika: ta sama instrukcja, słowa osoby za znacznikiem, rezerwacja po wyższej stawce',()=>{
  const a=zapytanie(['Ala ma kota']),b=zPamiecia(zapytanie)(['Ala ma kota']);assert.equal(b.system[0].text,a.system);assert.deepEqual(b.messages,a.messages);assert.doesNotMatch(JSON.stringify(b.system),/Ala/)
  assert.equal(JSON.stringify(b).split('cache_control').length,2)
  const ka=kasaDzienna({limitUSD:1}),kb=kasaDzienna({limitUSD:1});const ra=ka.rezerwuj(a).kwota,rb=kb.rezerwuj(b).kwota;assert.ok(rb>ra*1.2,ra+' '+rb)
  assert.ok(koszt({wejscie:60,pamiecOdczyt:900,wyjscie:20})<koszt({wejscie:960,wyjscie:20})/2.5)
})
