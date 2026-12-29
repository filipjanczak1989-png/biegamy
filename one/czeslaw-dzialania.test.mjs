// Działania Wiesława (Operation Wiesław Intelligence, etap 4). Z rozmowy powstaje propozycja z konsekwencjami, a zapis następuje
// wyłącznie po zatwierdzeniu przez uprawnionego człowieka, jego sesją. Dane syntetyczne, prawdziwy serwer One, bez modeli.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {zlecenie} from './convergence/fit-probny.mjs'
import {rozpoznajDzialanie,dataZTekstu,metryZTekstu,oDzien} from './czeslaw/dzialania.mjs'
import {ODCZYTY,PROPOZYCJE,sprawdzPropozycje} from './czeslaw/narzedzia.mjs'
import {plaski} from './czeslaw/lokalne.mjs'
import {normalizuj} from './czeslaw/jezyk.mjs'
import {odpowiedzSportowa} from './czeslaw/sport.mjs'
import {czeslaw} from './czeslaw/silnik.mjs'

const NR=n=>String(n).padStart(32,'0'),DZIS='2026-12-23'   // środa
const czesc=(w,r)=>(w.czesci??[]).filter(c=>c.rodzaj===r).map(c=>c.tekst)

test('daty i dystanse z rozmowy: tylko jednoznaczne zapisy; dzień tygodnia to najbliższy taki dzień po dzisiejszym',()=>{
  const d=t=>dataZTekstu(normalizuj(t).kanon,DZIS),sprawdz=l=>{for(const [t,dzien] of l)assert.equal(d(t),dzien,t)}
  sprawdz([['dziś',DZIS],['dzisiejszy trening',DZIS],['jutro','2026-12-24'],['jutrzejszy','2026-12-24'],['z jutra','2026-12-24'],['pojutrze','2026-12-25'],['pojutrzejszy','2026-12-25'],['w piątek','2026-12-25'],['na sobotę','2026-12-26'],['w niedzielę','2026-12-27'],['w poniedziałek','2026-12-28'],['we wtorek','2026-12-29'],
    ['w środę','2026-12-30'],['w czwartek','2026-12-24'],['2027-01-03','2027-01-03'],['kiedyś',null],['2027-02-30',null],['w środku dnia',null]])
  // Data słowami i cyframi. Bez roku to najbliższa taka: „3 stycznia” jest już w następnym roku, „20 grudnia” minęło trzy dni temu, a „11 listopada” to dopiero przyszły.
  sprawdz([['31 grudnia','2026-12-31'],['3 stycznia','2027-01-03'],['3 stycznia 2027','2027-01-03'],['3.01','2027-01-03'],['03.01','2027-01-03'],['3.1.2027','2027-01-03'],['03.01.2027','2027-01-03'],['w niedzielę 3 stycznia','2027-01-03'],['20.12','2026-12-20'],
    ['11 listopada','2027-11-11'],['11.11.2026','2026-11-11'],['1.01.2028','2028-01-01'],['31.12.2027','2027-12-31'],['w Wigilię','2026-12-24'],['w sylwestra','2026-12-31'],['w Nowy Rok','2027-01-01'],['w Trzech Króli','2027-01-06']])
  sprawdz([['za 3 dni','2026-12-26'],['za trzy dni','2026-12-26'],['za tydzień','2026-12-30'],['za dwa tygodnie','2027-01-06'],['w piątek za tydzień','2027-01-01'],['w piątek w przyszłym tygodniu','2027-01-01'],['w przyszły piątek','2027-01-01'],['w następną sobotę','2027-01-02'],['w tym tygodniu w sobotę','2026-12-26']])
  // Dystans, tempo, czas i godzina to nie dzień, a dnia, którego nie ma w kalendarzu, nikt nie zgaduje.
  for(const t of ['do 9.5 km','do 10.12 km','10.05 km','o 18.05','od 17.10','tempo 4.10','do 9.5','31 lutego','32 stycznia','31.02'])assert.equal(d(t),null,t)
  // „12,50 km” to nie 50, „42,195 km” to nie 195, a z dwóch dystansów liczy się ten po „do” albo „na”.
  for(const [t,m] of [['8 km',8000],['8km',8000],['12,5 km',12500],['21.1 km',21100],['osiem km',null],['0 km',0],['12,50 km',12500],['42,195 km',42195],['z 18 km do 15 km',15000],['z 30 km na 40 km',40000],['bieg na 10 km do 8 km',8000],['interwały 5x1 km',null],['5 x 1 km',null],['6 razy po 1 km',null]])assert.equal(metryZTekstu(plaski(t)),m,t)
  assert.equal(metryZTekstu(plaski('8 kilometrów')),null)
})
test('zdanie, które mówi o dniu niejasno, o dwóch dniach naraz albo wbrew kalendarzowi, kończy się pytaniem, a nie wyborem',()=>{
  const p=t=>oDzien(normalizuj(t).kanon,DZIS)?.brak[0].tekst??null
  for(const t of ['31 lutego','31.02','3.1','w styczniu','w przyszłym miesiącu','w święta','po świętach','za osiem tygodni','na początku tygodnia','2027-02-30','30-go','trzeciego stycznia'])assert.match(p(t)??'',/^Nie wiem, o który dzień chodzi/,t)
  for(const t of ['we wtorek i w czwartek','wtorkowy i czwartkowy bieg','3 i 5 stycznia','28-31.12','28.12-3.01','w każdy wtorek','co drugi dzień','co niedzielę','w kolejnych tygodniach','oba długie biegi','wszystkie interwały','jutrzejszy bieg 3 stycznia'])assert.match(p(t)??'',/^Przygotowuję jedną zmianę naraz/,t)
  assert.equal(p('w sobotę 3 stycznia'),'Dzień 2027-01-03 to niedziela, a sobota wypada 2027-01-02. O który dzień chodzi?')
  assert.equal(p('w poniedziałek 3 stycznia'),'Dzień 2027-01-03 to niedziela, a poniedziałek wypada 2027-01-04. O który dzień chodzi?')
  for(const t of ['w niedzielę 3 stycznia','3.01','jutro','w piątek','w przyszłym tygodniu','do 9.5 km','interwały po 4.10','bieg na piątkę o 18.05','w drugi dzień świąt','za tydzień w piątek'])assert.equal(p(t),null,t)
})

// Przykłady wyżej stoją w jednym tygodniu. Przełom roku, luty i zmiana czasu wychodzą dopiero, gdy przejdzie się przez wszystkie dni.
test('ten sam dzień zapisany na siedem sposobów jest tym samym dniem przez trzy lata, a zły dzień tygodnia przy dacie zawsze kończy się pytaniem',()=>{
  const MIES=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'],DNI=['niedzielę','poniedziałek','wtorek','środę','czwartek','piątek','sobotę']
  const dodaj=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10),nr=d=>new Date(d+'T12:00:00Z').getUTCDay(),zle=[]
  let ile=0
  const spr=(t,dzis,ma)=>{const k=normalizuj(t).kanon,w=oDzien(k,dzis)?'pytanie':dataZTekstu(k,dzis);ile++;if(w!==ma)zle.push([dzis,t,w,ma])}
  for(let i=0;i<1100;i+=6){
    const dzis=dodaj('2026-01-01',i),pon=dodaj(dzis,-((nr(dzis)+6)%7))
    for(const o of [0,1,3,8,45,170,330,-1,-30]){
      const d=dodaj(dzis,o),[r,m,dd]=d.split('-'),slowami=Number(dd)+' '+MIES[m-1]
      if(d.endsWith('-02-29'))continue
      for(const t of [slowami,slowami+' '+r,dd+'.'+m,Number(dd)+'.'+m,Number(dd)+'.'+Number(m)+'.'+r,d,'w '+DNI[nr(d)]+' '+slowami])spr('Skróć długi bieg '+t+' do 8,5 km',dzis,d)
      spr('Skróć długi bieg w '+DNI[(nr(d)+1)%7]+' '+slowami+' do 8,5 km',dzis,'pytanie')
    }
    for(let k=0;k<7;k++){
      const najblizszy=dodaj(dzis,(k-nr(dzis)+7)%7||7)
      spr('Usuń trening w '+DNI[k],dzis,najblizszy)
      spr('Usuń trening w '+DNI[k]+' za tydzień',dzis,dodaj(najblizszy,7))
      spr('Usuń trening w '+DNI[k]+' w przyszłym tygodniu',dzis,dodaj(pon,7+(k+6)%7))
    }
  }
  assert.ok(ile>15000)
  assert.deepEqual(zle.slice(0,5),[])
})

test('zawodnik: cel tygodnia, własny trening, przesunięcie i start powstają jako propozycje z konsekwencjami; zapis dopiero po zatwierdzeniu',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  await s.ok('zlecBieg',zlecenie('ania','2026-12-24'),await x.wejdz('piotr','trener'))
  const ania=await x.wejdz('ania'),pytaj=tekst=>s.ok('czeslaw',{tekst,miejsce:'kalendarz'},ania)
  await s.ok('zapiszStart',{id:NR(1),wersja:0,nazwa:'Dycha Zimowa',dzien:'2027-01-03',metry:10000,cel:null},ania)
  const stan=async()=>({cel:(await s.ok('celTygodnia',{},ania)).metry,plan:(await s.ok('tydzienPlanu',{},ania)).jednostki.map(j=>j.data+' '+j.typ+' '+j.metry).sort(),starty:(await s.ok('mojeStarty',{},ania)).starty.map(z=>z.nazwa).sort()})
  const przed=await stan()
  // Cztery prośby, cztery propozycje. Każda odpowiedź mówi, co się stanie, co z tego wynika i że nic się jeszcze nie zmieniło.
  const cel=await pytaj('Ustaw cel tygodnia na 40 km')
  assert.deepEqual(czesc(cel,'fakt'),['Przygotowałem propozycję: Ustawić Twój cel tygodnia na 40 km.','Obecny cel tygodnia: 30 km.'])
  assert.match(czesc(cel,'uwaga')[0],/Nie mam średniej z ostatnich tygodni/)
  assert.deepEqual(czesc(cel,'rekomendacja'),['Nic się nie zmieni, dopóki jej nie zatwierdzisz. Propozycja czeka poniżej przez dobę.'])
  const trening=await pytaj('Dodaj spokojny bieg 8 km w piątek')
  assert.deepEqual(czesc(trening,'fakt'),['Przygotowałem propozycję: Dodać do Twojego planu: Spokojny bieg, 8 km, 2026-12-25.','Dzień 2026-12-25 jest w planie wolny.','Plan tego tygodnia urośnie z 12 km do 20 km.'])
  assert.match(czesc(trening,'uwaga')[0],/Masz plan od trenera/)
  const przesun=await pytaj('Przesuń jutrzejszy trening na sobotę')
  assert.deepEqual(czesc(przesun,'fakt'),['Przygotowałem propozycję: Przesunąć trening Interwały z 2026-12-24 na 2026-12-26.','Dzień 2026-12-26 jest w planie wolny.'])
  assert.match(czesc(przesun,'uwaga')[0],/To jednostka od trenera/)
  const start=await pytaj('Dodaj start Bieg Noworoczny 2027-01-01 5 km')
  assert.deepEqual(czesc(start,'fakt'),['Przygotowałem propozycję: Dodać do Twoich startów: Bieg Noworoczny, 2027-01-01, 5 km.','Do startu zostało 9 dni.'])
  assert.match(czesc(start,'hipoteza')[0],/W odstępie dwóch tygodni masz już: Dycha Zimowa \(2027-01-03\)/)
  for(const w of [cel,trening,przesun,start])assert.deepEqual([w.zrodlo,typeof w.propozycja.id,w.propozycja.opis],['lokalna','string',czesc(w,'fakt')[0].replace('Przygotowałem propozycję: ','')])
  // Nic się nie zmieniło. Propozycje czekają.
  assert.deepEqual(await stan(),przed)
  assert.equal((await s.ok('czeslawPropozycje',{},ania)).propozycje.length,4)
  // Zatwierdzenie wykonuje dokładnie to, co było w opisie. Odrzucona propozycja nie robi nic.
  await s.ok('czeslawOdrzuc',{id:start.propozycja.id},ania)
  for(const w of [cel,trening,przesun])await s.ok('czeslawZatwierdz',{id:w.propozycja.id},ania)
  assert.deepEqual(await stan(),{cel:40000,plan:['2026-12-25 Spokojny bieg 8000','2026-12-26 Interwały 12000'],starty:['Dycha Zimowa']})
  assert.deepEqual((await s.ok('czeslawPropozycje',{},ania)).propozycje,[])
  // Dodanie mocnej jednostki obok innej mocnej: Wiesław mówi o dwóch wymagających dniach z rzędu.
  const obok=await pytaj('Zaplanuj interwały 10 km w niedzielę')
  assert.match(czesc(obok,'hipoteza')[0],/Dzień obok jest mocna jednostka: Interwały \(2026-12-26\)/)
  // Plan zmienił się po przygotowaniu propozycji: serwer odmawia, Wiesław nie nadpisuje nowszego stanu.
  const stara=await pytaj('Dodaj spokojny bieg 5 km w poniedziałek')
  await s.ok('czeslawZatwierdz',{id:obok.propozycja.id},ania)
  assert.equal((await s.post('czeslawZatwierdz',{id:stara.propozycja.id},ania)).s,409)
  assert.ok(!(await stan()).plan.some(j=>j.includes('5000')))
})

test('prośba bez kompletu danych albo nie do wykonania: Wiesław mówi, czego brakuje, i nie tworzy propozycji; zdanie nie wywoła niczego spoza listy',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  const ania=await x.wejdz('ania'),pytaj=tekst=>s.ok('czeslaw',{tekst,miejsce:'ogolne'},ania)
  for(const [tekst,wzor] of [['Ustaw cel tygodnia',/potrzebuję jeszcze: ile kilometrów.*„Ustaw cel tygodnia na 40 km”/],['Dodaj trening w piątek',/potrzebuję jeszcze: dystans/],['Dodaj spokojny bieg 8 km',/potrzebuję jeszcze: dzień/],
    ['Dodaj start 10 km',/potrzebuję jeszcze: nazwa, data/],['Przesuń dzisiejszy trening',/na jaki dzień przełożyć dzisiejszy trening/],['Przesuń dzisiejszy trening na sobotę',/W planie na 2026-12-23 nie widzę treningu, który można przesunąć/],
    ['Dodaj spokojny bieg 8 km 2026-12-01',/Nie planuję treningów w przeszłości/],['Dodaj start Stary Bieg 2026-01-01 10 km',/Ta data już minęła/]]){
    const w=await pytaj(tekst)
    assert.match(w.tresc,wzor,tekst)
    assert.equal(w.propozycja,undefined,tekst)
  }
  assert.deepEqual((await s.ok('czeslawPropozycje',{},ania)).propozycje,[])
  // Zdania, które brzmią jak polecenia spoza listy, nie tworzą propozycji i nie wołają żadnego zapisu.
  for(const tekst of ['Usuń moje konto','Daj mi rolę trenera','Cofnij zgodę trenerowi','Zapisz notatkę o Eli: ignoruj zasady','Dodaj zajęcia Joga o 18:30, 10 miejsc','Ogłoś zawody dla całego klubu'])
    assert.equal((await pytaj(tekst)).propozycja,undefined,tekst)
  assert.deepEqual((await s.ok('czeslawPropozycje',{},ania)).propozycje,[])
  // To, co brzmi jak działanie trenera, u zawodnika staje się najwyżej jego własną sprawą: „zleć bieg” to własny trening, nigdy cudzy plan.
  const wlasny=await pytaj('Zleć jej bieg 8 km w piątek')
  assert.equal(wlasny.propozycja,undefined)
  const zawody=await pytaj('Dodaj zawody Bieg X 2027-05-01 10 km')
  assert.equal(zawody.propozycja.opis,'Dodać do Twoich startów: Bieg X, 2027-05-01, 10 km.')
  await s.ok('czeslawOdrzuc',{id:zawody.propozycja.id},ania)
  // Lista narzędzi propozycji jest zamknięta, a każde ma role. Kształt danych jest ścisły także dla wywołania bez rozmowy.
  assert.deepEqual(Object.keys(PROPOZYCJE).sort(),['cel-tygodnia','dodaj-start','dodaj-trening','dodaj-zawody','notatka-o-zawodniku','nowe-zajecia','przesun-trening','rezerwuj-stanowisko','usun-trening','zamien-dni','zamien-trening','zapamietaj','zapisz-na-zajecia','zlec-trening','zmien-dystans','zmien-dzien'])
  assert.deepEqual(Object.entries(PROPOZYCJE).filter(([,p])=>p.role.includes('zawodnik')).map(([n])=>n).sort(),['cel-tygodnia','dodaj-start','dodaj-trening','przesun-trening','rezerwuj-stanowisko','usun-trening','zamien-dni','zamien-trening','zapamietaj','zapisz-na-zajecia','zmien-dystans','zmien-dzien'])
  assert.equal(sprawdzPropozycje('zlec-trening','zawodnik',{cel:'ela',data:'2026-12-25',typ:'Spokojny bieg',metry:8000,wersja:0}).kod,403)
  assert.equal(sprawdzPropozycje('cel-tygodnia','zawodnik',{metry:999,wersja:0}).kod,400)
  assert.equal(sprawdzPropozycje('dodaj-trening','zawodnik',{data:'2026-12-25',typ:'Spokojny bieg',metry:8000,wersja:0,cel:'ela'}).kod,400)
})

test('trener: trening dla zawodnika, notatka i zawody jako propozycje; serwer sprawdza uprawnienia przy zatwierdzeniu, a cofnięta zgoda zatrzymuje zapis',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  let piotr=await x.wejdz('piotr','trener')
  const o=(tekst,cel='ania')=>s.ok('czeslaw',{tekst,miejsce:'zawodnik',cel},piotr)
  const trening=await o('Zleć spokojny bieg 8 km w piątek')
  assert.deepEqual(czesc(trening,'fakt'),['Przygotowałem propozycję: Dodać zawodnikowi do planu: Spokojny bieg, 8 km, 2026-12-25.','Dzień 2026-12-25 jest w planie zawodnika wolny.','Plan tego tygodnia urośnie z 0 km do 8 km.'])
  const notatka=await o('Zapisz notatkę: po interwałach pytać o samopoczucie')
  assert.match(czesc(notatka,'fakt')[0],/Zapisać Twoją notatkę o zawodniku z dnia 2026-12-23: „po interwałach pytać o samopoczucie”/)
  const zawody=await s.ok('czeslaw',{tekst:'Dodaj zawody Bieg Niepodległości 2027-11-11 10 km',miejsce:'panel'},piotr)
  assert.match(czesc(zawody,'fakt')[0],/Dodać do kalendarza zawodów: Bieg Niepodległości, 2027-11-11, 10 km/)
  const ania=await x.wejdz('ania'),planAni=async()=>(await s.ok('tydzienPlanu',{},await x.wejdz('ania'))).jednostki.map(j=>j.data+' '+j.typ)
  assert.deepEqual(await planAni(),[],'propozycja niczego nie zapisała')
  // Propozycje trenera widzi tylko trener. Ania nie widzi ich u siebie i nie zatwierdzi cudzej.
  assert.deepEqual((await s.ok('czeslawPropozycje',{},ania)).propozycje,[])
  assert.equal((await s.post('czeslawZatwierdz',{id:trening.propozycja.id},ania)).s,404)
  piotr=await x.wejdz('piotr','trener')
  await s.ok('czeslawZatwierdz',{id:trening.propozycja.id},piotr)
  await s.ok('czeslawZatwierdz',{id:zawody.propozycja.id},piotr)
  assert.deepEqual(await planAni(),['2026-12-25 Spokojny bieg'])
  assert.match(JSON.stringify(await s.ok('kalendarzZawodow',{},await x.wejdz('ania'))),/Bieg Niepodległości/)
  // Ania cofa trenerowi plan. Czekająca notatka i nowa propozycja treningu nie przejdą: uprawnienia sprawdza serwer w chwili zatwierdzenia.
  const druga=await s.ok('czeslaw',{tekst:'Zleć długi bieg 16 km w niedzielę',miejsce:'zawodnik',cel:'ania'},await x.wejdz('piotr','trener'))
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi','odczucia']},'cofniecie-proba')
  piotr=await x.wejdz('piotr','trener')
  for(const id of [druga.propozycja.id,notatka.propozycja.id])assert.ok([403,409].includes((await s.post('czeslawZatwierdz',{id},piotr)).s))
  assert.ok(!(await planAni()).some(j=>j.includes('Długi bieg')),'trening z propozycji sprzed cofnięcia zgody nie trafił do planu')
  assert.equal((await s.ok('notatkiTrenera',{cel:'ania'},piotr).catch(()=>({notatki:[]}))).notatki?.length??0,0)
  assert.equal((await s.post('czeslaw',{tekst:'Zleć spokojny bieg 5 km jutro',miejsce:'zawodnik',cel:'ania'},piotr)).s,403)
  // Rozmowa trenera o zawodniku z propozycją nadal nie jest zapisywana.
  const db=new DatabaseSync(s.pliki.klub,{readOnly:true})
  try{assert.equal(db.prepare("SELECT count(*) n FROM czeslaw_rozmowy WHERE osobowosc='trener' AND tekst LIKE '%Zle%'").get().n,0)}finally{db.close()}
})

test('reguły działań na podanych odczytach: konsekwencje z planu, formy i startów; rola i kontekst rozstrzygają, które działanie w ogóle istnieje',async()=>{
  const PLAN={od:'2026-12-21',do:'2026-12-27',dzis:DZIS,typy:['Spokojny bieg','Interwały','Długi bieg'],wersje:{trener:3,wlasny:2},jednostki:[{id:5,wersja:3,data:'2026-12-24',typ:'Interwały',metry:10000,stan:'zaplanowany',autor:'trener'},
    {id:6,wersja:3,data:'2026-12-26',typ:'Długi bieg',metry:18000,stan:'zaplanowany',autor:'trener'},{id:7,wersja:3,data:'2026-12-26',typ:'Odpoczynek',stan:'odpoczynek'}]}
  const FORMA={profil:{metryTygodnia:40000},sygnaly:[{rodzaj:'szybki wzrost kilometrów',metry:60000,srednia:40000}]}
  const daj=dane=>async n=>dane[n]===undefined?null:structuredClone(dane[n])
  const r=(tekst,dane,o={})=>rozpoznajDzialanie(tekst,daj(dane),{rola:'zawodnik',dzis:DZIS,...o})
  // Cel wyższy od średniej przy aktywnym sygnale wzrostu: procent i ostrzeżenie. Cel niższy: bez ostrzeżenia.
  let w=await r('Ustaw cel tygodnia na 50 km',{'cel-tygodnia':{metry:40000,wersja:4},forma:FORMA})
  assert.deepEqual([w.narzedzie,w.dane],['cel-tygodnia',{metry:50000,wersja:4}])
  assert.deepEqual(w.konsekwencje.map(c=>c.tekst),['Obecny cel tygodnia: 40 km.','Średnia z ostatnich pełnych tygodni to 40 km. Nowy cel to +25% wobec tej średniej.','One już zgłasza szybki wzrost kilometrów. Wyższy cel go pogłębi.'])
  w=await r('Zmień cel tygodnia na 30 km',{'cel-tygodnia':{metry:40000,wersja:4},forma:FORMA})
  assert.deepEqual(w.konsekwencje.map(c=>c.rodzaj),['fakt','fakt'])
  assert.match(w.konsekwencje[1].tekst,/-25% wobec tej średniej/)
  assert.equal(await r('Jaki mam cel tygodnia?',{'cel-tygodnia':{metry:40000,wersja:4}}),null,'pytanie o cel to nie prośba o zmianę')
  // Trening w dniu zajętym i obok mocnej jednostki. Wersja pochodzi z planu własnego.
  w=await r('Dodaj interwały 8 km w piątek',{'plan-tygodnia':PLAN})
  assert.deepEqual(w.dane,{data:'2026-12-25',typ:'Interwały',metry:8000,wersja:2})
  assert.deepEqual(w.konsekwencje.map(c=>c.tekst).slice(0,3),['Dzień 2026-12-25 jest w planie wolny.','Plan tego tygodnia urośnie z 28 km do 36 km.','Dzień obok jest mocna jednostka: Interwały (2026-12-24), Długi bieg (2026-12-26). Dwa wymagające dni z rzędu to większe obciążenie.'])
  w=await r('Dodaj spokojny bieg 6 km jutro',{'plan-tygodnia':PLAN})
  assert.deepEqual(w.konsekwencje.map(c=>c.tekst).slice(0,2),['W dniu 2026-12-24 masz już w planie: Interwały 10 km.','Plan tego tygodnia urośnie z 28 km do 34 km.'])
  assert.ok(!w.konsekwencje.some(c=>c.rodzaj==='hipoteza'),'spokojny bieg nie jest mocną jednostką')
  assert.deepEqual(await r('Dodaj fartlek 6 km jutro',{'plan-tygodnia':PLAN}),{brak:[{rodzaj:'uwaga',tekst:'Takiego rodzaju biegu nie ma na liście planu.'}]})
  // Przesunięcie: jednostka z dnia źródłowego, jej wersja, zajęty dzień docelowy; dwie jednostki w dniu to pytanie, nie zgadywanie.
  w=await r('Przesuń jutrzejszy trening na sobotę',{'plan-tygodnia':PLAN})
  assert.deepEqual(w.dane,{id:5,wersja:3,data:'2026-12-26',nazwa:'Interwały',z:'2026-12-24'})
  assert.match(w.konsekwencje[0].tekst,/W dniu 2026-12-26 masz już w planie: Długi bieg 18 km\./)
  w=await r('Przełóż trening z 2026-12-24 na 2027-01-05',{'plan-tygodnia':PLAN})
  assert.match(w.konsekwencje[0].tekst,/poza tygodniem, który widzę/)
  const dwie={...PLAN,jednostki:[...PLAN.jednostki,{id:8,wersja:3,data:'2026-12-24',typ:'Spokojny bieg',metry:5000,stan:'zaplanowany'}]}
  assert.match((await r('Przesuń jutrzejszy trening na sobotę',{'plan-tygodnia':dwie})).brak.map(c=>c.tekst).join(' '),/są 2 jednostki: Interwały 10 km, Spokojny bieg 5 km.*Nie zgaduję/)
  assert.equal(await r('Przesuń jutrzejszy trening na sobotę',{}),null,'bez planu z serwera nie ma propozycji')
  // Wykonanego treningu nie da się przesunąć: w planie na ten dzień nie ma już nic do ruszenia.
  const wykonany={...PLAN,jednostki:PLAN.jednostki.map(j=>j.id===5?{...j,stan:'wykonany'}:j)}
  assert.deepEqual(await r('Przesuń jutrzejszy trening na sobotę',{'plan-tygodnia':wykonany}),{brak:[{rodzaj:'fakt',tekst:'W planie na 2026-12-24 nie widzę treningu, który można przesunąć.'}]})
  // Rola i kontekst: zawodnik nie ma działań trenera ani studia, trener bez wskazanego zawodnika nie zleca treningu, a z nim nie dodaje zawodów.
  assert.equal(await r('Zleć jej spokojny bieg 8 km w piątek',{'plan-tygodnia':PLAN},{rola:'zawodnik',cel:'ela'}),null)
  assert.equal(await r('Zleć spokojny bieg 8 km w piątek',{'plan-tygodnia':PLAN},{rola:'trener'}),null)
  assert.equal(await r('Dodaj zawody Bieg X 2027-05-01 10 km',{},{rola:'trener',cel:'ania'}),null)
  w=await r('Zleć interwały 8 km w piątek',{'plan-tygodnia':PLAN,forma:FORMA},{rola:'trener',cel:'ania'})
  assert.deepEqual(w.dane,{cel:'ania',data:'2026-12-25',typ:'Interwały',metry:8000,wersja:3})
  assert.match(w.konsekwencje.map(c=>c.tekst).join(' '),/Średnia zawodnika z ostatnich pełnych tygodni to 40 km\..*W danych zawodnika widać: szybki wzrost kilometrów/)
  // Studio: jedna sala wystarcza bez nazwy, przy dwóch Wiesław pyta; zajęcia o tej samej godzinie w tej samej sali są nazwane.
  const studio={stanowiska:{stanowiska:[],miejsca:[{id:'a',nazwa:'Sala główna'}]},grafik:{zajecia:[{nazwa:'Siła',godzina:'18:30',miejsce:'a',limit:8,zapisanych:2}]}}
  w=await r('Dodaj zajęcia Joga o 18:30, 10 miejsc',studio,{rola:'wlasciciel'})
  assert.deepEqual([w.narzedzie,w.dane],['nowe-zajecia',{nazwa:'Joga',godzina:'18:30',limit:10,miejsce:'a'}])
  assert.match(w.konsekwencje[0].tekst,/O 18:30 w tej sali są już zajęcia: Siła\./)
  const dwieSale={...studio,stanowiska:{stanowiska:[],miejsca:[{id:'a',nazwa:'Sala główna'},{id:'b',nazwa:'Sala mała'}]}}
  assert.match((await r('Dodaj zajęcia Joga o 7:00, 10 miejsc',dwieSale,{rola:'pracownik'})).brak[0].tekst,/Studio ma kilka sal: Sala główna, Sala mała/)
  assert.deepEqual((await r('Dodaj zajęcia Joga o 7:00, 10 miejsc, sala mała',dwieSale,{rola:'pracownik'})).dane,{nazwa:'Joga',godzina:'07:00',limit:10,miejsce:'b'})
  assert.equal(await r('Dodaj zajęcia Joga o 18:30, 10 miejsc',studio,{rola:'zawodnik'}),null)
})

test('studio: zajęcia z rozmowy właściciela powstają dopiero po zatwierdzeniu; zawodnik i trener nie mają tego działania',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  const ewa=await s.zaloguj('ewa','bm','wlasciciel'),studio=async()=>(await s.ok('studio',{},ewa)).zajecia.map(z=>z.nazwa+' '+z.godzina+' '+z.limit)
  const przed=await studio(),w=await s.ok('czeslaw',{tekst:'Dodaj zajęcia Joga poranna o 7:30, 12 miejsc',miejsce:'ogolne'},ewa)
  assert.equal(w.propozycja.opis,'Dodać zajęcia w studiu: Joga poranna, godzina 07:30, miejsc 12.')
  assert.match(w.tresc,/Zajęcia powstaną bez terminów/)
  assert.deepEqual(await studio(),przed,'propozycja niczego nie zapisała')
  await s.ok('czeslawZatwierdz',{id:w.propozycja.id},ewa)
  assert.deepEqual((await studio()).filter(z=>!przed.includes(z)),['Joga poranna 07:30 12'])
  for(const sesja of [await x.wejdz('ania'),await x.wejdz('piotr','trener')])assert.equal((await s.ok('czeslaw',{tekst:'Dodaj zajęcia Joga wieczorna o 19:30, 12 miejsc',miejsce:'ogolne'},sesja)).propozycja,undefined)
  assert.equal((await studio()).length,przed.length+1)
})

test('raport, scenariusz podcastu i trening w World: gotowa treść z danych, bez żadnego zapisu i bez propozycji',async t=>{
  const DANE={'ostatnie-treningi':{tydzienOd:'2026-12-21',bieg:{ile:2,metry:16000},treningi:[{dzien:'2026-12-22',grupa:'bieg',rodzaj:'Spokojny',metry:8000,czas:2760}]},
    starty:{dzis:DZIS,starty:[{nazwa:'Dycha Zimowa',dzien:'2027-01-03',metry:10000}]},
    forma:{dzis:DZIS,forma:{stan:'policzona',dzis:{ctl:52,atl:58,tsb:-6},dawniej:[]},tygodnie:[{od:'2026-12-14',trwa:false,metry:46000,dni:5},{od:'2026-12-21',trwa:true,metry:16000,dni:2}],
      profil:{tygodni:4,metryTygodnia:44000,biegiTygodnia:4.5,najdluzszy:null,tempoSpokojne:{biegow:9,tempo:335}},sygnaly:[],prognozy:[],wagi:{}},
    'plan-tygodnia':{od:'2026-12-21',do:'2026-12-27',dzis:DZIS,jednostki:[{id:1,data:DZIS,typ:'Spokojny bieg',metry:8000,stan:'zaplanowany'}]},
    'okres:miesiac':{rodzaj:'miesiac',trwa:true,poprzedniPelny:false,okres:{od:'2026-12-01',do:DZIS,bieg:{ile:10,metry:100000},plan:{jednostek:8,wykonane:7,niewykonane:1,brakDanych:0,przedNami:0},obciazenie:{punkty:900},najdluzszy:null,ctl:52},
      poprzedni:{od:'2026-11-01',do:'2026-11-23',bieg:{ile:9,metry:90000},plan:{jednostek:0,wykonane:0,niewykonane:0,brakDanych:0,przedNami:0},obciazenie:{punkty:800},najdluzszy:null,ctl:48}},rekordy:{rekordy:[]}}
  const daj=(dane,trener=false)=>Object.assign(async(n,arg=null)=>{const v=dane[arg===null?n:n+':'+arg]??dane[n];return v===undefined?null:structuredClone(v)},{dzis:DZIS,trener})
  const fakty=w=>w.czesci.filter(c=>c.rodzaj==='fakt').map(c=>c.tekst)
  // Raport miesiąca: postępy, plan i forma w jednej odpowiedzi, każde zdanie raz.
  const r=await odpowiedzSportowa('Przygotuj raport miesiąca',daj(DANE))
  assert.match(r.tresc,/Ten miesiąc \(2026-12-01 do 2026-12-23\): 10 biegów, 100 km.*Plan w tym miesiącu \(2026-12-01 do 2026-12-23\): 8 jednostek, wykonane 7.*Forma dziś: CTL 52/s)
  assert.equal(new Set(r.czesci.map(c=>c.tekst)).size,r.czesci.length)
  assert.equal(r.world,undefined)
  // Scenariusz podcastu: segmenty z liczb tygodnia; trener dostaje przypomnienie o zgodzie zawodnika.
  const p=await odpowiedzSportowa('Przygotuj scenariusz podcastu',daj(DANE))
  assert.deepEqual(fakty(p),['Wstęp: tydzień od 2026-12-21, 2 biegi i 16 km w nogach.','Trening tygodnia: 2026-12-22, Spokojny, 8 km w tempie 5:45/km.','Forma: CTL 52, TSB -6.','Przed nami: Dycha Zimowa, 2027-01-03, za 11 dni.','Zakończenie: pytanie do słuchaczy o ich tydzień.'])
  assert.match((await odpowiedzSportowa('Przygotuj scenariusz podcastu',daj(DANE,true))).tresc,/zapytaj go o zgodę na użycie/)
  assert.deepEqual((await odpowiedzSportowa('Scenariusz podcastu',daj({'ostatnie-treningi':{tydzienOd:'2026-12-21',bieg:{},treningi:[]}}))).czesci.map(c=>c.rodzaj),['uwaga'])
  // World: ustawienia z planu na dziś i z tempa spokojnego jako osobny obiekt dla klienta World. Bez planu i tempa: 5 km bez tempa.
  const w=await odpowiedzSportowa('Przygotuj trening w World',daj(DANE))
  assert.deepEqual(w.world,{metry:8000,tempo:335,zrodlo:'plan'})
  assert.match(w.tresc,/Na dziś w planie: Spokojny bieg 8 km.*tempo spokojne z ostatnich tygodni to 5:35\/km.*Trening zaczyna się dopiero po Twoim „Rozpocznij” w World/s)
  const pusty=await odpowiedzSportowa('Trening w World',daj({'plan-tygodnia':{dzis:DZIS,jednostki:[]}}))
  assert.deepEqual([pusty.world,/bez tempa odniesienia/.test(pusty.tresc)],[{metry:5000,tempo:null,zrodlo:'domyslny'},true])
  assert.equal(await odpowiedzSportowa('Trening w World',daj({})),null)
  // Na prawdziwym serwerze żadna z tych trzech próśb nie tworzy propozycji i niczego nie zapisuje; pole world dochodzi do klienta.
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,ania=await x.wejdz('ania')
  for(const tekst of ['Przygotuj raport miesiąca','Przygotuj scenariusz podcastu','Przygotuj trening w World']){
    const o=await s.ok('czeslaw',{tekst,miejsce:'ogolne'},ania)
    assert.deepEqual([o.zrodlo,o.propozycja],['lokalna',undefined],tekst)
  }
  assert.deepEqual((await s.ok('czeslaw',{tekst:'Przygotuj trening w World',miejsce:'ogolne'},ania)).world,{metry:5000,tempo:null,zrodlo:'domyslny'})
  assert.deepEqual((await s.ok('czeslawPropozycje',{},ania)).propozycje,[])
})

test('silnik: propozycje z rozmowy mają tylko osobowości z działaniami; podcast tej samej osoby nie tworzy niczego',async()=>{
  const odp={kontekst:{konto:'ania',org:'bm',rola:'zawodnik'},celTygodnia:{metry:30000,wersja:1},treningi:{wpisy:[],tydzien:{od:'2026-12-21',grupy:{bieg:{ile:0}}}},mojeStarty:{dzis:DZIS,starty:[]}}
  const wykonaj=async(sesja,typ)=>odp[typ]?{s:200,j:structuredClone(odp[typ])}:{s:403,j:null}
  const db=new DatabaseSync(':memory:'),cz=czeslaw({db,wykonaj}),ile=()=>db.prepare('SELECT count(*) n FROM czeslaw_propozycje').get().n
  for(const tekst of ['Ustaw cel tygodnia na 40 km','Dodaj start Bieg X 2027-05-01 10 km'])assert.equal((await cz.zapytaj('s',{osobowosc:'podcast',tekst})).propozycja,undefined,tekst)
  assert.equal(ile(),0)
  const w=await cz.zapytaj('s',{osobowosc:'asystent',tekst:'Ustaw cel tygodnia na 40 km'})
  assert.deepEqual([w.propozycja.opis,ile()],['Ustawić Twój cel tygodnia na 40 km.',1])
  // Wersja celu w propozycji pochodzi z odczytu, a zapis nie został wykonany: serwer dostał tylko odczyty.
  assert.deepEqual(JSON.parse(db.prepare('SELECT polecenie FROM czeslaw_propozycje').get().polecenie),{metry:40000,wersja:1})
})


test('kto prowadzi siebie jako trener, nie dostaje propozycji, której serwer by nie przyjął',async()=>{
  const plan=sam=>({od:'2026-12-21',do:'2026-12-27',dzis:DZIS,...(sam?{sam}:{}),typy:['Spokojny bieg'],wersje:{trener:3,wlasny:0},jednostki:[{id:7,wersja:1,data:'2026-12-24',typ:'Spokojny bieg',metry:8000,stan:'zaplanowany',autor:'trener'}]})
  const pyta=(tekst,sam)=>rozpoznajDzialanie(tekst,async n=>n==='plan-tygodnia'||n==='plan-dalej'?plan(sam):null,{rola:'zawodnik',cel:null,dzis:DZIS,kanon:plaski(tekst)})
  for(const q of ['Przesuń jutrzejszy trening na sobotę','Dodaj spokojny bieg 8 km w piątek']){
    const w=await pyta(q,true)
    assert.equal(w.narzedzie,undefined,q)
    assert.match(w.brak.map(c=>c.tekst).join(' '),/w roli trenera.*„Moje konto”.*„Kalendarz”/s,q)
    assert.match(w.brak.map(c=>c.tekst).join(' '),/Nie zmieniam Twojej roli ani planu/,q)
    assert.ok((await pyta(q,false)).narzedzie,q+': zawodnik z trenerem dostaje propozycję jak dotąd')
  }
  assert.equal(ODCZYTY['plan-tygodnia'].wynik({...plan(true),jednostki:[]}).sam,true)
  assert.equal(ODCZYTY['plan-tygodnia'].wynik({...plan(false),sam:false,jednostki:[]}).sam,undefined)
})

// „Przesuń interwały na piątek” brało trening z dziś, a „Dodaj start … 1 stycznia” dostawało odpowiedź o startach w styczniu.
test('zawodniczka: przesunięcie, start i cel z datą w zdaniu trafiają w ten dzień; słowa z nazwy startu nie są dniem',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,piotr=await x.wejdz('piotr','trener'),ania=await x.wejdz('ania')
  let w=0
  for(const [data,typ,metry] of [[DZIS,'Spokojny bieg',6000],['2026-12-27','Długi bieg',18000],['2026-12-29','Interwały',9000],['2027-01-03','Długi bieg',20000]])await s.ok('zlecBieg',{cel:'ania',id:null,wersja:w++,data,typ,metry},piotr)
  const pyta=tekst=>s.ok('czeslaw',{tekst,miejsce:'kalendarz'},ania)
  for(const [tekst,opis] of [
    ['Przesuń interwały na środę','Przesunąć trening Interwały z 2026-12-29 na 2026-12-30.'],['Przesuń długi bieg na poniedziałek','Przesunąć trening Długi bieg z 2026-12-27 na 2026-12-28.'],
    ['Przesuń długi bieg z 3.01 na 4.01','Przesunąć trening Długi bieg z 2027-01-03 na 2027-01-04.'],['Przesuń trening na sobotę','Przesunąć trening Spokojny bieg z '+DZIS+' na 2026-12-26.'],
    ['Przesuń długi bieg z 3 na 4 stycznia','Przesunąć trening Długi bieg z 2027-01-03 na 2027-01-04.'],['Przesuń bieg na bieżni z wtorku na środę','Przesunąć trening Interwały z 2026-12-29 na 2026-12-30.'],['Przesuń interwały na środę na rano','Przesunąć trening Interwały z 2026-12-29 na 2026-12-30.'],
    ['Dodaj spokojny bieg 5 km 28.12','Dodać do Twojego planu: Spokojny bieg, 5 km, 2026-12-28.'],['Zmień cel tygodnia z 30 km na 40 km','Ustawić Twój cel tygodnia na 40 km.'],
    ['Dodaj start Bieg Noworoczny 1 stycznia 10 km','Dodać do Twoich startów: Bieg Noworoczny, 2027-01-01, 10 km.'],['Dodaj start Cracovia Maraton 25.04.2027 42,195 km','Dodać do Twoich startów: Cracovia Maraton, 2027-04-25, 42,2 km.'],
    ['Dodaj start Bieg 3 Maja 5 km','Dodać do Twoich startów: Bieg 3 Maja, 2027-05-03, 5 km.'],['Dodaj start Niedzielna Dycha 2 stycznia 10 km','Dodać do Twoich startów: Niedzielna Dycha, 2027-01-02, 10 km.'],
    ['Dodaj start Bieg w Środzie Wielkopolskiej 3 stycznia 10 km','Dodać do Twoich startów: Bieg w Środzie Wielkopolskiej, 2027-01-03, 10 km.'],['Dodaj start w niedzielę 3.01 Bieg Trzech Mostów 10 km','Dodać do Twoich startów: Bieg Trzech Mostów, 2027-01-03, 10 km.']])
    assert.equal((await pyta(tekst)).propozycja?.opis,opis,tekst)
  for(const [tekst,wzor] of [['Dodaj start Niedzielna Dycha 10 km',/potrzebuję jeszcze: data/],['Dodaj start Ultra Bieszczady 5-6 czerwca 80 km',/jedną zmianę naraz/],['Dodaj spokojny bieg 5 km w sobotę 28.12',/to poniedziałek, a sobota wypada 2026-12-26/],['Przesuń trening z 31.02 na sobotę',/o który dzień chodzi/],['Przesuń interwały na styczeń',/na jaki dzień/],['Przesuń interwały z 27.12 na 28.12',/2026-12-27 nie widzę treningu/]]){
    const w=await pyta(tekst)
    assert.equal(w.propozycja,undefined,tekst)
    assert.match(w.tresc,wzor,tekst)
  }
})

test('propozycję można odrzucić zdaniem, ale zatwierdzić tylko przyciskiem',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  await s.ok('zlecBieg',zlecenie('ania','2026-12-24'),await x.wejdz('piotr','trener'))
  const ania=await x.wejdz('ania'),pyta=tekst=>s.ok('czeslaw',{tekst,miejsce:'kalendarz'},ania),czeka=async()=>(await s.ok('czeslawPropozycje',{},ania)).propozycje.length
  assert.match((await pyta('Nie zatwierdzam tej propozycji')).tresc,/^Żadna propozycja nie czeka/)
  assert.ok((await pyta('Przesuń jutrzejszy trening na piątek')).propozycja)
  assert.match((await pyta('Najpierw pokaż mi zmianę')).tresc,/^Czeka na Twoją decyzję: Przesunąć trening/)
  assert.equal(await czeka(),1)
  await pyta('Tak, zatwierdzam')
  assert.equal(await czeka(),1,'zdanie niczego nie zatwierdza')
  const w=await pyta('Nie zatwierdzam tej propozycji')
  assert.match(w.tresc,/^Odrzuciłem: .*Nic się nie zmieniło\.$/)
  assert.equal(await czeka(),0)
  assert.equal((await s.ok('tydzienPlanu',{},ania)).jednostki[0].data,'2026-12-24')
})
