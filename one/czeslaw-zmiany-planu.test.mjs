// Trener prosi o zmianę jednego treningu w planie zawodnika. „Skróć jutrzejszy bieg do 10 km” kończyło się zdaniem, co jest jutro w planie.
// Teraz powstaje propozycja: serwer liczy zmianę na sucho, podpisuje ją, a zapis jest dokładnie tym, co trener przeczytał, albo nie ma go wcale.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'
import {ODCZYTY,PROPOZYCJE,sprawdzPropozycje} from './czeslaw/narzedzia.mjs'

// Środa 23 grudnia. Plan Ani: spokojny w czwartek (opis i pora), długi w niedzielę, interwały ze strukturą we wtorek, mobilność w minutach w piątek.
const SERIA={kroki:[{rodzaj:'Spokojny',metry:2000},{powtorz:4,kroki:[{rodzaj:'Interwał',metry:1000,cel:{miara:'tempo',od:240,do:245}}],przerwa:{rodzaj:'Trucht',sekundy:120}}]}
async function pokoj(t){
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,piotr=await x.wejdz('piotr','trener')
  let w=0
  for(const j of [{data:'2026-12-24',typ:'Spokojny bieg',metry:8000,opis:'Luźno, bez zegarka.',pora:'rano'},{data:'2026-12-27',typ:'Długi bieg',metry:18000},{data:'2026-12-29',typ:'Interwały',metry:null,budowa:SERIA},{data:'2026-12-25',typ:'Trening siłowy',metry:null,minuty:40}])
    await s.ok('zlecBieg',{cel:'ania',id:null,wersja:w++,...j},piotr)
  const pytaj=(tekst,sesja=piotr,o={miejsce:'zawodnik',cel:'ania'})=>s.ok('czeslaw',{tekst,...o},sesja)
  const plan=async()=>{const r=[];for(const od of ['2026-12-21','2026-12-28'])r.push(...(await s.ok('tydzienPlanu',{cel:'ania',od},piotr)).jednostki);return r.map(j=>[j.data.slice(5),j.typ,j.metry??j.minuty+' min',j.opis??''].join(' ').trim()).sort()}
  return {x,s,piotr,pytaj,plan,tak:(w,sesja=piotr)=>s.post('czeslawZatwierdz',{id:w.propozycja.id},sesja)}
}
const czesc=(w,r)=>(w.czesci??[]).filter(c=>c.rodzaj===r).map(c=>c.tekst)

const propozycja=w=>czesc(w,'fakt')[0]?.replace('Przygotowałem propozycję: ','')
const PLAN=['12-24 Spokojny bieg 8000 Luźno, bez zegarka.','12-25 Trening siłowy 40 min','12-27 Długi bieg 18000','12-29 Interwały 6000']

test('trener: skrócenie, wydłużenie, zamiana i usunięcie powstają jako propozycje, a plan rusza się dopiero po „Zatwierdź”',async t=>{
  const {pytaj,plan,tak}=await pokoj(t)
  for(const [tekst,opis,fakt] of [
    ['Skróć jutrzejszy bieg do 5 km','Skrócić w planie zawodnika: Spokojny bieg z 2026-12-24, z 8 km do 5 km.','Plan tego tygodnia zmaleje z 26 km do 23 km.'],
    ['Skróć niedzielny długi bieg o 20%','Skrócić w planie zawodnika: Długi bieg z 2026-12-27, z 18 km do 14,4 km.','Plan tego tygodnia zmaleje z 26 km do 22,4 km.'],
    ['Skróć jutrzejszy bieg o połowę','Skrócić w planie zawodnika: Spokojny bieg z 2026-12-24, z 8 km do 4 km.','Plan tego tygodnia zmaleje z 26 km do 22 km.'],
    ['Wydłuż jutrzejszy bieg o 2 km','Wydłużyć w planie zawodnika: Spokojny bieg z 2026-12-24, z 8 km do 10 km.','Plan tego tygodnia urośnie z 26 km do 28 km.'],
    ['Przesuń długi bieg na poniedziałek','Przesunąć w planie zawodnika: Długi bieg z 2026-12-27 na 2026-12-28.','Dzień 2026-12-28 jest w planie wolny.'],
    ['Zamień wtorkowe interwały na spokojny bieg 8 km','Zamienić w planie zawodnika: Interwały z 2026-12-29 na Spokojny bieg 8 km.','Plan następnego tygodnia urośnie z 6 km do 8 km.'],
    ['Zmień jutrzejszy trening na 5 km','Skrócić w planie zawodnika: Spokojny bieg z 2026-12-24, z 8 km do 5 km.','Plan tego tygodnia zmaleje z 26 km do 23 km.'],
    ['Zmień niedzielny bieg na spokojny bieg 10 km','Zamienić w planie zawodnika: Długi bieg z 2026-12-27 na Spokojny bieg 10 km.','Plan tego tygodnia zmaleje z 26 km do 18 km.'],
    ['Daj jej jutro wolne','Usunąć z planu zawodnika: Spokojny bieg z 2026-12-24.','Plan tego tygodnia zmaleje z 26 km do 18 km.'],
    ['Odwołaj trening we wtorek','Usunąć z planu zawodnika: Interwały z 2026-12-29.','W planie następnego tygodnia nie zostanie już żaden bieg.'],
    ['Zamień miejscami interwały i długi bieg','Zamienić dniami w planie zawodnika: Interwały z 2026-12-29 i Długi bieg z 2026-12-27.',undefined]]){
    const w=await pytaj(tekst)
    assert.equal(propozycja(w),opis,tekst)
    assert.equal(w.propozycja.opis,opis,'na przycisku stoi to samo co w rozmowie')
    assert.equal(czesc(w,'fakt')[1],fakt,tekst)
    assert.match(czesc(w,'rekomendacja')[0],/Nic się nie zmieni, dopóki jej nie zatwierdzisz/)
  }
  assert.deepEqual(await plan(),PLAN,'jedenaście propozycji i ani jednej zmiany w planie')
})

// „Skróć długi bieg 3 stycznia” skracało najbliższy długi bieg, bo daty słowami Wiesław nie rozumiał i pomijał ją bez słowa.
test('data w prośbie znaczy ten dzień, także „3 stycznia” i „3.01”, a dnia, którego nie rozumie, Wiesław nie pomija, tylko pyta',async t=>{
  const {s,piotr,pytaj,plan}=await pokoj(t)
  await s.ok('zlecBieg',{cel:'ania',id:null,wersja:4,data:'2027-01-03',typ:'Długi bieg',metry:20000},piotr)
  await s.ok('zlecBieg',{cel:'ania',id:null,wersja:5,data:'2026-12-31',typ:'Spokojny bieg',metry:9000},piotr)
  const przed=await plan()
  for(const kiedy of ['3 stycznia','3 stycznia 2027','3.01','03.01','03.01.2027','3.1.2027','z 3 stycznia','w niedzielę 3 stycznia','w przyszłym tygodniu','w przyszły weekend','w niedzielę za tydzień'])
    assert.equal(propozycja(await pytaj('Skróć długi bieg '+kiedy+' do 15 km')),'Skrócić w planie zawodnika: Długi bieg z 2027-01-03, z 20 km do 15 km.',kiedy)
  for(const [tekst,opis] of [
    ['Skróć długi bieg 27 grudnia do 15 km','Skrócić w planie zawodnika: Długi bieg z 2026-12-27, z 18 km do 15 km.'],
    ['Skróć długi bieg w tym tygodniu do 15 km','Skrócić w planie zawodnika: Długi bieg z 2026-12-27, z 18 km do 15 km.'],
    ['Skróć długi bieg do 9.5 km','Skrócić w planie zawodnika: Długi bieg z 2026-12-27, z 18 km do 9,5 km.'],
    ['Skróć niedzielny długi bieg do 12,50 km','Skrócić w planie zawodnika: Długi bieg z 2026-12-27, z 18 km do 12,5 km.'],
    ['Skróć długi bieg z 18 km do 15 km','Skrócić w planie zawodnika: Długi bieg z 2026-12-27, z 18 km do 15 km.'],
    ['Skróć spokojny bieg w przyszłym tygodniu do 6 km','Skrócić w planie zawodnika: Spokojny bieg z 2026-12-31, z 9 km do 6 km.'],
    ['Usuń długi bieg 3.01','Usunąć z planu zawodnika: Długi bieg z 2027-01-03.'],
    ['Usuń trening w sylwestra','Usunąć z planu zawodnika: Spokojny bieg z 2026-12-31.'],
    ['Przesuń długi bieg z 3 stycznia na 2.01','Przesunąć w planie zawodnika: Długi bieg z 2027-01-03 na 2027-01-02.'],
    ['Zamień trening na spokojny bieg 8 km w niedzielę','Zamienić w planie zawodnika: Długi bieg z 2026-12-27 na Spokojny bieg 8 km.'],
    ['Zamień 29 grudnia z 3 stycznia','Zamienić dniami w planie zawodnika: Interwały z 2026-12-29 i Długi bieg z 2027-01-03.'],
    ['Zamień długi bieg z 3 stycznia z interwałami z wtorku','Zamienić dniami w planie zawodnika: Długi bieg z 2027-01-03 i Interwały z 2026-12-29.'],
    ['Zamień trening z wtorku z treningiem z niedzieli','Zamienić dniami w planie zawodnika: Interwały z 2026-12-29 i Długi bieg z 2026-12-27.'],
    ['Przesuń trening z jutra na sobotę','Przesunąć w planie zawodnika: Spokojny bieg z 2026-12-24 na 2026-12-26.'],
    ['Skróć długi bieg w nd. do 15 km','Skrócić w planie zawodnika: Długi bieg z 2026-12-27, z 18 km do 15 km.'],
    ['Przesuń długi bieg na pon','Przesunąć w planie zawodnika: Długi bieg z 2026-12-27 na 2026-12-28.'],
    ['Zamień wt z nd','Zamienić dniami w planie zawodnika: Interwały z 2026-12-29 i Długi bieg z 2026-12-27.'],
    ['Zleć spokojny bieg 8 km 30.12','Dodać zawodnikowi do planu: Spokojny bieg, 8 km, 2026-12-30.']])
    assert.equal(propozycja(await pytaj(tekst)),opis,tekst)
  for(const [tekst,wzor] of [['Skróć długi bieg 31 lutego do 15 km',/o który dzień chodzi/],['Usuń długi bieg 31.02',/o który dzień chodzi/],['Skróć długi bieg 3.1 do 15 km',/o który dzień chodzi/],['Usuń długi bieg w styczniu',/o który dzień chodzi/],['Skróć drugi długi bieg do 10 km',/o który dzień chodzi/],
    ['Skróć długi bieg w sobotę 3 stycznia do 15 km',/to niedziela, a sobota wypada 2027-01-02/],['Przesuń interwały na sobotę 3 stycznia',/to niedziela, a sobota wypada 2027-01-02/],['Usuń trening we wtorek i w czwartek',/jedną zmianę naraz/],['Usuń wszystkie interwały',/jedną zmianę naraz/],['Usuń interwały i długi bieg',/jedną zmianę naraz/],
    ['Zleć spokojny bieg 8 km w piątek i w sobotę',/jedną zmianę naraz/],['Zleć interwały 5 x 1 km w piątek',/potrzebuję jeszcze: dystans/],['Usuń interwały 30-go',/o który dzień chodzi/],['Zamień długi bieg z 3 stycznia',/który trening ma być drugi/]]){
    const w=await pytaj(tekst)
    assert.equal(w.propozycja,undefined,tekst)
    assert.match(czesc(w,'uwaga')[0]??'',wzor,tekst)
  }
  assert.match((await pytaj('Skróć spokojny bieg w pt do 5 km')).tresc,/W planie na 2026-12-25 nie widzę treningu: Spokojny bieg/)
  assert.match((await pytaj('Skróć interwały w tym tygodniu do 5 km')).tresc,/Od 2026-12-21 do 2026-12-27 nie widzę w planie treningu: Interwały/)
  assert.deepEqual(await plan(),przed)
})

test('zatwierdzona zmiana jest dokładnie tą, którą trener przeczytał: opis, pora i struktura jadą z treningiem, a zawodniczka widzi ją w planie',async t=>{
  const {x,s,pytaj,plan,tak}=await pokoj(t)
  assert.equal((await tak(await pytaj('Skróć jutrzejszy bieg do 5 km'))).s,200)
  assert.deepEqual((await plan())[0],'12-24 Spokojny bieg 5000 Luźno, bez zegarka.')
  assert.equal((await tak(await pytaj('Zamień czwartek z wtorkiem'))).s,200)
  assert.deepEqual((await plan()).filter(j=>/12-24|12-29/.test(j)),['12-24 Interwały 6000','12-29 Spokojny bieg 5000 Luźno, bez zegarka.'])
  assert.equal((await tak(await pytaj('Zamień interwały na spokojny bieg 7 km'))).s,200)
  assert.equal((await tak(await pytaj('Usuń trening siłowy'))).s,200)
  const ania=await x.wejdz('ania'),jej=(await s.ok('tydzienPlanu',{},ania)).jednostki.map(j=>[j.data,j.typ,j.metry,j.odcinki])
  assert.deepEqual(jej,[['2026-12-24','Spokojny bieg',7000,undefined],['2026-12-27','Długi bieg',18000,undefined]])
})

test('plan zmienił się między propozycją a zatwierdzeniem: serwer odmawia, a nowszy plan zostaje',async t=>{
  const {s,piotr,pytaj,plan,tak}=await pokoj(t),stara=await pytaj('Skróć jutrzejszy bieg do 5 km')
  await s.ok('zlecBieg',{cel:'ania',id:1,wersja:4,data:'2026-12-24',typ:'Spokojny bieg',metry:9000},piotr)
  const r=await tak(stara)
  assert.equal(r.s,409)
  assert.equal((await plan())[0],'12-24 Spokojny bieg 9000')
  assert.equal((await tak(stara)).s,409,'nieudana propozycja nie wykona się drugi raz')
  // Druga propozycja, policzona na nowym planie, działa.
  assert.equal((await tak(await pytaj('Skróć jutrzejszy bieg do 5 km'))).s,200)
})

test('czego nie da się zmienić, to Wiesław mówi z powodem i drogą, i nie tworzy propozycji',async t=>{
  const {s,piotr,pytaj}=await pokoj(t)
  await s.ok('zlecBieg',{cel:'ania',id:null,wersja:4,data:'2026-12-27',typ:'Spokojny bieg',metry:5000},piotr)
  for(const [tekst,wzor] of [['Skróć interwały do 5 km',/ma rozpisane odcinki.*edytorze planu albo zamień cały trening/],['Skróć trening',/potrzebuję jeszcze: który trening/],['Skróć jutrzejszy bieg',/ile kilometrów ma mieć ten trening/],
    ['Skróć jutrzejszy bieg do 20 km',/ma dziś w planie 8 km\..*w drugą stronę/s],['Skróć piątkowy trening do 3 km',/zadany w minutach/],['Skróć wczorajszy trening do 3 km',/już minęły/],['Usuń rytmy',/nie widzę w planie treningu: Rytmy/],
    ['Skróć niedzielny trening do 3 km',/są 2 treningi: Długi bieg 18 km, Spokojny bieg 5 km.*Napisz, który/s],['Zamień jutrzejszy bieg na rower',/w edytorze planu/],['Zamień dni',/które dwa treningi/],['Przesuń jutrzejszy bieg na czwartek',/już jest w tym dniu/]]){
    const w=await pytaj(tekst)
    assert.match(w.tresc,wzor,tekst)
    assert.equal(w.propozycja,undefined,tekst)
  }
  assert.deepEqual((await s.ok('czeslawPropozycje',{},piotr)).propozycje,[])
  // Dwa treningi jednego dnia rozróżnia rodzaj.
  assert.equal(propozycja(await pytaj('Skróć niedzielny długi bieg do 15 km')),'Skrócić w planie zawodnika: Długi bieg z 2026-12-27, z 18 km do 15 km.')
})

test('zawodniczka: własny trening zmienia sama, treningu od trenera nie, ale dostaje drogę zamiast samej odmowy',async t=>{
  const {x,s,plan,pytaj,tak}=await pokoj(t),ania=await x.wejdz('ania'),z=tekst=>pytaj(tekst,ania,{miejsce:'kalendarz'})
  const odmowa=await z('Skróć jutrzejszy bieg do 5 km')
  assert.equal(odmowa.propozycja,undefined)
  assert.match(odmowa.tresc,/To trening od trenera: Spokojny bieg 8 km, 2026-12-24\. Zmienić go może tylko trener\..*Mogę go przesunąć.*„Wiadomości”/s)
  assert.equal((await z('Usuń jutrzejszy trening')).propozycja,undefined)
  const wersja=(await s.ok('tydzienPlanu',{},ania)).wersje.wlasny
  await s.ok('wlasnyTrening',{id:null,wersja,data:'2026-12-26',typ:'Spokojny bieg',metry:6000},ania)
  const w=await z('Wydłuż sobotni bieg do 7 km')
  assert.equal(propozycja(w),'Wydłużyć w Twoim planie: Spokojny bieg z 2026-12-26, z 6 km do 7 km.')
  assert.doesNotMatch(w.tresc,/Zawodnik zobaczy/)
  assert.equal((await tak(w,ania)).s,200)
  assert.ok((await s.ok('tydzienPlanu',{},ania)).jednostki.some(j=>j.data==='2026-12-26'&&j.metry===7000))
  assert.equal(propozycja(await z('Usuń sobotni trening')),'Usunąć z własnego planu: Spokojny bieg z 2026-12-26.')
  assert.deepEqual((await plan()).filter(j=>!j.startsWith('12-26')),PLAN,'plan trenera bez zmian')
})

test('uprawnienia: bez zgody na plan trener nie przygotuje zmiany, cudza propozycja nie istnieje, a zatwierdzenie po cofnięciu zgody nic nie zapisuje',async t=>{
  const {x,s,pytaj,plan,tak}=await pokoj(t),w=await pytaj('Skróć jutrzejszy bieg do 5 km'),ania=await x.wejdz('ania')
  assert.equal((await tak(w,ania)).s,404,'propozycja trenera nie należy do zawodniczki')
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi']},'cofniecie-proba')
  const piotr=await x.wejdz('piotr','trener')
  assert.equal((await tak(w,piotr)).s,403)
  assert.equal((await s.post('czeslaw',{tekst:'Skróć jutrzejszy bieg do 5 km',miejsce:'zawodnik',cel:'ania'},piotr)).s,403)
  // Plan z zakończonej współpracy zawodniczka czyta w historii. Dystans jest w nim taki, jaki był.
  const o=await s.ok('kalendarzOkresu',{od:'2026-12-21',do:'2026-12-31'},await x.wejdz('ania'))
  assert.deepEqual([...o.dawne,...Object.entries(o.dni).flatMap(([data,d])=>d.plan.map(j=>({...j,data})))].filter(j=>j.data==='2026-12-24').map(j=>j.metry),[8000])
})

test('pytanie to nie polecenie: „Czy zwiększam kilometraż?”, „Zrób analizę” i sprawy studia nie ruszają planu',async t=>{
  const {s,piotr,pytaj}=await pokoj(t)
  for(const tekst of ['Czy ostatnio zwiększa kilometraż zbyt szybko?','Zrób analizę ostatniego biegu','Ile trzeba zmniejszać kilometraż przed startem?','Dlaczego skrócił ostatni bieg?','Zmień styl odpowiedzi na krótszy','Usuń tę rozmowę','Odwołaj rezerwację na trening w studiu']){
    const w=await pytaj(tekst)
    assert.equal(w.propozycja,undefined,tekst+': '+w.tresc)
    assert.doesNotMatch(w.tresc,/potrzebuję jeszcze: (który trening|ile kilometrów|na jaki)/,tekst)
  }
  assert.deepEqual((await s.ok('czeslawPropozycje',{},piotr)).propozycje,[])
})

test('próba na sucho bierze z serwera tylko podpis, powód i dwie strony zmiany, a pola propozycji są zamkniętą listą',async t=>{
  const {s,piotr}=await pokoj(t),q={wersja:4,id:[1],co:'dystans',metry:5000},r=ODCZYTY['proba-zmiany'].wynik(await s.ok('podgladZmian',{cel:'ania',...q},piotr))
  assert.deepEqual({...r,podpis:/^[0-9a-f]{64}$/.test(r.podpis)},{podpis:true,ile:1,powod:null,zmiana:{id:1,data:'2026-12-24',typ:'Spokojny bieg',metry:5000,przed:{data:'2026-12-24',typ:'Spokojny bieg',metry:8000}}})
  const dane={cel:'ania',id:1,wersja:4,podpis:r.podpis,nazwa:'Spokojny bieg',z:'2026-12-24',bylo:8000,metry:5000}
  assert.ok(sprawdzPropozycje('zmien-dystans','trener',dane).n)
  assert.deepEqual(PROPOZYCJE['zmien-dystans'].polecenie(dane),{cel:'ania',wersja:4,id:[1],co:'dystans',metry:5000,podpis:r.podpis})
  assert.deepEqual(PROPOZYCJE['zmien-dystans'].polecenie({...dane,cel:''}),{wersja:4,id:[1],co:'dystans',metry:5000,podpis:r.podpis},'własny plan idzie bez pola cel')
  for(const zly of [{podpis:'x'},{metry:100},{id:0},{wersja:-1},{z:'jutro'},{nazwa:''},{dodatek:1}])assert.equal(sprawdzPropozycje('zmien-dystans','trener',{...dane,...zly}).kod,400,JSON.stringify(zly))
  for(const rola of ['wlasciciel','pracownik','administrator'])assert.equal(sprawdzPropozycje('usun-trening',rola,dane).kod,403,rola)
})

test('propozycja mówi, o kogo chodzi, a ta sama prośba powtórzona nie tworzy drugiej: liczy się od nowa na dzisiejszym planie',async t=>{
  const {x,s,piotr,pytaj,plan,tak}=await pokoj(t),lista=async(sesja=piotr)=>(await s.ok('czeslawPropozycje',{},sesja)).propozycje
  const druga=(await s.ok('rozmowy',{},piotr)).podopieczni.find(a=>a.id!=='ania')
  await s.ok('zlecBieg',{cel:druga.id,id:null,wersja:0,data:'2026-12-24',typ:'Spokojny bieg',metry:8000},piotr)
  const a=await pytaj('Skróć jutrzejszy bieg do 5 km')
  await s.ok('zlecBieg',{cel:'ania',id:null,wersja:4,data:'2026-12-31',typ:'Rytmy',metry:6000},piotr)
  const b=await pytaj('Skróć jutrzejszy bieg do 5 km'),c=await pytaj('Skróć jutrzejszy bieg do 5 km',piotr,{miejsce:'zawodnik',cel:druga.id})
  assert.equal(b.propozycja.id,a.propozycja.id)
  assert.notEqual(c.propozycja.id,a.propozycja.id,'to samo zdanie o innej osobie to inna propozycja')
  assert.deepEqual((await lista()).map(p=>[p.cel,p.osoba,p.opis]).sort(),[['ania','Konto ania','Skrócić w planie zawodnika: Spokojny bieg z 2026-12-24, z 8 km do 5 km.'],[druga.id,druga.nazwa,'Skrócić w planie zawodnika: Spokojny bieg z 2026-12-24, z 8 km do 5 km.']].sort())
  // Plan zmienił się po pierwszej prośbie. Zatwierdzenie działa, bo druga prośba policzyła zmianę na nowym planie.
  assert.equal((await tak(b)).s,200)
  assert.equal((await plan())[0],'12-24 Spokojny bieg 5000 Luźno, bez zegarka.')
  // Własne propozycje zawodniczki nie mają osoby, a po zakończeniu współpracy trener widzi, że to już nie jego zawodnik.
  const ania=await x.wejdz('ania')
  await pytaj('Ustaw cel tygodnia na 40 km',ania,{miejsce:'ogolne'})
  assert.deepEqual((await lista(ania)).map(p=>[p.cel,p.osoba]),[[undefined,undefined]])
})
