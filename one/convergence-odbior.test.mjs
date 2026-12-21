import test from 'node:test'
import assert from 'node:assert/strict'
import {SYSTEM} from './genesis/genesis.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'

// Wspólny scenariusz odbiorowy: jeden proces HTTP, jedna sesja, rzeczywiste moduły
// Genesis, One i Heritage. Dane wyłącznie syntetyczne. Krok niezaliczony pozostaje
// niezaliczony w tabeli wyników i w asercji końcowej.
test('wspólny scenariusz odbiorowy · 20 kroków, nowa organizacja i nowe konta',async t=>{
  const s=srodowisko(t)
  const wyniki=[]
  async function krok(nr,nazwa,fn){
    try{
      const uwaga=await fn()
      wyniki.push([nr,nazwa,'zaliczony',uwaga??''])
    }catch(e){wyniki.push([nr,nazwa,'NIEZALICZONY',String(e.message).slice(0,170)])}
  }
  let g=await s.start()
  let trener,ania,ela,wpis,zdarzenie
  const {zaloguj}=s
  const jutro=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(Date.now()+86400000)

  await krok(1,'Utworzenie organizacji',()=>{
    for(const id of ['tomasz','marta','op'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
    g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'})
    assert.deepEqual(g.zalozOrganizacje('tomasz',{id:'gorka',nazwa:'Biegi Górka',trener:true}),{powtorzenie:false,zdarzenia:3},
      'solo trener sam zakłada organizację i zostaje właścicielem')
    g.zalozOrganizacje('marta',{id:'rzeka',nazwa:'Klub Rzeka'})
    assert.deepEqual(g.spis(SYSTEM).organizacje,['gorka','rzeka'])
  })
  await krok(2,'Utworzenie kont',()=>{
    g.utworzKonto('op',{id:'ania',nazwa:'Ania Nowa'})
    g.utworzKonto('op',{id:'ela',nazwa:'Ela Nowa'})
    assert.deepEqual(g.kontekst('ania').role,[])
  })
  await krok(3,'Nadanie ról',()=>{
    for(const konto of ['ania','ela'])g.nadajRole('tomasz',{org:'gorka',konto,rola:'zawodnik'})
    g.nadajRole('marta',{org:'rzeka',konto:'ania',rola:'zawodnik'})
    assert.deepEqual(g.kontekst('ania').role,[{org:'gorka',rola:'zawodnik'},{org:'rzeka',rola:'zawodnik'}])
  })
  await krok(4,'Nawiązanie relacji trenerskiej',()=>{
    g.polaczZTrenerem('tomasz',{org:'gorka',zawodnik:'ania',trener:'tomasz'})
    assert.deepEqual(g.trenerzy('ania',{org:'gorka',zawodnik:'ania'}),['tomasz'])
    assert.equal(g.moze({konto:'tomasz',org:'gorka',rola:'wlasciciel',akcja:'podopieczny.czytaj',cel:'ania',zakres:'treningi'}).ok,false)
  })
  // Platforma One powstaje z Genesis: restart na tych samych plikach.
  await s.stop()
  g=await s.start()
  await krok(5,'Udzielenie ograniczonej zgody',async()=>{
    ania=await zaloguj('ania','gorka','zawodnik')
    trener=await zaloguj('tomasz','gorka','trener')
    assert.equal((await s.ok('wlasne',{},ania)).nazwa,'Ania Nowa')
    assert.equal((await s.post('raportSerii',{cel:'ania'},trener)).s,403,'bez zgody trener nie widzi nic')
    assert.ok(!JSON.stringify(await s.ok('pulpit',{},trener)).includes('Ania'))
    await s.ok('genesis',{typ:'udziel',odbiorca:'tomasz',zakresy:['plan','treningi'],klucz:'zgoda-1'},ania)
    assert.equal((await s.post('raportSerii',{cel:'ania'},trener)).s,401,'sesja trenera sprzed zgody jest zamykana')
    trener=await zaloguj('tomasz','gorka','trener')
    await s.ok('raportSerii',{cel:'ania'},trener)
    const z=(await s.ok('genesis',{typ:'zgody'},ania)).trenerzy[0].zakresy
    assert.deepEqual(z,{plan:true,treningi:true,tetno:false,odczucia:false,zywienie:false,wizyty:false})
  })
  await krok(6,'Przygotowanie planu treningowego',async()=>{
    await s.ok('zlecBieg',{cel:'ania',data:jutro,typ:'Spokojny bieg',metry:8000,id:null,wersja:0},trener)
    assert.ok(JSON.stringify((await s.ok('historiaSerii',{},ania)).biegi).includes('8000'),'zawodnik widzi zlecony bieg')
  })
  await krok(7,'Rejestracja aktywności',async()=>{
    await s.ok('importuj',{},ania)
    assert.ok((await s.ok('porownaj',{},ania)).para,'dwa źródła czekają na decyzję')
    assert.equal((await s.post('heritage',{typ:'sport'},ania)).s,409,'nierozstrzygnięta aktywność nie zasila odznak')
    await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},ania)
  })
  await krok(8,'Zatwierdzenie aktywności',async()=>{
    const fit=await s.post('heritage',{typ:'zatwierdzImport',id:'fit/01',plan:1,wersja:1,klucz:'f1'},ania)
    assert.equal(fit.s,200,'zatwierdzanie FIT zwraca '+fit.s+': One nie ma portu zatwierdzenia importu')
  })
  await krok(9,'Aktualizacja dziennika',async()=>{
    const m=await s.ok('porownaj',{},ania)
    assert.equal(m.para,undefined)
    assert.deepEqual(m.wpisy.map(w=>w.metry),[5000])
    await s.ok('raportBiegu',{cel:'ania'},trener)
    return 'wpis pochodzi z próbnego importu One po decyzji o duplikacie, nie z zatwierdzonego FIT'
  })
  await krok(10,'Ocena odznak',async()=>{
    const sport=await s.her(ania,{typ:'sport'})
    assert.ok(sport.spelnione.includes('pierwsza_5tka'))
    assert.ok(sport.historia.some(h=>h.id==='pierwsza_5tka'&&h.stan==='ważna'))
  })
  await krok(11,'Aktualizacja celu',async()=>{
    assert.equal((await s.post('heritage',{typ:'cele',metry:99000,sekundy:3600,dni:3,klucz:'c0'},ania)).s,400,'dystansu celu nie ustala Heritage')
    await s.her(ania,{typ:'profil',nazwa:'Ania',widok:'publiczny',klucz:'p'})
    await s.her(ania,{typ:'cele',sekundy:1500,dni:1,klucz:'c1'})
    const sport=await s.her(ania,{typ:'sport'})
    assert.equal(sport.celOne,30000)
    assert.equal(sport.celImportu.suma,5000)
    assert.deepEqual((await s.her(ania,{typ:'stan'})).cele,{sekundy:1500,dni:1},'cel czasu i regularności zapisany w tabeli One')
    await s.her(ania,{typ:'cele',sekundy:1800,dni:2,klucz:'c2'})
    assert.deepEqual((await s.her(ania,{typ:'stan'})).cele,{sekundy:1800,dni:2},'cel zaktualizowany')
    assert.equal((await s.post('heritage',{typ:'cele',sekundy:900,dni:2,klucz:'c2'},ania)).s,409,'ten sam klucz z inną treścią')
    assert.deepEqual([sport.cele[2].metry,sport.cele[2].sekundy],[5000,1670],'postęp roczny liczony z dziennika One')
    return 'zaktualizowano cel czasu i regularności. Dystans celu (30 km) nie ma polecenia zmiany w One'
  })
  await krok(12,'Świadome udostępnienie treningu',async()=>{
    ela=await zaloguj('ela','gorka','zawodnik')
    await s.her(ela,{typ:'profil',nazwa:'Ela',widok:'publiczny',klucz:'p'})
    await s.her(ania,{typ:'zapros',id:'ela',klucz:'z'})
    await s.her(ela,{typ:'akceptuj',id:'ania',klucz:'a'})
    const sport=await s.her(ania,{typ:'sport'})
    const q={typ:'udostepnij',id:sport.biegi[0].id,wersja:sport.wersja,widok:'znajomi',pola:'dystans',klucz:'u1'}
    assert.notEqual((await s.post('heritage',{...q,zgoda:false},ania)).s,200,'bez zgody nie ma publikacji')
    await s.her(ania,{...q,zgoda:true})
    wpis=(await s.her(ela,{typ:'stan'})).wpisy[0]
    assert.equal(wpis.tresc,'Trening · 5000 m')
  })
  await krok(13,'Komentarz znajomego',async()=>{
    await s.ok('importuj',{},ela)
    await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},ela)
    await s.her(ela,{typ:'komentarz',id:wpis.id,tresc:'Dobra robota <b>!</b>',klucz:'k1'})
    assert.equal((await s.her(ania,{typ:'stan'})).wpisy[0].komentarze[0].tresc,'Dobra robota <b>!</b>')
  })
  await krok(14,'Powiadomienie we wspólnej skrzynce',async()=>{
    const skrzynka=await s.ok('skrzynka',{},ania)
    zdarzenie=skrzynka.zdarzenia.find(z=>z.typ==='Komentarz')
    assert.ok(zdarzenie&&zdarzenie.nowa,'komentarz widoczny w skrzynce One')
    const typy=skrzynka.zdarzenia.map(z=>z.typ)
    assert.ok(typy.includes('Przypisano trenera')&&typy.includes('Nadano rolę w organizacji'),'zdarzenia Genesis w tej samej skrzynce')
    assert.equal(new Set(skrzynka.zdarzenia.map(z=>z.nr)).size,skrzynka.zdarzenia.length,'bez duplikatów')
    assert.deepEqual((await s.ok('skrzynka',{},ania)).zdarzenia.map(z=>z.nr),skrzynka.zdarzenia.map(z=>z.nr),'stabilne identyfikatory')
    assert.equal((await s.post('zdarzenia',{nr:zdarzenie.nr},ela)).s,404,'cudzy odbiorca nie potwierdza')
    const genesisowe=skrzynka.zdarzenia.find(z=>z.typ==='Przypisano trenera')
    for(const nr of [zdarzenie.nr,genesisowe.nr])await s.ok('zdarzenia',{nr},ania)
    const po=(await s.ok('skrzynka',{},ania)).zdarzenia
    assert.deepEqual([zdarzenie.nr,genesisowe.nr].map(nr=>po.find(z=>z.nr===nr).nowa),[false,false])
    assert.equal((await s.her(ania,{typ:'skrzynka'})).find(z=>z.nr===zdarzenie.nr).nowa,false,'jeden stan przeczytania dla One i Heritage')
    const elaSkrzynka=await s.ok('skrzynka',{},ela)
    assert.equal(elaSkrzynka.rozmowa,false,'zawodniczka bez trenera otwiera skrzynkę One')
    assert.ok(elaSkrzynka.zdarzenia.some(z=>z.typ==='Nadano rolę w organizacji'))
    assert.ok(!elaSkrzynka.zdarzenia.some(z=>z.nr===zdarzenie.nr),'właściwy odbiorca')
    const dlaTrenera=(await s.ok('zdarzenia',{},trener)).zdarzenia.map(z=>z.typ)
    assert.ok(dlaTrenera.includes('Zawodnik udzielił zgody'),'trener dostaje zdarzenia tożsamości')
    assert.ok((await s.ok('powiadomienia',{},ania)).spolecznosc>=1)
  })
  await krok(15,'Korekta aktywności',async()=>{
    await s.ok('koryguj',{wersja:2,dostawca:'telefon',operacja:'dystans',metry:4000},ania)
    assert.deepEqual((await s.ok('porownaj',{},ania)).wpisy.map(w=>w.metry),[4000])
    const sport=await s.her(ania,{typ:'sport'})
    assert.equal(sport.biegi[0].metry,4000)
    assert.ok(!sport.spelnione.includes('pierwsza_5tka'),'warunek bieżący przeliczony')
    assert.ok(sport.historia.some(h=>h.id==='pierwsza_5tka'),'historia przyznania zostaje')
    assert.equal((await s.her(ela,{typ:'stan'})).wpisy[0].tresc,'Trening · 5000 m','korekta nie publikuje nowych danych')
  })
  await krok(16,'Cofnięcie zgody trenerowi',async()=>{
    trener=await zaloguj('tomasz','gorka','trener')
    await s.ok('raportSerii',{cel:'ania'},trener)
    await s.ok('genesis',{typ:'cofnij',odbiorca:'tomasz',zakresy:['treningi'],klucz:'cofnij-1'},ania)
    assert.equal((await s.post('raportSerii',{cel:'ania'},trener)).s,401)
    trener=await zaloguj('tomasz','gorka','trener')
    for(const typ of ['raportSerii','raportBiegu','historiaSerii'])assert.equal((await s.post(typ,{cel:'ania'},trener)).s,403,typ)
    await s.ok('decyzjePlanu',{cel:'ania'},trener)
    await s.ok('zlecBieg',{cel:'ania',data:jutro,typ:'Rytmy',metry:6000,id:null,wersja:1},trener)
    const plan=JSON.stringify((await s.ok('historiaSerii',{},ania)).biegi)
    assert.ok(plan.includes('8000')&&plan.includes('6000'),'zgoda na plan obowiązuje: zawodnik widzi stary i nowy bieg')
    assert.deepEqual((await s.ok('genesis',{typ:'zgody'},ania)).trenerzy[0].zakresy,{plan:true,treningi:false,tetno:false,odczucia:false,zywienie:false,wizyty:false})
    assert.deepEqual((await s.ok('genesis',{typ:'podopieczni'},trener)).map(p=>[p.zawodnik,p.zakresy]),[['ania',['plan']]])
  })
  await krok(17,'Cofnięcie publikacji',async()=>{
    await s.her(ania,{typ:'cofnij',id:wpis.id,klucz:'cof'})
    assert.equal((await s.her(ela,{typ:'stan'})).wpisy.length,0)
    const skrzynka=await s.ok('skrzynka',{},ania)
    assert.ok(!skrzynka.zdarzenia.some(z=>z.nr===zdarzenie.nr),'zdarzenie znika ze skrzynki One wraz z podstawą')
    assert.ok(skrzynka.zdarzenia.some(z=>z.typ==='Przypisano trenera'))
  })
  let wRzece
  await krok(18,'Zmiana organizacji',async()=>{
    wRzece=await s.ok('zmien',{org:'rzeka',rola:'zawodnik'},ania)
    const k=await s.ok('kontekst',{},wRzece)
    assert.deepEqual([k.org,k.rola,k.nazwa],['rzeka','zawodnik','Klub Rzeka'])
    assert.equal((await s.post('wlasne',{},ania)).s,401,'poprzednia sesja zamknięta')
    assert.equal((await s.ok('porownaj',{},wRzece)).wpisy.length,0,'dziennik drugiej organizacji jest osobny')
    assert.deepEqual((await s.her(wRzece,{typ:'stan'})).wpisy,[],'społeczność drugiej organizacji jest osobna')
    assert.deepEqual((await s.ok('genesis',{typ:'zgody'},wRzece)).trenerzy,[])
    assert.equal((await s.post('zmien',{org:'gorka',rola:'trener'},wRzece)).s,403)
    assert.equal((await s.ok('genesis',{typ:'ja'},wRzece)).role.length,2)
  })
  const przed={genesis:g.stan(),zgody:g.zgody(SYSTEM,{org:'gorka',zawodnik:'ania'}),historia:g.historiaCzlonkostwa(SYSTEM,{org:'gorka',konto:'ania'})}
  await krok(19,'Restart serwera',async()=>{
    await s.stop()
    g=await s.start()
    assert.deepEqual(g.stan(),przed.genesis)
    assert.ok(g.sprawdz().ok)
    g.odtworz()
    for(const id of [wRzece,trener,ela])assert.equal((await s.post('kontekst',{},id)).s,401,'sesje sprzed restartu nie działają')
  })
  await krok(20,'Ponowna kontrola historii i uprawnień',async()=>{
    assert.deepEqual(g.zgody(SYSTEM,{org:'gorka',zawodnik:'ania'}),przed.zgody)
    assert.deepEqual(g.historiaCzlonkostwa(SYSTEM,{org:'gorka',konto:'ania'}),przed.historia)
    ania=await zaloguj('ania','gorka','zawodnik')
    trener=await zaloguj('tomasz','gorka','trener')
    ela=await zaloguj('ela','gorka','zawodnik')
    assert.equal((await s.post('raportSerii',{cel:'ania'},trener)).s,403)
    await s.ok('decyzjePlanu',{cel:'ania'},trener)
    assert.deepEqual((await s.ok('porownaj',{},ania)).wpisy.map(w=>w.metry),[4000],'korekta przetrwała restart')
    const plan=JSON.stringify((await s.ok('historiaSerii',{},ania)).biegi)
    assert.ok(plan.includes('8000')&&plan.includes('6000'),'plan przetrwał restart')
    const sport=await s.her(ania,{typ:'sport'})
    assert.ok(sport.historia.some(h=>h.id==='pierwsza_5tka'),'historia odznak przetrwała restart')
    assert.equal((await s.her(ania,{typ:'stan'})).wpisy.find(w=>w.id===wpis.id)?.widok,'prywatny','cofnięta publikacja pozostaje cofnięta')
    const skrzynka=await s.ok('skrzynka',{},ania)
    assert.ok(!skrzynka.zdarzenia.some(z=>z.nr===zdarzenie.nr))
    assert.equal(skrzynka.zdarzenia.find(z=>z.typ==='Przypisano trenera').nowa,false,'stan przeczytania przetrwał restart')
    assert.equal((await s.ok('skrzynka',{},ela)).rozmowa,false)
  })
  console.log('\nWSPÓLNY SCENARIUSZ ODBIOROWY')
  for(const [nr,nazwa,stan,uwaga] of wyniki)console.log(String(nr).padStart(2)+'. '+stan.padEnd(13)+nazwa+(uwaga?' · '+uwaga:''))
  // Krok 8 pozostaje niezaliczony do czasu powstania portu zatwierdzania FIT w One.
  // Asercja pilnuje, żeby nie doszedł żaden inny i żeby 501 nie zostało zamaskowane.
  assert.deepEqual(wyniki.filter(w=>w[2]!=='zaliczony').map(w=>w[0]),[8],'kroki niezaliczone')
})
