// Pełna podróż HTTP na jednym koncie. World jest wejściem API z symulacji.
// Potwierdzenie fizycznego treningu wymaga oddzielnej próby na urządzeniu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {srodowisko} from './convergence/srodowisko.mjs'
import {zlecenie} from './convergence/fit-probny.mjs'
import {POTWIERDZENIE} from './convergence/tozsamosc.mjs'
// BM_BEZ_WIESLAWA=1: ta sama droga na podstawowym One. Pytania do pomocnika dostają odmowę, a trening przesuwa sama osoba.
const sam=process.env.BM_BEZ_WIESLAWA==='1'
const ulica={org:'las',id:'ulica-proby',nazwa:'Ulica Próby',wersja:1,okno:{start:'2026-12-01',koniec:'2027-01-31',limitM:30000,celM:100000,wystartowala:true,zamknieta:false}}
for(const world of [false,true])test('23 kroki · '+(world?'World i bieg':'bieg'),async t=>{
  let numer=0
  function log(n,v=''){
    assert.equal(++numer,n)
    console.log(world?'World':'One',n,v)
  }
  t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-23T17:00:00Z')})
  const s=srodowisko(t,{beta:'Zamknięta Beta',ulica})
  // Po hakach srodowiska: gdy ta kontrola pada, serwer jest już zamknięty i zestaw się nie zawiesza.
  t.after(()=>assert.equal(numer,23))
  await s.start()
  const z={},role={ewa:'wlasciciel',ania:'zawodnik',jan:'trener',ola:'pracownik'}
  const konto=n=>'k'+n.padEnd(12,'a')
  for(const n of Object.keys(role))z[n]=await s.zarejestruj(konto(n),'Próba '+n)
  log(1)
  await s.toz(z.ewa,{typ:'zaloz',id:'las',nazwa:'Studio Las',rodzaj:'studio',klucz:'o'})
  const wejdz=async n=>(await s.toz(z[n],{typ:'wejdz',org:'las',rola:role[n]})).sesja
  const wl=q=>s.cmd(z.ewa,'las','wlasciciel',q)
  for(const n of ['ania','jan','ola']){
    await wl({typ:'zapros',konto:konto(n),rola:role[n],klucz:n})
    await s.toz(z[n],{typ:'odpowiedz',org:'las',rola:role[n],tak:true,klucz:'tak'})
  }
  let a=await wejdz('ania')
  await s.her(a,{typ:'profil',nazwa:'Biegaczka',widok:'publiczny',klucz:'prof'})
  log(2)
  const {wersjaCelu}=await s.ok('wlasne',{},a)
  assert.equal((await s.ok('celTygodnia',{metry:35000,wersja:wersjaCelu},a)).metry,35000)
  log(3)
  await wl({typ:'polacz',zawodnik:konto('ania'),trener:konto('jan'),klucz:'polacz'})
  a=await wejdz('ania')
  const cel={cel:konto('ania')}
  assert.equal((await s.post('historiaSerii',cel,await wejdz('jan'))).s,403)
  await s.ok('genesis',{typ:'udziel',odbiorca:konto('jan'),zakresy:['plan','treningi'],klucz:'zgoda'},a)
  log(4)
  await s.ok('zlecBieg',zlecenie(konto('ania'),'2026-12-24'),await wejdz('jan'))
  a=await wejdz('ania')
  const plan=async()=>JSON.stringify((await s.ok('mojKalendarz',{},a)).wpisy)
  const pyta=async tekst=>{
    if(!sam)return (await s.ok('czeslaw',{tekst,miejsce:'ogolne'},a)).tresc
    assert.equal((await s.post('czeslaw',{tekst,miejsce:'ogolne'},a)).s,503);return null
  }
  const przed=await plan()
  assert.match(przed,/2026-12-24/)
  log(5)
  const rozmowa=await pyta('Co mam jutro w planie?')
  if(!sam)assert.match(rozmowa,/12 km/)
  log(6,rozmowa??'')
  await pyta('Przesuń jutrzejszy trening na piątek.')
  const id=sam?null:(await s.ok('czeslawStart',{miejsce:'ogolne'},a)).propozycje[0].id
  assert.equal(await plan(),przed)
  log(7)
  if(sam){
    const t=await s.ok('tydzienPlanu',{},a),j=t.jednostki.find(x=>x.data==='2026-12-24'),ruch={id:j.id,data:'2026-12-25',wersja:t.wersje[j.kanal??'trener']}
    await s.ok('przesunTrening',ruch,a)
    // Powtórka tej samej prośby nic nie zmienia, a inna decyzja ze starej wersji jest odrzucana.
    const po=await plan();await s.ok('przesunTrening',ruch,a);assert.equal(await plan(),po);assert.equal((await s.post('przesunTrening',{...ruch,data:'2026-12-26'},a)).s,409)
  }else{
    await s.ok('czeslawZatwierdz',{id},a)
    assert.equal((await s.post('czeslawZatwierdz',{id},a)).s,409)
  }
  assert.match(await plan(),/2026-12-25/)
  log(8)
  t.mock.timers.setTime(Date.parse('2026-12-25T17:00:00Z'))
  async function odnow(){for(const n of Object.keys(z))z[n]=await s.zetonDla('sub-'+konto(n));a=await wejdz('ania')}
  await odnow()
  await s.ok('udzialUlica',{op:'dolacz',id:ulica.id,zgoda:true},a)
  const wklad=async()=>(await s.her(a,{typ:'akcje'})).wklad.metry
  const km=async()=>(await s.ok('porownaj',{},a)).wpisy.map(w=>w.metry)
  if(world){
    const gra={kanal:'ab'.repeat(16),nr:1,punkty:660,metry:800,zrodlo:'symulacja'}
    for(let i=0;i<2;i++)await s.ok('wynikGry',gra,a)
    assert.equal(await wklad(),0);assert.deepEqual(await km(),[])
    const w=await pyta('Jak mi poszło w World?');if(!sam)assert.match(w,/800 m wirtualnie/)
  }
  const bieg={utc:Date.parse('2026-12-25T07:00:00Z'),metry:12000,czas:3600,wersja:0,potwierdzam:true}
  await s.ok('zapiszReczny',bieg,a)
  log(9)
  assert.deepEqual(await km(),[12000]);log(10)
  const analiza=await s.ok('historiaSerii',{},a)
  assert.deepEqual(analiza.realizacja.map(r=>[r.data,r.plan,r.wykonanie.metry,r.wykonanie.procent]),[['2026-12-25',12000,12000,100]])
  log(11)
  const komentarz=await pyta('Przeanalizuj mój ostatni bieg')
  if(!sam)assert.match(komentarz,/12 km/);log(12,komentarz??'')
  assert.deepEqual((await s.ok('historiaSerii',cel,await wejdz('jan'))).realizacja,analiza.realizacja);log(13)
  const medale=async()=>(await s.her(a,{typ:'sport'})).historia.filter(x=>x.stan==='ważna').map(x=>x.id)
  assert.ok((await medale()).includes('dwucyfrowy'));log(14,await medale())
  assert.equal(await wklad(),12000);log(15)
  const zajecia=await s.termin(await wejdz('ewa'),[konto('ania')])
  await s.ok('zapiszMnie',{zajecia,cykl:0},a);log(16)
  const lista=async()=>(await s.ok('studio',{},await wejdz('ola'))).zajecia.find(z=>z.id===zajecia).lista
  assert.deepEqual(await lista(),[konto('ania')]);log(17)
  const stan=async()=>[await lista(),await km(),await medale(),await wklad(),await plan()]
  const stan1=await stan()
  await s.stop();await s.start();log(18)
  assert.equal((await s.post('kontekst',{},a)).s,401)
  await odnow()
  assert.deepEqual(await stan(),stan1);log(19)
  const prawa=()=>({zeton:z.ania,konto:konto('ania'),dostawca:'test',dowod:s.dowod('sub-'+konto('ania'))})
  const kopia=await s.wejscie({typ:'kopiaDanych',...prawa()})
  assert.equal(kopia.s,200);assert.match(JSON.stringify(kopia.j),/12000/);log(20)
  const stara=await wejdz('jan')
  await s.ok('genesis',{typ:'cofnij',odbiorca:konto('jan'),zakresy:['treningi'],klucz:'cofnij'},a);log(21)
  assert.ok([401,403,409].includes((await s.post('historiaSerii',cel,stara)).s))
  assert.equal((await s.post('historiaSerii',cel,await wejdz('jan'))).s,403)
  await s.ok('decyzjePlanu',cel,await wejdz('jan'));log(22)
  assert.equal((await s.wejscie({typ:'usunKonto',...prawa(),potwierdzenie:POTWIERDZENIE,klucz:'koniec'})).s,200)
  assert.equal((await s.post('kontekst',{},a)).s,401);log(23)
})
