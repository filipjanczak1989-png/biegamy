// Wiesław pytał „potrzebuję jeszcze: dzień”, a na odpowiedź „w piątek” mówił, co jest w piątek w planie. Teraz odpowiedź dokańcza prośbę.
// Na „tak”, „nie” i „a jednak 10 km” po gotowej propozycji odpowiadał „Tego nie wiem z danych, które mam”. Na „ok” i „rozumiem” też.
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
  const czekajace=async()=>(await s.ok('czeslawPropozycje',{},ania)).propozycje
  // Każda rozmowa zaczyna bez pamięci i bez propozycji z poprzedniej.
  const rozmowa=async(...l)=>{
    await s.ok('czeslawZapomnij',{potwierdzam:true},ania)
    for(const {id} of await czekajace())await s.ok('czeslawOdrzuc',{id},ania)
    let o
    for(const tekst of l)o=await s.ok('czeslaw',{tekst,miejsce:'ogolne',...OKNO},ania)
    return o
  }
  return {x,s,ania,rozmowa,czeka:async()=>(await czekajace()).map(p=>p.opis),plan:async()=>(await s.ok('tydzienPlanu',{},ania)).jednostki.map(j=>j.data+' '+j.typ+' '+j.metry).sort()}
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
    [/^W piątek nie masz treningu w planie/,prosba,'Jaki mam cel tygodnia?','w piątek'],[/^W piątek nie masz treningu w planie/,prosba,'28.12','a w piątek?']]){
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

const DODAJ='Dodaj spokojny bieg 8 km w piątek',BIEG='Dodać do Twojego planu: Spokojny bieg, 8 km, 2026-12-25'
test('po propozycji „tak” mówi, gdzie ją zatwierdzić, „nie” ją odrzuca, a zatwierdzić może tylko przycisk',async t=>{
  const {s,ania,rozmowa,plan,czeka}=await pokoj(t),przed=await plan()
  for(const q of ['tak','ok','OK!','Zatwierdź','zatwierdzam','dobra, zrób to','zapisz','Tak, dodaj','Zgoda','jasne','niech będzie','👍','gdzie to zatwierdzić?','co się zmieni?']){
    const o=await rozmowa(DODAJ,q)
    assert.ok(o.tresc.includes(BIEG)&&o.tresc.includes('„Zatwierdź”'),q+' → '+o.tresc)
    assert.equal(o.propozycja,undefined,q)
    assert.deepEqual(await czeka(),[BIEG+'.'],q)
  }
  for(const l of [['nie'],['Nie.'],['nie chcę'],['anuluj'],['odrzuć'],['jednak nie'],['zostaw tak jak jest'],['nie, dziękuję'],['tak','nie']]){
    const o=await rozmowa(DODAJ,...l)
    assert.equal(o.tresc,'Odrzuciłem: '+BIEG+'. Nic się nie zmieniło.',l.join(' → '))
    assert.equal(o.odrzucono,true)
    assert.deepEqual(await czeka(),[],l.join(' → '))
  }
  // „Tak, usuń” po propozycji usunięcia to zgoda, a nie „usuń propozycję”.
  const USUN='Usunąć z własnego planu: Interwały z 2026-12-24'
  for(const q of ['tak, usuń','usuń'])assert.match((await rozmowa('Usuń jutrzejszy trening',q)).tresc,/„Zatwierdź” poniżej/,q)
  for(const q of ['nie usuwaj','zostaw'])assert.equal((await rozmowa('Usuń jutrzejszy trening',q)).tresc,'Odrzuciłem: '+USUN+'. Nic się nie zmieniło.',q)
  assert.equal((await rozmowa(DODAJ,'usuń to')).odrzucono,true)
  // Z dwóch propozycji „nie” odrzuca tę z poprzedniej wiadomości.
  await rozmowa(DODAJ,'to samo w poniedziałek','nie')
  assert.deepEqual(await czeka(),[BIEG+'.'])
  assert.deepEqual(await plan(),przed)
  // Objaw i nowe pytanie mają pierwszeństwo, a propozycja czeka dalej. „Zastanowię się” też jej nie rusza.
  for(const [q,wzor] of [['nie, boli mnie kolano',/Nie biegnij z bólem/],['mów krócej',/Krótko i na temat/],['a w sobotę?',/^W sobotę nie masz treningu w planie/],['zastanowię się',/doby|dobę/],['nie wiem',/doby|dobę/]]){
    assert.match((await rozmowa(DODAJ,q)).tresc,wzor,q)
    assert.deepEqual(await czeka(),[BIEG+'.'],q)
  }
  // Zatwierdzona przyciskiem już nie czeka, więc „nie” nie może udawać, że ją cofa.
  const {propozycja:{id}}=await rozmowa(DODAJ)
  await s.ok('czeslawZatwierdz',{id},ania)
  const po=await s.ok('czeslaw',{tekst:'nie',miejsce:'ogolne',...OKNO},ania)
  assert.doesNotMatch(po.tresc,/Odrzuciłem|Tego nie wiem/)
  assert.equal((await plan()).length,przed.length+1)
})

test('zmiana zdania po propozycji zastępuje ją nową, a „a w sobotę?” zostaje pytaniem',async t=>{
  const {rozmowa,plan,czeka}=await pokoj(t),przed=await plan(),dodac=(typ,km,data)=>'Dodać do Twojego planu: '+typ+', '+km+' km, '+data+'.'
  for(const [opis,...l] of [
    ...['a jednak 10 km','zmień na 10 km','może 10 km','10 km','niech będzie 10','nie, 10 km','może 10 km?','10 km?'].map(q=>[dodac('Spokojny bieg',10,'2026-12-25'),DODAJ,q]),
    ...['lepiej w sobotę','to w sobotę','w sobotę','jednak w sobotę','zmień na sobotę','nie, w sobotę','a może w sobotę?','26.12'].map(q=>[dodac('Spokojny bieg',8,'2026-12-26'),DODAJ,q]),
    [dodac('Interwały',8,'2026-12-25'),DODAJ,'a jednak interwały'],[dodac('Spokojny bieg',10,'2026-12-26'),DODAJ,'10 km w sobotę'],[dodac('Spokojny bieg',10,'2026-12-26'),DODAJ,'10 km','w sobotę'],[dodac('Spokojny bieg',10,'2026-12-25'),DODAJ,'tak','a jednak 10 km'],
    ['Skrócić w Twoim planie: Długi bieg z 2026-12-27, z 18 km do 12 km.','Skróć długi bieg do 10 km','jednak do 12 km'],['Skrócić w Twoim planie: Długi bieg z 2026-12-27, z 18 km do 15 km.','Skróć długi bieg o 2 km','o 3 km'],
    ['Przesunąć trening Spokojny bieg z 2026-12-23 na 2026-12-28.','Przesuń dzisiejszy trening na jutro','lepiej na poniedziałek'],['Przesunąć trening Spokojny bieg z 2026-12-23 na 2026-12-26.','Przesuń dzisiejszy trening na jutro','a na sobotę?'],['Ustawić Twój cel tygodnia na 45 km.','Ustaw cel tygodnia na 40 km','45'],
    ['Dodać do Twoich startów: Bieg Noworoczny, 2027-01-02, 10 km.','Dodaj start Bieg Noworoczny 1 stycznia 10 km','2 stycznia'],['Dodać do Twoich startów: Bieg Noworoczny, 2027-01-01, 15 km.','Dodaj start Bieg Noworoczny 1 stycznia 10 km','jednak 15 km']]){
    const o=await rozmowa(...l)
    assert.equal(o.propozycja?.opis,opis,l.join(' → '))
    assert.match(o.tresc,/Poprawiłem propozycję: /,l.join(' → '))
    assert.deepEqual(await czeka(),[opis],'poprzednia już nie czeka: '+l.join(' → '))
  }
  assert.deepEqual(await plan(),przed)
  // Czego nie da się przygotować, nie zabiera propozycji, która czeka. Dopiero następna liczba ją zastępuje.
  assert.equal((await rozmowa(DODAJ,'jednak 800 km')).propozycja,undefined)
  assert.deepEqual(await czeka(),[BIEG+'.'])
  assert.equal((await rozmowa(DODAJ,'jednak 800 km','10 km')).propozycja.opis,dodac('Spokojny bieg',10,'2026-12-25'))
  assert.deepEqual(await czeka(),[dodac('Spokojny bieg',10,'2026-12-25')])
  // Nowa prośba i zdanie o czymś innym niczego nie poprawiają: propozycja czeka dalej.
  for(const [q,opis] of [['Przesuń długi bieg na poniedziałek','Przesunąć trening Długi bieg z 2026-12-27 na 2026-12-28.'],['Zmień jutrzejszy trening na 5 km','Skrócić w Twoim planie: Interwały z 2026-12-24, z 6 km do 5 km.'],['w sobotę mam wolne'],['nie w sobotę'],['w sobotę?'],['za dużo']]){
    assert.equal((await rozmowa(DODAJ,q)).propozycja?.opis,opis,q)
    assert.deepEqual((await czeka()).sort(),[BIEG+'.',...(opis?[opis]:[])].sort(),q)
  }
  assert.match((await rozmowa(DODAJ,'za dużo')).tresc,/^To ile ma być\?/)
  assert.equal((await rozmowa(DODAJ,'za dużo','6')).propozycja.opis,dodac('Spokojny bieg',6,'2026-12-25'))
  assert.match((await rozmowa(DODAJ,'nie w piątek')).tresc,/^To na jaki dzień\?/)
  assert.equal((await rozmowa(DODAJ,'nie w piątek','w sobotę')).propozycja.opis,dodac('Spokojny bieg',8,'2026-12-26'))
  // „To samo w niedzielę” to drugi trening obok pierwszego, a nie poprawka. „A w niedzielę” bez liczby pyta o plan.
  for(const [q,opis] of [['to samo w poniedziałek',dodac('Spokojny bieg',8,'2026-12-28')],['i jeszcze jeden w poniedziałek',dodac('Spokojny bieg',8,'2026-12-28')],['a w poniedziałek 12 km',dodac('Spokojny bieg',12,'2026-12-28')],['dodaj też interwały w poniedziałek',dodac('Interwały',8,'2026-12-28')],['a w poniedziałek']]){
    const o=await rozmowa(DODAJ,q)
    assert.equal(o.propozycja?.opis,opis,q)
    assert.deepEqual((await czeka()).sort(),[BIEG+'.',...(opis?[opis]:[])].sort(),q)
    assert.doesNotMatch(o.tresc,/Poprawiłem/,q)
  }
  // Cel tygodnia nie ma dnia, więc „w sobotę” go nie dotyczy.
  assert.equal((await rozmowa('Ustaw cel tygodnia na 40 km','w sobotę')).propozycja,undefined)
  // Zapamiętywanie to też propozycja.
  assert.equal((await rozmowa('Zapamiętaj, że najchętniej biegam we wtorki i czwartki','nie')).odrzucono,true)
  assert.deepEqual(await czeka(),[])
})

test('trener: „nie” i „jednak 9 km” po propozycji o Ani, także gdy imię padło w zdaniu',async t=>{
  const {x,s}=await pokoj(t),piotr=await x.wejdz('piotr','trener')
  await s.ok('zlecBieg',{cel:'ania',id:null,wersja:0,data:'2026-12-30',typ:'Bieg ciągły',metry:12000},piotr)
  const imie=(await s.ok('rozmowy',{},piotr)).podopieczni.find(a=>a.id==='ania').nazwa
  const o=(tekst,cel)=>s.ok('czeslaw',{tekst,miejsce:cel?'zawodnik':'ogolne',...OKNO,...(cel?{cel}:{})},piotr),czeka=async()=>(await s.ok('czeslawPropozycje',{},piotr)).propozycje.map(p=>p.opis)
  for(const [pytam,cel] of [['Skróć bieg ciągły do 8 km','ania'],['Skróć bieg ciągły do 8 km: '+imie]]){
    assert.equal((await o(pytam,cel)).propozycja?.opis,'Skrócić w planie zawodnika: Bieg ciągły z 2026-12-30, z 12 km do 8 km.')
    assert.match((await o('ok',cel)).tresc,/„Zatwierdź”.*z 12 km do 8 km/)
    assert.equal((await o('jednak 9 km',cel)).propozycja?.opis,'Skrócić w planie zawodnika: Bieg ciągły z 2026-12-30, z 12 km do 9 km.')
    assert.deepEqual(await czeka(),['Skrócić w planie zawodnika: Bieg ciągły z 2026-12-30, z 12 km do 9 km.'])
    assert.match((await o('nie',cel)).tresc,/^Odrzuciłem: .*z 12 km do 9 km\. Nic się nie zmieniło\.$/)
    assert.deepEqual(await czeka(),[])
  }
})

test('na wspólnym ekranie i po północy „nie” nie rusza propozycji z prywatnego okna',async t=>{
  const {x,s,ania,czeka}=await pokoj(t,{teraz:Date.parse('2026-12-23T22:50:00Z')}),pyta=(tekst,o=OKNO)=>s.ok('czeslaw',{tekst,miejsce:'ogolne',...o},ania)
  await pyta(DODAJ)
  for(const powierzchnia of ['lustro','robot'])await pyta('nie',{powierzchnia})
  assert.deepEqual(await czeka(),[BIEG+'.'])
  await pyta(DODAJ)
  x.czas(Date.parse('2026-12-23T23:05:00Z'))
  assert.match((await pyta('nie')).tresc,/Spokojny bieg, 8 km, 2026-12-25/,'mówi, co czeka, ale po przerwie sam nie odrzuca')
  assert.deepEqual(await czeka(),[BIEG+'.'])
})

test('zwykłe słowa rozmowy dostają ludzką odpowiedź, a nie „Tego nie wiem z danych”',async t=>{
  const {x,s,rozmowa}=await pokoj(t),zle=/Tego nie wiem|Nie mam dziś dostępu|Dobrej nocy/
  const SLOWA=['ok','okej','spoko','dobra','rozumiem','jasne','aha','no dobra','wow','nie','tak','nie wiem','nic','nieważne','później','haha','👍','🙂','dobrze','fajnie','pewnie','no','jesteś tam?','serio?','naprawdę?','nie rozumiem','co masz na myśli?','głupi jesteś','kocham cię','to nieprawda','mylisz się','na razie']
  for(const q of SLOWA){
    const o=await rozmowa('Co mam jutro?',q)
    assert.doesNotMatch(o.tresc,zle,q)
    assert.equal(o.propozycja,undefined,q)
  }
  // „Tak” po pytaniu z numerami nie wybiera niczego. Numer dalej działa.
  assert.match((await rozmowa('Dlaczego?','tak')).tresc,/^Napisz numer albo nazwę: 1\) /)
  assert.notEqual((await rozmowa('Dlaczego?','tak','1')).tresc,(await rozmowa('1')).tresc)
  // Drugie „ok” z rzędu nie brzmi jak pierwsze.
  assert.notEqual((await rozmowa('ok')).tresc,(await rozmowa('ok','ok')).tresc)
  assert.match((await rozmowa('Co mam jutro?','powtórz')).tresc,/^Jutro w planie: Interwały 6 km/)
  assert.match((await rozmowa('Co mam w niedzielę?','ok','jeszcze raz')).tresc,/Długi bieg/)
  // Po odpowiedzi o zdrowiu nie wraca plan sprzed niej, a prośba o zmianę nie robi się drugi raz.
  assert.doesNotMatch((await rozmowa('Co mam jutro?','Mam zawroty głowy','powtórz')).tresc,/Interwały/)
  assert.match((await rozmowa('Co mam jutro?',DODAJ,'powtórz')).tresc,/^Moja ostatnia odpowiedź stoi wyżej/)
  assert.doesNotMatch((await rozmowa('Do jutra!')).tresc,/w planie/)
  assert.match((await rozmowa('Tak, a co mam jutro?')).tresc,/^Jutro w planie: Interwały 6 km/)
  assert.match((await rozmowa(DODAJ,'tak. A co mam jutro?')).tresc,/^1\. Kliknij „Zatwierdź”[^]*2\. Jutro w planie/)
  const piotr=await x.wejdz('piotr','trener')
  // W rozmowie o Ani „tak” mówi o tym, co czeka w jej sprawie, a nie o zawodach dla całego zespołu.
  await s.ok('czeslaw',{tekst:'Dodaj zawody Bieg Wiosny 2027-03-21 10 km',miejsce:'ogolne',...OKNO},piotr)
  await s.ok('czeslaw',{tekst:'Zleć spokojny bieg 7 km w piątek',cel:'ania',miejsce:'zawodnik',...OKNO},piotr)
  await s.ok('czeslaw',{tekst:'Jaka jest forma?',cel:'ania',miejsce:'zawodnik',...OKNO},piotr)
  assert.match((await s.ok('czeslaw',{tekst:'tak',cel:'ania',miejsce:'zawodnik',...OKNO},piotr)).tresc,/decyzję czeka: Dodać zawodnikowi do planu: Spokojny bieg, 7 km[^;]*$/)
  for(const {id} of (await s.ok('czeslawPropozycje',{},piotr)).propozycje)await s.ok('czeslawOdrzuc',{id},piotr)
  for(const cel of [undefined,'ania'])for(const q of SLOWA)assert.doesNotMatch((await s.ok('czeslaw',{tekst:q,miejsce:cel?'zawodnik':'ogolne',...OKNO,...(cel?{cel}:{})},piotr)).tresc,zle,'trener: '+q)
})

test('dystans spoza planu dostaje zdanie z granicą, a liczba słowem znaczy tyle, co cyfra',async t=>{
  const {rozmowa}=await pokoj(t)
  for(const [q,wzor] of [['Dodaj spokojny bieg 800 km w piątek',/od 500 m do 200 km/],['Dodaj spokojny bieg 0,05 km w piątek',/od 500 m do 200 km/],['Wydłuż długi bieg do 400 km',/od 500 m do 200 km/],['Ustaw cel tygodnia na 900 km',/od 1 km do 500 km/]]){
    const o=await rozmowa(q)
    assert.match(o.tresc,wzor,q)
    assert.equal(o.propozycja,undefined,q)
  }
  for(const [km,...l] of [[8,'Dodaj spokojny bieg osiem kilometrów w piątek'],[21,'Dodaj spokojny bieg dwadzieścia jeden km w piątek'],[15,'Dodaj spokojny bieg w piątek','piętnaście'],[12,'Dodaj spokojny bieg w piątek','dwanaście kilometrów'],[9,'Dodaj spokojny bieg 800 km w piątek','9 km']])
    assert.equal((await rozmowa(...l)).propozycja?.opis,'Dodać do Twojego planu: Spokojny bieg, '+km+' km, 2026-12-25.',l.join(' → '))
})

test('bardzo długie, powtarzane słowo nie zatrzymuje serwera',async t=>{
  // Wzorzec na „hahaha” z powtórzeniem w powtórzeniu liczył dwadzieścia sylab przez kilka sekund, a tysiąc znaków bez końca.
  const {s,ania,rozmowa}=await pokoj(t)
  for(const slowo of ['ha','ha ','ok ','nie ','jednak ','w sobotę ','10 km ','jeszcze raz ','dodaj ','od tygodnia '])for(const koniec of ['x','?']){
    await rozmowa(DODAJ)
    const tekst=slowo.repeat(Math.floor(990/slowo.length))+koniec,start=performance.now()
    assert.equal((await s.post('czeslaw',{tekst,miejsce:'ogolne',...OKNO},ania)).s,200,slowo)
    assert.ok(performance.now()-start<5000,slowo+koniec)
  }
})
