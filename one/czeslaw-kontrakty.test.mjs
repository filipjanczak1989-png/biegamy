// Kontrakty ekosystemu Wiesława (Operation Wiesław Intelligence, etap 5): koperta odpowiedzi, powierzchnie, stan wizualny dla animacji
// i robota, komunikaty podczas treningu. Czyste funkcje; ostatnia próba sprawdza, że prawdziwe odpowiedzi serwera trzymają kopertę.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'
import {sprawdzOdpowiedz,dlaPowierzchni,prezentacja,komunikatTreningowy,POWIERZCHNIE,NASTROJE,GESTY,NA_SWOIM_EKRANIE,MIN_ODSTEP,MAX_ZNAKOW,WERSJA} from './czeslaw/kontrakty.mjs'
import {OSOBOWOSCI} from './czeslaw/osobowosci.mjs'

const F=tekst=>({rodzaj:'fakt',tekst}),H=tekst=>({rodzaj:'hipoteza',tekst}),R=tekst=>({rodzaj:'rekomendacja',tekst}),U=tekst=>({rodzaj:'uwaga',tekst})
const ANALIZA={tresc:'Fakty: Ostatni bieg 8 km.\nHipoteza: Kilometraż rośnie szybko.\nRekomendacja: Omów to z trenerem.',zrodlo:'lokalna',czesci:[F('Ostatni bieg 8 km.'),H('Kilometraż rośnie szybko.'),R('Omów to z trenerem.')]}
const ZDROWIE={tresc:'Fakty: Sen: średnio 6:40.',zrodlo:'lokalna',czesci:[F('Sen: średnio 6:40.')],zdrowie:true}
const LEKKA={tresc:'Dziś nie masz treningu w planie.',zrodlo:'lokalna',puenta:'Wolne. Regeneracja to też trening, tylko wygodniejszy.'}
const PROPOZYCJA={tresc:'Fakty: Przygotowałem propozycję: Ustawić cel.',zrodlo:'lokalna',czesci:[F('Przygotowałem propozycję: Ustawić cel.')],propozycja:{id:'a'.repeat(32),opis:'Ustawić cel.'}}
const MODEL={tresc:'Biegasz regularnie.',zrodlo:'model',ai:{oznaczenie:'wygenerowane'}},BRAK={tresc:'Tego nie wiem z danych, które mam.',zrodlo:'brak'}

test('koperta odpowiedzi: zamknięta lista pól, części w stałej kolejności, puenta bez liczb i nigdy przy zdrowiu ani modelu',()=>{
  for(const o of [ANALIZA,ZDROWIE,LEKKA,PROPOZYCJA,MODEL,BRAK,{...ANALIZA,world:{metry:5000,tempo:null,zrodlo:'domyslny'}}])assert.deepEqual(sprawdzOdpowiedz(o),[],o.tresc)
  const zle=[[{...ANALIZA,konto:'ania'},'nieznane pole albo zły kształt'],[{...ANALIZA,tresc:''},'tresc'],[{...ANALIZA,zrodlo:'chmura'},'zrodlo'],[{...ANALIZA,czesci:[H('x'.repeat(5)),F('y'.repeat(5))]},'czesci'],
    [{...ANALIZA,czesci:[{rodzaj:'diagnoza',tekst:'x'}]},'czesci'],[{...ANALIZA,czesci:[]},'czesci'],[{...LEKKA,puenta:'Masz 5 km.'},'puenta'],[{...ZDROWIE,puenta:'Żart.'},'puenta'],[{...MODEL,puenta:'Żart.'},'puenta'],
    [{...ANALIZA,zdrowie:false},'zdrowie'],[{...PROPOZYCJA,propozycja:{id:'x',opis:'y'}},'propozycja'],[{...PROPOZYCJA,propozycja:{...PROPOZYCJA.propozycja,typ:'usunKonto'}},'propozycja'],
    [{...ANALIZA,world:{metry:0,tempo:null,zrodlo:'plan'}},'world'],[{...ANALIZA,world:{metry:5000,tempo:300,zrodlo:'model'}},'world'],[{...ANALIZA,ai:{}},'ai']]
  for(const [o,blad] of zle)assert.ok(sprawdzOdpowiedz(o).includes(blad),blad+': '+JSON.stringify(o).slice(0,80))
  assert.deepEqual([null,'tekst',[ANALIZA]].map(o=>sprawdzOdpowiedz(o).length>0),[true,true,true])
})

test('powierzchnie: wspólne miejsca nie niosą zdrowia, tekstu modelu ani zatwierdzania; każda osobowość z rejestru istnieje',()=>{
  assert.deepEqual(Object.keys(POWIERZCHNIE),['one','next','world','studio-os','lustro','recepcja','robot'])
  for(const [id,p] of Object.entries(POWIERZCHNIE)){
    for(const o of p.osobowosci)assert.ok(Object.hasOwn(OSOBOWOSCI,o),id+': '+o)
    // Powierzchnia wspólna: bez zdrowia i bez propozycji do zatwierdzenia. Zdrowie tylko tam, gdzie ekran jest prywatny i ma własne logowanie.
    if(!p.prywatna)assert.deepEqual([p.zdrowie,p.propozycje],[false,false],id)
    assert.deepEqual(dlaPowierzchni(ZDROWIE,id),p.zdrowie?ZDROWIE:{tresc:NA_SWOIM_EKRANIE,zrodlo:'brak'},id)
    assert.equal(dlaPowierzchni(PROPOZYCJA,id).propozycja!==undefined,p.propozycje,id)
    assert.equal(dlaPowierzchni(LEKKA,id).puenta!==undefined,p.puenta,id)
    assert.deepEqual(dlaPowierzchni(MODEL,id),p.prywatna?MODEL:{tresc:NA_SWOIM_EKRANIE,zrodlo:'brak'},id)
    // Dopasowanie niczego nie dopisuje: wynik zawsze trzyma kopertę i nie ma pól, których nie było w odpowiedzi.
    for(const o of [ANALIZA,ZDROWIE,LEKKA,PROPOZYCJA,MODEL,BRAK]){
      const w=dlaPowierzchni(o,id)
      assert.deepEqual(sprawdzOdpowiedz(w),[],id)
      assert.ok(Object.keys(w).every(k=>k in o),id)
    }
  }
  assert.deepEqual(Object.keys(POWIERZCHNIE).filter(id=>POWIERZCHNIE[id].zdrowie),['one','next'])
  assert.equal(dlaPowierzchni(ANALIZA,'telewizor'),null,'nieznana powierzchnia')
  assert.equal(dlaPowierzchni({...ANALIZA,konto:'ania'},'one'),null,'odpowiedź spoza koperty nie wychodzi nigdzie')
})

test('kontrakt wizualny: nastrój i gest z zamkniętych list; na wspólnej powierzchni głos mówi fakty i rady, bez hipotez o człowieku',()=>{
  const p=(o,gdzie='one')=>prezentacja(o,gdzie)
  assert.deepEqual([LEKKA,ANALIZA,PROPOZYCJA,BRAK,ZDROWIE,{...ANALIZA,czesci:[...ANALIZA.czesci,U('To nie ocena zdrowia.')]}].map(o=>[p(o).nastroj,p(o).gest]),
    [['radosny','kciuk'],['neutralny','namysl'],['neutralny','wskazanie'],['zamyslony','rozlozone-rece'],['powazny','brak'],['powazny','namysl']])
  for(const gdzie of Object.keys(POWIERZCHNIE))for(const o of [LEKKA,ANALIZA,PROPOZYCJA,BRAK,ZDROWIE,MODEL]){
    const w=p(o,gdzie),pow=POWIERZCHNIE[gdzie]
    assert.deepEqual([w.wersja,NASTROJE.includes(w.nastroj),GESTY.includes(w.gest),w.powierzchnia],[WERSJA,true,true,gdzie])
    assert.equal(w.mowa!==null,pow.glos,gdzie+': głos')
    assert.equal(w.ekran!==null,pow.ekran,gdzie+': ekran')
    if(w.mowa)assert.ok(w.mowa.tekst.length<=400&&w.mowa.przerywalna===true)
    // Stan nie niesie niczego poza kopertą: żadnych identyfikatorów osoby, żadnych poleceń ruchu.
    assert.deepEqual(Object.keys(w).sort(),['akcent','ekran','etykiety','gest','mowa','nastroj','powierzchnia','wersja','zrodlo'])
  }
  assert.equal(p(ANALIZA,'next').mowa.tekst,'Ostatni bieg 8 km. Kilometraż rośnie szybko. Omów to z trenerem.')
  assert.equal(p(ANALIZA,'lustro').mowa.tekst,'Ostatni bieg 8 km. Omów to z trenerem.','hipoteza zostaje na ekranie, głos jej nie mówi przy ludziach')
  assert.equal(p(ZDROWIE,'robot').mowa.tekst,NA_SWOIM_EKRANIE)
  assert.equal(p(ZDROWIE,'lustro').nastroj,'zamyslony','lustro nie zdradza nawet tonem, że odpowiedź dotyczyła zdrowia')
  assert.equal(p(PROPOZYCJA,'lustro').gest,'brak')
  assert.equal(p(ANALIZA,'telewizor'),null)
})

test('komunikaty podczas treningu: krótko, najwyżej raz na minutę, tempo wobec planu człowieka, cisza przy złym zdarzeniu',()=>{
  const z=(o={})=>({zrodlo:'world',zdarzenie:'postep',metry:2000,sekundy:660,...o})
  assert.deepEqual([MIN_ODSTEP,MAX_ZNAKOW],[60,140],'liczby z kontraktu dla Astry Cloud I i III')
  let w=komunikatTreningowy(z({zdarzenie:'start',metry:0,sekundy:0}))
  assert.deepEqual([w.tekst,w.priorytet,w.przerywalny],['Ruszamy. Trasa czeka.','wysoki',false])
  // Postęp: pierwszy komunikat pada, kolejny przed upływem minuty nie, po minucie znowu tak.
  w=komunikatTreningowy(z(),w.stan)
  assert.match(w.tekst,/^Za Tobą 2 km, tempo 5:30/)
  assert.deepEqual([w.priorytet,w.przerywalny,w.stan],['niski',true,{ostatnio:660}])
  assert.deepEqual(komunikatTreningowy(z({metry:2150,sekundy:660+MIN_ODSTEP-1}),w.stan),{tekst:null,stan:{ostatnio:660}})
  assert.ok(komunikatTreningowy(z({metry:2200,sekundy:660+MIN_ODSTEP}),w.stan).tekst)
  // Tempo wobec planu: w granicach 3% równo, wolniej, szybciej. Wiesław nie każe przyspieszać ponad plan.
  const zCelem=(sekundy,cel={tempo:330})=>komunikatTreningowy(z({sekundy,cel})).tekst
  assert.deepEqual([zCelem(660),zCelem(700),zCelem(620)],['Tempo 5:30, plan 5:30. Równo. Tak trzymaj.','Tempo 5:50, plan 5:30. Jesteś wolniej od planu.','Tempo 5:10, plan 5:30. Jesteś szybciej od planu. Pilnuj, żeby starczyło na koniec.'])
  assert.equal(komunikatTreningowy(z({metry:4700,sekundy:1500,cel:{metry:5000,tempo:330}})).tekst,'Ostatnie 300 metrów.')
  assert.match(komunikatTreningowy(z({zdarzenie:'meta',metry:5000,sekundy:1500})).tekst,/^Meta! 5 km w 25:00/)
  // Każdy komunikat mieści się w limicie znaków i nie niesie niczego poza liczbami sesji.
  for(const zd of ['start','postep','meta','stop'])for(const zr of ['world','bieznia','sala']){
    const k=komunikatTreningowy(z({zrodlo:zr,zdarzenie:zd,cel:{metry:10000,tempo:300}}))
    assert.ok(k.tekst.length<=MAX_ZNAKOW&&!/zdrow|tętn|zmęcz|ból/i.test(k.tekst),zd+' '+zr)
  }
  // Złe zdarzenie, nieznane źródło, dodatkowe pole, zły cel: cisza, nie zgadywanie.
  for(const zly of [z({zrodlo:'lustro'}),z({zdarzenie:'upadek'}),z({metry:-1}),z({konto:'ania'}),z({cel:{tempo:-5}}),z({cel:{tempo:300,puls:150}}),null,'start'])assert.equal(komunikatTreningowy(zly),null,JSON.stringify(zly))
})

test('prawdziwy serwer: każda odpowiedź Wiesława trzyma kopertę, dla zawodnika, trenera, trenera o zawodniku i właściciela',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  const pytania=['Co mam dziś w planie?','Kiedy mam start?','Jakie mam rekordy?','Dlaczego dzisiejszy trening poszedł mi gorzej?','Czy robię postępy w porównaniu z poprzednim miesiącem?','Jak wygląda moja forma przed startem?',
    'Które interwały wykonałem najlepiej?','Czy zwiększam kilometraż zbyt szybko?','Co powinienem omówić z trenerem?','Jak spałem?','Co dziś jadłem?','Ustaw cel tygodnia na 40 km','Dodaj trening','Przygotuj raport miesiąca',
    'Przygotuj scenariusz podcastu','Przygotuj trening w World','Jaka będzie pogoda w 2031 roku?','Kto wymaga uwagi?','Kto dziś trenuje?','Ile jest wolnych miejsc?','Dodaj zajęcia Joga o 18:30, 10 miejsc']
  let ile=0
  for(const [sesja,q] of [[await x.wejdz('ania'),{miejsce:'ogolne'}],[await x.wejdz('piotr','trener'),{miejsce:'panel'}],[await x.wejdz('piotr','trener'),{miejsce:'zawodnik',cel:'ania'}],[await s.zaloguj('ewa','bm','wlasciciel'),{miejsce:'ogolne'}]])
    for(const tekst of pytania){
      const o=await s.ok('czeslaw',{tekst,...q},sesja)
      assert.deepEqual(sprawdzOdpowiedz(o),[],tekst+' '+JSON.stringify(q))
      for(const gdzie of Object.keys(POWIERZCHNIE))assert.ok(prezentacja(o,gdzie),tekst+' na '+gdzie)
      ile++
    }
  assert.equal(ile,84)
})

test('prawdziwy serwer: pole powierzchnia przycina odpowiedź po stronie serwera i dokłada stan wizualny; nieznana powierzchnia i cudza osobowość są odrzucane',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,ania=await x.wejdz('ania')
  const pytaj=(tekst,powierzchnia,sesja=ania)=>s.post('czeslaw',{tekst,miejsce:'ogolne',...(powierzchnia?{powierzchnia}:{})},sesja)
  // Bez pola: odpowiedź jak dotąd, bez stanu wizualnego.
  const zwykla=(await pytaj('Ustaw cel tygodnia na 40 km')).j
  assert.deepEqual([zwykla.prezentacja,typeof zwykla.propozycja.id],[undefined,'string'])
  // Lustro: propozycja powstała, ale numeru do zatwierdzenia na wspólnym ekranie nie ma; stan wizualny jest z zamkniętych list.
  const lustro=(await pytaj('Ustaw cel tygodnia na 45 km','lustro')).j
  assert.equal(lustro.propozycja,undefined)
  assert.deepEqual([lustro.prezentacja.powierzchnia,lustro.prezentacja.gest,lustro.prezentacja.mowa.przerywalna],['lustro','brak',true])
  assert.equal((await s.ok('czeslawPropozycje',{},ania)).propozycje.length,2,'propozycja czeka na prywatnym ekranie')
  const {prezentacja:p,...bez}=lustro
  assert.deepEqual(sprawdzOdpowiedz(bez),[])
  // Puenta: w One jest, w Studio OS nie.
  assert.equal(typeof (await pytaj('Co mam dziś w planie?','next')).j.puenta,'string')
  // Kształt i role: nieznana powierzchnia to 400, powierzchnia bez osobowości pytającego to 403 (zawodnik nie mówi z recepcji).
  assert.equal((await pytaj('Co mam dziś w planie?','telewizor')).s,400)
  assert.equal((await pytaj('Co mam dziś w planie?','recepcja')).s,403)
  assert.equal((await pytaj('Ile jest wolnych miejsc?','recepcja',await s.zaloguj('ewa','bm','wlasciciel'))).s,200)
  assert.equal((await pytaj('Kto wymaga uwagi?','lustro',await x.wejdz('piotr','trener'))).s,403,'trener nie omawia zespołu na lustrze')
})

test('RCII-02: tempo w komentarzu nigdy nie ma sześćdziesięciu sekund',()=>{
  for(const [sekundy,ma] of [[1497,'4:59'],[1498,'5:00'],[1499,'5:00'],[1500,'5:00']]){
    const w=komunikatTreningowy({zrodlo:'bieznia',zdarzenie:'postep',metry:5000,sekundy,cel:{tempo:300}})
    assert.match(w.tekst,new RegExp('Tempo '+ma+', plan 5:00'),sekundy+' s')
  }
})
