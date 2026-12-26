// Pamięć długoterminowa Wiesława (Wiesław Next, etap 8): preferencje zatwierdzone przez osobę. Dane wyłącznie syntetyczne, bez modeli.
// Pilnowane granice: nic nie zapisuje się bez „Zatwierdź”, zdrowie nie wchodzi żadną drogą, nikt poza osobą tego nie czyta,
// każdy zapis da się zobaczyć, poprawić i usunąć, a zapis sprzed pół roku nie wpływa na odpowiedzi.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {zatwierdzenie} from './convergence/fit-probny.mjs'
import {preferencje,rozpoznajPreferencje,sprawdzPreferencje,konflikty,oZdrowiu,WARTOSCI,RODZAJE,WAZNOSC_PREFERENCJI,LIMIT_WARTOSCI} from './czeslaw/preferencje.mjs'
import {sprawdzPropozycje} from './czeslaw/narzedzia.mjs'

const NR=n=>String(n).padStart(32,'0')
const pref=t=>rozpoznajPreferencje(t)?.preferencje?.map(p=>p.rodzaj+': '+p.wartosc)??rozpoznajPreferencje(t)

test('rozpoznanie: dziewięć rodzajów preferencji ze zwykłych zdań; pytanie, polecenie i zdanie o czymś innym preferencją nie są',()=>{
  // Dziewięć rodzajów z etapu 8 i sześć ustawień osobowości Wiesława.
  assert.deepEqual(Object.keys(RODZAJE),['dni','czas','cel','dystanse','styl','doswiadczenie','pory','sprzet','trening','imie','tryb','humor','docinki','bezposredniosc','motywowanie'])
  const PARY=[['Najchętniej biegam we wtorki i czwartki',['dni: wtorek, czwartek']],['Mogę trenować w poniedziałek, środę i sobotę.',['dni: poniedziałek, środa, sobota']],['Moje dni treningowe to niedziela i wtorek',['dni: wtorek, niedziela']],
    ['Mam 45 minut na trening',['czas: 45 minut na trening']],['Mogę biegać 4 razy w tygodniu',['czas: 4 razy w tygodniu']],['mam godzinę dziennie',['czas: godzinę dziennie']],
    ['Mój cel to maraton poniżej 4 godzin',['cel: maraton poniżej 4 godzin']],['Chcę złamać 50 minut na 10 km!',['cel: 50 minut na 10 km']],['Celuję w półmaraton w Poznaniu',['cel: półmaraton w Poznaniu']],['Chciałabym ukończyć ultra w górach',['cel: ultra w górach']],['Mój cel to biegać regularnie',['cel: biegać regularnie']],
    ['Mój ulubiony dystans to 10 km',['dystanse: 10 km']],['Najlepiej czuję się na półmaratonie',['dystanse: półmaratonie']],
    ['Odpowiadaj krótko',['styl: krótko']],['pisz mi zwięźle',['styl: krótko']],['Wolę szczegółowe odpowiedzi',['styl: szczegółowo']],
    ['Biegam od 5 lat',['doswiadczenie: Biegam od 5 lat']],['Jestem początkująca',['doswiadczenie: Jestem początkująca']],['Dopiero zaczynam',['doswiadczenie: Dopiero zaczynam']],
    ['Wolę biegać rano',['pory: rano']],['Zwykle trenuję wieczorem albo po pracy',['pory: wieczorem, po pracy']],
    ['Biegam z Garminem Forerunner 255',['sprzet: Garminem Forerunner 255']],['Mam bieżnię w domu',['sprzet: bieżnię w domu']],['Biegam z pasem na tętno i zegarkiem Polar',['sprzet: pasem na tętno i zegarkiem Polar']],
    ['Nie lubię bieżni',['trening: Nie lubię bieżni']],['Uwielbiam długie wybiegania w lesie',['trening: Uwielbiam długie wybiegania w lesie']],
    // Dwa rodzaje w jednym zdaniu i wyraźna prośba.
    ['Najchętniej biegam we wtorki i czwartki rano',['dni: wtorek, czwartek','pory: rano']],['Zapamiętaj, że najchętniej biegam w soboty',['dni: sobota']],['Zapamiętaj sobie: odpowiadaj krótko',['styl: krótko']]]
  for(const [zdanie,wynik] of PARY)assert.deepEqual(pref(zdanie),wynik,zdanie)
  // Pytania, polecenia i zwykłe zdania: nic do zapamiętania, więc rozmowa idzie dalej swoją drogą.
  for(const z of ['Wolę biegać rano?','Czy mogę biegać we wtorki?','Co mam dziś w planie?','Kiedy mam start?','Dodaj spokojny bieg 8 km w piątek','Chcę przebiec 10 km jutro','Przesuń dzisiejszy trening na jutro',
    'Nie mogę biegać w środy','Jak poszły wczorajsze tysiączki?','Chcę pobiec nad Jeziorem Świetlik','Chcę zrobić dziś coś lekkiego','Marzę o wakacjach','Dziękuję','Cześć','Lubię pizzę','Mam pytanie','Biegam','hm','Wolę nie mówić'])assert.equal(rozpoznajPreferencje(z),null,z)
  // Wyraźna prośba, której nie da się przypisać do rodzaju: Wiesław mówi, co umie zapamiętać, i niczego nie zgaduje.
  for(const z of ['Zapamiętaj, że lubię pizzę','Zapamiętaj to','Pamiętaj, że mój pies ma na imię Burek'])assert.deepEqual(rozpoznajPreferencje(z),{niejasne:true},z)
})

test('zdrowie nie wchodzi do preferencji: ani ze zdania, ani z wyraźnej prośby, ani jako sama wartość, ani ręcznie, ani przez propozycję',()=>{
  for(const z of ['Zapamiętaj, że mam astmę','Zapamiętaj, że boli mnie kolano','Pamiętaj, że biorę leki na ciśnienie','Mój cel to schudnąć 5 kg','Chcę zrobić maraton po operacji kolana','Nie lubię interwałów, bo boli mnie achilles',
    'Wolę biegać rano, bo wieczorem mam wysokie tętno','Zapamiętaj, że jestem w ciąży','Mój cel to wrócić po kontuzji','Zapamiętaj, że śpię 5 godzin','Biegam z pasem, bo mam chore serce','Najchętniej biegam we wtorki po rehabilitacji'])
    assert.deepEqual(rozpoznajPreferencje(z),{zdrowie:true},z)
  // Zdanie o zdrowiu bez słów preferencji nie jest sprawą pamięci: przejmują je reguły bólu i zwykła rozmowa.
  for(const z of ['Boli mnie kolano','Mam astmę','Źle spałam','Biegam z rozrusznikiem serca'])assert.equal(rozpoznajPreferencje(z),null,z)
  for(const [rodzaj,wartosc] of [['cel','maraton po operacji kolana'],['trening','unikam podbiegów przez achillesa'],['sprzet','wkładki ortopedyczne na ból kolan'],['czas','godzina, bo mam chore serce'],['doswiadczenie','biegam od zawału'],
    ['cel','schudnąć'],['trening','dieta 1500 kalorii'],['cel','tętno spoczynkowe 45']])assert.deepEqual(sprawdzPreferencje(rodzaj,wartosc),{powod:'zdrowie'},wartosc)
  // Pas do tętna jest sprzętem. Plecak też (nie myli się z plecami).
  assert.deepEqual([sprawdzPreferencje('sprzet','pas na tętno Polar H10'),sprawdzPreferencje('sprzet','plecak biegowy 5 l')],[{wartosc:'pas na tętno Polar H10'},{wartosc:'plecak biegowy 5 l'}])
  assert.equal(sprawdzPreferencje('trening','pas na tętno').powod,'zdrowie','wyjątek dotyczy tylko sprzętu')
  assert.deepEqual([oZdrowiu('Biegam z plecakiem'),oZdrowiu('bolą mnie plecy'),oZdrowiu('maraton poniżej 4 godzin')],[false,true,false])
  // Narzędzie propozycji odrzuca wartość o zdrowiu, zanim powstanie propozycja.
  assert.deepEqual(sprawdzPropozycje('zapamietaj','zawodnik',{rodzaj:'cel',wartosc:'wrócić po kontuzji'}),{kod:422,powod:'zdrowie'})
  assert.equal(sprawdzPropozycje('zapamietaj','trener',{rodzaj:'cel',wartosc:'maraton'}).powod,'rola-poza-narzedziem')
  // Sam zapis też: to ostatnia linia, niezależna od rozpoznania.
  const p=preferencje(new DatabaseSync(':memory:')),k={org:'bm',konto:'ania'}
  assert.throws(()=>p.zapisz(k,'cel','wrócić po kontuzji kolana'),{kod:422,powod:'zdrowie'})
  assert.deepEqual(p.lista(k),[])
})

test('wartość: lista rodzajów zamknięta, długość ograniczona, dni w kolejności tygodnia, styl z listy, bez znaków sterujących i znaczników',()=>{
  assert.deepEqual(sprawdzPreferencje('dni','czwartek, wtorek'),{wartosc:'wtorek, czwartek'})
  for(const [r,w,powod] of [['dni','wtorek, wtorek','zla-wartosc'],['dni','wtorek i czwartek','zla-wartosc'],['dni','Tuesday','zla-wartosc'],['styl','wesoło','zla-wartosc'],['styl','krótko, ale miło','zla-wartosc'],
    ['cel','','zla-wartosc'],['cel','   ','zla-wartosc'],['cel','x'.repeat(LIMIT_WARTOSCI+1),'zla-wartosc'],['cel','maraton<script>','zla-wartosc'],['cel','maraton\u0000','zla-wartosc'],['cel',42,'zla-wartosc'],['cel',null,'zla-wartosc'],
    ['notatka','cokolwiek','nieznany-rodzaj'],['__proto__','x','nieznany-rodzaj'],['constructor','x','nieznany-rodzaj']])assert.deepEqual(sprawdzPreferencje(r,w),{powod},r+': '+String(w).slice(0,20))
  assert.deepEqual(sprawdzPreferencje('cel','  maraton   poniżej\n4 godzin '),{wartosc:'maraton poniżej 4 godzin'})
  assert.deepEqual(sprawdzPreferencje('cel','x'.repeat(LIMIT_WARTOSCI)).wartosc.length,LIMIT_WARTOSCI)
})

test('zapis: jedna wartość na rodzaj, nowa zastępuje starą; zakres osoby i organizacji; po 180 dniach zapis czeka na potwierdzenie i nie wpływa na odpowiedzi',()=>{
  let t=1_800_000_000_000
  const t0=t
  const db=new DatabaseSync(':memory:'),p=preferencje(db,{zegar:()=>t}),ania={org:'bm',konto:'ania'},ela={org:'bm',konto:'ela'},aniaGdzieIndziej={org:'inna',konto:'ania'}
  p.zapisz(ania,'dni','czwartek, wtorek','rozmowa')
  p.zapisz(ania,'styl','krótko')
  p.zapisz(ela,'styl','szczegółowo')
  assert.deepEqual(p.lista(ania).map(x=>[x.rodzaj,x.wartosc,x.zrodlo,x.doPotwierdzenia]),[['dni','wtorek, czwartek','rozmowa',false],['styl','krótko','reczne',false]])
  assert.deepEqual([p.aktualne(ania),p.aktualne(ela),p.aktualne(aniaGdzieIndziej)],[{dni:'wtorek, czwartek',styl:'krótko'},{styl:'szczegółowo'},{}])
  // Poprawka zastępuje wartość i nie zostawia poprzedniej nigdzie w bazie.
  t+=1000
  p.zapisz(ania,'dni','sobota')
  assert.deepEqual(db.prepare("SELECT wartosc,zrodlo,zapisano,potwierdzono FROM czeslaw_preferencje WHERE konto='ania' AND rodzaj='dni'").all().map(r=>({...r})),[{wartosc:'sobota',zrodlo:'reczne',zapisano:t,potwierdzono:t}])
  assert.equal(db.prepare("SELECT count(*) n FROM czeslaw_preferencje WHERE wartosc LIKE '%wtorek%'").get().n,0)
  // Aktualność: dokładnie 180 dni jeszcze działa, milisekundę później zapis czeka na potwierdzenie.
  const zapisano=t
  t=t0+WAZNOSC_PREFERENCJI
  assert.deepEqual(p.aktualne(ania),{dni:'sobota',styl:'krótko'})
  t+=1
  assert.deepEqual(p.aktualne(ania),{dni:'sobota'},'styl zapisany sekundę wcześniej wypada pierwszy')
  t=zapisano+WAZNOSC_PREFERENCJI+1
  assert.deepEqual([p.aktualne(ania),p.lista(ania).map(x=>x.doPotwierdzenia)],[{},[true,true]])
  // Potwierdzenie to ponowny zapis tej samej wartości: data pierwszego zapisu zostaje, data potwierdzenia się odnawia.
  p.zapisz(ania,'dni','sobota')
  assert.deepEqual(p.aktualne(ania),{dni:'sobota'})
  assert.deepEqual({...db.prepare("SELECT zapisano,potwierdzono FROM czeslaw_preferencje WHERE konto='ania' AND rodzaj='dni'").get()},{zapisano,potwierdzono:t})
  // Usuwanie: jeden rodzaj, wszystko, konto. Cudzych zapisów nie rusza.
  assert.throws(()=>p.usun(ania,'notatka'),{kod:400})
  assert.deepEqual([p.usun(ania,'dni'),p.usun(ania,'dni'),p.lista(ania).map(x=>x.rodzaj)],[1,0,['styl']])
  p.zapisz(ania,'cel','maraton')
  p.zapisz(aniaGdzieIndziej,'cel','ultra')
  assert.deepEqual([p.usun(ania),p.lista(ania),p.lista(aniaGdzieIndziej).length,p.lista(ela).length],[2,[],1,1])
  assert.deepEqual(p.kopia('ania').map(x=>[x.org,x.rodzaj,x.wartosc]),[['inna','cel','ultra']])
  assert.deepEqual([p.usunKonto('ania'),p.kopia('ania'),p.kopia('ela').length],[1,[],1])
  assert.throws(()=>p.zapisz(ela,'styl','krótko','model'),{kod:400,powod:'zle-zrodlo'})
})

test('sprzeczności z profilem: dni spoza preferowanych w planie trenera, cel bez takiego startu, jednostka dłuższa niż dostępny czas',()=>{
  const plan={jednostki:[{data:'2026-12-22',typ:'Interwały',minuty:70,autor:'trener',stan:'plan'},{data:'2026-12-24',typ:'Spokojny bieg',minuty:40,autor:'trener',stan:'plan'},
    {data:'2026-12-26',typ:'Długi bieg',minuty:95,autor:'trener',stan:'plan'},{data:'2026-12-25',typ:'Własny bieg',minuty:120,autor:'zawodnik',stan:'plan'},{data:'2026-12-27',typ:'Wolne',autor:'trener',stan:'odpoczynek'}]}
  const starty={dzis:'2026-12-23',starty:[{nazwa:'Dycha Zimowa',dzien:'2027-01-03',metry:10000},{nazwa:'Stary Maraton',dzien:'2026-10-01',metry:42195}]}
  assert.deepEqual(konflikty({dni:'wtorek, czwartek',cel:'maraton poniżej 4 godzin',czas:'60 minut na trening'},{plan,starty}),[
    {rodzaj:'dni',tekst:'Plan na ten tydzień ma treningi w dni spoza Twoich preferowanych (wtorek, czwartek): sobota.'},
    {rodzaj:'cel',tekst:'Zapamiętany cel to „maraton poniżej 4 godzin”, a wśród zapisanych startów nie ma takiego dystansu. Najbliższy: Dycha Zimowa, 2027-01-03.'},
    {rodzaj:'czas',tekst:'Zapamiętany czas to „60 minut na trening”, a plan ma jednostki dłuższe: Interwały 2026-12-22 (70 min), Długi bieg 2026-12-26 (95 min).'}])
  // Zgodne preferencje, brak danych i cel bez dystansu: cisza. Własny trening osoby i dzień odpoczynku nie są sprzecznością.
  assert.deepEqual(konflikty({dni:'wtorek, czwartek, sobota',cel:'dycha poniżej 50 minut',czas:'2 godziny na trening'},{plan,starty}),[])
  assert.deepEqual(konflikty({dni:'wtorek',cel:'maraton',czas:'60 minut na trening'},{}),[])
  assert.deepEqual(konflikty({cel:'biegać regularnie',czas:'4 razy w tygodniu'},{plan,starty}),[])
  assert.deepEqual(konflikty({cel:'maraton'},{starty:{dzis:'2026-12-23',starty:[]}}),[],'brak startów to nie sprzeczność, tylko brak danych')
})

const swiatPamieci=async t=>{
  const x=await swiat(t,{zakresy:['plan','treningi','odczucia','tetno'],srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  const ania=await x.wejdz('ania')
  const pytaj=(tekst,sesja=ania,q={miejsce:'ogolne'})=>s.ok('czeslaw',{tekst,...q},sesja)
  const propozycje=async(sesja=ania)=>(await s.ok('czeslawPropozycje',{},sesja)).propozycje
  const zapamietane=async(sesja=ania)=>Object.fromEntries((await s.ok('czeslawPamiec',{},sesja)).preferencje.map(p=>[p.rodzaj,p.wartosc]))
  return {x,s,ania,pytaj,propozycje,zapamietane}
}

test('poza rozmowę wychodzą dwie odpowiedzi: czy żartować i czy mówić krócej',async t=>{
  const {s,ania,pytaj}=await swiatPamieci(t),sposob=async()=>(await s.ok('czeslawPamiec',{},ania)).sposob
  assert.deepEqual(await sposob(),{zarty:true,krotko:false})
  await pytaj('Bez żartów proszę')
  assert.deepEqual(await sposob(),{zarty:false,krotko:false})
  await pytaj('Możesz znowu żartować');await pytaj('Odpowiadaj krótko')
  assert.deepEqual(await sposob(),{zarty:true,krotko:true})
  await pytaj('Włącz tryb minimalista')
  assert.deepEqual(await sposob(),{zarty:false,krotko:true})
  // World ma jedno zdanie z przymrużeniem oka i mówi je tylko temu, kto żartów nie wyłączył.
  const world=readFileSync(new URL('./world/start.mjs',import.meta.url),'utf8')
  assert.equal(world.split('Kenijczyków').length,2);assert.match(world,/id==='iten'&&zarty\?'Powyżej limitu\. Spokojnie, Kenijczyków/)
})

test('prawdziwy serwer: nic nie zapisuje się bez zatwierdzenia; odrzucona i wygasła propozycja nie zostawiają zapisu; nowa wartość zastępuje starą',async t=>{
  const {x,s,ania,pytaj,propozycje,zapamietane}=await swiatPamieci(t)
  const a=await pytaj('Najchętniej biegam we wtorki i czwartki rano')
  assert.deepEqual(a.czesci.map(c=>c.tekst),['Przygotowałem propozycję: Zapamiętać w preferencjach: preferowane dni treningowe: „wtorek, czwartek”.','Przygotowałem propozycję: Zapamiętać w preferencjach: preferowane godziny: „rano”.',
    'Zapamiętam dopiero, gdy zatwierdzisz. Potem zobaczysz to w „Co Wiesław pamięta” i w każdej chwili poprawisz albo usuniesz.'])
  assert.deepEqual(await zapamietane(),{},'sama rozmowa niczego nie zapisała')
  let p=await propozycje()
  assert.deepEqual(p.map(x=>x.narzedzie),['zapamietaj','zapamietaj'])
  // Zatwierdzenie jednej, odrzucenie drugiej.
  await s.ok('czeslawZatwierdz',{id:p.find(x=>/dni/.test(x.opis)).id},ania)
  await s.ok('czeslawOdrzuc',{id:p.find(x=>/godziny/.test(x.opis)).id},ania)
  assert.deepEqual(await zapamietane(),{dni:'wtorek, czwartek'})
  // To samo zdanie drugi raz: bez nowej propozycji dla tego, co już zapamiętane.
  const b=await pytaj('Najchętniej biegam we wtorki i czwartki')
  assert.deepEqual([b.tresc,b.propozycja],['Fakty: To już pamiętam: preferowane dni treningowe: „wtorek, czwartek”.',undefined])
  // Zmiana: propozycja mówi, co zastąpi. Do zatwierdzenia obowiązuje stara wartość.
  const c=await pytaj('Zapamiętaj, że najchętniej biegam w soboty')
  assert.match(c.tresc,/Zapamiętać w preferencjach: preferowane dni treningowe: „sobota”\. Zastąpi to wcześniejszy zapis: „wtorek, czwartek”\./)
  assert.deepEqual(await zapamietane(),{dni:'wtorek, czwartek'})
  await s.ok('czeslawZatwierdz',{id:c.propozycja.id},ania)
  assert.deepEqual(await zapamietane(),{dni:'sobota'})
  // Propozycja, której nikt nie zatwierdził przez dobę, wygasa i niczego nie zapisuje.
  const d=await pytaj('Mój cel to maraton poniżej 4 godzin')
  x.czas(Date.now()+86400000+1000)
  const pozniej=await x.wejdz('ania')
  // Serwer sprząta wygasłe propozycje przed każdym żądaniem, więc tej już nie ma.
  assert.equal((await s.post('czeslawZatwierdz',{id:d.propozycja.id},pozniej)).s,404)
  assert.deepEqual(await zapamietane(pozniej),{dni:'sobota'})
  // Zatwierdzenie nie działa dwa razy ani cudzą sesją.
  const e=await pytaj('Biegam od 5 lat',pozniej),ela=await x.wejdz('ela')
  assert.equal((await s.post('czeslawZatwierdz',{id:e.propozycja.id},ela)).s,404)
  await s.ok('czeslawZatwierdz',{id:e.propozycja.id},pozniej)
  assert.equal((await s.post('czeslawZatwierdz',{id:e.propozycja.id},pozniej)).s,409)
  assert.deepEqual([await zapamietane(pozniej),await zapamietane(ela)],[{dni:'sobota',doswiadczenie:'Biegam od 5 lat'},{}])
})

test('prawdziwy serwer: zdrowie nie trafia do pamięci żadną drogą, a odpowiedź z odmową nie zostaje w historii rozmów',async t=>{
  const {s,ania,pytaj,propozycje,zapamietane}=await swiatPamieci(t)
  for(const zdanie of ['Zapamiętaj, że mam astmę','Mój cel to schudnąć 5 kg','Zapamiętaj, że biorę leki na ciśnienie']){
    const w=await pytaj(zdanie)
    assert.deepEqual(w,{tresc:'Informacji o zdrowiu nie zapisuję w preferencjach. Jeżeli coś Ci dolega, powiedz o tym trenerowi albo lekarzowi.',zrodlo:'brak',zdrowie:true},zdanie)
  }
  // Ból ma pierwszeństwo przed pamięcią: Wiesław odsyła do ludzi, a nie rozmawia o zapamiętywaniu.
  const bol=await pytaj('Zapamiętaj, że boli mnie kolano po biegu')
  assert.equal(bol.zdrowie,true)
  assert.doesNotMatch(bol.tresc,/preferencj/)
  assert.deepEqual([await propozycje(),await zapamietane()],[[],{}])
  // Ręcznie i przez propozycję wprost: serwer odmawia kodem 422.
  for(const [typ,q] of [['czeslawPamietaj',{rodzaj:'cel',wartosc:'wrócić po kontuzji kolana'}],['czeslawPamietaj',{rodzaj:'trening',wartosc:'bez podbiegów, bo astma'}],
    ['czeslawZaproponuj',{narzedzie:'zapamietaj',dane:{rodzaj:'sprzet',wartosc:'wkładki na ból kolan'}}]])assert.equal((await s.post(typ,q,ania)).s,422,JSON.stringify(q))
  assert.deepEqual([await propozycje(),await zapamietane()],[[],{}])
  // Żadne z tych zdań nie zostało w historii rozmów ani w kopii danych silnika.
  const h=JSON.stringify((await s.ok('czeslawHistoria',{},ania)).wpisy)
  assert.doesNotMatch(h,/astm|schudn|leki|kolano|kontuzj/i)
  // Zwykła preferencja obok: działa dalej.
  assert.equal((await pytaj('Biegam z pasem na tętno i zegarkiem Polar')).propozycja.opis,'Zapamiętać w preferencjach: sprzęt: „pasem na tętno i zegarkiem Polar”.')
})

test('prawdziwy serwer: osoba widzi wszystko w pięciu osobnych częściach, poprawia i usuwa; usunięta preferencja nie zostaje w propozycjach ani w odpowiedzi „co pamiętasz”',async t=>{
  const {x,s,ania,pytaj,propozycje,zapamietane}=await swiatPamieci(t)
  await s.ok('zapiszStart',{id:NR(1),wersja:0,nazwa:'Dycha Zimowa',dzien:'2027-01-03',metry:10000,cel:null},ania)
  for(const zdanie of ['Mój cel to maraton poniżej 4 godzin','Biegam z Garminem','Biegam od 5 lat'])await s.ok('czeslawZatwierdz',{id:(await pytaj(zdanie)).propozycja.id},ania)
  // Zdanie o preferencjach nie staje się tematem rozmowy, choć pada w nim „cel”.
  assert.equal((await s.ok('czeslawPamiec',{},ania)).rozmowa.temat,null)
  await pytaj('Kiedy mam start?')
  const o=await s.ok('czeslawPamiec',{},ania)
  assert.deepEqual(o.wartosci,{...WARTOSCI,styl:['krótko','szczegółowo']})
  assert.deepEqual(Object.keys(o),['rodzaje','wartosci','teraz','sposob','preferencje','konflikty','rozmowa','historia','profil','czasowe'])
  assert.deepEqual(o.rodzaje,Object.entries(RODZAJE))
  assert.deepEqual(o.preferencje.map(p=>[p.rodzaj,p.wartosc,p.zrodlo,p.doPotwierdzenia]),[['cel','maraton poniżej 4 godzin','rozmowa',false],['doswiadczenie','Biegam od 5 lat','rozmowa',false],['sprzet','Garminem','rozmowa',false]])
  assert.deepEqual(o.konflikty,[{rodzaj:'cel',tekst:'Zapamiętany cel to „maraton poniżej 4 godzin”, a wśród zapisanych startów nie ma takiego dystansu. Najbliższy: Dycha Zimowa, 2027-01-03.'}])
  assert.deepEqual([o.rozmowa,o.historia],[{temat:'najbliższy start',minuty:30},{wpisow:8,dni:30}])
  assert.deepEqual(o.profil.map(p=>p.co),['Najbliższy start','Cel tygodnia','Plan na ten tydzień'])
  assert.deepEqual(o.czasowe.map(c=>c.co),['Sen, HRV i tętno spoczynkowe','Posiłki'])
  // Obraz pamięci nie niesie wartości z profilu zdrowotnego ani treści rozmów: tylko liczbę wpisów i informację, czy dane są dziś dostępne.
  assert.doesNotMatch(JSON.stringify(o),/Kiedy mam start|sen":\d|hrv":\d/)
  // „Co o mnie pamiętasz?”: pięć części słowami, sprzeczność jako uwaga, a sama odpowiedź nie trafia do historii.
  const co=await pytaj('Co o mnie pamiętasz?')
  assert.match(co.tresc,/Zatwierdzone preferencje: cel sportowy: maraton poniżej 4 godzin; doświadczenie: Biegam od 5 lat; sprzęt: Garminem\./)
  assert.match(co.tresc,/Z tej rozmowy pamiętam temat: najbliższy start\..*Historia rozmów: 8 z ostatnich 30 dni\..*czytam na bieżąco z Twojego profilu w One.*Dane o zdrowiu widzę tylko, dopóki trwa Twoja zgoda/s)
  assert.match(co.tresc,/Uwaga: Zapamiętany cel to „maraton poniżej 4 godzin”, a wśród zapisanych startów nie ma takiego dystansu/)
  assert.equal((await s.ok('czeslawHistoria',{},ania)).wpisy.filter(w=>/Co o mnie pamiętasz|Zatwierdzone preferencje/.test(w.tekst)).length,0)
  // Poprawka ręczna: zastępuje, zmienia źródło, a sprzeczność znika, gdy cel pasuje do startu.
  assert.deepEqual(await s.ok('czeslawPamietaj',{rodzaj:'cel',wartosc:'dycha poniżej 50 minut'},ania),{rodzaj:'cel',wartosc:'dycha poniżej 50 minut'})
  const po=await s.ok('czeslawPamiec',{},ania)
  assert.deepEqual([po.preferencje.find(p=>p.rodzaj==='cel').zrodlo,po.konflikty],['reczne',[]])
  // Usunięcie jednego rodzaju: znika zapis i ślad propozycji z tą wartością. Reszta zostaje.
  assert.deepEqual(await s.ok('czeslawPamiecUsun',{rodzaj:'doswiadczenie',potwierdzam:true},ania),{usunieto:1})
  assert.deepEqual(await zapamietane(),{cel:'dycha poniżej 50 minut',sprzet:'Garminem'})
  assert.doesNotMatch((await pytaj('Co o mnie pamiętasz?')).tresc,/od 5 lat/)
  // Czekająca propozycja zapamiętania tego samego rodzaju też znika: usunięcie nie może wrócić jednym kliknięciem „Zatwierdź”.
  const wraca=await pytaj('Biegam od 6 lat')
  await s.ok('czeslawPamiecUsun',{rodzaj:'doswiadczenie',potwierdzam:true},ania)
  assert.equal((await s.post('czeslawZatwierdz',{id:wraca.propozycja.id},ania)).s,404)
  assert.deepEqual(await propozycje(),[])
  // Usunięcie wszystkiego. Bez potwierdzenia i z dziwnymi polami serwer odmawia i niczego nie kasuje.
  for(const q of [{},{wszystko:true},{rodzaj:'cel'},{wszystko:true,potwierdzam:false},{wszystko:false,potwierdzam:true},{rodzaj:'cel',wszystko:true,potwierdzam:true},{rodzaj:7,potwierdzam:true}])
    assert.equal((await s.post('czeslawPamiecUsun',q,ania)).s,400,JSON.stringify(q))
  assert.equal((await s.post('czeslawPamiecUsun',{rodzaj:'notatka',potwierdzam:true},ania)).s,400)
  assert.deepEqual(await s.ok('czeslawPamiecUsun',{wszystko:true,potwierdzam:true},ania),{usunieto:2})
  assert.deepEqual(await zapamietane(),{})
  assert.match((await pytaj('Co o mnie pamiętasz?')).tresc,/^Fakty: Nie mam żadnych zatwierdzonych preferencji\./)
})

test('prawdziwy serwer: preferencje należą do jednej osoby. Druga zawodniczka, trener, właścicielka i brak sesji nie czytają ich ani nie zmieniają',async t=>{
  const {x,s,ania,pytaj,zapamietane}=await swiatPamieci(t)
  await s.ok('czeslawPamietaj',{rodzaj:'cel',wartosc:'TAJNY-CEL-ANI'},ania)
  await s.ok('czeslawPamietaj',{rodzaj:'dni',wartosc:'wtorek, czwartek'},ania)
  const ela=await x.wejdz('ela'),piotr=await x.wejdz('piotr','trener'),ewa=await x.wejdz('ewa','wlasciciel')
  // Ela ma własną, pustą pamięć. Jej zapis i usuwanie nie dotykają Ani.
  assert.deepEqual(await zapamietane(ela),{})
  assert.doesNotMatch((await pytaj('Co o mnie pamiętasz?',ela)).tresc,/TAJNY/)
  await s.ok('czeslawPamietaj',{rodzaj:'cel',wartosc:'cel Eli'},ela)
  assert.deepEqual(await s.ok('czeslawPamiecUsun',{wszystko:true,potwierdzam:true},ela),{usunieto:1})
  assert.deepEqual(await zapamietane(),{dni:'wtorek, czwartek',cel:'TAJNY-CEL-ANI'})
  // Trener i właścicielka: trzy polecenia pamięci kończą się odmową. Żądanie nie może wskazać cudzego konta.
  for(const sesja of [piotr,ewa])for(const [typ,q] of [['czeslawPamiec',{}],['czeslawPamietaj',{rodzaj:'cel',wartosc:'x'}],['czeslawPamiecUsun',{wszystko:true,potwierdzam:true}]])assert.equal((await s.post(typ,q,sesja)).s,403,typ)
  for(const [typ,q] of [['czeslawPamiec',{cel:'ania'}],['czeslawPamiec',{konto:'ania'}],['czeslawPamietaj',{rodzaj:'cel',wartosc:'x',cel:'ania'}],['czeslawPamietaj',{rodzaj:'cel',wartosc:'x',konto:'ania'}],
    ['czeslawPamiecUsun',{wszystko:true,potwierdzam:true,cel:'ania'}]])for(const [sesja,kod] of [[ela,400],[piotr,403]])assert.equal((await s.post(typ,q,sesja)).s,kod,typ+' '+JSON.stringify(q))
  for(const [typ,q] of [['czeslawPamiec',{}],['czeslawPamietaj',{rodzaj:'cel',wartosc:'x'}],['czeslawPamiecUsun',{wszystko:true,potwierdzam:true}]])assert.equal((await s.post(typ,q,'nie-ma-takiej-sesji')).s,401,typ)
  // Trener rozmawia o Ani: jej preferencje nie pojawiają się w żadnej odpowiedzi, a zdanie trenera nie tworzy preferencji.
  const oAni={miejsce:'zawodnik',cel:'ania'}
  for(const pytanie of ['Co o niej pamiętasz?','Jakie ma preferencje?','Jaki ma cel?','W jakie dni najchętniej biega?','Zapamiętaj, że najchętniej biega w soboty','Dodaj jej spokojny bieg 8 km w piątek']){
    const w=await s.post('czeslaw',{tekst:pytanie,...oAni},piotr)
    assert.doesNotMatch(JSON.stringify(w.j??{}),/TAJNY|wtorek, czwartek|preferowane dni|Zapamiętać w preferencjach/,pytanie)
  }
  for(const pytanie of ['Co o mnie pamiętasz?','Odpowiadaj krótko','Najchętniej biegam we wtorki']){
    const w=await s.post('czeslaw',{tekst:pytanie,miejsce:'ogolne'},piotr)
    assert.equal(w.s,200,'zdanie trenera to zwykła rozmowa, nie błąd: '+pytanie)
    assert.doesNotMatch(JSON.stringify(w.j),/Zapamiętać w preferencjach|Zatwierdzone preferencje/,pytanie)
  }
  assert.equal((await s.post('czeslaw',{tekst:'Zapamiętaj, że najchętniej biega w soboty',...oAni},piotr)).s,200)
  assert.deepEqual((await s.ok('czeslawPropozycje',{},piotr)).propozycje.filter(p=>p.narzedzie==='zapamietaj'),[])
  assert.deepEqual(await zapamietane(),{dni:'wtorek, czwartek',cel:'TAJNY-CEL-ANI'})
})

test('prawdziwy serwer: personalizacja. Styl „krótko” zdejmuje hipotezy i puentę, preferowane dni dają uwagę przy zmianie planu, zapis sprzed pół roku przestaje działać',async t=>{
  const {x,s,pytaj:pytajSesja,zapamietane}=await swiatPamieci(t)
  // Jeden trening interwałowy z pliku: jego analiza ma fakty, hipotezę i rekomendację.
  let ania=await x.wejdz('ania')
  await s.her(ania,zatwierdzenie(await x.bieg('ania',ania,utc('2026-12-22T06:00:00Z'),{wersja:0,plan:1}),'k1'))
  ania=await x.wejdz('ania')
  const pytaj=(tekst,sesja=ania)=>pytajSesja(tekst,sesja)
  const pelna=await pytaj('Jak wygląda moja forma przed startem?'),seria=await pytaj('Które interwały wykonałem najlepiej?')
  assert.deepEqual([...new Set(seria.czesci.map(c=>c.rodzaj))],['fakt','hipoteza','rekomendacja'])
  const bolPelny=await pytaj('Boli mnie kolano po biegu')
  assert.ok(bolPelny.czesci.length>=2&&bolPelny.zdrowie)
  await s.ok('czeslawPamietaj',{rodzaj:'styl',wartosc:'krótko'},ania)
  await s.ok('czeslawPamietaj',{rodzaj:'dni',wartosc:'wtorek, czwartek'},ania)
  const krotka=await pytaj('Jak wygląda moja forma przed startem?')
  assert.ok(pelna.czesci.length>=krotka.czesci.length)
  assert.deepEqual(krotka.czesci.filter(c=>c.rodzaj==='hipoteza'),[])
  assert.ok(krotka.czesci.filter(c=>c.rodzaj==='rekomendacja').length<=1)
  assert.deepEqual(krotka.czesci.filter(c=>c.rodzaj==='uwaga'),pelna.czesci.filter(c=>c.rodzaj==='uwaga'),'uwagi o granicach interpretacji zostają także w krótkiej odpowiedzi')
  assert.equal(krotka.puenta,undefined)
  const krotkaSeria=await pytaj('Które interwały wykonałem najlepiej?')
  assert.deepEqual([...new Set(krotkaSeria.czesci.map(c=>c.rodzaj))],['fakt','rekomendacja'],'hipotezy odpadają, fakty i rekomendacja zostają')
  assert.deepEqual(krotkaSeria.czesci.filter(c=>c.rodzaj==='fakt'),seria.czesci.filter(c=>c.rodzaj==='fakt'),'fakty są te same co w pełnej odpowiedzi')
  assert.doesNotMatch(krotkaSeria.tresc,/Hipoteza:/)
  // Ból nie podlega stylowi: odpowiedź jest taka sama jak bez preferencji.
  assert.deepEqual(await pytaj('Boli mnie kolano po biegu'),bolPelny)
  // Zmiana planu w dzień spoza preferowanych: uwaga w konsekwencjach. W preferowany dzień jej nie ma. Propozycja zostaje pełna.
  const piatek=await pytaj('Dodaj spokojny bieg 8 km w piątek'),czwartek=await pytaj('Dodaj spokojny bieg 6 km w czwartek')
  assert.ok(piatek.czesci.some(c=>c.rodzaj==='uwaga'&&c.tekst==='To piątek, a Twoje preferowane dni treningowe to: wtorek, czwartek.'))
  assert.ok(!czwartek.czesci.some(c=>/preferowane dni/.test(c.tekst)))
  assert.ok(piatek.czesci.some(c=>c.rodzaj==='rekomendacja'),'odpowiedzi z propozycją styl „krótko” nie skraca')
  // Lustro, World i robot: tam odpowiedź mogą zobaczyć albo usłyszeć inni. Wiesław nie mówi o pamięci, nie proponuje zapamiętania
  // i nie korzysta z preferencji. W prywatnym oknie Wiesław Next działa wszystko.
  for(const powierzchnia of ['lustro','world','robot']){
    const co=await s.ok('czeslaw',{tekst:'Co o mnie pamiętasz?',miejsce:'ogolne',powierzchnia},ania),zd=await s.ok('czeslaw',{tekst:'Wolę biegać wieczorem',miejsce:'ogolne',powierzchnia},ania)
    assert.doesNotMatch(JSON.stringify([co,zd]),/wtorek|krótko|preferencj|Zapamiętać/,powierzchnia)
    assert.match(JSON.stringify(co),/tylko w oknie Wiesława w One|na Twoim ekranie/,powierzchnia)
  }
  assert.match((await s.ok('czeslaw',{tekst:'Co o mnie pamiętasz?',miejsce:'ogolne',powierzchnia:'next'},ania)).tresc,/długość odpowiedzi: krótko/)
  assert.deepEqual((await s.ok('czeslawPropozycje',{},ania)).propozycje.filter(p=>p.narzedzie==='zapamietaj'),[])
  // Po 181 dniach zapisy czekają na potwierdzenie: nie działają, a Wiesław mówi o tym wprost.
  x.czas(Date.now()+181*86400000)
  const pozniej=await x.wejdz('ania')
  const o=await s.ok('czeslawPamiec',{},pozniej)
  assert.deepEqual(o.preferencje.map(p=>[p.rodzaj,p.doPotwierdzenia]),[['dni',true],['styl',true]])
  const stara=await pytaj('Dodaj spokojny bieg 8 km w piątek',pozniej)
  assert.ok(!stara.czesci.some(c=>/preferowane dni/.test(c.tekst)))
  const co=await pytaj('Co o mnie pamiętasz?',pozniej)
  assert.match(co.tresc,/^Fakty: Nie mam żadnych zatwierdzonych preferencji\./)
  assert.match(co.tresc,/Zapis „długość odpowiedzi: krótko” ma ponad pół roku\. Potwierdź go albo popraw\. Do tego czasu z niego nie korzystam\./)
  // Potwierdzenie przywraca działanie.
  await s.ok('czeslawPamietaj',{rodzaj:'dni',wartosc:'wtorek, czwartek'},pozniej)
  assert.ok((await pytaj('Dodaj spokojny bieg 8 km w piątek',pozniej)).czesci.some(c=>/preferowane dni/.test(c.tekst)))
  assert.deepEqual(await zapamietane(pozniej),{dni:'wtorek, czwartek',styl:'krótko'})
})

test('prawdziwy serwer: dane dostępne czasowo są osobną częścią pamięci. Po cofnięciu zgody obraz mówi „niedostępne”, a preferencje zostają nietknięte',async t=>{
  const x=await swiat(t,{zakresy:['plan','treningi','odczucia','tetno','regeneracja'],srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  const ania=await x.wejdz('ania')
  await s.ok('czeslawPamietaj',{rodzaj:'pory',wartosc:'rano'},ania)
  const przed=await s.ok('czeslawPamiec',{},ania)
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['regeneracja']},'cofniecie-proba')
  const po=await s.ok('czeslawPamiec',{},await x.wejdz('ania'))
  assert.deepEqual(po.preferencje.map(p=>[p.rodzaj,p.wartosc]),[['pory','rano']])
  // Zgoda zawodniczki dla trenera nie zmienia tego, co ona sama widzi o sobie. Część „czasowe” pokazuje dostęp osoby, nie trenera.
  assert.deepEqual(po.czasowe.map(c=>c.co),przed.czasowe.map(c=>c.co))
  for(const c of po.czasowe)assert.equal(typeof c.dostepne,'boolean')
  assert.deepEqual(Object.keys(po.czasowe[0]).sort(),['co','dostepne'],'bez wartości pomiarów')
})
