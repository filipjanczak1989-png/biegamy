// Wiesław pytał „potrzebuję jeszcze: dzień”, a na odpowiedź „w piątek” mówił, co jest w piątek w planie. Teraz odpowiedź dokańcza prośbę.
// Prawdziwy serwer, zmyślone dane, bez modeli. Środa 23 grudnia 2026.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'
import {dokancza} from './czeslaw/dzialania.mjs'
import {normalizuj} from './czeslaw/jezyk.mjs'

// Tak wysyła okno rozmowy w One. Bez tego próba omija przymiarkę zmian i kartę odpowiedzi.
const OKNO={powierzchnia:'one',tylkoRozmowa:true}
async function pokoj(t,o={}){
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'},...o}),{s}=x,ania=await x.wejdz('ania')
  let w=0
  for(const [data,typ,metry] of [['2026-12-23','Spokojny bieg',8000],['2026-12-24','Interwały',6000],['2026-12-27','Długi bieg',18000],['2026-12-29','Rytmy',9000],['2027-01-03','Długi bieg',20000]])await s.ok('wlasnyTrening',{id:null,wersja:w++,data,typ,metry},ania)
  const rozmowa=async(...l)=>{
    await s.ok('czeslawZapomnij',{potwierdzam:true},ania)
    let o
    for(const tekst of l)o=await s.ok('czeslaw',{tekst,miejsce:'ogolne',...OKNO},ania)
    if(o.propozycja)await s.ok('czeslawOdrzuc',{id:o.propozycja.id},ania)
    return o
  }
  return {x,s,ania,rozmowa,plan:async()=>(await s.ok('tydzienPlanu',{},ania)).jednostki.map(j=>j.data+' '+j.typ+' '+j.metry).sort()}
}

test('odpowiedź na pytanie Wiesława dokańcza prośbę, także w kilku krokach, a plan rusza się dopiero po „Zatwierdź”',async t=>{
  const {rozmowa,plan}=await pokoj(t),przed=await plan()
  for(const [opis,...l] of [
    ['Dodać do Twojego planu: Spokojny bieg, 8 km, 2026-12-25.','Dodaj spokojny bieg w piątek','8 km'],['Dodać do Twojego planu: Spokojny bieg, 8 km, 2026-12-25.','Dodaj spokojny bieg w piątek','8'],
    ['Dodać do Twojego planu: Spokojny bieg, 8 km, 2026-12-25.','Dodaj spokojny bieg','w piątek','8 km'],['Dodać do Twojego planu: Spokojny bieg, 5 km, 2026-12-28.','Dodaj spokojny bieg 5 km','28.12'],
    ['Dodać do Twojego planu: Spokojny bieg, 8 km, 2027-01-02.','Dodaj spokojny bieg 8 km w sobotę 3 stycznia','w sobotę'],['Dodać do Twojego planu: Spokojny bieg, 8 km, 2027-01-03.','Dodaj spokojny bieg 8 km w sobotę 3 stycznia','niedziela'],
    ['Skrócić w Twoim planie: Długi bieg z 2026-12-27, z 18 km do 10 km.','Skróć długi bieg','do 10 km'],['Skrócić w Twoim planie: Długi bieg z 2027-01-03, z 20 km do 10 km.','Skróć długi bieg 31 lutego do 10 km','3 stycznia'],
    ['Skrócić w Twoim planie: Długi bieg z 2027-01-03, z 20 km do 10 km.','Skróć drugi długi bieg do 10 km','3.01'],['Usunąć z własnego planu: Interwały z 2026-12-24.','Usuń trening','jutrzejszy'],
    ['Przesunąć trening Spokojny bieg z 2026-12-23 na 2026-12-26.','Przesuń dzisiejszy trening','na sobotę'],['Przesunąć trening Spokojny bieg z 2026-12-23 na 2026-12-28.','Przesuń dzisiejszy trening','28.12'],['Przesunąć trening Interwały z 2026-12-24 na 2026-12-25.','Przełóż mi jutrzejszy trening.','A na piątek?'],['Dodać do Twojego planu: Spokojny bieg, 5 km, 2026-12-25.','Dodaj spokojny bieg 5 km','W piątek?'],
    ['Przesunąć trening Długi bieg z 2026-12-27 na 2026-12-24.','Przesuń długi bieg','na jutro'],['Zamienić dniami w Twoim planie: Długi bieg z 2026-12-27 i Interwały z 2026-12-24.','Zamień długi bieg','z jutrzejszym'],
    ['Usunąć z własnego planu: Długi bieg z 2026-12-27.','Usuń długi bieg i interwały','długi bieg'],['Skrócić w Twoim planie: Rytmy z 2026-12-29, z 9 km do 6 km.','Skróć rytmy i długi bieg do 6 km','rytmy'],
    ['Przesunąć trening Rytmy z 2026-12-29 na 2026-12-26.','Przesuń trening z 31.02 na sobotę','z wtorku'],['Zamienić dniami w Twoim planie: Rytmy z 2026-12-29 i Interwały z 2026-12-24.','Zamień wtorek','z czwartkiem'],
    ['Dodać do Twoich startów: Bieg Noworoczny, 2027-01-01, 10 km.','Dodaj start Bieg Noworoczny 10 km','1.01'],['Dodać do Twoich startów: Bieg Noworoczny, 2027-01-01, 10 km.','Dodaj start Bieg Noworoczny','1 stycznia 10 km'],['Ustawić Twój cel tygodnia na 40 km.','Ustaw cel tygodnia','40']])
    assert.equal((await rozmowa(...l)).propozycja?.opis,opis,l.join(' → '))
  assert.deepEqual(await plan(),przed)
})

test('nowe pytanie, nowa prośba, objaw i zwykłe słowo po pytaniu Wiesława znaczą to, co mówią; prośba czeka tylko na jedną wiadomość',async t=>{
  const {rozmowa}=await pokoj(t),prosba='Dodaj spokojny bieg 5 km'
  for(const [wzor,...l] of [[/^Jutro w planie: Interwały/,prosba,'A co mam jutro?'],[/^Jutro w planie: Interwały/,prosba,'co mam jutro'],[/112|lekarz/i,prosba,'Boli mnie w klatce'],[/^(?!.*Dodać do Twojego planu)/,prosba,'nie, zostaw'],[/^(?!.*Dodać do Twojego planu)/,prosba,'dzięki'],
    [/^W piątek nie masz treningu w planie/,prosba,'Jaki mam cel tygodnia?','w piątek'],[/^W piątek nie masz treningu w planie/,prosba,'28.12','w piątek']]){
    const o=await rozmowa(...l)
    assert.equal(o.propozycja,undefined,l.join(' → '))
    assert.match(o.tresc,wzor,l.join(' → '))
  }
  // „Usuń tę rozmowę” usuwa też prośbę, która czekała.
  await rozmowa(prosba)
  assert.match((await rozmowa('w piątek')).tresc,/^W piątek nie masz treningu w planie/)
  // Odpowiedź, która niczego nie dopowiada, nie zapętla tego samego pytania.
  assert.doesNotMatch((await rozmowa(prosba,'interwały')).tresc,/potrzebuję jeszcze/)
  assert.match((await rozmowa(prosba,'Usuń jutrzejszy trening')).propozycja.opis,/^Usunąć z własnego planu: Interwały z 2026-12-24/)
  for(const [q,tak] of [['w piątek',true],['8 km',true],['o 18',true],['interwały',true],['Ile mam km?',false],['dzięki',false],['nie, 28.12 mam wolne',false],['Usuń trening w piątek',false],['w piątek po pracy będę u siostry na urodzinach i nie pobiegnę',false]])assert.equal(dokancza(normalizuj(q).kanon),tak,q)
})

test('trener: prośba o Ani czeka na dokończenie tylko w rozmowie o Ani, także gdy imię padło w zdaniu',async t=>{
  const {x,s}=await pokoj(t),piotr=await x.wejdz('piotr','trener')
  await s.ok('zlecBieg',{cel:'ania',id:null,wersja:0,data:'2026-12-30',typ:'Bieg ciągły',metry:12000},piotr)
  const o=(tekst,cel)=>s.ok('czeslaw',{tekst,miejsce:cel?'zawodnik':'ogolne',...OKNO,...(cel?{cel}:{})},piotr)
  assert.match((await o('Skróć bieg ciągły','ania')).tresc,/ile kilometrów/)
  assert.equal((await o('do 8 km')).propozycja,undefined,'w rozmowie o całym zespole nie ma czego dokańczać')
  assert.match((await o('Skróć bieg ciągły','ania')).tresc,/ile kilometrów/)
  assert.equal((await o('do 8 km','ania')).propozycja.opis,'Skrócić w planie zawodnika: Bieg ciągły z 2026-12-30, z 12 km do 8 km.')
  const imie=(await s.ok('rozmowy',{},piotr)).podopieczni.find(a=>a.id==='ania').nazwa
  assert.match((await o('Skróć bieg ciągły: '+imie)).tresc,/ile kilometrów/)
  assert.equal((await o('do 9 km')).propozycja?.opis,'Skrócić w planie zawodnika: Bieg ciągły z 2026-12-30, z 12 km do 9 km.')
  // „9 km” i „30.12” to dwa, trzy znaki. Tak krótkie zdanie bez pytania Wiesława znaczyło prośbę o podsumowanie zawodnika.
  for(const [prosba,odp,opis] of [['Skróć bieg ciągły: '+imie,'9 km','Skrócić w planie zawodnika: Bieg ciągły z 2026-12-30, z 12 km do 9 km.'],['Skróć bieg ciągły: '+imie,'9','Skrócić w planie zawodnika: Bieg ciągły z 2026-12-30, z 12 km do 9 km.'],['Usuń bieg ciągły w styczniu: '+imie,'30.12','Usunąć z planu zawodnika: Bieg ciągły z 2026-12-30.']]){
    await o(prosba)
    assert.equal((await o(odp)).propozycja?.opis,opis,prosba+' → '+odp)
  }
})

test('niepełna prośba nie przechodzi przez północ ani na wspólny ekran',async t=>{
  const {x,s,ania}=await pokoj(t,{teraz:Date.parse('2026-12-23T22:50:00Z')}),pyta=(tekst,o=OKNO)=>s.ok('czeslaw',{tekst,miejsce:'ogolne',...o},ania),ile=async()=>(await s.ok('czeslawPropozycje',{},ania)).propozycje.length
  // Trening stoi też w dzień, który po północy będzie jutrem. Bez tego próba przechodziłaby z byle powodu.
  await s.ok('wlasnyTrening',{id:null,wersja:5,data:'2026-12-25',typ:'Rytmy',metry:7000},ania)
  await pyta('Przesuń jutrzejszy trening')
  assert.equal((await pyta('na sobotę')).propozycja.opis,'Przesunąć trening Interwały z 2026-12-24 na 2026-12-26.')
  // Lustro i robot stoją we wspólnej sali. Ktoś obok nie dokończy prośby z prywatnego okna.
  await pyta('Przesuń jutrzejszy trening')
  for(const powierzchnia of ['lustro','robot'])await pyta('na poniedziałek',{powierzchnia})
  assert.equal(await ile(),1)
  await pyta('Przesuń jutrzejszy trening')
  x.czas(Date.parse('2026-12-23T23:05:00Z'))
  const po=await pyta('na sobotę')
  assert.equal(po.propozycja,undefined,'„jutrzejszy” sprzed północy to już dzisiejszy')
  assert.equal(await ile(),1)
})
