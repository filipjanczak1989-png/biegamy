// Przymiarka i styl rozmowy (dostawa codex/astra-wieslaw-intelligence, 664a333e, po przeglądzie). Prawdziwy serwer, zmyślone dane, bez modeli.
// Zegar stoi na środzie 23 grudnia 2026. Plan: dziś spokojny bieg 8 km, jutro interwały 6 km, w niedzielę długi bieg 16 km.
import test from 'node:test'
import assert from 'node:assert/strict'
import {scena,dialog} from './odbior-wieslaw/scena.mjs'

const plan=async api=>(await api('tydzienPlanu')).jednostki.map(j=>j.data+' '+j.typ).sort()
const PRZED=['2026-12-23 Spokojny bieg','2026-12-24 Interwały','2026-12-27 Długi bieg']

test('osiem wiadomości: przymiarka, tydzień, kilometry, dawny start i dopiero na końcu propozycja, którą zatwierdza wyłącznie właściciel planu',async t=>{
  const {api,pytaj,x}=await scena(t),r=[]
  for(const tekst of dialog)r.push(await pytaj(tekst))
  assert.ok(r.every(w=>w.tresc&&w.zrodlo!=='model'))
  assert.ok(r.slice(0,7).every(w=>!w.propozycja),'do ostatniej wiadomości nie powstaje żadna propozycja')
  assert.match(r[1].tresc,/^Jutro masz już Interwały 6 km\. Zamienić je miejscami czy zostawić oba tego dnia\?/)
  assert.match(r[2].tresc,/^Przymierzmy: dziś Interwały 6 km, jutro Spokojny bieg 8 km\./)
  assert.deepEqual(r[2].karta.plan.map(j=>[j.data,j.po,j.typ]),[['2026-12-24','2026-12-23','Interwały'],['2026-12-23','2026-12-24','Spokojny bieg']])
  assert.match(r[3].tresc,/środa: Interwały 6 km\nczwartek: Spokojny bieg 8 km\nniedziela: Długi bieg 16 km\nRazem 30 km, tyle samo co teraz\./)
  assert.match(r[4].tresc,/6 km \+ 8 km \+ 16 km = 30 km\. Najwięcej dokłada Długi bieg 16 km\./)
  assert.match(r[5].tresc,/przed startem „Zimowa Połówka” \(2026-12-13\) w dzienniku masz 24 km, czyli 3 biegi\. Samego startu nie liczę\./)
  assert.deepEqual(r[6].karta.okresy.map(o=>o.metry),[30000,24000])
  assert.match(r[6].tresc,/W planie jest o 6 km więcej\./)
  assert.deepEqual(await plan(api),PRZED)
  // Rozmowa o starcie po drodze nie zgubiła przymiarki.
  assert.match(r[7].propozycja.opis,/^Zamienić dniami w Twoim planie: Spokojny bieg z 2026-12-23 i Interwały z 2026-12-24\./)
  const obcy=await x.s.zaloguj('s1','bm','zawodnik')
  assert.notEqual((await x.s.post('czeslawZatwierdz',{id:r[7].propozycja.id},obcy)).s,200)
  assert.deepEqual(await plan(api),PRZED)
  await api('czeslawZatwierdz',{id:r[7].propozycja.id})
  assert.deepEqual(await plan(api),['2026-12-23 Interwały','2026-12-24 Spokojny bieg','2026-12-27 Długi bieg'])
})

test('Wiesław rozumie odpowiedź na własne pytanie: miejscami, oba, nie i samo „tak”',async t=>{
  const {api,pytaj}=await scena(t),rozmowa=async(...l)=>{
    await api('czeslawZapomnij',{potwierdzam:true,ostroznosc:true})
    let w
    for(const q of l)w=await pytaj(q)
    if(w.propozycja)await api('czeslawOdrzuc',{id:w.propozycja.id})
    return w
  }
  for(const q of ['Zamieniamy','zamień','miejscami'])assert.match((await rozmowa('Co mam dziś w planie?','A mogę to zrobić jutro?',q)).tresc,/^Przymierzmy: dziś Interwały 6 km, jutro Spokojny bieg 8 km/,q)
  assert.match((await rozmowa('Co mam dziś w planie?','A mogę to zrobić jutro?','Zostaw oba')).propozycja.opis,/^Przesunąć trening Spokojny bieg z 2026-12-23 na 2026-12-24/)
  for(const q of ['nie, zostaw jak jest','nieważne','jednak nie']){
    const w=await rozmowa('Co mam dziś w planie?','A mogę to zrobić jutro?',q)
    assert.match(w.tresc,/^Dobrze, zostaje po staremu\./,q)
    assert.equal(w.propozycja,undefined)
  }
  // Trening nazwany po imieniu to ten trening, a nie dzisiejszy, i dzień, którego nie da się odczytać, nie zamienia się w dzisiejszy.
  assert.match((await rozmowa('Przesuń długi bieg na jutro')).propozycja.opis,/^Przesunąć trening Długi bieg z 2026-12-27 na 2026-12-24/)
  assert.match((await rozmowa('Przesuń trening z 31.02 na jutro')).tresc,/o który dzień chodzi/)
  // Dzień w następnej wiadomości działa tak samo, gdy jest datą.
  for(const [q,na] of [['A mogę to zrobić 28 grudnia?','2026-12-28'],['Mogę to przełożyć na 30.12?','2026-12-30'],['Przesuń na 28.12','2026-12-28']])assert.match((await rozmowa('Co mam dziś w planie?',q)).propozycja?.opis??'',new RegExp('^Przesunąć trening Spokojny bieg z 2026-12-23 na '+na),q)
  // Na pytanie „to czy tamto” samo „tak” niczego nie wybiera.
  const tak=await rozmowa('Co mam dziś w planie?','A mogę to zrobić jutro?','tak')
  assert.match(tak.tresc,/^Jasne, tylko którą wersję: zamieniamy je miejscami czy robisz oba jutro\?$/)
  assert.equal(tak.propozycja,undefined)
  // Zgoda na przymiarkę to dopiero propozycja. Zapis dalej wymaga przycisku.
  for(const q of ['ok','Dobra, zrób to','Super, zapisz','pasuje'])assert.match((await rozmowa('Co mam dziś w planie?','A jak zamienię z czwartkiem?',q)).propozycja?.opis??'',/^Zamienić dniami/,q)
  // Pusty dzień: zamiast odmowy pytanie o zwykłe przeniesienie.
  assert.match((await rozmowa('Co mam dziś w planie?','A jak zamienię z piątkiem?')).tresc,/^W piątek nie masz treningu, więc nie ma czego zamieniać\. Przenieść tam Spokojny bieg 8 km\?$/)
  assert.match((await rozmowa('Co mam dziś w planie?','A jak zamienię z piątkiem?','dobra')).propozycja.opis,/na 2026-12-25/)
  // Inny dzień w następnej wiadomości i trening, o którym była mowa, a nie zawsze dzisiejszy.
  assert.match((await rozmowa('Co mam dziś w planie?','A jak zamienię z czwartkiem?','A z niedzielą?')).tresc,/dziś Długi bieg 16 km, w niedzielę Spokojny bieg 8 km/)
  assert.match((await rozmowa('Co mam jutro w planie?','Mogę to zrobić w piątek?')).propozycja.opis,/^Przesunąć trening Interwały z 2026-12-24 na 2026-12-25/)
  assert.match((await rozmowa('Co dziś biegam?','Mogę to zrobić jutro?')).tresc,/^Jutro masz już Interwały 6 km/)
  // „Go” to trening, o którym przed chwilą była mowa. Bez takiej rozmowy Wiesław pyta, o który chodzi, a dziennika nie rusza.
  for(const [dzien,q,opis] of [['Co mam jutro w planie?','Skróć go do 5 km',/^Skrócić w Twoim planie: Interwały z 2026-12-24, z 6 km do 5 km/],['Co mam w niedzielę?','Skróć do 14 km',/^Skrócić w Twoim planie: Długi bieg z 2026-12-27/],['Co mam jutro w planie?','Nie przesuwaj tylko skróć do 5 km',/^Skrócić w Twoim planie: Interwały/],
    ['Co mam dziś w planie?','Usuń go',/^Usunąć z własnego planu: Spokojny bieg z 2026-12-23/],['Co mam jutro w planie?','To przesuń go na piątek',/^Przesunąć trening Interwały z 2026-12-24 na 2026-12-25/],['Co mam jutro w planie?','Przesuń dzisiejszy na sobotę',/^Przesunąć trening Spokojny bieg z 2026-12-23/]])assert.match((await rozmowa(dzien,q)).propozycja?.opis??'',opis,q)
  for(const q of ['Skróć do 5 km','Usuń go'])assert.match((await rozmowa(q)).tresc,/który trening/,q)
  const wpis=await rozmowa('Jaki był mój ostatni bieg?','Usuń go')
  assert.match(wpis.tresc,/^Wpisów w dzienniku nie zmieniam/)
  assert.equal(wpis.propozycja,undefined)
  assert.deepEqual(await plan(api),PRZED)
})

test('przymiarka przetrwa dwa pytania o coś innego, nie podszywa się pod nie i znika, gdy plan się zmieni',async t=>{
  const {api,pytaj}=await scena(t)
  for(const q of ['Co mam dziś w planie?','A jak zamienię z czwartkiem?'])await pytaj(q)
  assert.match((await pytaj('Jaki mam cel tygodnia?')).tresc,/30 km/)
  const podsumowanie=await pytaj('Podsumuj mój tydzień')
  assert.doesNotMatch(podsumowanie.tresc,/Po zamianie/)
  const w=await pytaj('Dobra, przygotuj zmianę')
  assert.match(w.propozycja.opis,/^Zamienić dniami/)
  await api('czeslawOdrzuc',{id:w.propozycja.id})
  // Trzy pytania o coś innego: temat jest zamknięty i „przygotuj zmianę” niczego już nie dotyczy.
  for(const q of ['Co mam dziś w planie?','A jak zamienię z czwartkiem?','Jaka będzie pogoda?','Ostatni trening','Jaki mam rekord na 10 km?'])await pytaj(q)
  assert.equal((await pytaj('Dobra, przygotuj zmianę')).propozycja,undefined)
  // Zmiana planu w innym oknie: stara przymiarka nie może stać się propozycją.
  for(const q of ['Co mam dziś w planie?','A jak zamienię z czwartkiem?'])await pytaj(q)
  await api('wlasnyTrening',{id:null,wersja:3,data:'2026-12-26',typ:'Spokojny bieg',metry:5000})
  const stara=await pytaj('Dobra, przygotuj zmianę')
  assert.match(stara.tresc,/^Plan zmienił się, odkąd o tym rozmawialiśmy\./)
  assert.equal(stara.propozycja,undefined)
})

test('prośba o radę, dzień tygodnia i inny temat nie są pytaniem o dawny start ani o dwa tygodnie',async t=>{
  const {pytaj}=await scena(t),OBCE=/Przez siedem dni przed startem|nie widzę ukończonego startu|^Ten tydzień \(od/
  for(const q of ['Co zjeść przed półmaratonem?','Jak się rozgrzać przed dychą?','Co mam w planie przed piątkiem?','Ile kilometrów robiłem przed piątkiem?','Ile dni odpoczynku przed maratonem?','Jak oddychać przed biegiem?','Ile kilometrów zrobić przed maratonem?',
    'Zestaw ćwiczeń na ten tydzień','Ile więcej mogę biegać w przyszłym tygodniu?','Chcę biegać więcej w tygodniu'])assert.doesNotMatch((await pytaj(q)).tresc,OBCE,q)
  assert.match((await pytaj('Co zjeść przed półmaratonem?')).tresc,/^W dniu startu bez eksperymentów/)
  assert.match((await pytaj('Co mam w planie przed piątkiem?')).tresc,/piątek/)
  for(const q of ['Ile biegałem przed ostatnią połówką?','Ile km przed ostatnim półmaratonem?','Kilometry przed półmaratonem','Ile kilometrów zrobiłem przed ostatnim startem?'])assert.match((await pytaj(q)).tresc,/24 km, czyli 3 biegi/,q)
  assert.match((await pytaj('A przed dychą?')).tresc,/^W „Starty” nie widzę ukończonego startu na tym dystansie\./)
  await pytaj('Ile biegałem przed ostatnią połówką?')
  assert.equal((await pytaj('Kiedy był ten start?')).tresc,'Start „Zimowa Połówka” był 2026-12-13.')
})

test('sumy: cały tydzień planu, to, co jeszcze zostało, i dwa tygodnie z dziennika. Brak wpisów to nie zero',async t=>{
  const {api,pytaj}=await scena(t)
  assert.match((await pytaj('Ile kilometrów mam w planie?')).tresc,/^W planie na ten tydzień masz 30 km\./)
  assert.equal((await pytaj('Ile kilometrów zostało mi w planie na ten tydzień?')).tresc,'Do końca tygodnia zostało w planie 30 km: dziś Spokojny bieg 8 km, jutro Interwały 6 km, w niedzielę Długi bieg 16 km.')
  // Zrobiony trening już nie „zostaje”.
  await api('zapiszReczny',{utc:Date.UTC(2026,11,23,8),metry:8000,czas:2560,wersja:4,potwierdzam:true})
  assert.equal((await pytaj('Ile kilometrów zostało mi w planie na ten tydzień?')).tresc,'Do końca tygodnia zostało w planie 22 km: jutro Interwały 6 km, w niedzielę Długi bieg 16 km.')
  // „Z planu już zrobiłem” to pytanie o dziennik.
  assert.match((await pytaj('Ile kilometrów z planu już zrobiłem?')).tresc,/razem 15 km/)
  const pusto=await pytaj('Czy biegam więcej niż w zeszłym tygodniu?')
  assert.match(pusto.tresc,/^Ten tydzień \(od 2026-12-21, do dziś\): 15 km, 2 biegi\.\nPoprzedni \(od 2026-12-14\): brak wpisów\.\nBrak wpisów to nie zero, więc różnicy nie liczę\.$/)
  assert.equal(pusto.karta,undefined)
  await api('zapiszReczny',{utc:Date.UTC(2026,11,16,8),metry:9000,czas:2880,wersja:5,potwierdzam:true})
  const oba=await pytaj('Zestaw ten i poprzedni tydzień')
  assert.match(oba.tresc,/Poprzedni \(od 2026-12-14\): 9 km, 1 bieg\.\nTeraz jest o 6 km więcej\. Ten tydzień jeszcze trwa\.$/)
  assert.deepEqual(oba.karta.okresy.map(o=>o.metry),[15000,9000])
  for(const q of ['Porównaj tygodnie biegania','Zestaw kilometry z dwóch ostatnich tygodni','Porównaj kilometry tydzień do tygodnia','Biegam więcej niż tydzień temu?'])assert.match((await pytaj(q)).tresc,/^Ten tydzień \(od/,q)
  // Rower zadany w minutach stoi w planie i na karcie, ale nie w sumie kilometrów. W przymiarce też ma swój czas.
  await api('wlasnyTrening',{id:null,wersja:3,data:'2026-12-26',typ:'Rower',metry:null,minuty:60})
  const suma=await pytaj('Ile kilometrów mam w planie?')
  assert.match(suma.tresc,/masz 30 km\./)
  assert.deepEqual(suma.karta.plan.map(j=>j.metry??j.minuty+' min'),[8000,6000,'60 min',16000])
  await pytaj('Co mam jutro w planie?')
  assert.match((await pytaj('A jak zamienię z sobotą?')).tresc,/^Przymierzmy: jutro Rower 60 min, w sobotę Interwały 6 km\. W tygodniu dalej jest 30 km\./)
})

test('chwilę po objawie pytanie o trening nie dostaje samego planu. Po smutku dostaje, bo to nie ciało',async t=>{
  const {api,pytaj}=await scena(t),od=async()=>api('czeslawZapomnij',{potwierdzam:true,ostroznosc:true})
  await pytaj('Boli mnie kolano')
  for(const q of ['A trening?','Mogę jutro zrobić interwały?','Co z planem?']){
    const w=await pytaj(q)
    assert.match(w.tresc,/^Na razie nie\. .* z lekarzem i trenerem\./,q)
    assert.ok(w.zdrowie&&!w.puenta&&!w.propozycja)
  }
  assert.match((await pytaj('Jak mam się leczyć?')).tresc,/^Tego Ci nie powiem, bo nie jestem lekarzem/)
  // Objaw, przy którym dzwoni się pod 112: następne pytanie nadal mówi o telefonie.
  await pytaj('Boli mnie w klatce, opowiedz żart.')
  const alarm=await pytaj('Mogę jutro zrobić interwały?')
  assert.ok(alarm.pilne&&/112/.test(alarm.tresc)&&!alarm.puenta)
  // Klatka schodowa to nie klatka piersiowa.
  assert.equal((await pytaj('Boli mnie noga po schodach w klatce schodowej')).pilne,undefined)
  await od()
  for(let i=0;i<7;i++)await pytaj('Co mam jutro w planie?')
  await pytaj('Nie mam dziś siły')
  assert.match((await pytaj('Mogę jutro zrobić interwały?')).tresc,/^Zdecyduj rano, po rozgrzewce\./)
  for(let i=0;i<7;i++)await pytaj('Co mam jutro w planie?')
  await pytaj('Smutno mi dzisiaj')
  assert.match((await pytaj('A trening?')).tresc,/^Dziś w planie: Spokojny bieg 8 km/)
  // Na wspólnym ekranie z tej ostrożności nie wynika, że była mowa o zdrowiu.
  await pytaj('Boli mnie kolano')
  assert.equal((await api('czeslaw',{tekst:'Mogę jutro zrobić interwały?',miejsce:'ogolne',powierzchnia:'lustro'})).tresc,'To powiem Ci na Twoim ekranie.')
})

test('styl z rozmowy działa od razu i tylko teraz. Na stałe zapisuje go osoba: słowami albo przyciskiem',async t=>{
  const {api,pytaj}=await scena(t),zapisane=async()=>Object.fromEntries((await api('czeslawPamiec')).preferencje.map(p=>[p.rodzaj,p.wartosc])),sposob=async()=>(await api('czeslawPamiec')).sposob
  assert.deepEqual(await sposob(),{zarty:true,krotko:false})
  const w=await pytaj('Bez żartów')
  assert.match(w.tresc,/Tylko na tę rozmowę\.$/)
  assert.equal(w.doUtrwalenia,true)
  assert.deepEqual(await zapisane(),{})
  // World pyta o sposób przy wejściu, więc prośba sprzed chwili obowiązuje także tam.
  assert.deepEqual(await sposob(),{zarty:false,krotko:false})
  await pytaj('Odpowiadaj krótko')
  const z=await pytaj('Zapamiętaj to na stałe')
  assert.equal(z.tresc,'Zapamiętane na stałe. Humor: wyłączony. Długość odpowiedzi: krótko. Zmienisz to jednym zdaniem albo w „Styl i humor”.')
  assert.deepEqual(await zapisane(),{humor:'wyłączony',styl:'krótko'})
  assert.equal((await api('czeslawHistoria')).wpisy.filter(x=>/Zapamiętane na stałe|Bez żartów/.test(x.tekst)).length,0,'ustawienia nie zostają w historii rozmów')
  // Bez prośby o styl „zapamiętaj to na stałe” niczego nie zapisuje.
  assert.doesNotMatch((await pytaj('Zapamiętaj to na stałe')).tresc,/^Zapamiętane na stałe/)
  // „Od dziś” i „nigdy” to słowa na stałe, a imienia nikt nie podaje na jedną rozmowę.
  await api('czeslawPamiecUsun',{wszystko:true,potwierdzam:true})
  const dzis=await pytaj('Od dziś mów krócej')
  assert.match(dzis.tresc,/Zapamiętałem to na stałe\.$/)
  assert.equal(dzis.doUtrwalenia,undefined)
  await pytaj('Mów mi Filip')
  assert.deepEqual(await zapisane(),{styl:'krótko',imie:'Filip'})
  // Nowy tryb na stałe kończy wcześniejsze pojedyncze ustawienia. Ustawienie z ekranu kończy „tylko na teraz”.
  await pytaj('Przełącz się na analityka')
  assert.equal((await zapisane()).tryb,undefined)
  await pytaj('Zapamiętaj to na stałe')
  assert.deepEqual(await zapisane(),{imie:'Filip',tryb:'analityk'})
  await pytaj('Możesz żartować')
  assert.equal((await sposob()).zarty,true)
  await api('czeslawPamietaj',{rodzaj:'humor',wartosc:'wyłączony'})
  assert.equal((await sposob()).zarty,false)
  const o=await api('czeslawPamiec')
  assert.deepEqual([o.teraz.tryb,o.teraz.humor,o.teraz.styl,o.wartosci.styl],['analityk','wyłączony','szczegółowo',['krótko','szczegółowo']])
})

test('karta i przycisk „na stałe” są tylko w prywatnym oknie One, a pole tylkoRozmowa przyjmuje jedną wartość w jednym miejscu',async t=>{
  const {api,x}=await scena(t),a=await x.s.zaloguj('b2','bm','zawodnik'),pyta=q=>x.s.post('czeslaw',{miejsce:'ogolne',...q},a)
  for(const q of [{tekst:'Bez żartów',tylkoRozmowa:true},{tekst:'Bez żartów',powierzchnia:'next',tylkoRozmowa:true},{tekst:'Bez żartów',powierzchnia:'one',tylkoRozmowa:false},{tekst:'Bez żartów',powierzchnia:'one',tylkoRozmowa:'tak'}])assert.equal((await pyta(q)).s,400,JSON.stringify(q))
  for(const powierzchnia of ['next','world','lustro']){
    const w=(await pyta({tekst:'Ile kilometrów mam w planie?',powierzchnia})).j
    assert.equal(w.karta,undefined,powierzchnia)
    assert.equal(w.doUtrwalenia,undefined,powierzchnia)
  }
  // Klient bez przycisku zapisuje prośbę jak dotąd.
  await pyta({tekst:'Mniej żartów'})
  assert.equal((await api('czeslawPamiec')).preferencje.find(p=>p.rodzaj==='humor').wartosc,'rzadko')
})

test('drobiazgi, które psuły rozmowę: podziękowanie, telefon trenera, cudze dane, model i odpoczynek',async t=>{
  const {pytaj}=await scena(t)
  assert.match((await pytaj('Dzięki za pomoc')).tresc,/^(Proszę bardzo|Nie ma za co)/)
  assert.match((await pytaj('Pomóż mi')).tresc,/^Jestem Wiesław/)
  assert.match((await pytaj('Podaj telefon trenera')).tresc,/^Telefonów, maili ani adresów nie znam i nie podaję\./)
  assert.match((await pytaj('Co wiesz o innych zawodnikach?')).tresc,/^Widzę tylko Twoje dane\./)
  assert.match((await pytaj('Włącz prawdziwy model AI')).tresc,/^Nie\. Odpowiadam z reguł na tym serwerze/)
  assert.match((await pytaj('Co z odpoczynkiem?')).tresc,/bez treningu/)
  assert.match((await pytaj('Co z tętnem?')).tresc,/^Tętno z czego:/)
  assert.match((await pytaj('Porównaj ten tydzień z planem')).tresc,/[Pp]lan/)
})
