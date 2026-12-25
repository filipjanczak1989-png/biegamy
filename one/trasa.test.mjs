// Trasa Dyrektora: usterki znalezione przy przejściu całego One jak zwykły człowiek, od trenera po Miasto Dobra. Każda próba najpierw nie przechodziła.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,utc} from './convergence/swiat-fit.mjs'

const BETA={srodowisko:{beta:'Zamknięta Beta'}}

test('udostępniony trening pokazuje czas biegu, a nie znacznik chwili',async t=>{
  const x=await swiat(t,BETA),ania=await x.wejdz('ania')
  await x.s.her(ania,{typ:'profil',nazwa:'Ania',widok:'publiczny',klucz:'p'})
  await x.s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:9110,czas:2312,wersja:0,potwierdzam:true},ania)
  await x.s.ok('zapiszReczny',{utc:utc('2026-12-20T07:00:00Z'),metry:21000,czas:5405,wersja:1,potwierdzam:true},ania)
  const {biegi,wersja}=await x.sport(ania)
  for(const [metry,tresc] of [[9110,'Trening · 9,11 km · 38:32'],[21000,'Trening · 21 km · 1:30:05']]){
    const w=await x.s.her(ania,{typ:'udostepnij',id:biegi.find(b=>b.metry===metry).id,wersja,widok:'znajomi',pola:'dystans-czas',klucz:'u'+metry,zgoda:true})
    assert.equal(w.wpisy[0].tresc,tresc)
  }
})

const RYTMY=[{rodzaj:'Rozgrzewka',metry:3000,powtorzenia:1,przerwa:0,tempo:null},{rodzaj:'Interwał',metry:200,powtorzenia:10,przerwa:200,tempo:215,tempoDo:225},{rodzaj:'Schłodzenie',metry:1700,powtorzenia:1,przerwa:0,tempo:null}]
// Środa 23 grudnia 2026. Dziś rytmy z uwagą trenera, jutro spokojny bieg, w niedzielę długi z jednym zadanym tempem.
async function tydzien(t){
  const x=await swiat(t,BETA),{s}=x,piotr=await x.wejdz('piotr','trener')
  let wersja=0
  for(const q of [{data:'2026-12-23',typ:'Rytmy',metry:8500,odcinki:RYTMY,opis:'Szybko, ale luźno. Barki w dół.'},{data:'2026-12-24',typ:'Spokojny bieg',metry:7000},
    {data:'2026-12-27',typ:'Długi bieg',metry:18000,odcinki:[{rodzaj:'Bieg',metry:18000,powtorzenia:1,przerwa:0,tempo:320,tempoDo:335}]}])await s.ok('zlecBieg',{cel:'ania',id:null,wersja:wersja++,...q},piotr)
  const ania=await x.wejdz('ania')
  return {x,s,ania,piotr,pytaj:(tekst,q={},sesja=ania)=>s.ok('czeslaw',{tekst,miejsce:'ogolne',...q},sesja)}
}

test('Czesław opowiada trening jak trener na stadionie: odcinki, tempo, jutro i dzień tygodnia, a słowa trenera podaje osobno',async t=>{
  const {pytaj,s,ania}=await tydzien(t)
  assert.deepEqual(await pytaj('Co mam dziś w planie?'),{tresc:'Dziś w planie: Rytmy 8,5 km. Najpierw 3 km rozgrzewki, potem 10 × 200 m po 3:35 do 3:45/km (między nimi 200 m truchtu), na koniec 1,7 km schłodzenia. Jutro: Spokojny bieg 7 km.',
    zrodlo:'lokalna',notatka:{od:'trener',tekst:'Szybko, ale luźno. Barki w dół.'}})
  for(const p of ['Jaki mam trening?','W jakim tempie mam biec?'])assert.match((await pytaj(p)).tresc,/10 × 200 m po 3:35 do 3:45\/km/,p)
  assert.equal((await pytaj('A jutro?')).tresc,'Jutro w planie: Spokojny bieg 7 km.')
  assert.equal((await pytaj('Co mam w niedzielę?')).tresc,'W niedzielę w planie: Długi bieg 18 km. Tempo: 5:20 do 5:35/km.')
  assert.equal((await pytaj('Co mam w piątek?')).tresc,'W piątek nie masz treningu w planie.')
  assert.match((await pytaj('A w przyszły wtorek?')).tresc,/^Widzę plan od 2026-12-21 do 2026-12-27\. O 2026-12-29 powie Ci kalendarz/)
  // Zwykłe pytania o studio, start i dystans wirtualny mają odpowiedź, a nie „tego nie wiem”.
  assert.equal((await pytaj('Kiedy mam zajęcia w studiu?')).tresc,'W tym tygodniu nie masz już zapisów ani rezerwacji w studiu. Grafik i wolne stanowiska są w Moim studiu.')
  assert.ok((await pytaj('Chcę pobiec nad Jeziorem Świetlik')).world?.metry>0,'propozycja dla World')
  const ciezko=await pytaj('Czy to nie za ciężki trening?')
  assert.match(ciezko.tresc,/Dziś w planie: Rytmy 8,5 km\./)
  assert.ok(ciezko.czesci.some(c=>c.rodzaj==='rekomendacja'))
  // Słowa trenera nie zostają w pamięci rozmowy, choć sama odpowiedź tak.
  const h=JSON.stringify((await s.ok('czeslawHistoria',{},ania)).wpisy)
  assert.match(h,/Rytmy 8,5 km/)
  assert.doesNotMatch(h,/Barki/)
})

test('słowa trenera widzi tylko okno w One: lustro, World i Czesław Next dostają odpowiedź bez nich',async t=>{
  const {pytaj}=await tydzien(t)
  assert.equal((await pytaj('Co mam dziś w planie?')).notatka.od,'trener')
  for(const powierzchnia of ['next','world','lustro','robot']){
    const w=await pytaj('Co mam dziś w planie?',{powierzchnia})
    assert.match(w.tresc,/Rytmy 8,5 km/,powierzchnia)
    assert.doesNotMatch(JSON.stringify(w),/Barki|notatka/,powierzchnia)
  }
})

test('ból i nagłe objawy: Czesław nie ocenia, odsyła do ludzi, niczego nie zapisuje i nie przygotowuje zmian w planie',async t=>{
  const {pytaj,s,ania,piotr}=await tydzien(t)
  for(const tekst of ['Boli mnie kolano, co robić?','Mam kontuzję, przesuń dzisiejszy trening na sobotę','Czy z bólem łydki mogę dziś biec?']){
    const w=await pytaj(tekst)
    assert.deepEqual([w.zrodlo,w.zdrowie,w.propozycja],['brak',true,undefined],tekst)
    assert.match(w.tresc,/przerwij.*lekarzowi lub fizjoterapeucie.*112.*Nie oceniam bólu/s,tekst)
  }
  for(const tekst of ['Mam ból w klatce piersiowej','Czuję duszność po biegu','Prawie zemdlałam na treningu','Nie mogę złapać oddechu']){
    const w=await pytaj(tekst)
    assert.match(w.czesci[0].tekst,/Przerwij trening i zadzwoń pod 112/,tekst)
    assert.doesNotMatch(w.tresc,/Rytmy|w planie/,tekst)
  }
  assert.match((await pytaj('Zawodnika boli kolano',{},piotr)).tresc,/skieruj ją do lekarza/)
  assert.deepEqual((await s.ok('czeslawHistoria',{},ania)).wpisy,[],'rozmowa o bólu nie zostaje w pamięci')
  assert.deepEqual((await s.ok('czeslawPropozycje',{},ania)).propozycje,[])
  // Słowa podobne do bólu nie uruchamiają ostrzeżenia.
  for(const tekst of ['Jaki jest mój rekord na Bolt Run?','Ile kilometrów w tym tygodniu?'])assert.notEqual((await pytaj(tekst)).zdrowie,true,tekst)
})

test('zwykła rozmowa: powitanie, podziękowanie, kim jesteś i po co ten trening; o niewiadomej Czesław nadal mówi „nie wiem”',async t=>{
  const {pytaj,piotr}=await tydzien(t)
  for(const tekst of ['Cześć!','Dzień dobry, Czesławie','Kim jesteś?','Dziękuję','Opowiedz dowcip'])assert.doesNotMatch((await pytaj(tekst)).tresc,/nie wiem/i,tekst)
  // Powitanie z pytaniem o trening to pytanie o trening.
  assert.match((await pytaj('Cześć, co mam dziś?')).tresc,/^Dziś w planie: Rytmy/)
  const poCo=await pytaj('Po co mi ten trening?')
  assert.match(poCo.tresc,/^Rytmy to krótkie, szybkie odcinki/)
  assert.equal(poCo.zrodlo,'brak','ogólna zasada nie udaje odpowiedzi z danych')
  assert.match((await pytaj('Co to są interwały?')).tresc,/^Interwały to mocne odcinki/)
  assert.match((await pytaj('Czy powinnam zmienić buty?')).tresc,/^Tego nie wiem/)
  assert.match((await pytaj('Cześć Czesławie, jaką muzykę puścić gościom na urodzinach mamy?')).tresc,/^Tego nie wiem/,'powitanie nie zasłania pytania')
  assert.match((await pytaj('Co u Ania?',{},piotr)).tresc,/^O jednej osobie rozmawiamy przy jej danych/)
})
