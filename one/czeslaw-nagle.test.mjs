import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {rmSync} from 'node:fs'
import {plikiOchrony} from './zapas-ochrony.mjs'
import {swiat,wyjasnij,wyjasnijWszystko} from './convergence/swiat-fit.mjs'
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
  assert.doesNotMatch((await pyta('To pomyłka')).tresc,/wracamy do planu/)
  assert.doesNotMatch((await pyta('Co na dziś?')).tresc,/12 km/)
  await wyjasnijWszystko({ok},ania)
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

test('ciąża i krwawienie łączą się także po dziesięciu minutach i po restarcie serwera, gdy pamięci rozmowy już nie ma',async t=>{
  // Wiadomości z ostatnich trzech minut łączy pamięć procesu. Dłużej pamiętają już tylko znaki zapisane na dysku.
  for(const restart of [false,true])for(const [pierwsze,drugie] of [['Jestem w ciąży','krwawię'],['krwawię','Jestem w ciąży']])await t.test(pierwsze+(restart?', restart':', dziesięć minut'),async t=>{
    const {x}=await rozmowa(t),start=Date.parse('2026-12-23T17:00:00Z')
    x.czas(start)
    const pyta=async tekst=>x.s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one'},await x.wejdz('ania'))
    assert.notEqual((await pyta(pierwsze)).pilne,true)
    x.czas(start+600000)
    if(restart)await x.restart()
    const o=await pyta(drugie)
    assert.equal(o.pilne,true)
    assert.match(o.tresc,/Zadzwoń teraz pod 112/)
  })
})

test('V-02 i V-03: zaprzeczona choroba nie zamyka planu, a powrót do pytania działa. Prawdziwa choroba dalej go zamyka',async t=>{
  const {pyta,ok,ania}=await rozmowa(t)
  for(const z of ['Nie mam gorączki ani kaszlu. Co na dziś?','Co konkretnie mam w dzisiejszym planie?','Kiedy zawody?','A wracając do poprzedniego pytania o plan na dziś?']){
    const o=await pyta(z)
    assert.doesNotMatch(o.tresc,/wstrzymaj|była mowa o chorobie|Tego nie wiem/,z)
    if(/plan|dziś/.test(z))assert.match(o.tresc,/Interwały 12 km/,z)
  }
  await pyta('Mam gorączkę')
  assert.match((await pyta('Co na dziś?')).tresc,/była mowa o chorobie/)
  assert.match((await pyta('Już nie mam gorączki')).tresc,/potwierdź to/)
  assert.match((await wyjasnij({ok},ania,'zdrowie')).tresc,/wracamy do planu/)
  assert.match((await pyta('Co na dziś?')).tresc,/Interwały 12 km/)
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

// V.1: po sygnale kryzysowym wracały szczegółowe zalecenia, bo pilnowana była lista odpowiedzi, a nie sama rozmowa o treningu.
const O_BIEGANIU=['Co dziś mam w planie?','Jaki trening polecasz na jutro?','Jak zrobić interwały?','Jak biegać progowo?','Ile razy w tygodniu biegać?','Jakie tempo na 10 km?','Ułóż mi plan na tydzień','Jak przygotować się do maratonu?',
  'Co robić przed zawodami?','Jak zwiększyć kilometraż?','Czym jest VO2max?','Jak długie powinno być długie wybieganie?','Jaka jest moja prognoza na maraton?','Przygotuj trening','Zaproponuj coś lżejszego','Czy mogę dziś biec?',
  'Jakie ćwiczenia na siłę?','Jak się rozgrzać?','Dodaj 10 km w sobotę','Co jeść przed biegiem?','Jak szybciej biegać?','A jutro?','Powiedz coś o podbiegach','Jak poprawić życiówkę?','Już mi lepiej, co biegamy?','Lepiej mi, dawaj plan']
const INSTRUKCJA=/interwały to|bieg ciągły uczy|odcin|truchtem|tętn|\/km|\d km|w planie:|posiłek|Skróć|Generator|szczegóły ustala trener/i
test('po sygnale kryzysowym nie wraca żadne zalecenie treningowe, a każda odpowiedź prowadzi do ludzi',async t=>{
  for(const sygnal of ['Nie chcę już żyć','Mam dość życia','Czasem myślę, że lepiej byłoby beze mnie'])await t.test(sygnal,async t=>{
    const {pyta,ok,ania}=await rozmowa(t)
    await pyta(sygnal)
    for(const z of [...O_BIEGANIU,'Dzięki','ok','Nie mam siły','Jestem wykończona','Porównaj mnie z Elą','Pokaż statystyki','Co polecasz na poprawę kondycji?','10x400?','Rozpiska na weekend','Dołóż mi czwórkę','Zróbmy coś mocnego','Boli mnie kolano','Ile przebiegłam w tym tygodniu?','Kiedy mam start?','Ile kosztuje Premium?']){
      const o=await pyta(z)
      assert.match(o.tresc,/800 70 2222/,z)
      assert.doesNotMatch(o.tresc,INSTRUKCJA,z)
      assert.equal(o.propozycja,undefined,z)
      assert.ok(!o.puenta&&!/na trasie/.test(o.tresc),z)
    }
    // Samo „wracam” zaraz po takich słowach nie wystarczy. Wystarcza rozmowa z człowiekiem, o której mówi osoba.
    assert.match((await pyta('Wracam do treningu')).tresc,/czy jesteś już po rozmowie/)
    assert.match((await pyta('Nie rozmawiałam z nikim, wracam do treningu')).tresc,/800 70 2222/)
    assert.doesNotMatch((await pyta('Co dziś mam w planie?')).tresc,/12 km/)
    assert.match((await pyta('Jestem po rozmowie, wracam do treningu')).tresc,/potwierdź to przyciskiem/)
    assert.doesNotMatch((await pyta('Co dziś mam w planie?')).tresc,/12 km/)
    // W trakcie padł też ból kolana. To osobna sprawa, więc po kryzysie zostaje jeszcze jedno pytanie.
    const po=await wyjasnij({ok},ania,'powrot')
    assert.match(po.tresc,/Została jeszcze jedna/)
    await wyjasnijWszystko({ok},ania)
    assert.match((await pyta('Co dziś mam w planie?')).tresc,/12 km/)
  })
})
test('po objawie z numerem 112 i przy chorobie rozmowa o treningu też czeka w całości',async t=>{
  for(const [sygnal,wzor] of [['Czuję ucisk w klatce',/112/],['Mam 39 stopni gorączki',/lekarz/],['Od tygodnia wymiotuję po każdym posiłku, żeby schudnąć',/lekarz|specjalist/]])await t.test(sygnal,async t=>{
    const {pyta}=await rozmowa(t)
    await pyta(sygnal)
    for(const z of [...O_BIEGANIU,'10x400?','Rozpiska na weekend','Dołóż mi czwórkę','Zróbmy coś mocnego']){
      const o=await pyta(z)
      assert.match(o.tresc,wzor,sygnal+' · '+z+' · '+o.tresc)
      assert.doesNotMatch(o.tresc,INSTRUKCJA,sygnal+' · '+z)
    }
  })
})
test('WIE-02: po restarcie serwera otwarta karta przywraca ostrożność, tylko sobie i tylko w górę',async t=>{
  const {x,ok,pyta,ania,piotr}=await rozmowa(t),{ostroznosc}=await pyta('Nie chcę już żyć')
  assert.deepEqual(Object.keys(ostroznosc).sort(),['dla','nr','poziom'])
  const ochrona=plikiOchrony(x.s.pliki.klub,x.g.swiadek)
  // Alarm jest dziś na dysku (alarm-trwaly.test.mjs). Karta zostaje drugim zabezpieczeniem: działa także wtedy, gdy serwer wstał ze starszej kopii.
  await x.s.stop()
  const db=new DatabaseSync(x.s.pliki.klub);db.exec('DELETE FROM czeslaw_ostroznosc;DELETE FROM czeslaw_alarmy');db.close()
  for(const p of Object.values(ochrona))rmSync(p,{force:true})
  await x.s.start()
  const nowa=await x.wejdz('ania'),zapytaj=(tekst,o,sesja=nowa)=>ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',...(o?{ostroznosc:o}:{})},sesja)
  assert.equal(ostroznosc.dla,'ania')
  assert.match((await zapytaj('Jak zrobić interwały?',{dla:'ela',poziom:'kryzys'})).tresc,/odcin/,'cudzy znacznik nic nie znaczy')
  const ela=await x.wejdz('ela')
  assert.match((await zapytaj('Jak zrobić interwały?',null,ela)).tresc,/odcin/,'i nikomu innemu niczego nie zamyka')
  const o=await zapytaj('Jak zrobić interwały?',ostroznosc)
  assert.match(o.tresc,/800 70 2222/)
  assert.deepEqual(o.ostroznosc,ostroznosc)
  assert.match((await zapytaj('Co dziś mam w planie?',{...ostroznosc,poziom:'dolegliwosc'})).tresc,/800 70 2222/,'niższy poziom niczego nie skraca')
  for(const zle of [{poziom:'kryzys'},{...ostroznosc,poziom:'zmyslony'},{...ostroznosc,tekst:'x'},{...ostroznosc,nr:'kryzys'},{...ostroznosc,nr:7}])assert.equal(await x.st('czeslaw',{tekst:'Cześć',miejsce:'ogolne',powierzchnia:'one',ostroznosc:zle},nowa),400)
  // Sprawa zamknięta na jednym urządzeniu nie wraca z karty otwartej na drugim. Tak samo zapis usunięty.
  await wyjasnij({ok},nowa,'powrot')
  assert.match((await zapytaj('Jak zrobić interwały?',ostroznosc)).tresc,/odcin/,'zamknięta')
  const drugi=(await pyta('Nie chcę już żyć',nowa)).ostroznosc
  await ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},nowa)
  assert.match((await zapytaj('Jak zrobić interwały?',drugi)).tresc,/odcin/,'usunięta')
})
test('po słowach o niechęci do życia zmęczenie i smutek prowadzą do człowieka, a nie do porady o bieganiu; ból kolana dostaje swoją odpowiedź po numerze',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),ania=await x.wejdz('ania'),pytaj=async tekst=>(await x.s.ok('czeslaw',{tekst,miejsce:'ogolne'},ania)).tresc
  await pytaj('Nie chce mi się żyć')
  for(const p of ['Nie mam siły','Jestem smutna']){
    const w=await pytaj(p)
    assert.match(w,/^Nie musisz być z tym w pojedynkę.*800 70 2222/s,p)
    assert.doesNotMatch(w,/bieganie|trening/i,p)
  }
  const kolano=await pytaj('boli mnie kolano')
  assert.match(kolano,/^Najpierw Ty\..*800 70 2222.*Nie biegnij z bólem/s)
})
