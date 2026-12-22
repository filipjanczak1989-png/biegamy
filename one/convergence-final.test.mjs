import test from 'node:test'
import assert from 'node:assert/strict'
import {SYSTEM} from './genesis/genesis.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'
import {okrazenia,zlecenie,plik,zatwierdzenie,DOPUSZCZENIE} from './convergence/fit-probny.mjs'

// Rozszerzony scenariusz końcowy w dowolnej nowej organizacji. Tryb docelowy: bez kodu operatora, wejście tylko
// przez dostawcę uwierzytelnienia. Jeden proces HTTP, rzeczywiste moduły Genesis, One i Heritage,
// dane syntetyczne, jeden restart na samym końcu. Każdy krok dostaje ocenę: zaliczony, częściowy
// albo niezaliczony. Asercja końcowa pilnuje dokładnej listy ocen, więc blokady nie da się ukryć.
test('scenariusz końcowy · 15 kroków, trzy oceny',async t=>{
  const s=srodowisko(t,{docelowy:true})
  const wyniki=[]
  async function krok(nr,nazwa,fn){
    try{
      const w=await fn()
      wyniki.push([nr,nazwa,w?.czesciowy?'częściowy':'zaliczony',w?.czesciowy??w??''])
    }catch(e){wyniki.push([nr,nazwa,'niezaliczony',String(e.message).replace(/\s+/g,' ').slice(0,300)])}
  }
  let g=await s.start()
  const z={},one={}
  const rejestruj=async(id,nazwa)=>{z[id]=await s.zarejestruj(id,nazwa)}
  const wejdz=async(id,org,rola)=>(one[id+'/'+rola]=(await s.toz(z[id],{typ:'wejdz',org,rola})).sesja)
  const st=async(typ,q,id)=>(await s.post(typ,q,id)).s
  const tomasz=q=>s.cmd(z.tomasz,'gorka','wlasciciel',q)
  const dolacz=async(org,zarzadca,konto,rola)=>{
    await s.cmd(z[zarzadca],org,'wlasciciel',{typ:'zapros',konto,rola,klucz:'zap-'+org+konto+rola})
    await s.toz(z[konto],{typ:'odpowiedz',org,rola,tak:true,klucz:'odp-'+org+konto+rola})
  }
  const jutro=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(Date.now()+86400000)
  let wpis,zdarzenie

  await krok(1,'Nowa organizacja',async()=>{
    assert.equal(await st('demo',{konto:'tomasz'}),403,'kod operatora nie istnieje w trybie docelowym')
    await rejestruj('tomasz','Tomasz Założyciel')
    await rejestruj('marta','Marta z Klubu')
    const w=await s.toz(z.tomasz,{typ:'zaloz',id:'gorka',nazwa:'Biegi Górka',rodzaj:'studio',klucz:'o1'})
    assert.deepEqual([w.rodzaj,w.pakiet],['studio','studio'])
    await s.toz(z.marta,{typ:'zaloz',id:'rzeka',nazwa:'Klub Rzeka',rodzaj:'klub',klucz:'o2'})
    assert.deepEqual(g.spis(SYSTEM).organizacje,['gorka','rzeka'])
    assert.equal((await s.ok('kontekst',{},await wejdz('tomasz','gorka','wlasciciel'))).nazwa,'Biegi Górka','właściciel wchodzi do One bez restartu')
  })
  await krok(2,'Nowe konta',async()=>{
    for(const [id,nazwa] of [['ania','Ania Nowa'],['ela','Ela Nowa'],['piotr','Piotr Trener'],['tola','Tola Trenerka']])await rejestruj(id,nazwa)
    assert.deepEqual((await s.toz(z.ania,{typ:'ja'})).role,[],'rejestracja nie nadaje ról')
    assert.equal((await s.wejscie({typ:'wejdz',zeton:z.ania,org:'gorka',rola:'zawodnik'})).s,403)
    assert.ok(!JSON.stringify(g.zdarzenia({limit:5000})).includes('sub-ania'),'dziennik nie zna identyfikatora od dostawcy')
  })
  await krok(3,'Dołączenie bez restartu',async()=>{
    assert.equal((await s.wejscie({typ:'polecenie',zeton:z.tomasz,org:'gorka',rola:'wlasciciel',q:{typ:'nadaj',konto:'ania',rola:'zawodnik',klucz:'n0'}})).s,409,'nowej osoby nie dodaje się bez jej zgody')
    for(const [konto,rola] of [['ania','zawodnik'],['ela','zawodnik'],['piotr','trener'],['tola','trener']])await dolacz('gorka','tomasz',konto,rola)
    await dolacz('rzeka','marta','ania','zawodnik')
    assert.equal((await s.ok('wlasne',{},await wejdz('ania','gorka','zawodnik'))).nazwa,'Ania Nowa')
    assert.deepEqual((await s.ok('studio',{},one['tomasz/wlasciciel'])).klienci.map(k=>k.id),['ania','ela'],'otwarta sesja właściciela widzi nowych członków')
  })
  await krok(4,'Zmiana aktywnej roli',async()=>{
    await tomasz({typ:'nadaj',konto:'piotr',rola:'pracownik',klucz:'n1'})
    let piotr=await wejdz('piotr','gorka','trener')
    const recepcja=await s.ok('zmien',{org:'gorka',rola:'pracownik'},piotr)
    assert.equal((await s.ok('kontekst',{},recepcja)).rola,'pracownik')
    assert.equal(await st('plan',{},recepcja),403,'aktywna rola pracownika nie ma narzędzi trenera')
    assert.equal(await st('kontekst',{},piotr),401,'poprzednia sesja zamknięta')
    one['piotr/trener']=await s.ok('zmien',{org:'gorka',rola:'trener'},recepcja)
    const wRzece=await s.ok('zmien',{org:'rzeka',rola:'zawodnik'},one['ania/zawodnik'])
    assert.deepEqual([(await s.ok('kontekst',{},wRzece)).nazwa,(await s.ok('porownaj',{},wRzece)).wpisy.length],['Klub Rzeka',0])
    one['ania/zawodnik']=await s.ok('zmien',{org:'gorka',rola:'zawodnik'},wRzece)
    assert.equal(await st('zmien',{org:'gorka',rola:'trener'},one['ania/zawodnik']),403)
  })
  await krok(5,'Plan',async()=>{
    await tomasz({typ:'polacz',zawodnik:'ania',trener:'piotr',klucz:'r1'})
    const ania=await wejdz('ania','gorka','zawodnik')
    assert.equal(await st('decyzjePlanu',{cel:'ania'},await wejdz('piotr','gorka','trener')),403,'bez zgody trener nie widzi planu')
    await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['plan','treningi'],klucz:'zg1'},ania)
    const piotr=await wejdz('piotr','gorka','trener')
    await s.ok('zlecBieg',{cel:'ania',data:jutro,typ:'Spokojny bieg',metry:8000,id:null,wersja:0},piotr)
    assert.ok(JSON.stringify((await s.ok('historiaSerii',{},ania)).biegi).includes('8000'),'zawodniczka widzi zlecony bieg')
    assert.equal((await s.ok('plan',{},piotr)).osoby[0].plan.length,7)
    assert.equal(await st('decyzjePlanu',{cel:'ania'},one['tomasz/wlasciciel']),403,'właściciel nie widzi planu zawodniczki')
  })
  await krok(6,'Aktywność',async()=>{
    const ania=one['ania/zawodnik']
    await s.ok('importuj',{},ania)
    assert.ok((await s.ok('porownaj',{},ania)).para,'dwa źródła czekają na decyzję')
    assert.equal(await st('heritage',{typ:'sport'},ania),409,'nierozstrzygnięta aktywność nie zasila odznak')
    await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},ania)
    assert.deepEqual((await s.ok('porownaj',{},ania)).wpisy.map(w=>w.metry),[5000])
    await s.ok('raportBiegu',{cel:'ania'},one['piotr/trener'])
  })
  await krok(7,'Zatwierdzenie importu',async()=>{
    // Prawdziwy plik, prawdziwy plan i prawdziwy port. Zwykła, nowa organizacja zatwierdza FIT dopiero po decyzji operatora.
    const ania=one['ania/zawodnik'],przed=await s.ok('porownaj',{},ania)
    await s.ok('zlecBieg',zlecenie('ania','2026-03-03',{wersja:1}),one['piotr/trener'])
    await s.ok('importFit',plik(okrazenia(Date.parse('2026-03-03T08:00:00Z')),{plan:2}),ania)
    const [wpis]=(await s.ok('rejestrFit',{},ania)).wpisy
    assert.equal(await st('heritage',zatwierdzenie(wpis,'f1'),ania),403,'bez decyzji operatora')
    assert.deepEqual(await s.ok('porownaj',{},ania),przed,'odmowa niczego nie zapisuje')
    g.utworzKonto(SYSTEM,{id:'op',nazwa:'Operator platformy'})
    g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'})
    assert.throws(()=>g.dopusc('tomasz',{org:'gorka',...DOPUSZCZENIE}),e=>e.kod===403,'właściciel sam się nie dopuści')
    g.dopusc('op',{org:'gorka',...DOPUSZCZENIE})
    await s.her(ania,zatwierdzenie(wpis,'f1'))
    assert.deepEqual((await s.ok('porownaj',{},ania)).wpisy.map(w=>w.metry).sort(),[12000,5000],'bieg z pliku jest w dzienniku')
    // Zawodniczka wycofuje bieg. Dalsze kroki idą na tych samych danych co wcześniej.
    await s.ok('importFit',plik(okrazenia(Date.parse('2026-03-03T08:00:00Z')),{plan:2,nr:13,id:wpis.id,wycofaj:true}),ania)
    assert.deepEqual((await s.ok('porownaj',{},ania)).wpisy.map(w=>w.metry),[5000])
  })
  await krok(8,'Cele',async()=>{
    const ania=one['ania/zawodnik']
    await s.her(ania,{typ:'profil',nazwa:'Ania',widok:'publiczny',klucz:'p'})
    await s.her(ania,{typ:'cele',sekundy:1500,dni:1,klucz:'c1'})
    await s.her(ania,{typ:'cele',sekundy:1800,dni:2,klucz:'c2'})
    assert.deepEqual((await s.her(ania,{typ:'stan'})).cele,{sekundy:1800,dni:2})
    assert.equal((await s.her(ania,{typ:'sport'})).celImportu.suma,5000,'postęp liczony z dziennika One')
    assert.equal(await st('heritage',{typ:'cele',metry:99000,sekundy:3600,dni:3,klucz:'c0'},ania),400)
    return {czesciowy:'cel czasu i regularności działa. Dystans celu podstawia próba: One nie ma polecenia, więc w pracy nowa osoba go nie ma'}
  })
  await krok(9,'Odznaki',async()=>{
    const sport=await s.her(one['ania/zawodnik'],{typ:'sport'})
    assert.ok(sport.spelnione.includes('pierwsza_5tka'))
    assert.ok(sport.historia.some(h=>h.id==='pierwsza_5tka'&&h.stan==='ważna'))
    return 'odznaka z próbnego importu po decyzji o duplikacie, nie z zatwierdzonego FIT'
  })
  await krok(10,'Społeczność',async()=>{
    const ania=one['ania/zawodnik'],ela=await wejdz('ela','gorka','zawodnik')
    await s.her(ela,{typ:'profil',nazwa:'Ela',widok:'publiczny',klucz:'p'})
    await s.her(ania,{typ:'zapros',id:'ela',klucz:'z'})
    await s.her(ela,{typ:'akceptuj',id:'ania',klucz:'a'})
    const sport=await s.her(ania,{typ:'sport'})
    const q={typ:'udostepnij',id:sport.biegi[0].id,wersja:sport.wersja,widok:'znajomi',pola:'dystans',klucz:'u1'}
    assert.notEqual(await st('heritage',{...q,zgoda:false},ania),200,'bez zgody nie ma publikacji')
    await s.her(ania,{...q,zgoda:true})
    wpis=(await s.her(ela,{typ:'stan'})).wpisy[0]
    assert.equal(wpis.tresc,'Trening · 5000 m')
    await s.ok('importuj',{},ela)
    await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},ela)
    await s.her(ela,{typ:'komentarz',id:wpis.id,tresc:'Dobra robota <b>!</b>',klucz:'k1'})
    assert.equal((await s.her(ania,{typ:'stan'})).wpisy[0].komentarze[0].tresc,'Dobra robota <b>!</b>')
  })
  await krok(11,'Skrzynka',async()=>{
    const ania=one['ania/zawodnik']
    const skrzynka=await s.ok('skrzynka',{},ania)
    zdarzenie=skrzynka.zdarzenia.find(x=>x.typ==='Komentarz')
    const typy=skrzynka.zdarzenia.map(x=>x.typ)
    assert.ok(zdarzenie?.nowa&&typy.includes('Przypisano trenera'),'Heritage i Genesis w jednej skrzynce One')
    assert.ok(!typy.includes('Nadano rolę w organizacji'),'własne przyjęcie zaproszenia nie jest powiadomieniem')
    assert.equal(new Set(skrzynka.zdarzenia.map(x=>x.nr)).size,skrzynka.zdarzenia.length)
    assert.equal(await st('zdarzenia',{nr:zdarzenie.nr},one['ela/zawodnik']),404,'cudzy odbiorca nie potwierdza')
    await s.ok('zdarzenia',{nr:zdarzenie.nr},ania)
    assert.equal((await s.her(ania,{typ:'skrzynka'})).find(x=>x.nr===zdarzenie.nr).nowa,false,'jeden stan przeczytania')
    assert.ok((await s.ok('zdarzenia',{},one['tomasz/wlasciciel'])).zdarzenia.some(x=>x.typ==='Zaproszenie przyjęte'),'zarządca dostaje odpowiedzi na zaproszenia')
    assert.ok((await s.ok('zdarzenia',{},one['piotr/trener'])).zdarzenia.some(x=>x.typ==='Zawodnik udzielił zgody'))
  })
  await krok(12,'Zmiana trenera',async()=>{
    await tomasz({typ:'zmienTrenera',zawodnik:'ania',z:'piotr',na:'tola',klucz:'t1'})
    assert.equal(await st('raportSerii',{cel:'ania'},one['piotr/trener']),401)
    assert.equal(await st('raportSerii',{cel:'ania'},await wejdz('piotr','gorka','trener')),403,'poprzedni trener traci dostęp od razu')
    const tola=await wejdz('tola','gorka','trener')
    assert.equal(await st('decyzjePlanu',{cel:'ania'},tola),403,'zgoda nie przechodzi na nowego trenera')
    const ania=await wejdz('ania','gorka','zawodnik')
    assert.equal((await s.ok('wlasne',{},ania)).zgoda,false)
    await s.ok('genesis',{typ:'udziel',odbiorca:'tola',zakresy:['plan'],klucz:'zg2'},ania)
    await s.ok('decyzjePlanu',{cel:'ania'},await wejdz('tola','gorka','trener'))
    assert.equal(await st('raportSerii',{cel:'ania'},one['tola/trener']),403,'nowa zgoda obejmuje tylko plan')
    await s.ok('zlecBieg',{cel:'ania',data:jutro,typ:'Rytmy',metry:6000,id:null,wersja:0},one['tola/trener'])
    const biegi=JSON.stringify((await s.ok('historiaSerii',{},await wejdz('ania','gorka','zawodnik'))).biegi)
    assert.ok(biegi.includes('6000'),'zawodniczka widzi bieg od nowej trenerki')
    if(!biegi.includes('8000'))return {czesciowy:'tożsamość, dostęp i zgody działają od razu. Biegi zlecone przez poprzedniego trenera znikają z widoku zawodniczki: kalendarz One jest kluczowany parą zawodnik i trener'}
  })
  await krok(13,'Cofnięcie zgody',async()=>{
    const ania=one['ania/zawodnik']
    await s.ok('genesis',{typ:'cofnij',odbiorca:'tola',zakresy:['plan'],klucz:'cf1'},ania)
    assert.equal(await st('decyzjePlanu',{cel:'ania'},one['tola/trener']),401)
    const tola=await wejdz('tola','gorka','trener')
    for(const typ of ['decyzjePlanu','raportSerii','raportBiegu','historiaSerii'])assert.equal(await st(typ,{cel:'ania'},tola),403,typ)
    assert.deepEqual((await s.ok('plan',{},tola)).osoby,[])
    assert.equal((await s.ok('pulpit',{},tola)).liczba,0)
    assert.equal((await s.ok('wlasne',{},one['ania/zawodnik'])).zgoda,false)
    assert.ok(Object.values((await s.ok('genesis',{typ:'zgody'},one['ania/zawodnik'])).trenerzy[0].zakresy).every(x=>x===false))
  })
  await krok(14,'Odejście z organizacji',async()=>{
    const ela=one['ela/zawodnik']
    await s.ok('genesis',{typ:'opusc',klucz:'x1'},ela)
    assert.equal(await st('wlasne',{},ela),401)
    assert.equal((await s.wejscie({typ:'wejdz',zeton:z.ela,org:'gorka',rola:'zawodnik'})).s,403)
    assert.deepEqual((await s.toz(z.ela,{typ:'ja'})).role,[],'konto zostaje bez ról')
    assert.deepEqual((await s.ok('studio',{},await wejdz('tomasz','gorka','wlasciciel'))).klienci.map(k=>k.id),['ania'])
    assert.equal((await s.wejscie({typ:'polecenie',zeton:z.tomasz,org:'gorka',rola:'wlasciciel',q:{typ:'opusc',klucz:'x2'}})).s,409,'ostatni właściciel nie może odejść')
    assert.deepEqual((await tomasz({typ:'historiaKonta',konto:'ela'})).map(h=>h.typ),['czlonkostwo.nadane','czlonkostwo.odebrane'])
  })
  await krok(15,'Restart i odtworzenie historii',async()=>{
    const biegi=(await s.ok('historiaSerii',{},one['ania/zawodnik'])).biegi
    const przed={genesis:g.stan(),zgody:g.zgody(SYSTEM,{org:'gorka',zawodnik:'ania'}),ela:g.historiaCzlonkostwa(SYSTEM,{org:'gorka',konto:'ela'}),
      czlonkowie:await tomasz({typ:'czlonkowie'}),zaproszenia:await tomasz({typ:'zaproszenia'})}
    await s.stop()
    g=await s.start()
    assert.deepEqual(g.stan(),przed.genesis)
    assert.ok(g.sprawdz().ok)
    g.odtworz()
    assert.deepEqual(g.zgody(SYSTEM,{org:'gorka',zawodnik:'ania'}),przed.zgody)
    assert.deepEqual(g.historiaCzlonkostwa(SYSTEM,{org:'gorka',konto:'ela'}),przed.ela)
    for(const id of Object.values(one))assert.equal(await st('kontekst',{},id),401,'sesje One sprzed restartu nie działają')
    assert.equal((await s.wejscie({typ:'ja',zeton:z.ania})).s,401,'sesje tożsamości sprzed restartu nie działają')
    for(const id of ['tomasz','ania','ela','tola'])z[id]=await s.zetonDla('sub-'+id)
    assert.deepEqual(await tomasz({typ:'czlonkowie'}),przed.czlonkowie)
    assert.deepEqual(await tomasz({typ:'zaproszenia'}),przed.zaproszenia)
    assert.deepEqual(await tomasz({typ:'pakiet'}),{rodzaj:'studio',pakiet:'studio',nazwa:'Studio'})
    const ania=await wejdz('ania','gorka','zawodnik')
    assert.deepEqual((await s.ok('porownaj',{},ania)).wpisy.map(w=>w.metry),[5000],'dziennik przetrwał')
    assert.deepEqual((await s.ok('historiaSerii',{},ania)).biegi,biegi,'widok planu taki sam jak przed restartem')
    assert.ok((await s.her(ania,{typ:'sport'})).historia.some(h=>h.id==='pierwsza_5tka'),'historia odznak przetrwała')
    assert.equal((await s.ok('skrzynka',{},ania)).zdarzenia.find(x=>x.nr===zdarzenie.nr).nowa,false,'stan przeczytania przetrwał')
    assert.equal(await st('decyzjePlanu',{cel:'ania'},await wejdz('tola','gorka','trener')),403,'cofnięta zgoda pozostaje cofnięta')
    assert.equal((await s.wejscie({typ:'wejdz',zeton:z.ela,org:'gorka',rola:'zawodnik'})).s,403,'odejście pozostaje odejściem')
  })
  console.log('\nSCENARIUSZ KOŃCOWY, DOWOLNA NOWA ORGANIZACJA')
  for(const [nr,nazwa,stan,uwaga] of wyniki)console.log(String(nr).padStart(2)+'. '+stan.padEnd(13)+nazwa+(uwaga?' · '+uwaga:''))
  // Krok 8 czeka na polecenie celu tygodnia w One.
  // Krok 12 czeka na decyzję One, co dzieje się z biegami zleconymi przez poprzedniego trenera.
  // Każda inna ocena niż poniższa, w obie strony, wymaga świadomej zmiany tej asercji.
  assert.deepEqual(Object.fromEntries(wyniki.filter(w=>w[2]!=='zaliczony').map(w=>[w[0],w[2]])),{8:'częściowy',12:'częściowy'})
  assert.equal(wyniki.length,15)
})
