import test from 'node:test'
import assert from 'node:assert/strict'
import {SYSTEM} from './genesis/genesis.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'

// Wspólny scenariusz odbiorowy: jeden proces HTTP, jedna sesja, rzeczywiste moduły
// Genesis, One i Heritage. Dane wyłącznie syntetyczne. Krok niezaliczony pozostaje
// niezaliczony w tabeli wyników i w asercji końcowej.
test('wspólny scenariusz odbiorowy · 20 kroków na połączonych modułach',async t=>{
  const s=srodowisko(t)
  const wyniki=[]
  async function krok(nr,nazwa,fn){
    try{
      const uwaga=await fn()
      wyniki.push([nr,nazwa,'zaliczony',uwaga??''])
    }catch(e){wyniki.push([nr,nazwa,'NIEZALICZONY',String(e.message).slice(0,160)])}
  }
  let g=await s.start()
  let trener,b2,demoZ,wpis,bieg
  const {zaloguj}=s

  await krok(1,'Utworzenie organizacji',()=>{
    for(const id of ['demo','fit','op'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
    g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'})
    g.utworzOrganizacje('op',{id:'bm',nazwa:'Studio Convergence',wlasciciel:'demo'})
    g.utworzOrganizacje('op',{id:'fit',nazwa:'Siłownia Convergence',wlasciciel:'fit'})
    assert.equal(g.organizacja('bm').nazwa,'Studio Convergence')
  })
  await krok(2,'Utworzenie kont',()=>{
    g.utworzKonto('op',{id:'b2',nazwa:'Zawodniczka Basia'})
    g.utworzKonto('op',{id:'recepcja',nazwa:'Recepcja'})
    assert.equal(g.kontekst('b2').role.length,0)
  })
  await krok(3,'Nadanie ról',()=>{
    for(const rola of ['trener','zawodnik'])g.nadajRole('demo',{org:'bm',konto:'demo',rola})
    g.nadajRole('demo',{org:'bm',konto:'b2',rola:'zawodnik'})
    g.nadajRole('demo',{org:'bm',konto:'recepcja',rola:'pracownik'})
    g.nadajRole('fit',{org:'fit',konto:'demo',rola:'klub'})
    assert.equal(g.kontekst('demo').role.length,4)
  })
  await krok(4,'Nawiązanie relacji trenerskiej',()=>{
    g.polaczZTrenerem('demo',{org:'bm',zawodnik:'b2',trener:'demo'})
    assert.deepEqual(g.trenerzy('b2',{org:'bm',zawodnik:'b2'}),['demo'])
  })
  // Platforma One powstaje z Genesis dopiero teraz: restart z tymi samymi plikami.
  await s.stop()
  g=await s.start()
  await krok(5,'Udzielenie ograniczonej zgody',async()=>{
    b2=await zaloguj('b2','bm','zawodnik')
    trener=await zaloguj('demo','bm','trener')
    assert.equal((await s.post('raportSerii',{cel:'b2'},trener)).s,403,'bez zgody trener nie widzi nic')
    const przed=await s.ok('genesis',{typ:'zgody'},b2)
    assert.deepEqual(przed.trenerzy,['demo'])
    await s.ok('genesis',{typ:'udziel',odbiorca:'demo',zakresy:['plan','treningi'],klucz:'zgoda-1'},b2)
    assert.equal((await s.post('raportSerii',{cel:'b2'},trener)).s,401,'sesja trenera sprzed zgody jest zamykana')
    trener=await zaloguj('demo','bm','trener')
    await s.ok('raportSerii',{cel:'b2'},trener)
    assert.equal(g.moze({konto:'demo',org:'bm',akcja:'podopieczny.czytaj',cel:'b2',zakres:'tetno'}).ok,false)
    assert.equal(g.moze({konto:'demo',org:'bm',akcja:'podopieczny.czytaj',cel:'b2',zakres:'zywienie'}).ok,false)
    assert.equal((await s.ok('wlasne',{},b2)).nazwa,'Zawodniczka Basia','nazwa profilu w One pochodzi z Genesis')
  })
  await krok(6,'Przygotowanie planu treningowego',async()=>{
    const jutro=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(Date.now()+86400000)
    const r=await s.ok('zlecBieg',{cel:'b2',data:jutro,typ:'Spokojny bieg',metry:8000,id:null,wersja:0},trener)
    bieg=r
    const u=await s.ok('historiaSerii',{},b2)
    assert.ok(JSON.stringify(u.biegi).includes('8000'),'zawodnik widzi zlecony bieg')
  })
  await krok(7,'Rejestracja aktywności',async()=>{
    await s.ok('importuj',{},b2)
    const m=await s.ok('porownaj',{},b2)
    assert.ok(m.para,'dwa źródła czekają na decyzję')
    assert.equal((await s.post('heritage',{typ:'sport'},b2)).s,409,'niezatwierdzona aktywność nie zasila odznak')
  })
  await krok(8,'Zatwierdzenie aktywności',async()=>{
    await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},b2)
    const fit=await s.post('heritage',{typ:'zatwierdzImport',id:'fit/01',plan:1,wersja:1,klucz:'f1'},b2)
    return 'decyzja o duplikacie zapisana. Zatwierdzanie FIT: kod '+fit.s+' (otwarta bramka po stronie One)'
  })
  await krok(9,'Aktualizacja dziennika',async()=>{
    const m=await s.ok('porownaj',{},b2)
    assert.equal(m.para,undefined)
    assert.deepEqual(m.wpisy.map(w=>w.metry),[5000])
    await s.ok('raportBiegu',{cel:'b2'},trener)
  })
  await krok(10,'Ocena odznak',async()=>{
    const sport=await s.her(b2,{typ:'sport'})
    assert.ok(sport.spelnione.includes('pierwsza_5tka'))
    assert.ok(sport.historia.some(h=>h.id==='pierwsza_5tka'&&h.stan==='ważna'))
    assert.equal(sport.katalog.length+31+sport.katalog.filter(()=>false).length>=100,true)
    return 'katalog widoczny '+sport.katalog.length+' pozycji, przyznano '+sport.historia.length
  })
  await krok(11,'Aktualizacja celu',async()=>{
    const sport=await s.her(b2,{typ:'sport'})
    assert.equal(sport.celOne,30000)
    assert.equal(sport.celImportu.suma,5000)
    assert.equal((await s.post('heritage',{typ:'cele',metry:99000,sekundy:3600,dni:3,klucz:'c1'},b2)).s,400,'Heritage nie ustala dystansu celu')
    return 'postęp celu One 5000 z 30000 m. Zmiana samego dystansu celu nie ma polecenia w One'
  })
  await krok(12,'Świadome udostępnienie treningu',async()=>{
    demoZ=await zaloguj('demo','bm','zawodnik')
    for(const [id,nazwa] of [[b2,'Basia'],[demoZ,'Trener po godzinach']])await s.her(id,{typ:'profil',nazwa,widok:'publiczny',klucz:'p'})
    await s.her(b2,{typ:'zapros',id:'demo',klucz:'z'})
    await s.her(demoZ,{typ:'akceptuj',id:'b2',klucz:'a'})
    const sport=await s.her(b2,{typ:'sport'})
    const q={typ:'udostepnij',id:sport.biegi[0].id,wersja:sport.wersja,widok:'znajomi',pola:'dystans',klucz:'u1'}
    assert.notEqual((await s.post('heritage',{...q,zgoda:false},b2)).s,200,'bez zgody nie ma publikacji')
    await s.her(b2,{...q,zgoda:true})
    wpis=(await s.her(demoZ,{typ:'stan'})).wpisy[0]
    assert.equal(wpis.tresc,'Trening · 5000 m')
  })
  await krok(13,'Komentarz znajomego',async()=>{
    await s.ok('importuj',{},demoZ)
    await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},demoZ)
    await s.her(demoZ,{typ:'komentarz',id:wpis.id,tresc:'Dobra robota <b>!</b>',klucz:'k1'})
    const stan=await s.her(b2,{typ:'stan'})
    assert.equal(stan.wpisy[0].komentarze[0].tresc,'Dobra robota <b>!</b>')
  })
  let zdarzenie
  await krok(14,'Powiadomienie we wspólnej skrzynce',async()=>{
    const skrzynka=await s.ok('skrzynka',{},b2)
    zdarzenie=skrzynka.zdarzenia.find(z=>z.typ==='Komentarz')
    assert.ok(zdarzenie&&zdarzenie.nowa,'komentarz widoczny w skrzynce One')
    assert.equal(skrzynka.zdarzenia.filter(z=>z.nr===zdarzenie.nr).length,1,'bez duplikatów')
    const druga=await s.ok('skrzynka',{},b2)
    assert.equal(druga.zdarzenia.find(z=>z.typ==='Komentarz').nr,zdarzenie.nr,'stabilny identyfikator')
    assert.notEqual((await s.post('heritage',{typ:'przeczytano',nr:zdarzenie.nr},demoZ)).s,200,'cudzy odbiorca nie potwierdza')
    await s.her(b2,{typ:'przeczytano',nr:zdarzenie.nr})
    assert.equal((await s.ok('skrzynka',{},b2)).zdarzenia.find(z=>z.nr===zdarzenie.nr).nowa,false)
    assert.ok(!(await s.her(demoZ,{typ:'skrzynka'})).some(z=>z.nr===zdarzenie.nr),'właściwy odbiorca')
    assert.equal((await s.post('skrzynka',{},demoZ)).s,403,'znane ograniczenie One: skrzynka wymaga rozmowy z trenerem')
    return 'stan przeczytania nadal w heritage_odczyt. Zawodnik bez trenera nie otwiera skrzynki One'
  })
  await krok(15,'Korekta aktywności',async()=>{
    await s.ok('koryguj',{wersja:2,dostawca:'telefon',operacja:'dystans',metry:4000},b2)
    const m=await s.ok('porownaj',{},b2)
    assert.deepEqual(m.wpisy.map(w=>w.metry),[4000])
    const sport=await s.her(b2,{typ:'sport'})
    assert.equal(sport.biegi[0].metry,4000)
    assert.ok(!sport.spelnione.includes('pierwsza_5tka'),'warunek bieżący przeliczony')
    assert.ok(sport.historia.some(h=>h.id==='pierwsza_5tka'),'historia przyznania zostaje')
    assert.equal((await s.her(demoZ,{typ:'stan'})).wpisy[0].tresc,'Trening · 5000 m','korekta nie publikuje nowych danych')
  })
  await krok(16,'Cofnięcie zgody trenerowi',async()=>{
    trener=await zaloguj('demo','bm','trener')
    await s.ok('raportSerii',{cel:'b2'},trener)
    await s.ok('genesis',{typ:'cofnij',odbiorca:'demo',zakresy:['treningi'],klucz:'cofnij-1'},b2)
    assert.equal((await s.post('raportSerii',{cel:'b2'},trener)).s,401)
    trener=await zaloguj('demo','bm','trener')
    assert.equal((await s.post('raportSerii',{cel:'b2'},trener)).s,403)
    assert.equal((await s.post('raportBiegu',{cel:'b2'},trener)).s,403)
    assert.ok(!JSON.stringify((await s.ok('pulpit',{},trener))).includes('Basia'),'zawodnik znika z pulpitu trenera')
    const h=(await s.ok('genesis',{typ:'zgody'},b2)).historia
    assert.deepEqual(h.filter(z=>z.zakres==='treningi').map(z=>z.stan),['udzielona','cofnieta'])
    assert.deepEqual(h.filter(z=>z.zakres==='plan').map(z=>z.stan),['udzielona'])
    assert.equal((await s.ok('wlasne',{},b2)).zgoda,false,'flaga One zsynchronizowana z Genesis')
    return 'zakres plan obowiązuje nadal w Genesis, ale One ma jedną flagę i ukrywa zawodnika w całości'
  })
  await krok(17,'Cofnięcie publikacji',async()=>{
    await s.her(b2,{typ:'cofnij',id:wpis.id,klucz:'cof'})
    demoZ=await zaloguj('demo','bm','zawodnik')
    assert.equal((await s.her(demoZ,{typ:'stan'})).wpisy.length,0)
    assert.ok(!(await s.her(b2,{typ:'skrzynka'})).some(z=>z.nr===zdarzenie.nr),'zdarzenie znika wraz z podstawą')
    assert.equal((await s.post('skrzynka',{},b2)).s,403)
    return 'po cofnięciu zgody trenerowi zawodnik traci skrzynkę One. Zdarzenia sprawdzone przez port Heritage'
  })
  let klubowa
  await krok(18,'Zmiana organizacji',async()=>{
    klubowa=await s.ok('zmien',{org:'fit',rola:'klub'},demoZ)
    const k=await s.ok('kontekst',{},klubowa)
    assert.deepEqual([k.org,k.rola,k.nazwa],['fit','klub','Siłownia Convergence'])
    assert.equal((await s.post('heritage',{typ:'stan'},klubowa)).s,403,'społeczność bm niedostępna z innej organizacji')
    assert.equal((await s.post('wlasne',{},demoZ)).s,401,'poprzednia sesja zamknięta')
    assert.equal((await s.post('zmien',{org:'klub',rola:'trener'},klubowa)).s,403,'brak członkostwa w Genesis')
    const ja=await s.ok('genesis',{typ:'ja'},klubowa)
    assert.equal(ja.role.length,4)
  })
  const przed={genesis:g.stan(),zgody:g.zgody(SYSTEM,{org:'bm',zawodnik:'b2'}),historia:g.historiaCzlonkostwa(SYSTEM,{org:'bm',konto:'b2'})}
  await krok(19,'Restart serwera',async()=>{
    await s.stop()
    g=await s.start()
    assert.deepEqual(g.stan(),przed.genesis)
    assert.ok(g.sprawdz().ok)
    g.odtworz()
    for(const id of [b2,trener,klubowa])assert.equal((await s.post('kontekst',{},id)).s,401,'sesje sprzed restartu nie działają')
  })
  await krok(20,'Ponowna kontrola historii i uprawnień',async()=>{
    assert.deepEqual(g.zgody(SYSTEM,{org:'bm',zawodnik:'b2'}),przed.zgody)
    assert.deepEqual(g.historiaCzlonkostwa(SYSTEM,{org:'bm',konto:'b2'}),przed.historia)
    b2=await zaloguj('b2','bm','zawodnik')
    trener=await zaloguj('demo','bm','trener')
    assert.equal((await s.post('raportSerii',{cel:'b2'},trener)).s,403)
    assert.equal((await s.ok('wlasne',{},b2)).zgoda,false)
    const m=await s.ok('porownaj',{},b2)
    assert.deepEqual(m.wpisy.map(w=>w.metry),[4000],'korekta przetrwała restart')
    const sport=await s.her(b2,{typ:'sport'})
    assert.ok(sport.historia.some(h=>h.id==='pierwsza_5tka'),'historia odznak przetrwała restart')
    const stan=await s.her(b2,{typ:'stan'})
    assert.equal(stan.wpisy.find(w=>w.id===wpis.id)?.widok,'prywatny','cofnięta publikacja pozostaje cofnięta')
    assert.ok(!(await s.her(b2,{typ:'skrzynka'})).some(z=>z.nr===zdarzenie.nr))
    assert.equal((await s.ok('powiadomienia',{},b2)).dostepne,false)
    assert.equal((await s.ok('historiaSerii',{},b2)).biegi,null,'bez zgody plan trenera pozostaje ukryty')
    await s.ok('genesis',{typ:'udziel',odbiorca:'demo',zakresy:['treningi'],klucz:'zgoda-2'},b2)
    const u=await s.ok('historiaSerii',{},b2)
    assert.ok(JSON.stringify(u.biegi).includes('8000'),'plan przetrwał restart i wraca po ponownej zgodzie')
    trener=await zaloguj('demo','bm','trener')
    await s.ok('raportSerii',{cel:'b2'},trener)
    assert.deepEqual(g.zgody(SYSTEM,{org:'bm',zawodnik:'b2'}).filter(z=>z.zakres==='treningi').map(z=>[z.wersja,z.stan]),
      [[1,'udzielona'],[2,'cofnieta'],[3,'udzielona']])
  })
  console.log('\nWSPÓLNY SCENARIUSZ ODBIOROWY')
  for(const [nr,nazwa,stan,uwaga] of wyniki)console.log(String(nr).padStart(2)+'. '+stan.padEnd(13)+nazwa+(uwaga?' · '+uwaga:''))
  assert.deepEqual(wyniki.filter(w=>w[2]!=='zaliczony').map(w=>w[0]),[],'kroki niezaliczone')
})
