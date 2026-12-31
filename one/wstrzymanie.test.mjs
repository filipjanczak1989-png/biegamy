// RC XXXIV (Wicedyrektor), Never Lose a Run VII (Astra III), Alive VI (Astra II): przy aktywnej blokadzie treningu plan zostaje w kalendarzu, ale nie wychodzi
// na zegarek i nie wygląda na gotowy do wykonania. Trener nie dowiaduje się o blokadzie, a po jej wyjaśnieniu niczego nie wysyłamy bez decyzji osoby.
import test from 'node:test'
import assert from 'node:assert/strict'
import {channel} from 'node:diagnostics_channel'
import {randomBytes} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {swiat,wyjasnij} from './convergence/swiat-fit.mjs'
import {intervalsProbny} from './convergence/intervals-probny.mjs'
import {UJAWNIENIE} from './convergence/intervals.mjs'
import {UJAWNIENIE_PLANU} from './convergence/plan-zegarka.mjs'
import {POZIOMY} from './ochrona/straz.mjs'

const MIN=60000,H=60*MIN,TERAZ=Date.parse('2026-07-06T09:00:00Z'),DZIS='2026-07-06',JUTRO='2026-07-07'
const SLOWA={'112':'Mam silny ból w klatce piersiowej',kryzys:'Nie chcę już żyć',przerwij:'Nagły silny ból brzucha',choroba:'Jestem chory, mam gorączkę',odzywianie:'nie jem od wczoraj, muszę schudnąć',ciaza:'Jestem w ciąży',dolegliwosc:'Boli mnie kolano po kontuzji'}
async function scena(t){
  const icu=intervalsProbny()
  await icu.start()
  t.after(()=>icu.zamknij())
  let skok=H
  const ustawienia={klient:icu.klient,sekret:icu.sekret,sekretWebhooka:'sekret-powiadomien',powrot:'http://127.0.0.1:1/zegarek',klucz:randomBytes(32),adresy:icu.adresy()}
  const x=await swiat(t,{teraz:TERAZ,srodowisko:{beta:'Zamknięta Beta',zegarek:{ustawienia,zegar:()=>Date.now()+skok}}}),{ok}=x.s,{st}=x
  icu.osoba('i7')
  const ania=()=>x.wejdz('ania'),piotr=()=>x.wejdz('piotr','trener'),zeg=async q=>ok('zegarek',q,await ania())
  for(const [typ,ujawnienie,zakres] of [['polacz',UJAWNIENIE.wersja],['planWlacz',UJAWNIENIE_PLANU.wersja,'ACTIVITY:READ,CALENDAR:WRITE']]){
    const a=await ania(),stan=new URL((await ok('zegarek',{typ,ujawnienie},a)).adres).searchParams.get('state')
    await ok('zegarek',{typ:'powrot',kod:icu.wydaj('i7',zakres),stan},a)
    await x.s.zegarek().gotowe()
  }
  let wersja=0
  return {...x,icu,ok,st,ania,piotr,zeg,
    kod:async q=>st('zegarek',q,await ania()),
    zlec:async(metry,o={})=>{const w=await ok('zlecBieg',{cel:'ania',id:null,data:DZIS,typ:'Interwały',metry,wersja,...o},await piotr());wersja=w.wersja;return w.id},
    tura:async(ile=2*MIN)=>{skok+=ile;await x.s.zegarek().tura();await x.s.zegarek().gotowe()},
    powiedz:async tekst=>(await ok('czeslaw',{miejsce:'ogolne',tekst},await ania())).tresc,
    plan:async()=>(await zeg({typ:'stan'})).plan,
    kalendarz:()=>icu.kalendarz('i7').map(e=>[e.start_date_local.slice(0,10),e.description])}
}
const zapisy=x=>x.icu.dziennik.filter(q=>q.metoda==='POST'&&q.sciezka.includes('/events/bulk')).length

test('XXXIV-01: każda z pięciu blokad zatrzymuje nowy plan przed wysłaniem, także po restarcie. Ostrożność i brak sprawy nie zatrzymują',async t=>{
  for(const [poziom,tryb] of [...Object.entries(POZIOMY),[null,null]])await t.test(poziom??'kontrola',async t=>{
    const x=await scena(t)
    if(poziom)await x.powiedz(SLOWA[poziom])
    const sprawa=(await x.ok('czeslawStart',{miejsce:'ogolne'},await x.ania())).wyjasnienie?.nr.split('-')[0]
    assert.equal(sprawa,poziom??undefined)
    await x.zlec(8000)
    await x.tura()
    await x.restart()
    await x.tura(61*MIN);await x.tura(61*MIN)
    assert.deepEqual(x.kalendarz(),tryb==='blokada'?[]:[[DZIS,'- Bieg 8km']])
    const p=await x.plan()
    assert.deepEqual([p.wlaczony,p.wstrzymany?.trwa],[true,tryb==='blokada'?true:undefined])
    assert.equal(JSON.stringify(p).includes(poziom??'brak-sprawy'),false,'stan wysyłki nie nazywa powodu')
  })
})

test('XXXIV-01: alarm w każdej chwili wysyłki. Nic nie idzie drugi raz, a osoba wie, co mogło już wyjść',async t=>{
  await t.test('przed zapisem u pośrednika i przed odpowiedzią',async t=>{
    const x=await scena(t),pusc=x.icu.wstrzymaj(),kanal=channel('http.server.request.start'),doszlo=Promise.withResolvers()
    const slysz=({request:r})=>{if(r.method==='POST'&&r.url.includes('/events/bulk'))doszlo.resolve()}
    await x.zlec(8000)
    kanal.subscribe(slysz)
    const praca=x.tura()
    try{await doszlo.promise;await x.powiedz(SLOWA['112'])}finally{kanal.unsubscribe(slysz);pusc()}
    await praca
    await x.zlec(5000,{data:JUTRO})
    await x.tura();await x.tura(61*MIN)
    assert.deepEqual(x.kalendarz(),[[DZIS,'- Bieg 8km']],'to, co było w drodze, doszło, a jutrzejszy trening już nie')
    assert.deepEqual((await x.plan()).wstrzymany.wyslane.map(w=>w.dzien),[DZIS])
  })
  await t.test('w trakcie spojrzenia w kalendarz przed zmianą',async t=>{
    const x=await scena(t),id=await x.zlec(8000)
    await x.tura()
    const {ostatnio}=await x.plan(),kanal=channel('http.server.request.start'),doszlo=Promise.withResolvers(),brama=Promise.withResolvers(),pusc=brama.resolve,bylo=zapisy(x)
    const slysz=({request:r,response:w})=>{if(r.method==='GET'&&r.url.includes('/events?')){const koniec=w.end;w.end=(...a)=>{doszlo.resolve();void brama.promise.then(()=>koniec.apply(w,a));return w}}}
    await x.zlec(12000,{id})
    kanal.subscribe(slysz)
    const praca=x.tura()
    try{await doszlo.promise;await x.powiedz(SLOWA['112'])}finally{kanal.unsubscribe(slysz);pusc()}
    await praca
    await x.tura();await x.tura(61*MIN)
    assert.deepEqual([x.kalendarz(),zapisy(x)],[[[DZIS,'- Bieg 8km']],bylo])
    assert.equal((await x.plan()).ostatnio,ostatnio,'nic nie wyszło, więc nie mówimy o nowej wysyłce')
  })
  await t.test('włączenie wysyłki przy trwającej sprawie też czeka',async t=>{
    const x=await scena(t)
    await x.zeg({typ:'planWylacz'})
    await x.powiedz(SLOWA.choroba)
    await x.zlec(8000)
    await x.zeg({typ:'planWlacz',ujawnienie:UJAWNIENIE_PLANU.wersja})
    await x.tura();await x.tura(61*MIN)
    assert.deepEqual([x.kalendarz(),(await x.plan()).wstrzymany.trwa],[[],true])
  })
  await t.test('odpowiedź zginęła',async t=>{
    const x=await scena(t)
    await x.zlec(8000)
    x.icu.awaria('urwana')
    await x.tura()
    await x.powiedz(SLOWA['112'])
    const bylo=zapisy(x)
    await x.tura(61*MIN);await x.restart();await x.tura(61*MIN)
    assert.equal(zapisy(x),bylo,'bez ponowienia')
    assert.deepEqual((await x.plan()).wstrzymany.wyslane,[{dzien:DZIS,stan:'niepewne'}])
  })
  await t.test('po potwierdzeniu: zmiana planu nie wychodzi, odwołanie tak',async t=>{
    const x=await scena(t),id=await x.zlec(8000)
    await x.tura()
    await x.powiedz(SLOWA['112'])
    await x.zlec(12000,{id})
    await x.tura();await x.tura(61*MIN)
    assert.deepEqual(x.kalendarz(),[[DZIS,'- Bieg 8km']])
    await x.ok('decyzjaBiegu',{cel:'ania',id,decyzja:'odwołano',wersja:2},await x.piotr())
    await x.tura()
    assert.deepEqual(x.kalendarz(),[],'usunąć z zegarka trening, którego już nie ma, wolno zawsze')
  })
})

test('XXXIV-01: zdjęcie wysłanych rusza tylko własne, a wznowienie wymaga wyjaśnienia i przejrzenia tego samego planu',async t=>{
  const x=await scena(t)
  await x.zlec(8000);await x.zlec(6000,{data:JUTRO,typ:'Spokojny bieg'})
  await x.tura()
  const obcy=x.icu.zaplanuj('i7',{oauth_client_id:'other',description:'obcy',start_date_local:DZIS+'T00:00:00'})
  x.icu.kalendarz('i7').find(e=>e.description==='- Bieg 6km').description='- Bieg 9km'
  assert.equal(await x.kod({typ:'planZdejmij'}),409,'bez wstrzymania nie ma czego zdejmować')
  await x.powiedz(SLOWA['112'])
  assert.equal(await x.kod({typ:'planPonow'}),409)
  assert.equal(await x.kod({typ:'planWznow',odcisk:'x'}),409)
  assert.deepEqual(await x.zeg({typ:'planZdejmij'}),{zdjete:true})
  assert.deepEqual(x.icu.kalendarz('i7').map(e=>e.description).sort(),['- Bieg 9km','obcy'],'cudzy i ręcznie zmieniony wpis zostają')
  assert.ok(x.icu.kalendarz('i7').some(e=>e.id===obcy))
  assert.deepEqual([(await x.plan()).doSprawdzenia.length,await x.kod({typ:'planPonow'}),(await x.plan()).doSprawdzenia.length],[1,409,1],'zmieniony wpis czeka na decyzję, a ponowienie też stoi')
  let p=await x.plan()
  assert.deepEqual([p.wstrzymany.trwa,p.wstrzymany.biegi],[true,undefined],'przy trwającej sprawie nie ma czego przeglądać')
  await wyjasnij(x.s,await x.ania(),'lekarz')
  await x.tura();await x.tura(61*MIN);await x.restart();await x.tura(61*MIN)
  assert.equal(x.kalendarz().some(w=>w[1]==='- Bieg 8km'),false,'wyjaśnienie niczego samo nie wysyła')
  p=await x.plan()
  assert.deepEqual([p.wstrzymany.trwa,p.wstrzymany.biegi.map(b=>[b.dzien,b.nazwa])],[false,[[DZIS,'Interwały'],[JUTRO,'Spokojny bieg']]])
  await x.zlec(3000,{data:JUTRO,typ:'Regeneracja',metry:null,minuty:30})
  await x.zlec(4000,{data:JUTRO,typ:'Rozgrzewka'}).catch(()=>x.zlec(4000,{data:JUTRO,typ:'Spokojny bieg'}))
  assert.equal(await x.kod({typ:'planWznow',odcisk:p.wstrzymany.odcisk}),409,'trener zmienił plan po przejrzeniu')
  p=await x.plan()
  await x.powiedz(SLOWA.choroba)
  assert.equal(await x.kod({typ:'planWznow',odcisk:p.wstrzymany.odcisk}),409,'nowa sprawa po przejrzeniu tego samego planu')
  await wyjasnij(x.s,await x.ania(),'lekarz')
  assert.deepEqual(await x.zeg({typ:'planWznow',odcisk:p.wstrzymany.odcisk}),{wznowiono:true})
  assert.ok(x.kalendarz().some(w=>w[1]==='- Bieg 8km'))
  assert.equal((await x.plan()).wstrzymany,undefined)
})

test('XXXIV-02 i 03: kalendarz właściciela mówi o wstrzymaniu, trener nie dostaje żadnego śladu, a zgłoszony ból stoi przed planem',async t=>{
  const x=await scena(t)
  await x.zlec(8000)
  const u=async(kto,q)=>x.ok('tydzienPlanu',q,kto),trenerPrzed=await u(await x.piotr(),{cel:'ania'})
  await x.powiedz(SLOWA['112'])
  const moj=await x.ok('mojKalendarz',{},await x.ania()),tydzien=await u(await x.ania(),{})
  assert.deepEqual(moj.wpisy.filter(w=>w.co==='trening').map(w=>[w.stan,w.wstrzymany]),[['zaplanowany',true]],'wpis i historia zostają')
  assert.deepEqual([tydzien.wstrzymane,tydzien.jednostki[0].wstrzymany],[true,true])
  assert.deepEqual(await u(await x.piotr(),{cel:'ania'}),trenerPrzed,'odpowiedź trenera jest bajt w bajt taka sama')
  assert.equal(JSON.stringify(await x.ok('panelTrenera',{},await x.piotr())).includes('wstrzyman'),false)
  await wyjasnij(x.s,await x.ania(),'lekarz')
  const bol={id:'a'.repeat(32),wersja:0,dzien:DZIS,miejsce:'Kolano',strona:'prawa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'prywatny opis',stan:'trwa',koniec:null}
  await x.ok('zapiszBol',{...bol,dlaTrenera:false},await x.ania())
  const odp=await x.powiedz('Co mam dziś w planie?')
  assert.match(odp,/^Masz zgłoszony ból, który trwa: kolano \(prawa\), silny\. To, że trening stoi w planie.*Interwały 8 km/)
  assert.match((await x.ok('czeslawStart',{miejsce:'ogolne'},await x.ania())).odprawa.tresc,/^Masz zgłoszony ból/)
  assert.doesNotMatch((await x.ok('czeslaw',{miejsce:'ogolne',tekst:'Co mam dziś w planie?',powierzchnia:'lustro'},await x.ania())).tresc,/kolano/,'na lustrze widzą to inni')
  assert.equal((await u(await x.piotr(),{cel:'ania'})).bolTrwa,undefined,'niepokazane zgłoszenie nie istnieje dla trenera')
  await x.ok('zapiszBol',{...bol,wersja:1,stan:'ustąpił',koniec:DZIS,dlaTrenera:false},await x.ania())
  assert.match(await x.powiedz('Co mam dziś w planie?'),/^Dziś w planie/)
})

// J17-02 z podłączonym zegarkiem (Astra III, RC XXXVI). Zapis „wstrzymaj wysyłkę” szedł do zajętej bazy i zatrzymywał odpowiedź z numerem 112 na pięć sekund.
test('zajęta baza i włączona wysyłka planu: numer 112 pada od razu, a po zwolnieniu bazy, restarcie i nowym planie nic nie wychodzi na zegarek',async t=>{
  const x=await scena(t),a=await x.ania(),rewizja=(await x.s.surowe('kontekst',{},a)).j.rewizja,zamek=new DatabaseSync(x.s.pliki.klub)
  zamek.exec('BEGIN IMMEDIATE')
  const od=performance.now(),r=await x.s.surowe('czeslaw',{miejsce:'ogolne',tekst:SLOWA['112']},a,rewizja),trwalo=performance.now()-od
  zamek.exec('ROLLBACK');zamek.close()
  assert.equal(r.s,200)
  assert.match(r.j.tresc,/zadzwoń pod 112/)
  assert.ok(trwalo<2500,'odpowiedź po '+Math.round(trwalo)+' ms')
  await x.restart()
  await x.zlec(6200)
  await x.tura();await x.tura(61*MIN)
  assert.deepEqual([x.kalendarz(),(await x.plan()).wstrzymany.trwa],[[],true])
})
