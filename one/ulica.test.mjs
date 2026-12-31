// Ulica Miasta Dobra liczona z dzienników One (heritage/ulica-one.mjs), na prawdziwym serwerze i plikach. Każda zasada z nagłówka modułu ma tu próbę.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
import {TEKST_ZGODY,sprawdzUlice} from './heritage/ulica-one.mjs'
import {MODULY} from './moduly.mjs'

const ULICA={org:'bm',id:'ulica-proby',nazwa:'Ulica Próby',wersja:1,okno:{start:'2026-12-01',koniec:'2027-01-31',limitM:30000,celM:100000,wystartowala:true,zamknieta:false}}
const BETA={beta:'Zamknięta Beta',ulica:ULICA}
// Czworo biegaczy z biegami w grudniu, jeden bieg sprzed akcji i jeden dzień ponad limit.
async function miasto(t,{ulica=ULICA,...opcje}={}){
  const x=await swiat(t,{srodowisko:{...BETA,ulica,...opcje}}),{s}=x,g=x.g
  for(const id of ['jan','ola']){
    g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
    g.nadajRole('ewa',{org:'bm',konto:id,rola:'zawodnik'})
  }
  const sesje={},biegaj=async(id,...biegi)=>{
    const sesja=sesje[id]=await x.wejdz(id)
    let wersja=0
    for(const [dzien,metry] of biegi)await s.ok('zapiszReczny',{utc:utc(dzien+'T07:00:00Z'),metry,czas:Math.round(metry*.36),wersja:wersja++,potwierdzam:true},sesja)
    return sesja
  }
  await biegaj('ania',['2026-11-20',10000],['2026-12-05',12000],['2026-12-19',8000])
  await biegaj('ela',['2026-12-10',5000])
  await biegaj('jan',['2026-12-12',42000])
  await biegaj('ola',['2026-12-20',3000])
  const widok=async id=>s.her(await x.wejdz(id),{typ:'akcje'}),udzial=async(id,op,zgoda)=>s.post('udzialUlica',{id:ULICA.id,op,...(zgoda===undefined?{}:{zgoda})},await x.wejdz(id))
  return {x,s,g,widok,udzial}
}

test('liczą się tylko kilometry osób, które zapisały zgodę; inni widzą sumę dopiero od trzech osób, a swój wkład widzi tylko właściciel',async t=>{
  const {widok,udzial}=await miasto(t)
  // Nikt nie dołączył: nie ma sumy, jest zaproszenie i pełna treść zgody.
  let w=await widok('ania')
  assert.deepEqual([w.ulica,w.wklad,w.udzial.osob,w.udzial.uczestnicze,w.udzial.tekst],[null,undefined,0,false,TEKST_ZGODY])
  for(const [op,zgoda] of [['dolacz',undefined],['dolacz',false],['dolacz','tak'],['zapisz',true]])assert.equal((await udzial('ania',op,zgoda)).s,400,op+' '+zgoda)
  assert.deepEqual((await udzial('ania','dolacz',true)).j,{uczestnicze:true})
  assert.equal((await udzial('jan','dolacz',true)).s,200)
  // Dwie osoby to za mało, żeby pokazać sumę: jedna odjęłaby swój wkład i znała cudzy.
  w=await widok('ania')
  assert.deepEqual([w.ulica,w.udzial.osob,w.wklad.metry],[null,2,20000])
  assert.doesNotMatch(JSON.stringify(w),/42000|30000,"brutto|50000/)
  assert.equal((await udzial('ela','dolacz',true)).s,200)
  // Ania 12 + 8 km (listopad się nie liczy), Jan 30 km z 42 (limit na dobę), Ela 5 km. Ola biega, ale zgody nie dała.
  w=await widok('ela')
  assert.deepEqual([w.ulica.metry,w.ulica.procent,w.ulica.liczby.uczestnicy,w.wklad.metry],[55000,55,3,5000])
  assert.doesNotMatch(JSON.stringify([w.ulica,w.udzial,w.wklad]),/Konto|ania|jan"|20000/,'bez nazw i cudzych wkładów')
  const ola=await widok('ola')
  assert.deepEqual([ola.ulica.metry,ola.wklad,ola.udzial.uczestnicze],[55000,undefined,false])
})

test('cofnięcie zgody działa od razu, a ponowne dołączenie liczy od nowa',async t=>{
  const {x,s,widok,udzial}=await miasto(t)
  for(const id of ['ania','ela','jan','ola'])assert.equal((await udzial(id,'dolacz',true)).s,200)
  assert.equal((await widok('ola')).ulica.metry,58000)
  // Nowy bieg rośnie w sumie od razu, bez czekania na nic.
  await s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:7000,czas:2500,wersja:1,potwierdzam:true},await x.wejdz('ola'))
  assert.equal((await widok('ania')).ulica.metry,65000)
  assert.deepEqual((await udzial('jan','wyjdz')).j,{uczestnicze:false})
  assert.equal((await widok('ania')).ulica.metry,35000)
  assert.deepEqual((await udzial('jan','stan')).j,{uczestnicze:false})
  // Drugie wyjście i podwójne dołączenie niczego nie psują.
  assert.equal((await udzial('jan','wyjdz')).s,200)
  for(let i=0;i<2;i++)assert.equal((await udzial('jan','dolacz',true)).s,200)
  assert.equal((await widok('ania')).ulica.metry,65000)
})

test('otwarcie ekranu niczego nie zapisuje, dopóki nikt nie pobiegł, a nowy bieg to jeden zapis dla wszystkich',async t=>{
  const {x,s,widok,udzial}=await miasto(t)
  for(const id of ['ania','ela','jan','ola'])assert.equal((await udzial(id,'dolacz',true)).s,200)
  const suma=(await widok('ania')).ulica.metry
  // Licznik zmian pliku, widziany z osobnego połączenia: rośnie o jeden przy każdym zatwierdzonym zapisie.
  const zapisow=()=>readFileSync(s.pliki.heritage).readUInt32BE(24)
  const przed=zapisow()
  for(const id of ['ania','ela','ola'])assert.equal((await widok(id)).ulica.metry,suma)
  assert.equal(zapisow(),przed,'sam odczyt nie zapisuje')
  await s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:7000,czas:2500,wersja:1,potwierdzam:true},await x.wejdz('ola'))
  const poBiegu=zapisow()
  assert.equal((await widok('ela')).ulica.metry,suma+7000)
  assert.equal(zapisow()-poBiegu,1,'jeden zapis na przeliczenie')
})

test('trener, właściciel i osoba z innej organizacji nie dołączą ani nie zobaczą ulicy; nieznana ulica i stara rewizja to odmowa',async t=>{
  const {x,s,g}=await miasto(t)
  for(const [konto,rola] of [['piotr','trener'],['ewa','wlasciciel']]){
    const sesja=await s.zaloguj(konto,'bm',rola)
    assert.equal((await s.post('udzialUlica',{id:ULICA.id,op:'dolacz',zgoda:true},sesja)).s,403,konto)
  }
  const ania=await x.wejdz('ania')
  assert.equal((await s.post('udzialUlica',{id:'inna-ulica',op:'dolacz',zgoda:true},ania)).s,400)
  assert.equal((await s.post('udzialUlica',{id:ULICA.id,op:'dolacz',zgoda:true,konto:'ela'},ania)).s,400,'nikt nie zapisze kogoś innego')
  assert.equal((await s.surowe('udzialUlica',{id:ULICA.id,op:'dolacz',zgoda:true},ania,-1)).s,409)
  g.utworzKonto(SYSTEM,{id:'mia',nazwa:'Konto mia'})
  g.utworzOrganizacje('op',{id:'inna',nazwa:'Inna organizacja',wlasciciel:'mia'})
  g.nadajRole('mia',{org:'inna',konto:'mia',rola:'zawodnik'})
  const mia=await s.zaloguj('mia','inna','zawodnik')
  assert.equal((await s.post('udzialUlica',{id:ULICA.id,op:'dolacz',zgoda:true},mia)).s,403)
  const w=await s.her(mia,{typ:'akcje'})
  assert.deepEqual([w.ulica,w.udzial],[null,undefined])
})

test('usunięcie konta zostawia w sumie jedną liczbę, bez osoby; kto stracił rolę, nie zatrzymuje licznika',async t=>{
  const {x,s,g,widok,udzial}=await miasto(t)
  for(const id of ['ania','ela','jan','ola'])await udzial(id,'dolacz',true)
  assert.equal((await widok('ania')).ulica.metry,58000)
  // Konto Eli znika decyzją operatora. Jej 5 km zostaje w sumie jako jedna liczba, a zapis udziału znika.
  g.usunKonto(SYSTEM,{konto:'ela',powod:'decyzja-operatora'})
  const po=await widok('ania'),db=new DatabaseSync(s.pliki.heritage,{readOnly:true})
  try{
    assert.deepEqual([po.ulica.metry,po.ulica.liczby.uczestnicy],[58000,3])
    assert.deepEqual(db.prepare('SELECT * FROM heritage_akcja_odeszli').all().map(r=>({...r})),[{org:'bm',id:ULICA.id,metry:5000}])
    assert.equal(db.prepare("SELECT count(*) n FROM heritage_akcja_udzialy WHERE konto='ela'").get().n,0)
    assert.doesNotMatch(JSON.stringify(db.prepare('SELECT * FROM heritage_akcja_pokwitowania').all()),/ela/)
  }finally{db.close()}
  await x.restart()
  assert.equal((await widok('ania')).ulica.metry,58000,'po restarcie nie dolicza się drugi raz')
  // Jan traci rolę zawodnika: jego kilometry wypadają, a reszta liczy się dalej.
  x.g.odbierzRole('ewa',{org:'bm',konto:'jan',rola:'zawodnik',powod:'koniec współpracy'})
  assert.deepEqual([(await widok('ania')).udzial.osob],[2])
})

test('kto ma dwa podobne biegi do rozstrzygnięcia, czeka ze swoimi kilometrami, a licznik reszty idzie dalej',async t=>{
  // Taki import jest tylko w laboratorium bez trybu Bety.
  const {x,s,g,widok,udzial}=await miasto(t,{beta:undefined})
  g.utworzKonto(SYSTEM,{id:'iga',nazwa:'Konto iga'})
  g.nadajRole('ewa',{org:'bm',konto:'iga',rola:'zawodnik'})
  for(const id of ['ania','ela','jan','iga'])await udzial(id,'dolacz',true)
  assert.deepEqual([(await widok('ania')).udzial.osob,(await widok('ania')).ulica.metry],[4,55000])
  const iga=await x.wejdz('iga')
  await s.ok('importuj',{},iga)
  assert.ok((await s.ok('porownaj',{},iga)).para,'kontrola dodatnia: import czeka na decyzję')
  const po=await widok('ania')
  assert.deepEqual([po.udzial.osob,po.ulica.metry,po.wklad.metry],[3,55000,20000])
})

test('osoba sama usuwa konto: do sumy trafia także bieg dopisany po ostatnim przeliczeniu',async t=>{
  const {x,s,g,widok,udzial}=await miasto(t)
  const zeton=await s.zarejestruj('zoe','Konto zoe')
  g.nadajRole('ewa',{org:'bm',konto:'zoe',rola:'zawodnik'})
  for(const id of ['ania','jan','ola','zoe'])assert.equal((await udzial(id,'dolacz',true)).s,200)
  assert.equal((await widok('ania')).ulica.metry,53000)
  await s.ok('zapiszReczny',{utc:utc('2026-12-21T07:00:00Z'),metry:11000,czas:3900,wersja:0,potwierdzam:true},await x.wejdz('zoe'))
  const r=await s.wejscie({typ:'usunKonto',zeton,konto:'zoe',dostawca:'test',dowod:s.dowod('sub-zoe'),potwierdzenie:'USUŃ KONTO',klucz:'usun-zoe'})
  assert.deepEqual([r.s,r.j.usuniete,r.j.gotowe],[200,true,true])
  const po=await widok('ania')
  assert.deepEqual([po.ulica.metry,po.ulica.liczby.uczestnicy],[64000,3])
})

test('ulica istnieje tylko w laboratorium i tylko wtedy, gdy gospodarz ją poda; bez niej ekran działa jak dotąd',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),ania=await x.wejdz('ania'),w=await x.s.her(ania,{typ:'akcje'})
  assert.deepEqual([w.ulica,w.udzial],[null,undefined])
  assert.notEqual((await x.s.post('udzialUlica',{id:ULICA.id,op:'dolacz',zgoda:true},ania)).s,200)
  assert.equal(MODULY.find(m=>m.id==='miasto-ulica').stan,'tylko-laboratorium')
  assert.match(readFileSync(new URL('./serwer.mjs',import.meta.url),'utf8'),/const zywaUlica=ulica&&bazaHeritage&&tozsamosc\?\.laboratorium&&/)
  assert.doesNotMatch(readFileSync(new URL('./hosting/gospodarz.mjs',import.meta.url),'utf8'),/ulica/i,'hosting jej nie podaje')
  for(const zla of [{...ULICA,id:'Zła nazwa'},{...ULICA,okno:{...ULICA.okno,limitM:0}},{...ULICA,okno:{...ULICA.okno,koniec:'2026-11-01'}},{...ULICA,nazwa:' '},null])assert.throws(()=>sprawdzUlice(zla))
})

test('zamknięta ulica nie przyjmuje zapisów, a licznik nie rekonstruuje wyniku',async t=>{
  const {widok,udzial}=await miasto(t,{ulica:{...ULICA,okno:{...ULICA.okno,koniec:'2026-12-22'}}})
  assert.equal((await udzial('ania','dolacz',true)).s,409)
  const w=await widok('ania')
  assert.deepEqual([w.ulica.stan,w.ulica.metry,w.udzial.otwarta],['archiwum',null,false])
})

test('w jednym czasie liczy się jeden bieg: trzy zapisy po 10 km dają 10 km, dwa czekają na organizatora, a drugi trening tego dnia liczy się osobno',async t=>{
  const {x,s,widok,udzial}=await miasto(t),sesja=await x.wejdz('ola')
  assert.equal((await udzial('ola','dolacz',true)).s,200)
  assert.equal((await widok('ola')).wklad.czeka,undefined)
  const dodaj=async(godz,metry,osobny)=>s.ok('zapiszReczny',{utc:utc('2026-12-22T'+godz+'Z'),metry,czas:3000,wersja:(await s.ok('porownaj',{},sesja)).wersja,potwierdzam:true,...(osobny?{osobny:true}:{})},sesja)
  await dodaj('07:00:00',10000);await dodaj('07:00:30',10010,true);await dodaj('07:01:00',10020,true)
  let w=(await widok('ola')).wklad
  assert.deepEqual([w.metry,w.czeka],[3000+10010,20020],'środkowy z trzech, dwa czekają')
  await dodaj('17:00:00',8000)
  w=(await widok('ola')).wklad
  assert.deepEqual([w.metry,w.czeka],[3000+10010+8000,20020])
  // Dziennik osoby zostaje pełny: to jej decyzja, że wpisy są osobne.
  assert.equal((await s.ok('porownaj',{},sesja)).wpisy.length,5)
})
