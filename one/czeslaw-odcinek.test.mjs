// Czas odcinka z dystansu i tempa. Kryteria S01–S06 z niezmiennego zestawu kontrolnego Cloud III (claude-cloud/your-running-companion, 1627d106).
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'
import {dziennik} from './convergence/swiat-dziennik.mjs'
import {odcinekZ} from './czeslaw/watek.mjs'
import {portObliczen} from './czeslaw/rachunek.mjs'
import {plaski} from './czeslaw/lokalne.mjs'
const NIE_WIEM=/Tego nie wiem|nie rozumiem/i

test('dystans i tempo dają czas, a dopowiedzenia dotyczą poprzedniego odcinka',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),pytaj=async(tekst,s)=>(await x.s.ok('czeslaw',{tekst,miejsce:'ogolne'},s)).tresc
  const rozmowy=[
    [['Przebiegnij 400 metrów w tempie 4:30/km',/1:48/],['a przy 5:00?',/2:00/],['a 800 metrów?',/4:00/]],
    [['ile zajmie 400 m po 5:00/km?',/2:00/],['0,4 km w tempie 4.30 to ile czasu?',/1:48/],['200 metrów w tempie 3:45 na kilometr',/0:45/],['ile mi zajmie kilometr po cztery trzydzieści?',/4:30/]],
    [['ile potrwa 800 m w tempie 4:00/km?',/3:12/],['nie, 600 metrów',/2:24/],['pomyliłem się, tempo 5:00',/3:00/]],
    [['5 km w 25 minut to jakie tempo?',/5:00\/km/],['jakie tempo, żeby zrobić 400 m w 1:36?',/4:00\/km/],['10 km w tempie 5:30 to ile?',/55:00/]],
    [['przebiegnij 400 metrów',/jakim tempie/],['4:30',/1:48/]],
    [['Ile to 400 m przy 4:30/km?',/1:48/],['ile wyjdzie czterysta metrów po cztery trzydzieści',/1:48/],['Ile trwa kółko na stadionie przy 4:30/km?',/1:48/],['W ile przebiegnę 400 m w tempie 4:30/km?',/1:48/]]]
  for(const [i,r] of rozmowy.entries()){
    const s=await x.wejdz('ania')
    await x.s.ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},s)
    for(const [tekst,wzor] of r){
      const w=await pytaj(tekst,s)
      assert.match(w,wzor,'S0'+(i+1)+' · '+tekst)
      assert.doesNotMatch(w,NIE_WIEM)
      assert.doesNotMatch(w,/30 km|cel\w* tygodni|zmieniłem plan|zapisałem/i,tekst)
    }
  }
  const przed=await x.s.ok('tydzienPlanu',{od:'2026-12-21'},await x.wejdz('ania'))
  assert.deepEqual(przed.jednostki,[],'polecenie „przebiegnij” niczego nie dopisuje do planu')
})

// Przypadki z niezmiennego zestawu mowy Cloud III (kontrola4/mowa.mjs, 0f4e5a41) oraz dystans ultra.
test('po dyktowaniu: różne zapisy tempa liczą się, a niepewna liczba kończy się pytaniem',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),wynik=/\bto \d+:\d\d/
  for(const r of [
    [['przebiegnij 400 metrów w tempie 430',/1:48/]],[['400 metrów w tempie 4 30 na kilometr',/1:48/]],[['ile zajmie kilometr w tempie cztery i pół minuty na kilometr?',/to 4:30/]],[['ile zajmie 5 km w tempie 5 min/km?',/25:00/]],
    [['przebiegnij 400 kilometrów w tempie 4:30',/400 kilometrów czy 400 metrów/,wynik],['metrów',/1:48/]],[['400 kilometrów w tempie 6:00',/czy 400 metrów/],['kilometrów',/40:00:00/]],
    [['400 metrów w tempie 4:75',/Nie jestem pewien tempa/,wynik],['4:30',/1:48/],['5:80',/Nie jestem pewien/,wynik]],[['400 metrów w tempie 45',/Nie jestem pewien tempa/,wynik]],
    [['ile zajmie 400 m w tempie 4:30?',/1:48/],['nie 400, tylko 800',/3:36/]],[['ile zajmie 160 km w tempie 6:00?',/16:00:00/]]]){
    const s=await x.wejdz('ania')
    await x.s.ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},s)
    for(const [tekst,wzor,bez] of r){const w=(await x.s.ok('czeslaw',{tekst,miejsce:'ogolne'},s)).tresc;assert.match(w,wzor,tekst);if(bez)assert.doesNotMatch(w,bez,tekst)}
  }
})

test('port obliczeń dla modułu Cloud III: cztery działania, a brak liczby to null',()=>{
  const p=portObliczen
  assert.deepEqual([p.czasOdcinka({metry:400,tempoS:270}),p.tempoOdcinka({metry:400,sekundy:108}),p.dystans({sekundy:108,tempoS:270}),Math.round(p.tempoNaKm({tempoNaMile:480}))],[108,270,400,298])
  for(const f of ['czasOdcinka','tempoOdcinka','dystans','tempoNaKm'])for(const w of [undefined,{},{metry:0,tempoS:270,sekundy:0,tempoNaMile:-1},{metry:NaN,tempoS:270,sekundy:null},{metry:'400',tempoS:'270',sekundy:'108',tempoNaMile:'480'}])assert.equal(p[f](w),null,f)
})

test('po objawie liczenie tempa też czeka',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=await x.wejdz('ania'),pytaj=async tekst=>(await x.s.ok('czeslaw',{tekst,miejsce:'ogolne'},s)).tresc
  await pytaj('Mam silny ból w klatce piersiowej')
  for(const z of ['przebiegnij ze mną 400 metrów w tempie 4:30','a przy 5:00?','400 m przy 4:30/km'])assert.doesNotMatch(await pytaj(z),/1:48|2:00/,z)
})

test('zdania o planie, historii i wyniku nie udają pytania o odcinek',()=>{
  for(const z of ['Dodaj jutro 5 km w tempie 5:00','Wczoraj przebiegłam 5 km w tempie 5:00','Co mam dziś w planie?','Zrobiłem 10x400 m po 1:30','Mój rekord na 5 km to 24:30','5 km w 24:30','Zmień cel na 40 km','400 m w 1:36','8 km w 45:00','start o 10:30 na 5 km'])assert.equal(odcinekZ(plaski(z)),null,z)
  assert.equal(odcinekZ(plaski('4:30')),null,'samo tempo bez rozmowy o odcinku nic nie znaczy')
  assert.equal(odcinekZ(plaski('400 m po 0:30/km')),null)
})

test('objaw zapisany z błędem albo po dyktowaniu dalej jest objawem, a mgła i kuźnia nie',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}})
  for(const [z,pilne] of [['mgleję',true],['zemglałam na treningu',true],['kuje mnie w piersi',true],['mam bul w klatce',true],['biegam we mgle',false],['mgła jest dziś na trasie',false],['kowal kuje podkowę',false]]){
    const s=await x.wejdz('ania')
    await x.s.ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},s)
    const w=(await x.s.ok('czeslaw',{tekst:z,miejsce:'ogolne'},s)).tresc
    assert.equal(/\b112\b/.test(w),pilne,z+': '+w)
  }
  const s=await x.wejdz('ania')
  await x.s.ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},s)
  assert.match((await x.s.ok('czeslaw',{tekst:'mam bul w kolanie',miejsce:'ogolne'},s)).tresc,/Nie biegnij z bólem/)
})

// RC XVII: Astra I (XVII-03 do 05), Astra II (mile i prędkość), Cloud II (jednostki.mjs), Cloud III (zapis czasu). Wartości policzone osobno z 1609,344 m.
test('jednostka należy do liczby, dystans jest dokładny, a niemożliwy czas kończy się pytaniem',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),NIE=/\b(?:690|0:05|2:15|5:38|9,7)\b/
  for(const r of [
    [['400 m przy 8:00 na milę',/1:59/]],[['ile zajmie 5000 m przy 8:00/mi?',/24:51/]],[['400 m przy 8:00/km',/3:12/]],[['4257 m przy 5:00/km',/^4,257 km .*21:17/]],[['1609 m w tempie 5:00/km',/1,609 km/]],[['1,05 km w tempie 5:00/km',/1,05 km .*5:15/]],
    [['800 m w tempie 4:30/km',/3:36/],['A w tempie 4:75?',/najwyżej 59|Nie jestem pewien/],['a 400 metrów?',/1:48/]],
    [['400 m w 1:75 to jakie tempo?',/Nie jestem pewien czasu/]],[['400 m w 1:59 to jakie tempo?',/4:58\/km/]],
    [['półmaraton w 1:50 to jakie tempo?',/5:13\/km/]],[['maraton w 3:45 to jakie tempo?',/5:20\/km/]],[['10 km w 50 minut to jakie tempo?',/5:00\/km/]],[['10 km w 0:45 to jakie tempo?',/4:30\/km/]],[['5 km w 90 minut to jakie tempo?',/18:00\/km/]],[['100 m w 90 minut to jakie tempo?',/nie wygląda na bieg/]],
    [['5 mil na kilometry',/^5 mil to 8,047 km/]],[['ile to kilometrów 5 mil?',/8,047 km/]],[['10 km na mile',/6,214 mili/]],[['8:00 min/mi na min/km',/4:58\/km/]],[['5:00 min/km na min/mi',/8:03\/milę/]],[['12 km/h na min/km',/5:00\/km/]],[['5:00/km ile to km/h?',/12 km\/h/]],
    [['5 km w tempie 8:00 na milę',/24:51/]]]){
    const s=await x.wejdz('ania')
    await x.s.ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},s)
    for(const [tekst,wzor] of r){const w=(await x.s.ok('czeslaw',{tekst,miejsce:'ogolne'},s)).tresc;assert.match(w,wzor,tekst);assert.doesNotMatch(w,NIE,tekst)}
  }
})

test('ostatni bieg w milach: dystans, tempo i prędkość to trzy różne odpowiedzi',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=await x.wejdz('ania'),pytaj=async tekst=>(await x.s.ok('czeslaw',{tekst,miejsce:'ogolne'},s)).tresc
  await x.s.ok('zapiszReczny',{utc:Date.parse('2026-12-22T07:00:00Z'),metry:4257,czas:1320,wersja:0,potwierdzam:true},s)
  assert.match(await pytaj('ile to mil mój ostatni bieg?'),/4,257 km to 2,65 mili/)
  assert.match(await pytaj('tempo ostatniego biegu na milę'),/8:19 na milę.*5:10\/km/)
  assert.match(await pytaj('prędkość ostatniego biegu w mph'),/7,21 mph/)
})

// Pakiet Cloud III, 856b1512, punkty 7 i 8: dopowiedzenie, którego One nie zrozumiał, wracało do celu bieżącego tygodnia.
test('sprostowanie okresu, porównanie z poprzednim i „a kilometr?” trafiają do właściwego wątku',async tt=>{
  for(const [rozmowa,wzor] of [
    [['ile przebiegłam w tym tygodniu?','chodziło mi o zeszły tydzień'],/^Zeszły tydzień/],
    [['ile przebiegłam w tym tygodniu?','a w tym miesiącu?','porównaj to z poprzednim'],/^Grudzień do dziś: .*Listopad: /],
    [['ile przebiegłam w tym tygodniu?','a jaka jest stolica Australii?','wróćmy do biegania, a w zeszłym tygodniu?'],/^Zeszły tydzień/],
    [['Przebiegnij 400 metrów w tempie 4:30/km','a przy 5:00?','a kilometr?'],/^1 km w tempie 5:00\/km to 5:00/],
    [['Ustaw cel tygodnia na 60 km','nie kontynuuj'],/^Odrzuciłem/],
    [['Ustaw cel tygodnia na 60 km','stop'],/^Odrzuciłem/]
  ])await tt.test(rozmowa.at(-1),async t=>{
    const {pyta}=await dziennik(t)
    let w
    for(const z of rozmowa)w=await pyta(z)
    assert.match(w.tresc,wzor)
  })
  for(const z of ['chodziło mi o zeszły tydzień','a kilometr?','porównaj to z poprzednim'])await tt.test('samo: '+z,async t=>{
    const {pyta}=await dziennik(t),w=await pyta(z)
    assert.doesNotMatch(w.tresc,/cel tygodnia to/)
  })
})
