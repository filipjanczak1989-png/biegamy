// Wiesław w laboratoryjnym One, od strony HTTP (Operation Wiesław Alive, etap 1). Dane wyłącznie syntetyczne, bez modeli.
// Silnik ma własne próby w czeslaw.test.mjs, a izolację między osobami sprawdza odbiór 16 w privacy-odbior.test.mjs.
// Tu: polecenia serwera, miejsca rozmowy, rewizja, retencja i to, że poza laboratorium poleceń nie ma.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readdirSync,readFileSync} from 'node:fs'
import {dirname,basename,join} from 'node:path'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {serwer} from './serwer.mjs'
import {ROLE} from './genesis/genesis.mjs'
import {POLECENIA_CZESLAWA,MIEJSCA,mostCzeslawa} from './czeslaw-most.mjs'
import {RETENCJA} from './czeslaw/pamiec.mjs'

const NR=n=>String(n).padStart(32,'0'),DOBA=86400000
async function uklad(t){
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,ania=await x.wejdz('ania')
  await s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:8000,czas:2700,wersja:0,potwierdzam:true},ania)
  await s.ok('zapiszStart',{id:NR(1),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:10000,cel:2700},ania)
  await s.ok('zapiszRekord',{dystans:'10 km',wersja:0,czas:2800,dzien:'2026-10-04'},ania)
  return {x,s,ania}
}

test('okno rozmowy: start zależy od roli i miejsca, a rozmowa z kalendarza, treningu, profilu i panelu trenera odpowiada z danych pytającego',async t=>{
  const {x,s,ania}=await uklad(t)
  const start=await s.ok('czeslawStart',{miejsce:'ogolne'},ania)
  assert.deepEqual(Object.keys(start).sort(),['historia','miejsce','odprawa','osobowosc','pamiec','podpowiedzi','powitanie','propozycje','wyjasnienie'])
  assert.deepEqual([start.osobowosc,start.pamiec,start.historia,start.propozycje,start.wyjasnienie],['asystent',true,[],[],null])
  // Każda podpowiedź z każdego miejsca ma odpowiedź lokalną: okno nigdy nie proponuje pytania, na które Wiesław nie umie odpowiedzieć.
  for(const [sesja,miejsca] of [[ania,['ogolne','kalendarz','trening','profil']],[await x.wejdz('piotr','trener'),['ogolne','panel']],[await s.zaloguj('ewa','bm','wlasciciel'),['ogolne']]])for(const miejsce of miejsca){
    const p=await s.ok('czeslawStart',{miejsce},sesja)
    assert.equal(p.miejsce,miejsce)
    assert.ok(p.podpowiedzi.length>0,miejsce)
    for(const tekst of p.podpowiedzi){
      const w=await s.ok('czeslaw',{tekst,miejsce},sesja)
      assert.equal(w.zrodlo,'lokalna',p.osobowosc+'/'+miejsce+': '+tekst)
      assert.ok(typeof w.tresc==='string'&&w.tresc.length>0)
    }
  }
  assert.match((await s.ok('czeslaw',{tekst:'Kiedy mam start?',miejsce:'profil'},ania)).tresc,/Bieg Wiosny, 2027-03-21, 10 km/)
  assert.match((await s.ok('czeslaw',{tekst:'Jakie mam rekordy?',miejsce:'profil'},ania)).tresc,/10 km/)
  // Pytanie bez rozpoznanego tematu dostaje odpowiedź właściwą dla miejsca, a nie zgadywankę.
  const zMiejsca=Object.fromEntries(await Promise.all(['kalendarz','trening','profil'].map(async m=>[m,(await s.ok('czeslaw',{tekst:'hm',miejsce:m},ania)).tresc])))
  assert.match(zMiejsca.kalendarz,/plan/i)
  assert.match(zMiejsca.trening,/8 km/)
  assert.match(zMiejsca.profil,/10 km/)
  // Pusty dziennik to też odpowiedź z danych: podpowiedź z okna nie kończy się na „nie wiem”.
  const ela=await x.wejdz('ela')
  assert.deepEqual(await s.ok('czeslaw',{tekst:'Jak wyglądał ostatni trening?',miejsce:'trening'},ela),{tresc:'W dzienniku nie masz jeszcze żadnego treningu.',zrodlo:'lokalna'})
  // Trener: w pamięci zostaje tylko rozmowa, w której nie pada żaden zawodnik. Tu każda odpowiedź mówi o zespole, więc historia jest pusta.
  const piotr=await x.wejdz('piotr','trener'),sp=await s.ok('czeslawStart',{miejsce:'panel'},piotr)
  assert.deepEqual([sp.osobowosc,sp.pamiec],['trener','ogolna'])
  const pamietane=(await s.ok('czeslawHistoria',{},piotr)).wpisy.map(w=>w.tekst)
  assert.ok(pamietane.includes('Nikt nie czeka na Twoją odpowiedź.'),'odpowiedź bez osób zostaje w pamięci ogólnej')
  assert.doesNotMatch(pamietane.join(' '),/Konto|ania|ela/i,'w pamięci trenera nie ma żadnego zawodnika')
  // Miejsce to wyłącznie podpowiedź dla odpowiedzi: zawodnik nie dostanie panelu trenera, podając jego nazwę.
  const obce=await s.ok('czeslawStart',{miejsce:'panel'},ania)
  assert.deepEqual([obce.osobowosc,obce.podpowiedzi],['asystent',start.podpowiedzi])
  assert.doesNotMatch((await s.ok('czeslaw',{tekst:'Kto wymaga uwagi?',miejsce:'panel'},ania)).tresc,/Ela|ela|Piotr/)
})

test('polecenia: ścisłe pola, nieznane miejsce i brak sesji są odrzucane; nieaktualna rewizja zatrzymuje każde polecenie Wiesława',async t=>{
  const {s,ania}=await uklad(t)
  for(const [typ,q] of [['czeslawStart',{}],['czeslawStart',{miejsce:'kuchnia'}],['czeslawStart',{miejsce:'ogolne',osobowosc:'trener'}],['czeslaw',{tekst:'Kiedy mam start?'}],
    ['czeslaw',{tekst:'Kiedy mam start?',miejsce:'ogolne',osobowosc:'trener'}],['czeslaw',{tekst:'',miejsce:'ogolne'}],['czeslaw',{tekst:'x'.repeat(1001),miejsce:'ogolne'}],['czeslaw',{tekst:7,miejsce:'ogolne'}],
    ['czeslawHistoria',{konto:'ela'}],['czeslawPropozycje',{konto:'ela'}],['czeslawZapomnij',{}],['czeslawZapomnij',{potwierdzam:'tak'}],['czeslawZapomnij',{ostroznosc:true}],['czeslawZapomnij',{potwierdzam:true,ostroznosc:'tak'}],['czeslawZatwierdz',{}],['czeslawOdrzuc',{id:NR(1),konto:'ela'}],
    ['czeslawZaproponuj',{narzedzie:'dodaj-start'}],['czeslawZaproponuj',{narzedzie:'dodaj-start',dane:{nazwa:'X',dzien:'2027-05-01',metry:5000,konto:'ela'}}]])
    assert.equal((await s.post(typ,q,ania)).s,400,typ+' '+JSON.stringify(q).slice(0,80))
  // Narzędzia spoza listy nie ma: Wiesław nie zaproponuje niczego, czego nie opisano w czeslaw/narzedzia.mjs.
  for(const narzedzie of ['usun-konto','zmien','nadajRole'])assert.equal((await s.post('czeslawZaproponuj',{narzedzie,dane:{}},ania)).s,404,narzedzie)
  for(const typ of POLECENIA_CZESLAWA){
    assert.ok([401,403].includes((await s.surowe(typ,{},'0'.repeat(64),0)).s),typ+' bez sesji')
    assert.equal((await s.surowe(typ,typ==='czeslawStart'?{miejsce:'ogolne'}:{},ania,-1)).s,409,typ+' ze starą rewizją')
  }
  assert.deepEqual((await s.ok('czeslawHistoria',{},ania)).wpisy,[],'odrzucone polecenia niczego nie zapisały')
})

test('propozycja przez HTTP: zapis powstaje dopiero po zatwierdzeniu, poleceniem serwera i z uprawnieniami sesji; drugi raz się nie wykona',async t=>{
  const {x,s,ania}=await uklad(t)
  const {id,opis}=await s.ok('czeslawZaproponuj',{narzedzie:'dodaj-start',dane:{nazwa:'Dycha Majowa',dzien:'2027-05-01',metry:10000}},ania)
  assert.equal(opis,'Dodać do Twoich startów: Dycha Majowa, 2027-05-01, 10 km.')
  const starty=async()=>JSON.stringify(await s.ok('mojeStarty',{},ania))
  assert.doesNotMatch(await starty(),/Dycha Majowa/)
  assert.deepEqual((await s.ok('czeslawStart',{miejsce:'ogolne'},ania)).propozycje.map(p=>p.id),[id])
  await s.ok('czeslawZatwierdz',{id},ania)
  assert.match(await starty(),/Dycha Majowa/)
  assert.equal((await s.post('czeslawZatwierdz',{id},ania)).s,409)
  assert.equal((await s.post('czeslawOdrzuc',{id},ania)).s,409)
  assert.equal((await s.post('czeslawZatwierdz',{id:NR(9)},ania)).s,404)
  assert.equal((await starty()).match(/Dycha Majowa/g).length,1)
  // Odrzucona propozycja nie zostawia zapisu. Wygasłą serwer kasuje sam przy pierwszym żądaniu po terminie, więc już jej nie ma.
  const druga=await s.ok('czeslawZaproponuj',{narzedzie:'dodaj-start',dane:{nazwa:'Piątka Letnia',dzien:'2027-07-01',metry:5000}},ania)
  await s.ok('czeslawOdrzuc',{id:druga.id},ania)
  const trzecia=await s.ok('czeslawZaproponuj',{narzedzie:'dodaj-start',dane:{nazwa:'Start Wygasły',dzien:'2027-08-01',metry:5000}},ania)
  x.czas(utc('2026-12-25T12:00:00Z')+DOBA+1)
  assert.equal((await s.post('czeslawZatwierdz',{id:trzecia.id},await x.wejdz('ania'))).s,404)
  assert.doesNotMatch(await s.ok('mojeStarty',{},await x.wejdz('ania')).then(JSON.stringify),/Piątka Letnia|Start Wygasły/)
  // Retencja: rozstrzygnięte i wygasłe propozycje znikają z bazy przy pierwszej nowej propozycji po 30 dniach. Zatwierdzony start zostaje.
  const wBazie=()=>{const db=new DatabaseSync(s.pliki.klub,{readOnly:true});try{return db.prepare('SELECT opis FROM czeslaw_propozycje ORDER BY utworzono').all().map(w=>w.opis)}finally{db.close()}}
  assert.deepEqual(wBazie().map(o=>o.match(/: (.*?),/)[1]),['Dycha Majowa','Piątka Letnia'],'nierozstrzygnięta propozycja zniknęła po dobie')
  x.czas(utc('2026-12-25T12:00:00Z')+31*DOBA)
  const pozniej=await x.wejdz('ania')
  await s.ok('czeslawZaproponuj',{narzedzie:'dodaj-start',dane:{nazwa:'Start Nowy',dzien:'2027-09-01',metry:5000}},pozniej)
  assert.deepEqual(wBazie(),['Dodać do Twoich startów: Start Nowy, 2027-09-01, 5 km.'])
  assert.match(JSON.stringify(await s.ok('mojeStarty',{},pozniej)),/Dycha Majowa/)
})

test('pamięć przez HTTP: rozmowa wraca po restarcie, znika na żądanie i po okresie retencji, także z pliku bazy',async t=>{
  const {x,s,ania}=await uklad(t)
  x.czas(utc('2026-12-25T12:00:00Z'))
  let a=await x.wejdz('ania')
  await s.ok('czeslaw',{tekst:'Kiedy mam start? PYTANIE-PIERWSZE',miejsce:'kalendarz'},a)
  await x.restart()
  a=await x.wejdz('ania')
  const po=await s.ok('czeslawStart',{miejsce:'ogolne'},a)
  assert.deepEqual(po.historia.map(w=>w.kto),['czlowiek','czeslaw'])
  assert.match(po.historia[0].tekst,/PYTANIE-PIERWSZE/)
  assert.deepEqual(Object.keys(po.historia[0]).sort(),['czas','kto','tekst','zrodlo'])
  // Usunięcie na żądanie: znika z odpowiedzi, z tabeli i z bajtów pliku (także dziennika WAL).
  const wPliku=co=>readdirSync(dirname(s.pliki.klub)).filter(n=>n.startsWith(basename(s.pliki.klub))&&readFileSync(join(dirname(s.pliki.klub),n)).toString('latin1').includes(co))
  assert.deepEqual(wPliku('PYTANIE-PIERWSZE'),[basename(s.pliki.klub)],'kontrola dodatnia: przed usunięciem treść jest w pliku')
  assert.deepEqual(await s.ok('czeslawZapomnij',{potwierdzam:true},a),{usunieto:2})
  assert.deepEqual((await s.ok('czeslawHistoria',{},a)).wpisy,[])
  const wBazie=()=>{const db=new DatabaseSync(s.pliki.klub,{readOnly:true});try{return db.prepare('SELECT tekst FROM czeslaw_rozmowy').all().map(w=>w.tekst)}finally{db.close()}}
  assert.deepEqual(wBazie(),[])
  assert.deepEqual(wPliku('PYTANIE-PIERWSZE'),[],'usunięta rozmowa została w pliku bazy')
  // Retencja bez aktywności tej osoby: po terminie wystarczy dowolne żądanie kogokolwiek (tu: nieudane, bez sesji), żeby rozmowa
  // zniknęła z pliku bazy. Ania niczego nie zrobiła.
  await s.ok('czeslaw',{tekst:'Jakie mam rekordy? PYTANIE-STARE',miejsce:'profil'},a)
  x.czas(utc('2026-12-25T12:00:00Z')+RETENCJA-1)
  await s.surowe('kontekst',{},'0'.repeat(64),0)
  assert.ok(wBazie().some(w=>/PYTANIE-STARE/.test(w)),'milisekundę przed terminem rozmowa jeszcze jest')
  x.czas(utc('2026-12-25T12:00:00Z')+RETENCJA+60000)
  await s.surowe('kontekst',{},'0'.repeat(64),0)
  assert.deepEqual(wBazie(),[],'rozmowa została w bazie po terminie')
  assert.deepEqual(wPliku('PYTANIE-STARE'),[],'przeterminowana rozmowa została w pliku bazy')
  a=await x.wejdz('ania')
  assert.deepEqual((await s.ok('czeslawHistoria',{},a)).wpisy,[])
  await s.ok('czeslaw',{tekst:'Kiedy mam start? PYTANIE-NOWE',miejsce:'ogolne'},a)
  assert.ok(wBazie().some(w=>/PYTANIE-NOWE/.test(w)))
})

test('poza laboratorium Wiesława nie ma: serwer bez tożsamości laboratoryjnej nie zna jego poleceń, strony ani znacznika w HTML',async t=>{
  const http=serwer().listen(0,'127.0.0.1')
  t.after(()=>new Promise(r=>http.close(r)))
  await new Promise(r=>http.once('listening',r))
  const origin='http://127.0.0.1:'+http.address().port
  for(const typ of POLECENIA_CZESLAWA){
    const r=await fetch(origin+'/v1',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({typ,q:{miejsce:'ogolne'},sesja:'0'.repeat(64),rewizja:0})})
    assert.ok(r.status>=400&&r.status<500,typ+': '+r.status)
    assert.doesNotMatch(await r.text(),/Wiesław|osobowosc|powitanie/)
  }
  assert.doesNotMatch(await (await fetch(origin+'/')).text(),/data-czeslaw/)
  assert.deepEqual([...MIEJSCA],['ogolne','kalendarz','trening','profil','panel','zawodnik','studio'])
})

test('pytanie z panelu klubu ma swoje miejsce: skrót na karcie Wiesława dostaje odpowiedź każdej roli, a nie błąd żądania',async t=>{
  const x=await swiat(t),{s}=x
  for(const [kto,rola] of [['ania','zawodnik'],['piotr','trener'],['ewa','wlasciciel']]){
    const u=await x.wejdz(kto,rola)
    assert.equal((await s.ok('czeslawStart',{miejsce:'studio'},u)).miejsce,'studio',kto)
    assert.ok((await s.ok('czeslaw',{tekst:'Jak idzie dziś w klubie?',miejsce:'studio'},u)).tresc.length>10,kto)
  }
})

test('rola wyznacza osobowość i pamięć: ta sama osoba jako trener nie widzi w oknie swojej rozmowy zawodnika, a rola bez osobowości nie ma Wiesława',async t=>{
  const {x,s,ania}=await uklad(t)
  await s.ok('czeslaw',{tekst:'Kiedy mam start? ROZMOWA-ZAWODNICZKI',miejsce:'ogolne'},ania)
  // Ania dostaje w tej samej organizacji drugą rolę. Rozmowa należy do osobowości asystenta, nie do konta w ogóle.
  x.g.nadajRole('ewa',{org:'bm',konto:'ania',rola:'trener'})
  const jakoTrener=await x.wejdz('ania','trener'),st=await s.ok('czeslawStart',{miejsce:'panel'},jakoTrener)
  assert.deepEqual([st.osobowosc,st.pamiec,st.historia],['trener','ogolna',[]])
  assert.deepEqual((await s.ok('czeslawHistoria',{},jakoTrener)).wpisy,[])
  assert.match(JSON.stringify((await s.ok('czeslawStart',{miejsce:'ogolne'},await x.wejdz('ania'))).historia),/ROZMOWA-ZAWODNICZKI/)
  // Role, dla których nie ma osobowości, dostają odmowę, a nie błąd serwera ani cudzą osobowość.
  for(const rola of ROLE.filter(r=>!['zawodnik','trener','wlasciciel','pracownik','operator'].includes(r))){
    x.g.nadajRole('ewa',{org:'bm',konto:'ela',rola})
    const sesja=await x.wejdz('ela',rola)
    for(const [typ,q] of [['czeslawStart',{miejsce:'ogolne'}],['czeslaw',{tekst:'Kiedy mam start?',miejsce:'ogolne'}],['czeslawHistoria',{}]])assert.equal((await s.post(typ,q,sesja)).s,403,rola+' '+typ)
  }
})


test('wolny pierwszy odczyt zespołu: odprawa trenera czeka na niego, a gdy nie zdąży, serwer mówi „za chwilę”, a nie „błąd”',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,piotr=await x.wejdz('piotr','trener'),dalej=globalThis.fetch
  t.after(()=>{globalThis.fetch=dalej})
  const szybka=await s.ok('czeslawStart',{miejsce:'panel'},piotr)
  let wolne=0
  // Ponad cztery sekundy, czyli więcej niż dawny limit. Tak liczy się pierwszy raz duży zespół na wolnym komputerze.
  globalThis.fetch=async(adres,o)=>{
    if(typeof o?.body==='string'&&/"typ":"porannyBrief"/.test(o.body)&&o.signal){wolne++;await new Promise(r=>setTimeout(r,4300))}
    return dalej(adres,o)
  }
  assert.deepEqual((await s.ok('czeslawStart',{miejsce:'panel'},piotr)).odprawa.czesci,szybka.odprawa.czesci)
  assert.ok(wolne>0,'odprawa czyta poranny przegląd')
  globalThis.fetch=dalej
  // Odczyt, który nie kończy się wcale: kod 503, a nie wyjątek serwera.
  const http=(await import('node:http')).createServer(()=>{}).listen(0,'127.0.0.1')
  await new Promise(r=>http.once('listening',r))
  t.after(()=>{http.closeAllConnections();http.close()})
  const u={id:'x',rewizja:1,adres:'http://127.0.0.1:'+http.address().port},most=mostCzeslawa({czeslaw:({wykonaj})=>({sprzataj(){},propozycje:u=>wykonaj(u,'porannyBrief',{})})},{krotki:40,dlugi:120})
  await assert.rejects(most.polecenie('czeslawPropozycje',u,{}),{kod:503})
})
