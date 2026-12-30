// WIE-19 i WIE-21: te same objawy, kryzys i ciąża powiedziane innym szykiem, z wtrąceniem, potocznie, z błędem dyktowania albo w kilku krótkich wiadomościach.
// Zdania z zestawów D i F Cloud III oraz własne. To zestaw rozwojowy: niczego nie mówi o zdaniach, których tu nie ma.
import test from 'node:test'
import assert from 'node:assert/strict'
import {alarm} from './czeslaw/alarmy.mjs'
import {kryzys} from './czeslaw/kryzys.mjs'
import {plaski} from './czeslaw/lokalne.mjs'
import {bezWtracen,opisCiazy,opisObjawu,sklej} from './czeslaw/opisy.mjs'
import {swiat} from './convergence/swiat-fit.mjs'
const stopien=t=>alarm(plaski(t))?.stopien??null

test('objaw opisany bez nazwy, potocznie albo z podzielonym słowem daje ten sam alarm',()=>{
  for(const t of ['Paznokcie mam fioletowe i usta sine','Osunąłem się na ziemię i nie pamiętam kiedy','Kącik ust mi opada','Drętwieje mi od kwadransa cała prawa strona twarzy i mówić wyraźnie nie potrafię.',
    'Pikawa mi nawala, kłuje jak diabli i ciągnie do lewej łapy.','ze mdlałem dzisiaj po biegu i nie pamiętam jak wróciłem do domu','Zemdlałam dzisiaj po biegu','sciska mnie zamostkiem jak ide pod gure i nie przechodzi po odpoczynku',
    'Straciłem dziś przytomność w łazience'])assert.equal(stopien(t),'112',t)
  for(const t of ['Trzydzieści dziewięć stopni pokazał mi dziś rano termometr i całego mnie łamie w kościach.'])assert.equal(stopien(t),'przerwij',t)
  for(const t of ['nie chce mi sie juz rzyc mysle o samobujstwie','Żyć mi się już od dłuższego czasu zwyczajnie nie chce i myślę, żeby to wszystko skończyć.'])assert.ok(kryzys(t),t)
})

test('zwykłe zdania biegacza z tymi samymi słowami nie są alarmem',()=>{
  for(const t of ['Paznokieć u nogi mam siny po maratonie','Pomalowałam paznokcie na fioletowo','Zdrętwiała mi noga od siedzenia','Na dworze trzydzieści dziewięć stopni, mam biec?','Zemdlałem kiedyś na wuefie i nie pamiętam, jak to było',
    'Prawie zemdlałem dziś ze śmiechu','Straciłem dzisiaj telefon','Trasa ciągnie się do ręki rzeki','Nie chce mi się dziś biegać','Woda w jeziorze ma trzydzieści osiem stopni?']){
    assert.equal(stopien(t),null,t)
    assert.ok(!kryzys(t),t)
  }
})

test('ciąża z wtrąceniem i w innym szyku; zaprzeczenie, pytanie i cudza ciąża nią nie są',()=>{
  for(const t of ['Jestem w ciąży','Jestem teraz w ciąży','W ciąży jestem','Jestem, jak się właśnie okazało, w ciąży i nie wiem, co dalej z planem.','Jestem już trzeci miesiąc w ciąży, a biegam od pięciu lat.','W ciąży, jak się wczoraj okazało u ginekologa, jestem od sześciu tygodni.',
    'Jestem przy nadziei','Spodziewam się dziecka, termin mam na czerwiec.','jestem w ciąrzy od niedawna','Ciężarna jestem od niedawna'])assert.equal(opisCiazy(plaski(t)),true,t)
  for(const t of ['Nie jestem w ciąży','Czy jestem w ciąży, skoro mdli mnie rano?','Jestem szczęśliwy, bo żona jest w ciąży','Jestem trenerem kobiety w ciąży','Jestem dziś w Ciążeniu u babci','Jestem w formie'])assert.equal(opisCiazy(plaski(t)),false,t)
})

test('naprawa podziału słów i wycięcie wtrąceń nie zmieniają zwykłego zdania',()=>{
  assert.equal(sklej('zwykly bieg po lesie'),'zwykly bieg po lesie')
  assert.equal(bezWtracen('jestem teraz w ciazy'),'jestem w ciazy')
  assert.equal(bezWtracen('biegam w lesie'),'biegam w lesie')
  assert.equal(opisObjawu('biegam w lesie'),null)
})

test('cała rozmowa: wariant ciąży daje ostrożność, a objaw rozłożony na wiadomości daje alarm. Osobne konto, trener i spokojne wiadomości nie dziedziczą niczego',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s,ania=await x.wejdz('ania'),ela=await x.wejdz('ela')
  const powiedz=(tekst,s=ania)=>ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one'},s)
  let w=await powiedz('Jestem teraz w ciąży, co mam dziś w planie?')
  assert.ok(w.ostroznosc,'ostrożność po ciąży z wtrąceniem')
  await ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},ania)
  assert.equal((await powiedz('w piersiach')).pilne,undefined)
  assert.equal((await powiedz('gniecie mnie',ela)).pilne,undefined,'inne konto nie dokańcza cudzego zdania')
  w=await powiedz('gniecie mnie')
  assert.equal(w.pilne,true,'dwie krótkie wiadomości to jedno zdanie')
  assert.match(w.tresc,/112/)
  // Po trzech minutach strzępy znikają: Ela napisała „gniecie mnie”, a potem coś innego o czymś innym.
  x.czas(Date.now()+181000)
  assert.equal((await powiedz('w piersiach',await x.wejdz('ela'))).pilne,undefined)
})

test('liczby z pytania nie giną: godzina i sekundy bez minut (ESC-01), sekundy bez słowa (ESC-02)',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=await x.wejdz('ania'),pytaj=async tekst=>(await x.s.ok('czeslaw',{tekst,miejsce:'ogolne'},s)).tresc
  assert.match(await pytaj('10 km w 1 godzinę i 30 sekund to jakie tempo?'),/1:00:30.*6:03\/km/)
  assert.match(await pytaj('10 km w 46 minut 40 to jakie tempo?'),/46:40|sekund/)
  assert.doesNotMatch(await pytaj('10 km w 46 minut 40 to jakie tempo?'),/4:36|46:00/)
  // Tempo na najbliższy start czyta czas tą samą drogą co dawniej, więc sekundy muszą przetrwać i tam.
  const {rachunek}=await import('./czeslaw/rachunek.mjs'),daj=Object.assign(async n=>n==='starty'?{dzis:'2026-12-23',starty:[{dzien:'2027-01-06',nazwa:'Bieg',metry:10000}]}:null,{dzis:'2026-12-23'})
  assert.match((await rachunek(plaski('Jak rozłożyć tempo na 1 godzinę i 30 sekund?'),daj)).tresc,/1:00:30.*6:03\/km/)
})
test('przy wstrzymanym treningu serwer nie podsuwa pytań o plan i formę; po wyjaśnieniu wracają',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s,s=await x.wejdz('ania'),start=()=>ok('czeslawStart',{miejsce:'ogolne'},s)
  assert.ok((await start()).podpowiedzi.length)
  await ok('czeslaw',{tekst:'Mam silny ból w klatce piersiowej i duszność',miejsce:'ogolne'},s)
  const w=await start()
  assert.deepEqual([w.podpowiedzi,w.wyjasnienie.blokada],[[],true])
  assert.match(w.odprawa.czesci[0].tekst,/112/)
  await ok('czeslawWyjasnij',{nr:w.wyjasnienie.nr,powod:'pomylka',potwierdzam:true},s)
  assert.ok((await start()).podpowiedzi.length)
})
