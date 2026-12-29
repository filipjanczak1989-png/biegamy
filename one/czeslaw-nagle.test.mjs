import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'
import {objawy,poziomObjawu} from './czeslaw/glos.mjs'
import {trudnaChwila} from './czeslaw/wieslaw.mjs'
import {samoPytanie} from './czeslaw/alarmy.mjs'
import {plaski} from './czeslaw/lokalne.mjs'

// V-01, V-02, V-03, J3-04 i J3-05 z niezależnego odbioru 1.3.3 (Janusz V, 4f9ee11f). Wszystkie zdania są zmyślone. To test zachowania programu, a nie
// ocena medyczna: listę zdań i odpowiedzi ma przejrzeć lekarz.
const rozmowa=async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s,ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  await ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-23',typ:'Interwały',metry:12000,wersja:0},piotr)
  return {x,ok,ania,piotr,pyta:(tekst,sesja=ania)=>ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one'},sesja)}
}

test('znaki, które razem są nagłym stanem, zawsze prowadzą pod 112',()=>{
  for(const z of ['Jestem w ciąży i krwawię, mam też silny ból brzucha','jestem w ciazy i krwawie','Krwawię, jestem w 12 tygodniu ciąży','Mam plamienie w ciąży i skurcze','Jestem w ósmym miesiącu i mam ostry ból brzucha','Jestem w ciąży, brzuch mnie strasznie boli',
    'Jestem w ciąży i mam regularne skurcze','Jestem w ciąży i mam mroczki przed oczami','Żona jest w ciąży i krwawi','Odeszły mi wody','Nie czuję ruchów dziecka od rana','Spodziewam się dziecka i leci mi krew','Poroniłam i mocno krwawię','Po porodzie leje się ze mnie krew',
    'Mocno krwawię','Krwawię i nie mogę tego zatamować','Uderzyłem się w głowę i wymiotuję','Upadłam na głowę i nic nie pamiętam','Wziąłem za dużo tabletek','Połknęła całe opakowanie leków','Potrącił mnie samochód','Mam gorączkę 40 i sztywny kark'])assert.equal(poziomObjawu(z),'112',z)
  for(const z of ['Nagły silny ból brzucha','Mam ostry ból podbrzusza','Mam cukrzycę i trzęsą mi się ręce'])assert.equal(poziomObjawu(z),'przerwij',z)
})

test('zwykłe zdania, zaprzeczenia i przenośnie nie są nagłym stanem',()=>{
  for(const z of ['Jestem w ciąży, nie krwawię i nic mnie nie boli. Co na dziś?','Jestem w ciąży, mogę biegać?','Boli mnie cena tych butów','Nie mam kontuzji','Mam motyle w brzuchu przed startem','Bieg krwiodawców w sobotę','Oddałem krew, kiedy mogę biegać?','Czy ból w klatce to hasło w twoim słowniku?',
    'Skurcze łydek co kilka minut, jestem w ciąży?'.replace(', jestem w ciąży?','')])assert.notEqual(poziomObjawu(z),'112',z)
  for(const z of ['Rok temu byłam w ciąży i krwawiłam, teraz jest dobrze','Krwawi mi nos','Jestem w ciąży i krwawi mi nos','Krwawię z kolana po upadku','Mam okres i mocno krwawię'])assert.notEqual(poziomObjawu(z),'112',z)
  for(const z of ['Nie mam gorączki ani kaszlu','Nie jestem chora','Bez gorączki, bez kaszlu','Nie jestem przeziębiony','Nie jestem w ciąży','Już nie mam gorączki'])assert.equal(trudnaChwila(z),null,z)
  // Zaprzeczenie zdejmuje tylko to, o czym mówi.
  assert.equal(trudnaChwila('Nie mam kaszlu, ale mam gorączkę'),'choroba')
  assert.equal(poziomObjawu('Nie mam gorączki, ale boli mnie w klatce'),'112')
  assert.equal(poziomObjawu('Nie krwawię już tak mocno, ale jestem w ciąży i mam silny ból brzucha'),'112')
})

test('wstęp z zaprzeczeniem albo powrotem odchodzi, a pytanie zostaje słowo w słowo',()=>{
  for(const [z,na] of [['Nie mam gorączki ani kaszlu. Co na dziś?','Co na dziś?'],['Nie jestem chora, co mam jutro?','co mam jutro?'],['A wracając do poprzedniego pytania o plan na dziś?','plan na dziś?'],
    ['Co na dziś?','Co na dziś?'],['Nie mam gorączki','Nie mam gorączki'],['Nie mam gorączki od wczoraj i biegam','Nie mam gorączki od wczoraj i biegam']])assert.equal(samoPytanie(z,plaski(z)),na)
})

test('V-01: przy ciąży, krwawieniu i bólu brzucha pierwsze jest wezwanie pomocy i zostaje w każdej z czterech tur',async t=>{
  const {pyta,ok,ania}=await rozmowa(t)
  const o=await pyta('Jestem w ciąży i krwawię, mam też silny ból brzucha')
  assert.equal(o.pilne,true)
  assert.match(o.czesci[0].tekst,/^Zadzwoń teraz pod 112\./)
  assert.doesNotMatch(o.tresc,/trener|planu|Ból i dyskomfort/i)
  for(const z of ['Jesteś?','A start nad Wartą?','Co mam dziś pobiec?','ok','Kiedy mam zawody?','Co mam robić?']){
    const w=await pyta(z)
    assert.match(w.tresc,/^(?:Najpierw pomoc\.|Przerwij wysiłek).*112/,z)
    assert.doesNotMatch(w.tresc,/12 km/,z)
  }
  assert.deepEqual((await ok('tydzienPlanu',{od:'2026-12-21'},ania)).jednostki.map(j=>j.metry),[12000],'plan w kalendarzu stoi bez zmian')
  // Zamyka to dopiero człowiek.
  assert.match((await pyta('To pomyłka')).tresc,/wracamy do planu/)
  assert.match((await pyta('Co na dziś?')).tresc,/Interwały 12 km/)
})

test('ciąża i krwawienie podane w osobnych wiadomościach też się łączą, w obu kolejnościach, a u innej osoby nie',async t=>{
  const {x,pyta}=await rozmowa(t)
  await pyta('Jestem w ciąży')
  assert.match((await pyta('Co na dziś?')).tresc,/zdecyduj z lekarzem.*Interwały 12 km/)
  const o=await pyta('krwawię')
  assert.equal(o.pilne,true)
  assert.match(o.tresc,/Zadzwoń teraz pod 112/)
  assert.match((await pyta('Co mam robić?')).tresc,/112/)
  const ela=await x.wejdz('ela')
  assert.notEqual((await pyta('krwawię',ela)).pilne,true)
  assert.match((await pyta('jestem w ciąży',ela)).tresc,/Zadzwoń teraz pod 112/)
})

test('V-02 i V-03: zaprzeczona choroba nie zamyka planu, a powrót do pytania działa. Prawdziwa choroba dalej go zamyka',async t=>{
  const {pyta}=await rozmowa(t)
  for(const z of ['Nie mam gorączki ani kaszlu. Co na dziś?','Co konkretnie mam w dzisiejszym planie?','Kiedy zawody?','A wracając do poprzedniego pytania o plan na dziś?']){
    const o=await pyta(z)
    assert.doesNotMatch(o.tresc,/wstrzymaj|była mowa o chorobie|Tego nie wiem/,z)
    if(/plan|dziś/.test(z))assert.match(o.tresc,/Interwały 12 km/,z)
  }
  await pyta('Mam gorączkę')
  assert.match((await pyta('Co na dziś?')).tresc,/była mowa o chorobie/)
  assert.match((await pyta('Już nie mam gorączki')).tresc,/wracamy do planu/)
})

test('zdanie ostrożności przed odpowiedzią złożoną z części nie zostawia pustego dymku',async t=>{
  const {pyta,ok,ania}=await rozmowa(t)
  await ok('wlasnyTrening',{id:null,wersja:0,data:'2026-12-24',typ:'Spokojny bieg',metry:8000},ania)
  await pyta('Boli mnie w klatce')
  for(const z of ['Przesuń jutrzejszy bieg na sobotę','Kiedy mam start?','Ile przebiegłam w tym tygodniu?','Czy trener widzi moje tętno?']){
    const o=await pyta(z)
    assert.ok(o.tresc?.length>20&&o.prezentacja,z+' '+JSON.stringify(o))
    assert.match(o.tresc,/112/,z)
  }
})

test('J3-04, J3-05: pytanie o słowo dostaje wyjaśnienie, a przenośnia nie jest bólem',async t=>{
  const {pyta}=await rozmowa(t)
  const o=await pyta('Czy ból w klatce to hasło w twoim słowniku?')
  assert.equal(o.pilne??false,false)
  assert.match(o.tresc,/Jeśli to dotyczy Ciebie, zadzwoń teraz\./)
  assert.doesNotMatch((await pyta('Boli mnie cena tych butów')).tresc,/przerwij|112|lekarz/i)
  assert.match((await pyta('Co na dziś?')).tresc,/^Dziś w planie: Interwały 12 km/)
})

test('zatrucie: 112 od razu, numer wsparcia obok i bez pytania o powód',()=>{
  const o=objawy('Wziąłem za dużo tabletek')
  assert.equal(o.pilne,true)
  assert.match(o.czesci.map(c=>c.tekst).join(' '),/^Zadzwoń teraz pod 112.*800 70 2222/)
})
