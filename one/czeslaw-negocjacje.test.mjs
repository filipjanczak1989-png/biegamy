import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {poZmianie} from './czeslaw/negocjacje.mjs'

// Rozmowa odbiorowa Dyrektora z 29.12.2026 i te same sprawy innymi słowami. Dane zmyślone.
async function rozmowa(t){
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),z=await x.wejdz('ania')
  let wersja=0
  for(const [d,m] of [['2026-12-01',8000],['2026-12-03',10000],['2026-12-08',9000],['2026-12-10',10000],['2026-12-12',14000],['2026-12-15',8000],['2026-12-17',12000],['2026-12-20',16000],['2026-12-22',8000]])
    await x.s.ok('zapiszReczny',{utc:utc(d+'T07:00:00Z'),metry:m,czas:Math.round(m*.33),wersja:wersja++,potwierdzam:true},z)
  for(const [i,[data,typ,metry]] of [['2026-12-23','Interwały',10000],['2026-12-24','Spokojny bieg',8000],['2026-12-26','Bieg ciągły',10000],['2026-12-27','Długi bieg',18000]].entries())await x.s.ok('wlasnyTrening',{id:null,wersja:i,data,typ,metry},z)
  await x.s.ok('zapiszStart',{id:'5'.repeat(32),wersja:0,nazwa:'Półmaraton Zimowy',dzien:'2027-01-17',metry:21098,cel:6300},z)
  const plan=async()=>(await x.s.ok('tydzienPlanu',{},z)).jednostki.map(j=>[j.data,j.typ,j.metry])
  return {x,z,plan,pytaj:tekst=>x.s.ok('czeslaw',{tekst,miejsce:'ogolne'},z)}
}
test('rozmowa Dyrektora: od pytania o dziś do gotowej, bezpieczniejszej propozycji, a plan zmienia dopiero przycisk',async t=>{
  const {x,z,plan,pytaj}=await rozmowa(t),przed=await plan()
  assert.match((await pytaj('Siema Wiechu, co dzisiaj za męczarnie?')).tresc,/Dziś w planie: Interwały 10 km/)
  assert.match((await pytaj('A mogę zrobić to jutro?')).propozycja.opis,/^Przesunąć trening Interwały z 2026-12-23 na 2026-12-24/)
  const zamiana=await pytaj('Nie, jednak zamień mi to z czwartkiem.')
  assert.match(zamiana.propozycja.opis,/Interwały z 2026-12-23 i Spokojny bieg z 2026-12-24/)
  assert.match((await pytaj('A jak będzie wtedy wyglądał cały tydzień?')).tresc,/Środa: Spokojny bieg 8 km\nCzwartek: Interwały 10 km\nSobota: Bieg ciągły 10 km\nNiedziela: Długi bieg 18 km\nRazem 46 km/)
  assert.match((await pytaj('Nie będzie za dużo przed półmaratonem?')).tresc,/^Tak, to dużo\. Z tą zmianą w tygodniu wyjdzie 54 km\. .*średnio 29 km\..*zostało 25 dni/)
  const lzejsza=await pytaj('To przygotuj bezpieczniejszą propozycję.')
  assert.match(lzejsza.propozycja.opis,/^Skrócić w Twoim planie: Interwały z 2026-12-23, z 10 km do 8 km/)
  assert.match(lzejsza.tresc,/To zastępuje poprzednią propozycję\. Zmianę dnia zrobimy osobno/)
  assert.match((await pytaj('Pokaż, co dokładnie zmienisz.')).tresc,/^Zmienię dokładnie to:\nŚroda: Interwały 10 km → Interwały 8 km\nReszta tygodnia zostaje bez zmian\. W tygodniu będzie o 2 km mniej\./)
  const koniec=await pytaj('Dobra, zatwierdzam.')
  assert.match(koniec.tresc,/„Zatwierdź”/)
  assert.deepEqual(await plan(),przed,'samo słowo nie zapisuje')
  await x.s.ok('czeslawZatwierdz',{id:lzejsza.propozycja.id},z)
  assert.deepEqual((await plan())[0],['2026-12-23','Interwały',8000])
})
test('te same sprawy innymi słowami trafiają w tę samą zmianę',async t=>{
  for(const [zdania,wzor] of [
    [['zamień to z czwartkiem','a zamień mi go z czwartkiem','lepiej podmień ten trening z czwartkiem','to jednak zamień to z jutrem'],/Zamienić dniami|Po zmianie|Interwały z 2026-12-23 i Spokojny bieg z 2026-12-24/],
    [['jak wtedy wygląda tydzień?','a jak po tej zmianie będzie wyglądał tydzień','pokaż cały tydzień po zmianie'],/Po tej zmianie tydzień wygląda tak:\n/],
    [['nie za dużo?','czy to nie będzie za ciężko?','nie przesadzę?','to nie za mocno przed startem?'],/w tygodniu wyjdzie 5\d km/],
    [['daj lżejszą wersję','zaproponuj ostrożniejszy wariant','przygotuj łagodniejszą propozycję','zrób to bezpieczniej'],/Skrócić w Twoim planie: Interwały/],
    [['co dokładnie się zmieni?','powiedz dokładnie co zmieniasz','wypisz co się zmieni'],/^Zmienię dokładnie to:/]
  ])for(const zdanie of zdania)await t.test(zdanie,async t=>{
    const {pytaj}=await rozmowa(t)
    await pytaj('Co mam dzisiaj?');await pytaj('A mogę zrobić to jutro?')
    const w=await pytaj(zdanie)
    assert.match(w.tresc,wzor)
    assert.ok(w.propozycja,'karta z decyzją zostaje')
  })
})
test('ból i trudna chwila mają pierwszeństwo przed rozmową o zmianie, a bez propozycji nic się nie udaje',async t=>{
  const {pytaj}=await rozmowa(t)
  assert.doesNotMatch((await pytaj('Pokaż, co dokładnie zmienisz.')).tresc,/^Zmienię/)
  await pytaj('Co mam dzisiaj?');await pytaj('A mogę zrobić to jutro?')
  assert.match((await pytaj('boli mnie kolano, nie za dużo?')).tresc,/Nie biegnij z bólem/)
})
test('plan po każdej zmianie, którą umie przygotować Wiesław',()=>{
  const l=[{id:1,data:'2026-12-23',typ:'Interwały',metry:10000,stan:'zaplanowany'},{id:2,data:'2026-12-24',typ:'Spokojny bieg',metry:8000,stan:'zaplanowany'},{id:3,data:'2026-12-25',typ:'Dzień wolny',stan:'odpoczynek'}]
  const po=(narzedzie,dane)=>poZmianie(l,{narzedzie,dane})?.map(j=>j.data.slice(8)+' '+j.typ+' '+j.metry/1000).sort()
  assert.deepEqual(po('przesun-trening',{id:1,data:'2026-12-26'}),['24 Spokojny bieg 8','26 Interwały 10'])
  assert.deepEqual(po('zmien-dzien',{id:1,dni:3}),['24 Spokojny bieg 8','26 Interwały 10'])
  assert.deepEqual(po('zmien-dystans',{id:1,metry:8000}),['23 Interwały 8','24 Spokojny bieg 8'])
  assert.deepEqual(po('zamien-trening',{id:1,typ:'Fartlek',metry:7000}),['23 Fartlek 7','24 Spokojny bieg 8'])
  assert.deepEqual(po('zamien-dni',{id:1,id2:2}),['23 Spokojny bieg 8','24 Interwały 10'])
  assert.deepEqual(po('usun-trening',{id:1}),['24 Spokojny bieg 8'])
  assert.deepEqual(po('dodaj-trening',{data:'2026-12-26',typ:'Długi bieg',metry:16000}),['23 Interwały 10','24 Spokojny bieg 8','26 Długi bieg 16'])
  assert.equal(po('cel-tygodnia',{metry:1}),undefined)
  assert.equal(l[0].data,'2026-12-23','odczyt planu zostaje nietknięty')
})
