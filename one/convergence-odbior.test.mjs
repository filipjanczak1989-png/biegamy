import test from 'node:test'
import assert from 'node:assert/strict'
import {SYSTEM} from './genesis/genesis.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'
import {okrazenia,zlecenie,plik,zatwierdzenie,METRY,CZAS,DOPUSZCZENIE} from './convergence/fit-probny.mjs'

// Wspólny scenariusz odbiorowy: jeden proces HTTP, jedna sesja, rzeczywiste moduły Genesis, One
// i Heritage, nowe konta, dane wyłącznie syntetyczne. Bieg pochodzi z pliku FIT zatwierdzonego przez
// rzeczywisty port One. Bramka FIT jest otwarta tylko dla organizacji syntetycznych, dlatego główna
// organizacja scenariusza jest jedną z nich: zakłada ją i dopuszcza operator. Krok 18 sprawdza w tym
// samym procesie, że w zwykłej nowej organizacji ta sama operacja jest odrzucana.
// Krok niezaliczony pozostaje niezaliczony w tabeli wyników i w asercji końcowej.
const ORG='bm'
test('wspólny scenariusz odbiorowy · 20 kroków, organizacja syntetyczna i nowe konta',async t=>{
  t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-23T17:00:00Z')})
  const START=Date.parse('2026-12-23T07:00:00Z')
  const s=srodowisko(t)
  const wyniki=[]
  async function krok(nr,nazwa,fn){
    try{
      const w=await fn()
      wyniki.push([nr,nazwa,w?.czesciowy?'częściowy':'zaliczony',w?.czesciowy??w??''])
    }catch(e){wyniki.push([nr,nazwa,'NIEZALICZONY',String(e.message).replace(/\s+/g,' ').slice(0,260)])}
  }
  let g=await s.start()
  let trener,ania,ela,wpis,zdarzenie,fit
  const {zaloguj}=s
  const jutro='2026-12-24'

  await krok(1,'Utworzenie organizacji',()=>{
    for(const id of ['tomasz','marta','op'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
    g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'})
    g.utworzOrganizacje('op',{id:ORG,nazwa:'Biegi Górka',wlasciciel:'tomasz'})
    g.nadajRole('tomasz',{org:ORG,konto:'tomasz',rola:'trener'})
    assert.throws(()=>g.dopusc('tomasz',{org:ORG,...DOPUSZCZENIE}),e=>e.kod===403,'właściciel sam nie otworzy bramki FIT')
    g.dopusc('op',{org:ORG,...DOPUSZCZENIE})
    assert.deepEqual(g.zalozOrganizacje('marta',{id:'rzeka',nazwa:'Klub Rzeka',trener:true}),{powtorzenie:false,zdarzenia:3},
      'solo trener sam zakłada organizację i zostaje właścicielem')
    assert.deepEqual(g.spis(SYSTEM).organizacje,[ORG,'rzeka'])
    assert.deepEqual([ORG,'rzeka'].map(o=>g.dopuszczenia(SYSTEM,o).length),[1,0],'nowa organizacja nie dostaje dopuszczenia')
    return 'organizacja syntetyczna z listy bramki FIT, dopuszczona przez operatora. Druga założona samodzielnie, bez dopuszczenia'
  })
  await krok(2,'Utworzenie kont',()=>{
    g.utworzKonto('op',{id:'ania',nazwa:'Ania Nowa'})
    g.utworzKonto('op',{id:'ela',nazwa:'Ela Nowa'})
    assert.deepEqual(g.kontekst('ania').role,[])
  })
  await krok(3,'Nadanie ról',()=>{
    for(const konto of ['ania','ela'])g.nadajRole('tomasz',{org:ORG,konto,rola:'zawodnik'})
    g.nadajRole('marta',{org:'rzeka',konto:'ania',rola:'zawodnik'})
    assert.deepEqual(g.kontekst('ania').role,[{org:ORG,rola:'zawodnik'},{org:'rzeka',rola:'zawodnik'}])
  })
  await krok(4,'Nawiązanie relacji trenerskiej',()=>{
    g.polaczZTrenerem('tomasz',{org:ORG,zawodnik:'ania',trener:'tomasz'})
    assert.deepEqual(g.trenerzy('ania',{org:ORG,zawodnik:'ania'}),['tomasz'])
    assert.equal(g.moze({konto:'tomasz',org:ORG,rola:'wlasciciel',akcja:'podopieczny.czytaj',cel:'ania',zakres:'treningi'}).ok,false)
  })
  await krok(5,'Udzielenie ograniczonej zgody',async()=>{
    ania=await zaloguj('ania',ORG,'zawodnik')
    trener=await zaloguj('tomasz',ORG,'trener')
    assert.equal((await s.ok('wlasne',{},ania)).nazwa,'Ania Nowa')
    assert.equal((await s.post('raportSerii',{cel:'ania'},trener)).s,403,'bez zgody trener nie widzi nic')
    assert.ok(!JSON.stringify(await s.ok('pulpit',{},trener)).includes('Ania'))
    await s.ok('genesis',{typ:'udziel',odbiorca:'tomasz',zakresy:['plan','treningi'],klucz:'zgoda-1'},ania)
    assert.equal((await s.post('raportSerii',{cel:'ania'},trener)).s,401,'sesja trenera sprzed zgody jest zamykana')
    trener=await zaloguj('tomasz',ORG,'trener')
    await s.ok('raportSerii',{cel:'ania'},trener)
    const z=(await s.ok('genesis',{typ:'zgody'},ania)).trenerzy[0].zakresy
    assert.deepEqual(z,{plan:true,treningi:true,tetno:false,odczucia:false,zywienie:false,regeneracja:false,bol:false,wizyty:false})
  })
  await krok(6,'Przygotowanie planu treningowego',async()=>{
    await s.ok('zlecBieg',zlecenie('ania','2026-12-23'),trener)
    await s.ok('zlecBieg',{cel:'ania',data:jutro,typ:'Spokojny bieg',metry:8000,id:null,wersja:1},trener)
    const plan=(await s.ok('historiaSerii',{},ania)).biegi.plan
    assert.deepEqual(plan.map(b=>[b.data,b.typ,b.metry]),[['2026-12-23','Interwały',METRY],[jutro,'Spokojny bieg',8000]],'zawodniczka widzi oba zlecone biegi')
  })
  await krok(7,'Rejestracja aktywności',async()=>{
    const q=plik(okrazenia(START))
    assert.deepEqual([(await s.ok('importFit',q,ania)).powtorzenie,(await s.ok('importFit',q,ania)).powtorzenie],[false,true])
    const wpisy=(await s.ok('rejestrFit',{},ania)).wpisy
    assert.equal(wpisy.length,1)
    fit=wpisy[0]
    assert.deepEqual([fit.metry,fit.plan,fit.wersja,fit.aktywna],[METRY,1,1,true])
    assert.deepEqual((await s.ok('porownaj',{},ania)).wpisy,[],'sam import nie jest jeszcze aktywnością w dzienniku')
    assert.deepEqual((await s.her(ania,{typ:'sport'})).biegi,[],'i nie zasila odznak')
  })
  await krok(8,'Zatwierdzenie aktywności',async()=>{
    const q=zatwierdzenie(fit,'f1')
    assert.equal((await s.post('heritage',q,trener)).s,403,'trener nie zatwierdza za zawodniczkę')
    assert.equal((await s.post('heritage',{...q,metry:20000},ania)).s,400,'pomiaru nie da się podać w żądaniu')
    const decyzja=await s.her(ania,q)
    assert.deepEqual(decyzja,{stan:'zatwierdzona',dziennik:1})
    assert.deepEqual(await s.her(ania,q),decyzja,'ponowienie zwraca tę samą decyzję')
    return 'rzeczywisty port One (bramka-fit.mjs), HTTP 200'
  })
  await krok(9,'Aktualizacja dziennika',async()=>{
    const m=await s.ok('porownaj',{},ania)
    assert.deepEqual(m.wpisy.map(w=>[w.dostawca,w.id,w.metry,w.czas,w.dzien]),[['fit',fit.id,METRY,CZAS,'2026-12-23']])
    assert.deepEqual((await s.ok('raportBiegu',{cel:'ania'},trener)).wpisy.map(w=>w.metry),[METRY])
    const [zlecony]=(await s.ok('historiaSerii',{},ania)).realizacja
    assert.deepEqual([zlecony.wykonanie.dostawca,zlecony.wykonanie.procent],['fit',100],'plan rozliczony zatwierdzonym biegiem')
  })
  await krok(10,'Ocena odznak',async()=>{
    const sport=await s.her(ania,{typ:'sport'})
    for(const id of ['pierwsza_5tka','pierwsze_10km','dwucyfrowy']){
      assert.ok(sport.spelnione.includes(id)&&sport.historia.some(h=>h.id===id&&h.stan==='ważna'),id)
    }
  })
  await krok(11,'Aktualizacja celu',async()=>{
    assert.equal((await s.post('heritage',{typ:'cele',metry:99000,sekundy:3600,dni:3,klucz:'c0'},ania)).s,400,'dystansu celu nie ustala Heritage')
    await s.her(ania,{typ:'profil',nazwa:'Ania',widok:'publiczny',klucz:'p'})
    await s.her(ania,{typ:'cele',sekundy:1500,dni:1,klucz:'c1'})
    assert.deepEqual((await s.her(ania,{typ:'stan'})).cele,{sekundy:1500,dni:1},'cel czasu i regularności zapisany w tabeli One')
    await s.her(ania,{typ:'cele',sekundy:3000,dni:2,klucz:'c2'})
    assert.deepEqual((await s.her(ania,{typ:'stan'})).cele,{sekundy:3000,dni:2},'cel zaktualizowany')
    assert.equal((await s.post('heritage',{typ:'cele',sekundy:900,dni:2,klucz:'c2'},ania)).s,409,'ten sam klucz z inną treścią')
    const {post,celOne,celImportu}=await s.her(ania,{typ:'sport'})
    assert.deepEqual([celOne,post.dystans.suma,post.dystans.procent,celImportu.suma],[30000,METRY,40,METRY],'zatwierdzony bieg zasila cel tygodnia')
    assert.deepEqual([post.czas,post.regularnosc],[{wynik:CZAS,cel:3000,osiagnieto:true},{wynik:1,cel:2,osiagnieto:false}])
    // Dystans ustala właścicielka profilu w One. Heritage widzi go od razu, a powtórka i stary ekran nie zapiszą nic drugi raz.
    const {wersjaCelu}=await s.ok('wlasne',{},ania)
    const nowy=await s.ok('celTygodnia',{metry:48000,wersja:wersjaCelu},ania)
    assert.deepEqual([nowy.metry,nowy.historia.map(([,m])=>m)],[48000,[30000,48000]])
    assert.deepEqual((await s.ok('celTygodnia',{metry:48000,wersja:wersjaCelu},ania)).wersja,nowy.wersja,'powtórka po utraconej odpowiedzi')
    assert.equal((await s.post('celTygodnia',{metry:20000,wersja:wersjaCelu},ania)).s,409,'zmiana ze starego ekranu')
    assert.equal((await s.post('celTygodnia',{metry:20000,wersja:nowy.wersja},trener)).s,403,'trener nie ustala cudzego celu')
    const po=await s.her(ania,{typ:'sport'})
    assert.deepEqual([po.celOne,po.post.dystans.suma,po.post.dystans.procent],[48000,METRY,25])
  })
  await krok(12,'Świadome udostępnienie treningu',async()=>{
    ela=await zaloguj('ela',ORG,'zawodnik')
    await s.her(ela,{typ:'profil',nazwa:'Ela',widok:'publiczny',klucz:'p'})
    await s.her(ania,{typ:'zapros',id:'ela',klucz:'z'})
    await s.her(ela,{typ:'akceptuj',id:'ania',klucz:'a'})
    const sport=await s.her(ania,{typ:'sport'})
    const q={typ:'udostepnij',id:sport.biegi[0].id,wersja:sport.wersja,widok:'znajomi',pola:'dystans',klucz:'u1'}
    assert.notEqual((await s.post('heritage',{...q,zgoda:false},ania)).s,200,'bez zgody nie ma publikacji')
    await s.her(ania,{...q,zgoda:true})
    wpis=(await s.her(ela,{typ:'stan'})).wpisy[0]
    assert.equal(wpis.tresc,'Trening · '+(METRY/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km')
  })
  await krok(13,'Komentarz znajomego',async()=>{
    // Druga zawodniczka przechodzi starszą drogę: próbny import One i decyzja o duplikacie.
    await s.ok('importuj',{},ela)
    assert.equal((await s.post('heritage',{typ:'sport'},ela)).s,409,'nierozstrzygnięta aktywność nie zasila odznak')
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
    // Poprawiony plik: krótsza rozgrzewka, razem 9500 m. Do nowej decyzji obowiązuje poprzedni wpis.
    const krocej=l=>{l[0][3]=50000;return l}
    await s.ok('importFit',plik(okrazenia(START,krocej),{nr:13,id:fit.id}),ania)
    assert.equal((await s.her(ania,{typ:'sport'})).biegi[0].metry,METRY)
    assert.equal((await s.post('heritage',zatwierdzenie(fit,'f1',{wersja:2}),ania)).s,409,'korekta wymaga nowego klucza')
    assert.deepEqual(await s.her(ania,zatwierdzenie(fit,'f2',{wersja:2})),{stan:'zatwierdzona',dziennik:2})
    assert.deepEqual((await s.ok('porownaj',{},ania)).wpisy.map(w=>w.metry),[9500])
    const sport=await s.her(ania,{typ:'sport'})
    assert.equal(sport.biegi[0].metry,9500)
    assert.ok(!sport.spelnione.includes('dwucyfrowy'),'warunek bieżący przeliczony')
    assert.ok(sport.historia.some(h=>h.id==='dwucyfrowy'),'historia przyznania zostaje')
    assert.equal((await s.her(ela,{typ:'stan'})).wpisy[0].tresc,'Trening · '+(METRY/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km','korekta nie publikuje nowych danych')
  })
  await krok(16,'Cofnięcie zgody trenerowi',async()=>{
    trener=await zaloguj('tomasz',ORG,'trener')
    await s.ok('raportSerii',{cel:'ania'},trener)
    await s.ok('genesis',{typ:'cofnij',odbiorca:'tomasz',zakresy:['treningi'],klucz:'cofnij-1'},ania)
    assert.equal((await s.post('raportSerii',{cel:'ania'},trener)).s,401)
    trener=await zaloguj('tomasz',ORG,'trener')
    for(const typ of ['raportSerii','raportBiegu','historiaSerii'])assert.equal((await s.post(typ,{cel:'ania'},trener)).s,403,typ)
    await s.ok('decyzjePlanu',{cel:'ania'},trener)
    await s.ok('zlecBieg',{cel:'ania',data:jutro,typ:'Rytmy',metry:6000,id:null,wersja:2},trener)
    const plan=JSON.stringify((await s.ok('historiaSerii',{},ania)).biegi)
    assert.ok(plan.includes('8000')&&plan.includes('6000'),'zgoda na plan obowiązuje: zawodnik widzi stary i nowy bieg')
    assert.deepEqual((await s.ok('genesis',{typ:'zgody'},ania)).trenerzy[0].zakresy,{plan:true,treningi:false,tetno:false,odczucia:false,zywienie:false,regeneracja:false,bol:false,wizyty:false})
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
    assert.equal((await s.post('zmien',{org:ORG,rola:'trener'},wRzece)).s,403)
    assert.equal((await s.ok('genesis',{typ:'ja'},wRzece)).role.length,2)
    // Ta sama droga w zwykłej nowej organizacji: plan i import działają, zatwierdzenie jest odrzucane.
    g.polaczZTrenerem('marta',{org:'rzeka',zawodnik:'ania',trener:'marta'})
    wRzece=await zaloguj('ania','rzeka','zawodnik')
    await s.ok('genesis',{typ:'udziel',odbiorca:'marta',zakresy:['plan','treningi'],klucz:'zgoda-r'},wRzece)
    await s.ok('zlecBieg',zlecenie('ania','2026-12-23'),await zaloguj('marta','rzeka','trener'))
    await s.ok('importFit',plik(okrazenia(START)),wRzece)
    const [obcy]=(await s.ok('rejestrFit',{},wRzece)).wpisy
    assert.equal((await s.post('heritage',zatwierdzenie(obcy,'f1'),wRzece)).s,403,'bramka FIT zamknięta poza organizacjami syntetycznymi')
    assert.deepEqual((await s.ok('porownaj',{},wRzece)).wpisy,[])
    return 'w zwykłej nowej organizacji zatwierdzenie FIT jest odrzucane (403) i niczego nie zapisuje'
  })
  const przed={genesis:g.stan(),zgody:g.zgody(SYSTEM,{org:ORG,zawodnik:'ania'}),historia:g.historiaCzlonkostwa(SYSTEM,{org:ORG,konto:'ania'})}
  await krok(19,'Restart serwera',async()=>{
    await s.stop()
    g=await s.start()
    assert.deepEqual(g.stan(),przed.genesis)
    assert.ok(g.sprawdz().ok)
    g.odtworz()
    for(const id of [wRzece,trener,ela])assert.equal((await s.post('kontekst',{},id)).s,401,'sesje sprzed restartu nie działają')
  })
  await krok(20,'Ponowna kontrola historii i uprawnień',async()=>{
    assert.deepEqual(g.zgody(SYSTEM,{org:ORG,zawodnik:'ania'}),przed.zgody)
    assert.deepEqual(g.historiaCzlonkostwa(SYSTEM,{org:ORG,konto:'ania'}),przed.historia)
    ania=await zaloguj('ania',ORG,'zawodnik')
    trener=await zaloguj('tomasz',ORG,'trener')
    ela=await zaloguj('ela',ORG,'zawodnik')
    assert.equal((await s.post('raportSerii',{cel:'ania'},trener)).s,403)
    await s.ok('decyzjePlanu',{cel:'ania'},trener)
    assert.deepEqual((await s.ok('porownaj',{},ania)).wpisy.map(w=>w.metry),[9500],'korekta przetrwała restart')
    assert.deepEqual(await s.her(ania,zatwierdzenie(fit,'f2',{wersja:2})),{stan:'zatwierdzona',dziennik:2},'decyzja przetrwała restart, bez drugiego naliczenia')
    const plan=JSON.stringify((await s.ok('historiaSerii',{},ania)).biegi)
    assert.ok(plan.includes('8000')&&plan.includes('6000'),'plan przetrwał restart')
    const sport=await s.her(ania,{typ:'sport'})
    assert.ok(sport.historia.some(h=>h.id==='dwucyfrowy'),'historia odznak przetrwała restart')
    assert.deepEqual(sport.biegi.map(b=>[b.metry,b.sekundy]),[[9500,CZAS]])
    assert.equal((await s.her(ania,{typ:'stan'})).wpisy.find(w=>w.id===wpis.id)?.widok,'prywatny','cofnięta publikacja pozostaje cofnięta')
    const skrzynka=await s.ok('skrzynka',{},ania)
    assert.ok(!skrzynka.zdarzenia.some(z=>z.nr===zdarzenie.nr))
    assert.equal(skrzynka.zdarzenia.find(z=>z.typ==='Przypisano trenera').nowa,false,'stan przeczytania przetrwał restart')
    assert.equal((await s.ok('skrzynka',{},ela)).rozmowa,false)
  })
  console.log('\nWSPÓLNY SCENARIUSZ ODBIOROWY')
  for(const [nr,nazwa,stan,uwaga] of wyniki)console.log(String(nr).padStart(2)+'. '+stan.padEnd(13)+nazwa+(uwaga?' · '+uwaga:''))
  // Zamknięta bramka w zwykłej organizacji jest częścią kroku 18, nie wyjątkiem. Krok częściowy nie przechodzi.
  assert.deepEqual(wyniki.filter(w=>w[2]!=='zaliczony').map(w=>[w[0],w[2]]),[],'ocena kroków')
  assert.equal(wyniki.length,20)
})
