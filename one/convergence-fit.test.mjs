import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {decyzjaImportu} from './genesis/most-fit.mjs'
import {typBiegu} from './heritage/typ.mjs'
import {okrazenia,dluzej,zlecenie,plik,zatwierdzenie,METRY,CZAS,DOPUSZCZENIE} from './convergence/fit-probny.mjs'
import {SRODA,swiat,utc,znajomosc} from './convergence/swiat-fit.mjs'

const skrot=biegi=>biegi.map(b=>[b.metry,b.sekundy,new Date(b.utc).toISOString().slice(0,16)])

test('pełny przepływ: FIT, zatwierdzenie, dziennik, plan, cele, odznaki, społeczność, pojedynek, skrzynka',async t=>{
  const x=await swiat(t,{teraz:utc('2026-12-22T10:00:00Z')}),{s,st}=x
  let ania=await x.wejdz('ania'),ela=await x.wejdz('ela')
  await znajomosc(x,ania,ela)
  await s.her(ania,{typ:'cele',sekundy:3000,dni:1,klucz:'c'})
  const duel=(await s.her(ania,{typ:'pojedynek',id:'ela',klucz:'duel',dni:3,tryb:'km',zgoda:true})).pojedynki[0].id
  await s.her(ela,{typ:'przyjmij',klucz:'zgoda',id:duel,zgoda:true})
  x.czas(SRODA)
  ania=await x.wejdz('ania')
  ela=await x.wejdz('ela')
  const w=await x.bieg('ania',ania,utc('2026-12-23T07:00:00Z'))
  assert.deepEqual([w.metry,w.proba,w.aktywna,w.aktualna,w.dostep],[METRY,false,true,true,true])

  // Sam import niczego nie nalicza: ani w dzienniku, ani w celach, ani w odznakach.
  assert.deepEqual((await x.dziennik(ania)).wpisy,[])
  const przed=await x.sport(ania)
  assert.deepEqual([przed.biegi,przed.post.dystans.suma,przed.celImportu.suma],[[],0,0])
  assert.deepEqual(przed.spelnione,['pierwszy_kumpel','pierwszy_pojedynek'],'tylko odznaki społeczne, żadnej biegowej')
  assert.deepEqual(await s.ok('podgladFit',{id:w.id,plan:1,wersja:1},ania),{dziennik:0,stan:'nowy',kolizje:[]})

  // Zatwierdzenie z dwóch kart naraz: jedna decyzja, jeden wpis.
  const druga=await x.wejdz('ania'),q=zatwierdzenie(w,'k1')
  const odp=await Promise.all([ania,druga,ania,druga].map(id=>s.her(id,q)))
  for(const o of odp)assert.deepEqual(o,{stan:'zatwierdzona',dziennik:1})
  const d=await x.dziennik(ania)
  assert.deepEqual(d.wpisy.map(e=>[e.dostawca,e.id,e.dzien,e.metry,e.czas,e.ruch]),[['fit',w.id,'2026-12-23',METRY,CZAS,null]])
  assert.deepEqual([d.wersja,d.raport.metry,d.raport.liczba],[1,METRY,1])
  assert.ok(!Object.hasOwn(d.wpisy[0],'typ')&&d.historia[0].wersje[0].typ==='import','typ rewizji zostaje w historii, nie na wpisie')

  // Plan: zlecenie jest zrealizowane tym biegiem, u zawodniczki i u trenera ten sam wynik.
  const realizacja=(await s.ok('historiaSerii',{},ania)).realizacja
  assert.deepEqual(realizacja.map(r=>[r.data,r.plan,r.wykonanie]),[['2026-12-23',METRY,{dostawca:'fit',id:w.id,metry:METRY,procent:100,roznica:0}]])
  const piotr=await x.wejdz('piotr','trener')
  assert.deepEqual((await s.ok('raportBiegu',{cel:'ania'},piotr)).wpisy.map(e=>e.metry),[METRY])
  assert.deepEqual((await s.ok('historiaSerii',{cel:'ania'},piotr)).realizacja.map(r=>r.wykonanie.procent),[100])

  // Cele i odznaki liczone z dziennika One, w bieżącym tygodniu.
  const po=await x.sport(ania)
  assert.deepEqual(skrot(po.biegi),[[METRY,CZAS,'2026-12-23T07:00']])
  assert.deepEqual([po.post.dystans.suma,po.post.dystans.procent,po.celOne,po.celImportu.suma],[METRY,40,30000,METRY])
  assert.deepEqual([po.post.czas,po.post.regularnosc],[{wynik:CZAS,cel:3000,osiagnieto:true},{wynik:1,cel:1,osiagnieto:true}])
  assert.ok(['pierwszy_krok','pierwsza_5tka','pierwsze_10km','dwucyfrowy'].every(id=>po.spelnione.includes(id)))
  assert.ok(po.historia.every(h=>h.stan==='ważna')&&po.historia.length===po.spelnione.length)

  // Społeczność: zatwierdzenie samo nic nie publikuje. Publikuje osobna zgoda, tylko dystans.
  assert.equal((await s.her(ela,{typ:'stan'})).wpisy.length,0)
  const pub={typ:'udostepnij',id:po.biegi[0].id,wersja:po.wersja,widok:'znajomi',pola:'dystans',klucz:'u'}
  assert.notEqual(await st('heritage',{...pub,zgoda:false},ania),200)
  await s.her(ania,{...pub,zgoda:true})
  const tablica=(await s.her(ela,{typ:'stan'})).wpisy
  assert.deepEqual(tablica.map(p=>p.tresc),['Trening · 12000 m'])
  assert.ok(!JSON.stringify(tablica).includes(w.id)&&!JSON.stringify(tablica).includes(String(CZAS)),'bez identyfikatora importu i czasu')

  // Druga zawodniczka zatwierdza własny bieg i dopiero z dowodem aktywności komentuje.
  const wEla=await x.bieg('ela',ela,utc('2026-12-23T09:00:00Z'))
  assert.notEqual(wEla.id,w.id)
  assert.equal(await st('heritage',zatwierdzenie(w,'cudze'),ela),409,'cudzy identyfikator importu')
  await s.her(ela,zatwierdzenie(wEla,'k1'))
  await s.her(ela,{typ:'komentarz',id:tablica[0].id,tresc:'Brawo',klucz:'k'})
  const skrzynka=(await s.ok('skrzynka',{},ania)).zdarzenia.map(z=>z.typ)
  assert.ok(skrzynka.includes('Komentarz')&&skrzynka.includes('Zdobyta odznaka')&&skrzynka.includes('Osiągnięty cel'))

  // Pojedynek korzysta z tego samego dziennika. Wycofany import przestaje się liczyć.
  const licz=async(id,klucz)=>{const p=(await s.her(id,{typ:'przelicz',id:duel,klucz})).pojedynki[0];return [p.a,p.b]}
  assert.deepEqual(await licz(ania,'l1'),[12,12])
  await s.ok('importFit',plik(okrazenia(utc('2026-12-23T09:00:00Z')),{nr:13,id:wEla.id,wycofaj:true}),ela)
  assert.deepEqual(await licz(ania,'l2'),[12,0])

  // Restart: wszystko wraca bez ponownego naliczenia.
  const stan={dziennik:await x.dziennik(ania),biegi:po.biegi,historia:(await x.sport(ania)).historia}
  await x.restart()
  assert.equal(await st('porownaj',{},ania),401,'sesja sprzed restartu')
  ania=await x.wejdz('ania')
  assert.deepEqual(await s.her(ania,q),{stan:'zatwierdzona',dziennik:1},'ta sama decyzja pod tym samym kluczem')
  assert.deepEqual(await x.dziennik(ania),stan.dziennik)
  const sport=await x.sport(ania)
  assert.deepEqual([sport.biegi,sport.historia],[stan.biegi,stan.historia])
  assert.equal((await s.her(await x.wejdz('ela'),{typ:'stan'})).wpisy.length,1)
  assert.ok(x.g.sprawdz().ok)
})

test('wiele identyfikatorów jednego dostawcy: niezależne decyzje, tygodnie i korekty',async t=>{
  const x=await swiat(t),{s,st}=x
  let ania=await x.wejdz('ania')
  // Niedziela, poniedziałek i środa: tydzień zaczyna się w poniedziałek.
  const starty=['2026-12-20T10:00:00Z','2026-12-21T07:00:00Z','2026-12-23T07:00:00Z'].map(utc)
  const w=[]
  for(const [i,start] of starty.entries())w.push(await x.bieg('ania',ania,start,{wersja:i,plan:i+1}))
  assert.equal(new Set(w.map(e=>e.id)).size,3)
  // Zatwierdzenie w innej kolejności niż daty.
  assert.deepEqual(await s.her(ania,zatwierdzenie(w[2],'a')),{stan:'zatwierdzona',dziennik:1})
  assert.deepEqual(await s.her(ania,zatwierdzenie(w[0],'b')),{stan:'zatwierdzona',dziennik:2})
  assert.equal(await st('heritage',zatwierdzenie(w[1],'a'),ania),409,'klucz innego importu')
  assert.deepEqual(await s.her(ania,zatwierdzenie(w[1],'c')),{stan:'zatwierdzona',dziennik:3})
  const po=await x.sport(ania)
  assert.deepEqual(skrot(po.biegi).map(b=>b[2]),['2026-12-20T10:00','2026-12-21T07:00','2026-12-23T07:00'])
  assert.equal(new Set(po.biegi.map(b=>b.id)).size,3)
  assert.deepEqual([po.post.dystans.suma,po.celImportu.suma],[2*METRY,2*METRY],'cel tygodniowy liczy jeden tydzień, nie wszystkie importy')
  assert.equal(po.post.regularnosc,null)
  assert.equal(po.cele.find(c=>c.okres==='miesiac').metry,3*METRY)
  // Korekta środkowego biegu nie rusza pozostałych.
  await s.ok('importFit',plik(okrazenia(starty[1],dluzej(5)),{plan:2,nr:13,id:w[1].id}),ania)
  const przed=await x.dziennik(ania)
  await s.her(ania,zatwierdzenie(w[1],'d',{wersja:2}))
  const d=await x.dziennik(ania)
  assert.deepEqual(d.historia.map(h=>[h.id===w[1].id,h.wersje.length]).sort(),[[false,1],[false,1],[true,2]])
  for(const id of [w[0].id,w[2].id])assert.deepEqual(d.historia.find(h=>h.id===id),przed.historia.find(h=>h.id===id))
  assert.deepEqual((await x.sport(ania)).biegi.map(b=>b.metry),[METRY,METRY+5,METRY])
  // Wycofanie jednego zostawia dwa.
  await s.ok('importFit',plik(okrazenia(starty[0]),{plan:1,nr:13,id:w[0].id,wycofaj:true}),ania)
  assert.deepEqual((await x.sport(ania)).biegi.map(b=>b.metry),[METRY+5,METRY])
  const przedRestartem=await x.dziennik(ania)
  await x.restart()
  ania=await x.wejdz('ania')
  assert.deepEqual(await x.dziennik(ania),przedRestartem)
  assert.deepEqual((await x.sport(ania)).biegi.map(b=>b.metry),[METRY+5,METRY])
})

test('kolizje: żaden bieg nie liczy się dwa razy, rozstrzyga zawodniczka dla konkretnego wpisu',async t=>{
  for(const wybor of ['duplikat','osobny'])await t.test(wybor,async t=>{
    const x=await swiat(t),{s,st}=x
    let ania=await x.wejdz('ania')
    // Próbny import telefonu One zaczyna się 2026-01-01 o 07:00 UTC. FIT startuje minutę później.
    await s.ok('importuj',{},ania)
    const w=await x.bieg('ania',ania,utc('2026-01-01T07:01:00Z'))
    assert.equal(await st('heritage',zatwierdzenie(w,'k0'),ania),409,'nierozstrzygnięta para telefon i zegarek')
    await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},ania)
    assert.equal(await st('heritage',zatwierdzenie(w,'k1'),ania),409,'kolizja nie rozstrzyga się sama')
    const info=await s.ok('podgladFit',{id:w.id,plan:1,wersja:1},ania)
    assert.deepEqual([info.stan,info.dziennik,info.kolizje],['nowy',2,[{dostawca:'telefon',wpis:'proba',dzien:'2026-01-01',metry:5000}]])
    const q={id:w.id,plan:1,wersja:1,klucz:'r1',dziennik:2,wybor,dostawca:'telefon',wpis:'proba'}
    for(const [zle,kod] of [[{wpis:'inny'},409],[{dostawca:'zegarek'},409],[{dziennik:1},409],[{wybor:'zgaduj'},400],[{metry:1},400]]){
      assert.equal(await st('rozstrzygnijFit',{...q,...zle},ania),kod,JSON.stringify(zle))
    }
    assert.equal(await st('rozstrzygnijFit',q,await x.wejdz('piotr','trener')),403,'trener nie rozstrzyga za zawodniczkę')
    assert.equal(await st('rozstrzygnijFit',q,await x.wejdz('ela')),404,'cudzy plan')
    const decyzja=await s.ok('rozstrzygnijFit',q,ania)
    assert.deepEqual([decyzja.stan,decyzja.dostawca],wybor==='duplikat'?['duplikat','telefon']:['zatwierdzona','fit'])
    assert.deepEqual(await s.ok('rozstrzygnijFit',q,ania),decyzja,'ponowienie nie dopisuje')
    assert.equal(await st('rozstrzygnijFit',{...q,klucz:'r2',wybor:wybor==='duplikat'?'osobny':'duplikat'},ania),409,'decyzji nie da się odwrócić nowym kluczem')
    const oczekiwane=wybor==='duplikat'?[5000]:[5000,METRY]
    assert.deepEqual((await x.dziennik(ania)).wpisy.map(e=>e.metry),oczekiwane)
    const sport=await x.sport(ania)
    assert.deepEqual(sport.biegi.map(b=>b.metry),oczekiwane)
    assert.equal(sport.spelnione.includes('dwucyfrowy'),wybor==='osobny')
    await x.restart()
    ania=await x.wejdz('ania')
    assert.deepEqual((await x.sport(ania)).biegi.map(b=>b.metry),oczekiwane)
    assert.deepEqual(await s.ok('rozstrzygnijFit',q,ania),decyzja)
  })
})

test('korekty dystansu, czasu i daty: nowa wersja pliku wymaga nowej decyzji, Heritage liczy na nowo',async t=>{
  const x=await swiat(t),{s,st}=x
  let ania=await x.wejdz('ania')
  await znajomosc(x,ania,await x.wejdz('ela'))
  const start=utc('2026-12-23T07:00:00Z')
  const w=await x.bieg('ania',ania,start)
  await s.her(ania,zatwierdzenie(w,'v1'))
  const pierwszy=await x.sport(ania),id=pierwszy.biegi[0].id
  await s.her(ania,{typ:'udostepnij',id,wersja:pierwszy.wersja,widok:'znajomi',pola:'dystans',klucz:'u',zgoda:true})
  let nr=13,wersja=1
  async function popraw(poczatek,zmien,oczekiwane){
    const byl=skrot((await x.sport(ania)).biegi)
    await s.ok('importFit',plik(okrazenia(poczatek,zmien),{nr,id:w.id}),ania)
    nr+=13
    wersja++
    assert.deepEqual(skrot((await x.sport(ania)).biegi),byl,'przed decyzją obowiązuje poprzednia wersja')
    assert.equal((await s.ok('podgladFit',{id:w.id,plan:1,wersja},ania)).stan,'korekta')
    assert.equal(await st('heritage',zatwierdzenie(w,'v1',{wersja}),ania),409,'stary klucz')
    assert.equal(await st('heritage',zatwierdzenie(w,'stara'+wersja,{wersja:wersja-1}),ania),409,'stara wersja partii')
    assert.deepEqual(await s.her(ania,zatwierdzenie(w,'v'+wersja,{wersja})),{stan:'zatwierdzona',dziennik:wersja})
    const sport=await x.sport(ania)
    assert.deepEqual(skrot(sport.biegi),[oczekiwane])
    assert.equal(sport.biegi[0].id,id,'ten sam trening, nowa rewizja')
    return sport
  }
  await popraw(start,dluzej(3),[METRY+3,CZAS,'2026-12-23T07:00'])
  await popraw(start,dluzej(3,60),[METRY+3,CZAS+60,'2026-12-23T07:00'])
  // Przez północ: 22:30 UTC to już 23:30 w Warszawie, a 23:30 UTC to następny dzień.
  let sport=await popraw(utc('2026-12-21T23:30:00Z'),dluzej(3,60),[METRY+3,CZAS+60,'2026-12-21T23:30'])
  assert.equal((await x.dziennik(ania)).wpisy[0].dzien,'2026-12-22','dzień według Europe/Warsaw')
  assert.equal(sport.post.dystans.suma,METRY+3)
  // Do poprzedniego tygodnia: niedziela 20.12 o 22:59 UTC to 23:59 w Warszawie, godzina później to poniedziałek.
  sport=await popraw(utc('2026-12-20T22:59:00Z'),dluzej(3,60),[METRY+3,CZAS+60,'2026-12-20T22:59'])
  assert.deepEqual([(await x.dziennik(ania)).wpisy[0].dzien,sport.post.dystans.suma,sport.celImportu.suma],['2026-12-20',0,METRY+3],'bieg wyszedł z bieżącego tygodnia')
  sport=await popraw(utc('2026-12-20T23:00:00Z'),dluzej(3,60),[METRY+3,CZAS+60,'2026-12-20T23:00'])
  assert.deepEqual([(await x.dziennik(ania)).wpisy[0].dzien,sport.post.dystans.suma],['2026-12-21',METRY+3],'i wrócił o północy')
  sport=await popraw(start,dluzej(1),[METRY+1,CZAS,'2026-12-23T07:00'])
  const historia=(await x.dziennik(ania)).historia[0].wersje
  assert.deepEqual(historia.map(z=>[z.wersja,z.typ,z.metry,z.czas,z.dzien]),[[1,'import',METRY,CZAS,'2026-12-23'],[2,'korekta FIT',METRY+3,CZAS,'2026-12-23'],
    [3,'korekta FIT',METRY+3,CZAS+60,'2026-12-23'],[4,'korekta FIT',METRY+3,CZAS+60,'2026-12-22'],[5,'korekta FIT',METRY+3,CZAS+60,'2026-12-20'],
    [6,'korekta FIT',METRY+3,CZAS+60,'2026-12-21'],[7,'korekta FIT',METRY+1,CZAS,'2026-12-23']])
  assert.ok(historia.every(z=>z.nazwa===''),'każda rewizja niesie nazwę')
  assert.equal((await s.her(ania,{typ:'stan'})).wpisy[0].tresc,'Trening · 12000 m','korekta niczego nie publikuje')
  // Przyznane odznaki nie są nadawane ponownie ani odbierane. Korekta startu na porę nocną mogła dodać
  // nowe: zostają w historii zgodnie z polityką Heritage, ale nie jako bieżąco spełnione.
  assert.equal(new Set(sport.historia.map(h=>h.id)).size,sport.historia.length)
  for(const h of pierwszy.historia)assert.equal(sport.historia.find(b=>b.id===h.id)?.czas,h.czas,h.id)
  assert.ok(sport.historia.some(h=>h.id==='nocny_wojownik')&&!sport.spelnione.includes('nocny_wojownik'))
  await x.restart()
  ania=await x.wejdz('ania')
  assert.deepEqual((await x.dziennik(ania)).historia[0].wersje,historia)
  assert.deepEqual(skrot((await x.sport(ania)).biegi),[[METRY+1,CZAS,'2026-12-23T07:00']])
})

test('wycofanie: znika z wyniku i skrzynki, zostaje w historii, ponowne przyjęcie wymaga nowej decyzji',async t=>{
  const x=await swiat(t),{s,st}=x
  let ania=await x.wejdz('ania'),ela=await x.wejdz('ela')
  await znajomosc(x,ania,ela)
  const start=utc('2026-12-23T07:00:00Z'),w=await x.bieg('ania',ania,start)
  await s.her(ania,zatwierdzenie(w,'v1'))
  const sport=await x.sport(ania),odznaki=sport.historia.map(h=>h.id)
  const pub={typ:'udostepnij',id:sport.biegi[0].id,wersja:sport.wersja,widok:'znajomi',pola:'dystans',zgoda:true}
  const wpis=(await s.her(ania,{...pub,klucz:'u'})).wpisy[0].id
  assert.ok((await s.ok('skrzynka',{},ania)).zdarzenia.some(z=>z.typ==='Zdobyta odznaka'))
  await s.ok('importFit',plik(okrazenia(start),{nr:13,id:w.id,wycofaj:true}),ania)
  assert.ok(!(await s.ok('skrzynka',{},ania)).zdarzenia.some(z=>z.typ==='Zdobyta odznaka'),'sygnał sportowy unieważniony od razu')
  const po=await x.sport(ania)
  assert.deepEqual([po.biegi,po.spelnione,po.post.dystans.suma],[[],['pierwszy_kumpel'],0],'zostaje tylko odznaka społeczna')
  assert.deepEqual(po.historia.map(h=>h.id),odznaki,'przyznanie zostaje w historii')
  assert.equal(await st('heritage',zatwierdzenie(w,'v1'),ania),409,'stara decyzja nie wskrzesza wpisu')
  assert.equal(await st('heritage',zatwierdzenie(w,'v2',{wersja:2}),ania),409,'wycofanej partii nie da się zatwierdzić')
  assert.notEqual(await st('heritage',{...pub,wersja:po.wersja,klucz:'u2'},ania),200,'wycofanego treningu nie da się opublikować')
  // Istniejącą publikację cofa autorka. To operacja ochronna i nie zależy od stanu importu.
  assert.equal((await s.her(ela,{typ:'stan'})).wpisy.length,1)
  await s.her(ania,{typ:'cofnij',id:wpis,klucz:'cof'})
  assert.equal((await s.her(ela,{typ:'stan'})).wpisy.length,0)
  await x.restart()
  ania=await x.wejdz('ania')
  assert.deepEqual((await x.sport(ania)).biegi,[])
  await s.ok('importFit',plik(okrazenia(start),{nr:26,id:w.id}),ania)
  assert.deepEqual((await x.sport(ania)).biegi,[],'samo ponowne przypisanie nie wystarcza')
  await s.her(ania,zatwierdzenie(w,'v3',{wersja:3}))
  assert.deepEqual((await x.dziennik(ania)).historia[0].wersje.map(z=>[z.wersja,z.typ,z.aktywny]),[[1,'import',true],[2,'wycofaj',false],[3,'korekta FIT',true]])
  assert.deepEqual((await x.sport(ania)).biegi.map(b=>[b.id,b.metry]),[[sport.biegi[0].id,METRY]])
})

test('zmiana zgody: per zakres, w trakcie zapisu, po zmianie trenera i po restarcie',async t=>{
  const x=await swiat(t),{s,st}=x
  let ania=await x.wejdz('ania')
  const zgoda=async(typ,zakresy,klucz,odbiorca='piotr')=>s.ok('genesis',{typ,odbiorca,zakresy,klucz},ania=await x.wejdz('ania'))
  const widzi=async(trener='piotr')=>{
    const r=await s.post('raportBiegu',{cel:'ania'},await x.wejdz(trener,'trener'))
    return r.s===200?[r.j.wersja,r.j.wpisy.map(e=>e.metry),r.j.historia.length]:r.s
  }
  const w1=await x.bieg('ania',ania,utc('2026-12-21T07:00:00Z'))
  await s.her(ania,zatwierdzenie(w1,'a'))
  assert.deepEqual(await widzi(),[1,[METRY],1])
  // Cofnięcie samych treningów zamyka raport. Ponowna zgoda nie odsłania starego importu ani jego śladu.
  await zgoda('cofnij',['treningi'],'c1')
  assert.equal(await widzi(),403)
  await zgoda('udziel',['treningi'],'u1')
  assert.deepEqual(await widzi(),[0,[],0],'plan przez cały czas był udzielony, a mimo to okres jest nowy')
  assert.deepEqual((await x.sport(ania)).biegi.map(b=>b.metry),[METRY],'własne dane zostają przy zawodniczce')
  // Nowy import w nowym okresie trener widzi, i tylko ten.
  const w2=await x.bieg('ania',ania,utc('2026-12-23T07:00:00Z'),{wersja:1,plan:2})
  await s.her(ania,zatwierdzenie(w2,'b'))
  assert.deepEqual(await widzi(),[1,[METRY],1])
  assert.equal((await x.dziennik(ania)).wersja,2)
  // Cofnięcie samego planu nie zamyka treningów i nie zaczyna ich okresu od nowa.
  await zgoda('cofnij',['plan'],'c2')
  assert.deepEqual(await widzi(),[1,[METRY],1])
  await zgoda('udziel',['plan'],'u2')
  assert.deepEqual(await widzi(),[1,[METRY],1])
  await x.restart()
  assert.deepEqual(await widzi(),[1,[METRY],1],'ten sam obraz po restarcie')
  // Zmiana wykonana poza One, gdy serwer nie działa, też zaczyna nowy okres.
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi'],tekst:'proba-zgody'})
  await x.restart()
  assert.deepEqual(await widzi(),[0,[],0])
  // Bez żadnej zgody nowego importu nie da się zatwierdzić, a własny dziennik nadal działa.
  ania=await x.wejdz('ania')
  const w3=await x.bieg('ania',ania,utc('2026-12-22T07:00:00Z'),{wersja:2,plan:3})
  await s.ok('zgoda',{tak:false},ania)
  assert.equal(await st('heritage',zatwierdzenie(w3,'c'),ania),403)
  assert.equal((await x.sport(ania)).biegi.length,2)
  // Nowa trenerka zaczyna od zera także ze zgodą.
  x.g.zmienTrenera('ewa',{org:'bm',zawodnik:'ania',z:'piotr',na:'tola'})
  await zgoda('udziel',['plan','treningi'],'u3','tola')
  assert.deepEqual(await widzi('tola'),[0,[],0])
  assert.equal(await widzi('piotr'),403)
  assert.equal(await st('heritage',zatwierdzenie(w3,'c'),ania),404,'partia należy do współpracy z poprzednim trenerem')
})

test('sesje, role i podmienione pola: port nie zapisuje niczego poza własną, aktualną decyzją',async t=>{
  const x=await swiat(t),{s,st}=x
  const ania=await x.wejdz('ania'),w=await x.bieg('ania',ania,utc('2026-12-23T07:00:00Z')),q=zatwierdzenie(w,'k')
  assert.equal(await st('heritage',q,await x.wejdz('piotr','trener')),403)
  assert.equal(await st('heritage',q,await x.wejdz('ewa','wlasciciel')),403)
  for(const [pole,kod] of [[{konto:'ela'},400],[{org:'bm'},400],[{metry:20000},400],[{wersja:2},409],[{wersja:0},400],[{plan:9},404],[{id:'a'.repeat(64)},409],[{id:''},400],[{klucz:''},400],[{klucz:'a b'},400]]){
    assert.equal(await st('heritage',{...q,...pole},ania),kod,JSON.stringify(pole))
  }
  assert.equal((await s.surowe('heritage',q,ania)).s,409,'bez rewizji sesji')
  assert.equal((await s.surowe('heritage',q,ania,99)).s,409,'nieaktualna rewizja')
  assert.equal((await s.surowe('heritage',q)).s,401,'bez sesji')
  assert.deepEqual((await x.dziennik(ania)).wpisy,[])
  x.g.zawiesKonto('op',{id:'ania',powod:'weryfikacja'})
  assert.equal(await st('heritage',q,ania),401,'zawieszone konto')
  x.g.przywrocKonto('op',{id:'ania'})
  assert.equal(await st('heritage',q,ania),401,'stara sesja nie ożywa')
  await s.her(await x.wejdz('ania'),q)
})

test('bramka FIT: o organizacji decyduje operator platformy, a nie lista w kodzie ani właściciel',async t=>{
  // W One nie ma już żadnej listy organizacji. Bez gospodarza bramka nie przepuszcza nikogo.
  const zrodlo=readFileSync(new URL('./bramka-fit.mjs',import.meta.url),'utf8')
  assert.ok(!/\['bm'/.test(zrodlo)&&zrodlo.includes('dopuszczona?.('))
  const x=await swiat(t,{dopusc:false}),{s,st}=x
  let ania=await x.wejdz('ania')
  const w=await x.bieg('ania',ania,utc('2026-12-23T07:00:00Z')),q=zatwierdzenie(w,'k')
  // Organizacja z listy One bez dopuszczenia w Genesis: zamknięte.
  assert.equal(await st('heritage',q,ania),403)
  const kolizja={id:w.id,plan:1,wersja:1,klucz:'r',dziennik:0,wybor:'osobny',dostawca:'telefon',wpis:'proba'}
  assert.equal(await st('rozstrzygnijFit',kolizja,ania),403,'rozstrzygnięcie kolizji też zapisuje, więc też wymaga dopuszczenia')
  assert.throws(()=>x.g.dopusc('ewa',{org:'bm',...DOPUSZCZENIE}),e=>e.kod===403,'właścicielka sama się nie dopuści')
  assert.deepEqual((await x.dziennik(ania)).wpisy,[])
  x.g.dopusc('op',{org:'bm',...DOPUSZCZENIE})
  assert.equal(await st('rozstrzygnijFit',kolizja,ania),409,'teraz odmawia już reguła One: nie ma kolizji')
  await s.her(ania,q)
  // Cofnięcie działa natychmiast w otwartej sesji i nie rusza historii.
  x.g.cofnijDopuszczenie('ewa',{org:'bm',bramka:'import-fit',powod:'rezygnacja'})
  assert.equal(await st('heritage',q,ania),403)
  assert.equal((await x.dziennik(ania)).wpisy.length,1)
  // Zamknięta bramka zatrzymuje nowe decyzje, ale nie zabiera zawodniczce wycofania własnego biegu.
  await s.ok('importFit',plik(okrazenia(utc('2026-12-23T07:00:00Z')),{nr:13,id:w.id,wycofaj:true}),ania)
  assert.deepEqual([(await x.dziennik(ania)).wpisy,(await x.sport(ania)).biegi],[[],[]])

  // Zupełnie nowa organizacja: zamknięta do decyzji operatora, potem działa tak samo jak każda inna.
  const z={}
  for(const id of ['nowa','zosia'])z[id]=await s.zarejestruj(id,'Konto '+id)
  for(const id of ['bm','klub','fit'])assert.equal((await s.wejscie({typ:'zaloz',zeton:z.nowa,id,nazwa:'Przejęcie',rodzaj:'trener',klucz:'o-'+id})).s,409,'zastrzeżony identyfikator '+id)
  await s.toz(z.nowa,{typ:'zaloz',id:'swieza',nazwa:'Świeża',rodzaj:'trener',klucz:'o'})
  await s.cmd(z.nowa,'swieza','wlasciciel',{typ:'zapros',konto:'zosia',rola:'zawodnik',klucz:'z'})
  await s.toz(z.zosia,{typ:'odpowiedz',org:'swieza',rola:'zawodnik',tak:true,klucz:'a'})
  await s.cmd(z.nowa,'swieza','wlasciciel',{typ:'polacz',zawodnik:'zosia',trener:'nowa',klucz:'p'})
  const zosia=(await s.toz(z.zosia,{typ:'wejdz',org:'swieza',rola:'zawodnik'})).sesja
  await s.ok('genesis',{typ:'udziel',odbiorca:'nowa',zakresy:['plan','treningi'],klucz:'u'},zosia)
  await s.ok('zlecBieg',zlecenie('zosia','2026-12-23'),(await s.toz(z.nowa,{typ:'wejdz',org:'swieza',rola:'trener'})).sesja)
  await s.ok('importFit',plik(okrazenia(utc('2026-12-23T07:00:00Z'))),zosia)
  const wz=(await s.ok('rejestrFit',{},zosia)).wpisy[0]
  assert.equal(await st('heritage',zatwierdzenie(wz,'k'),zosia),403)
  assert.deepEqual(await s.cmd(z.nowa,'swieza','wlasciciel',{typ:'dopuszczenia'}),[])
  assert.throws(()=>x.g.dopusc('nowa',{org:'swieza',...DOPUSZCZENIE}),e=>e.kod===403,'właścicielka nie dopuści własnej organizacji')
  assert.deepEqual([(await x.dziennik(zosia)).wpisy,(await x.sport(zosia)).biegi],[[],[]],'odmowa niczego nie zapisuje')
  x.g.dopusc('op',{org:'swieza',...DOPUSZCZENIE})
  await s.her(zosia,zatwierdzenie(wz,'k'))
  assert.deepEqual((await s.cmd(z.nowa,'swieza','wlasciciel',{typ:'dopuszczenia'})).map(d=>[d.bramka,d.stan,d.tryb]),[['import-fit','aktywne','syntetyczny']])
  assert.deepEqual([(await x.dziennik(zosia)).wpisy.length,(await x.sport(zosia)).biegi.length],[1,1])
  assert.equal(await st('heritage',q,ania),403,'decyzja dla jednej organizacji nie otwiera drugiej')
  // Cofnięcie decyzji zamyka nowe zatwierdzenia i zostawia zapisaną historię.
  x.g.cofnijDopuszczenie('op',{org:'swieza',bramka:'import-fit',powod:'koniec próby'})
  assert.equal(await st('heritage',zatwierdzenie(wz,'k2'),zosia),403)
  assert.equal((await x.dziennik(zosia)).wpisy.length,1)
})

test('zła albo zawieszona odpowiedź o dopuszczeniu zamyka bramkę FIT, choć Genesis ma decyzję',async t=>{
  let odpowiedz=null
  const x=await swiat(t,{srodowisko:{decyzjaFit:(g,k)=>odpowiedz?odpowiedz():decyzjaImportu(g,k)}}),{st}=x,ania=await x.wejdz('ania')
  const w=await x.bieg('ania',ania,utc('2026-12-23T07:00:00Z')),q=zatwierdzenie(w,'k')
  for(const ok of [1,'true',null,undefined,Promise.resolve(true)]){
    odpowiedz=()=>({ok})
    assert.equal(await st('heritage',q,ania),403,String(ok))
  }
  odpowiedz=()=>{throw Error('awaria')}
  assert.notEqual(await st('heritage',q,ania),200)
  assert.deepEqual((await x.dziennik(ania)).wpisy,[])
  odpowiedz=null
  await x.s.her(ania,q)
})

test('dopuszczenie na dane syntetyczne nie wystarcza na prawdziwe: odmawia One i osobno Genesis',async t=>{
  for(const srodowisko of [{decyzjaFit:(g,k)=>decyzjaImportu(g,k,'rzeczywisty')},{trybFit:'rzeczywisty'}])await t.test(Object.keys(srodowisko)[0],async t=>{
    const x=await swiat(t,{srodowisko}),ania=await x.wejdz('ania'),w=await x.bieg('ania',ania,utc('2026-12-23T07:00:00Z'))
    assert.equal(await x.st('heritage',zatwierdzenie(w,'k'),ania),403)
    assert.deepEqual((await x.dziennik(ania)).wpisy,[])
  })
})

// B7, naprawione w One przez lokalną Astrę (be3aa5d4). Do Zero Ghosts ten test opisywał ograniczenie.
test('własny zatwierdzony bieg: zawodniczka poprawia i wycofuje go bez zgody trenera, po zmianie trenera i przy zamkniętej bramce',async t=>{
  const x=await swiat(t),{s,st}=x
  let ania=await x.wejdz('ania')
  const ela=await x.wejdz('ela')
  await znajomosc(x,ania,ela)
  const start=utc('2026-12-21T07:00:00Z')
  const w=await x.bieg('ania',ania,start)
  await s.her(ania,zatwierdzenie(w,'a'))
  const przed=await x.sport(ania)
  await s.her(ania,{typ:'udostepnij',id:przed.biegi[0].id,wersja:przed.wersja,widok:'znajomi',pola:'dystans',klucz:'u',zgoda:true})
  const [wpis]=(await s.her(ela,{typ:'stan'})).wpisy
  assert.equal(wpis.autor,'ania')
  // Bez zgody trenera: korekta czeka na własną decyzję zawodniczki, a cudzej osobie serwer odmawia.
  await s.ok('zgoda',{tak:false},ania)
  ania=await x.wejdz('ania')
  await s.ok('importFit',plik(okrazenia(start,dluzej(500)),{nr:13,id:w.id}),ania)
  assert.deepEqual((await x.dziennik(ania)).wpisy.map(e=>e.metry),[METRY],'sam plik niczego nie zmienia')
  assert.notEqual(await st('importFit',plik(okrazenia(start),{nr:26,id:w.id,wycofaj:true}),ela),200)
  await s.her(ania,zatwierdzenie({...w,wersja:2},'b'))
  assert.deepEqual((await x.dziennik(ania)).wpisy.map(e=>e.metry),[METRY+500])
  // To, co już opublikowała, cofa zawsze sama.
  await s.her(ania,{typ:'cofnij',id:wpis.id,klucz:'c'})
  assert.deepEqual((await s.her(ela,{typ:'stan'})).wpisy,[])
  // Zmiana trenera i zamknięta bramka organizacji nie odbierają wycofania. Nowa trenerka nie widzi dawnego biegu.
  x.g.zmienTrenera('ewa',{org:'bm',zawodnik:'ania',z:'piotr',na:'tola'})
  ania=await x.wejdz('ania')
  await s.ok('genesis',{typ:'udziel',odbiorca:'tola',zakresy:['plan','treningi'],klucz:'n'},ania)
  assert.deepEqual((await s.ok('raportBiegu',{cel:'ania'},await x.wejdz('tola','trener'))).wpisy,[])
  x.g.cofnijDopuszczenie('ewa',{org:'bm',bramka:'import-fit',powod:'rezygnacja'})
  ania=await x.wejdz('ania')
  const wycofaj=plik(okrazenia(start,dluzej(500)),{nr:26,id:w.id,wycofaj:true})
  await s.ok('importFit',wycofaj,ania)
  await x.restart()
  ania=await x.wejdz('ania')
  assert.deepEqual([(await x.dziennik(ania)).wpisy,(await x.sport(ania)).biegi],[[],[]],'wycofany bieg przestaje się liczyć, także po restarcie')
})

// Po korekcie startu wraca się do pierwszego pliku tym samym wpisem, bez drugiego biegu w dzienniku.
test('powrót do pierwszego pliku po korekcie startu',async t=>{
  const x=await swiat(t),{s}=x,ela=await x.wejdz('ela'),start=utc('2026-12-21T07:00:00Z'),e=await x.bieg('ela',ela,start)
  await s.ok('importFit',plik(okrazenia(start+3600000),{nr:13,id:e.id}),ela)
  await s.ok('importFit',plik(okrazenia(start),{nr:26,id:e.id}),ela)
  await s.her(ela,zatwierdzenie({...e,wersja:3},'e'))
  assert.deepEqual((await x.dziennik(ela)).wpisy.map(b=>[b.metry,b.utc]),[[METRY,start]])
})

// Znalezione przy pisaniu polityki prywatności. Zgoda na treningi to nie zgoda na tętno, a okrążenia z FIT je niosą.
test('trener dostaje okrążenia przycięte do zgód: bez tętna i bez porównania z planem',async t=>{
  const x=await swiat(t),{s}=x,start=utc('2026-12-21T07:00:00Z')
  let ania=await x.wejdz('ania')
  await x.bieg('ania',ania,start)
  await s.ok('ocenaBiegu',{plan:1,nr:13,wersja:0,feel:'great',comment:'Dobry bieg',dlaTrenera:true},ania)
  const tetna=j=>{const w=[];JSON.stringify(j,(k,v)=>{if(k==='tetno'&&typeof v==='number')w.push(v);return v});return w}
  const zgoda=async(typ,zakres)=>{await s.ok('genesis',{typ,odbiorca:'piotr',zakresy:[zakres],klucz:typ+zakres},ania);ania=await x.wejdz('ania')}
  const trener=async()=>s.ok('pomiary',{cel:'ania',plan:1},await x.wejdz('piotr','trener'))
  const moje=await s.ok('pomiary',{plan:1},ania)
  assert.equal(tetna(moje).length,26,'zawodniczka widzi swoje tętno')
  const bez=await trener()
  assert.deepEqual([bez.nr,tetna(bez),bez.wpisy.length,bez.ocena.comment],[13,[],moje.wpisy.length,'Dobry bieg'])
  assert.deepEqual(bez.wpisy.map(w=>[w.metry,w.sekundy,w.ocena]),moje.wpisy.map(w=>[w.metry,w.sekundy,w.ocena]))
  await zgoda('udziel','tetno')
  assert.deepEqual(tetna(await trener()),tetna(moje))
  await zgoda('cofnij','tetno')
  assert.deepEqual(tetna(await trener()),[])
  // Sama zgoda na treningi: zmierzone okrążenia zostają, a cele i ocena wykonania planu znikają.
  await zgoda('cofnij','plan')
  const zmierzone=await trener()
  assert.deepEqual(zmierzone.wpisy.map(w=>[w.metry,w.sekundy]),moje.wpisy.map(w=>[w.metry,w.sekundy]))
  for(const slowo of ['roznica','wCelu','W zakresie','zgodne','razem'])assert.ok(!JSON.stringify(zmierzone).includes(slowo),slowo)
  assert.deepEqual(zmierzone.serie,[])
  // Żadna inna odpowiedź dla trenera też nie niesie tętna.
  const tr=await x.wejdz('piotr','trener')
  for(const [typ,q] of [['raportBiegu',{cel:'ania'}],['raportSerii',{cel:'ania'}],['pulpit',{cel:'ania'}],['plan',{}],['historiaSerii',{cel:'ania'}],['grupaBiegow',{}]]){
    const r=await s.post(typ,q,tr)
    assert.deepEqual(tetna(r.j),[],typ)
  }
})

// B8. Typ zlecenia trafia z planu One do dziennika, a reguły odznak dostają go bez zgadywania.
test('typ treningu: z planu do wpisu i rewizji, każdy typ One zrozumiały dla Heritage, stare wpisy bez typu działają dalej',async t=>{
  const x=await swiat(t),{s}=x
  let ania=await x.wejdz('ania')
  const start=utc('2026-12-23T07:00:00Z'),w=await x.bieg('ania',ania,start)
  await s.her(ania,zatwierdzenie(w,'v1'))
  const typy=async()=>{
    const d=await x.dziennik(ania)
    return [d.wpisy[0].typTreningu,d.historia[0].wersje.map(z=>z.typTreningu)]
  }
  assert.deepEqual(await typy(),['Interwały',['Interwały']])
  // Lista typów pochodzi z One. Nowy typ, którego Heritage nie zna, zatrzymałby cały ekran sportowy zawodnika.
  const lista=(await s.ok('historiaSerii',{},ania)).biegi.biegi
  assert.ok(lista.length>=9&&lista.includes('Trening mieszany'))
  const znane=['Spokojny','Długi','Wybieganie','Interwały','Progresja']
  for(const typTreningu of lista)assert.ok(znane.includes(typBiegu({dostawca:'fit',typTreningu})),typTreningu)
  // Wpis zapisany przed tą zmianą nie ma typu. Dalej się liczy, a korekta pliku dopisuje typ tylko nowej rewizji.
  await s.stop()
  const db=new DatabaseSync(s.pliki.klub)
  db.exec("UPDATE przyjete_importy SET zapis=json_remove(zapis,'$.typTreningu')")
  db.close()
  const her=new DatabaseSync(s.pliki.heritage)
  her.exec('DELETE FROM heritage_import')
  her.close()
  x.g=await s.start(x.zasiej)
  ania=await x.wejdz('ania')
  assert.deepEqual(await typy(),[undefined,[undefined]])
  assert.deepEqual(skrot((await x.sport(ania)).biegi),[[METRY,CZAS,'2026-12-23T07:00']])
  await s.ok('importFit',plik(okrazenia(start,dluzej(5)),{nr:13,id:w.id}),ania)
  await s.her(ania,zatwierdzenie(w,'v2',{wersja:2}))
  assert.deepEqual(await typy(),['Interwały',[undefined,'Interwały']])
  assert.deepEqual(skrot((await x.sport(ania)).biegi),[[METRY+5,CZAS,'2026-12-23T07:00']])
})
