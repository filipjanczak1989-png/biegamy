import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {SYSTEM} from './genesis/genesis.mjs'

// Reality Check IV (Wicedyrektor, d3617f9e): po usunięciu konta w sumie ulicy zostawał wkład z ostatniego odczytu ulicy, a nie z dziennika.
// Osiemnaście prób: trzy drogi odejścia, trzy zmiany dziennika, z odczytem ulicy tuż przed odejściem i bez niego. Kryteria: koordynacja/RC4.md.
const ULICA={org:'bm',id:'fabianka',nazwa:'Ulica Próby',wersja:1,okno:{start:'2026-12-01',koniec:'2027-01-31',limitM:30000,celM:100000,wystartowala:true,zamknieta:false}}
const D=n=>new Intl.DateTimeFormat('sv-SE',{timeZone:'UTC'}).format(Date.parse('2026-12-10T00:00Z')+n*864e5)
const siec={org:'bm',siec:[{org:'bm',id:'fabianka',d:{nazwa:'Ulica Fabianka',rodzaj:'Społeczna',opis:'Zmyślona próba',organizator:'Próba',celM:100000,limitM:30000,start:'2026-12-01',koniec:'2027-01-31',styl:'Bursztyn',miejsce:1,znak:'Serce',prywatnosc:'Organizacja · od 3 osób',aktywnosc:'Biegi One'}}]}
async function scena(t,ulica=ULICA){
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',ulica}}),{s}=x,zeton=await s.zarejestruj('zoe','Konto zoe')
  x.g.nadajRole('ewa',{org:'bm',konto:'zoe',rola:'zawodnik'})
  for(const id of ['jan','ola']){x.g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id});x.g.nadajRole('ewa',{org:'bm',konto:id,rola:'zawodnik'})}
  const wersja=async z=>(await s.ok('porownaj',{},z)).wersja,bieg=async(id,dzien,metry)=>{const z=await x.wejdz(id);return (await s.ok('zapiszReczny',{utc:utc(dzien+'T07:00:00Z'),metry,czas:Math.round(metry*.36),wersja:await wersja(z),potwierdzam:true},z)).id}
  const dolacz=async id=>assert.equal((await s.post('udzialUlica',{id:'fabianka',op:'dolacz',zgoda:true,...(ulica.siec?{wersja:1}:{})},await x.wejdz(id))).s,200,id)
  for(const id of ['ania','ela','jan'])await dolacz(id)
  const suma=async()=>(await s.her(await x.wejdz('ania'),{typ:'akcje'})).ulica.metry
  const odeszli=()=>{const db=new DatabaseSync(s.pliki.heritage,{readOnly:true});try{return {suma:db.prepare('SELECT coalesce(sum(metry),0) n FROM heritage_akcja_odeszli').get().n,slady:JSON.stringify([db.prepare('SELECT * FROM heritage_akcja_odeszli').all(),db.prepare('SELECT * FROM heritage_akcja_pokwitowania').all(),db.prepare('SELECT * FROM heritage_akcja_udzialy').all()])}}finally{db.close()}}
  const koryguj=async(id,q)=>{const z=await x.wejdz('zoe');return s.ok('koryguj',{id,dostawca:'reczny',...q,wersja:await wersja(z)},z)}
  const sam=async()=>{const r=await s.wejscie({typ:'usunKonto',zeton,konto:'zoe',dostawca:'test',dowod:s.dowod('sub-zoe'),potwierdzenie:'USUŃ KONTO',klucz:'usun-zoe'});assert.deepEqual([r.s,r.j.gotowe],[200,true])}
  const odejscie={
    sam,
    operator:async()=>{x.g.usunKonto(SYSTEM,{konto:'zoe',powod:'decyzja-operatora'});await suma()},
    'utrata roli, potem sam':async()=>{x.g.odbierzRole('ewa',{org:'bm',konto:'zoe',rola:'zawodnik',powod:'koniec współpracy'});await sam()}
  }
  return {x,s,suma,bieg,dolacz,odeszli,koryguj,odejscie}
}
const zmiany={
  'dodany 18 km':{przed:async()=>{},po:async w=>{await w.bieg('zoe',D(3),18000)},metry:18000},
  'wycofany 18 km':{przed:async w=>{w.id=await w.bieg('zoe',D(3),18000)},po:async w=>w.koryguj(w.id,{operacja:'wycofaj'}),metry:0},
  'poprawiony z 18 na 12 km':{przed:async w=>{w.id=await w.bieg('zoe',D(3),18000)},po:async w=>w.koryguj(w.id,{operacja:'dystans',metry:12000}),metry:12000}
}
for(const droga of ['sam','operator','utrata roli, potem sam'])for(const [nazwa,z] of Object.entries(zmiany))for(const odczyt of [false,true])
  test('odejście: '+droga+' · '+nazwa+(odczyt?' · ulica odczytana przed odejściem':' · bez ponownego odczytu ulicy'),async t=>{
    const w=await scena(t)
    await z.przed(w);await w.dolacz('zoe');await w.suma()
    await z.po(w)
    if(odczyt)await w.suma()
    await w.odejscie[droga]()
    assert.deepEqual([w.odeszli().suma,await w.suma()],[z.metry,z.metry])
    assert.doesNotMatch(w.odeszli().slady,/zoe/)
    await w.x.restart()
    assert.deepEqual([w.odeszli().suma,await w.suma()],[z.metry,z.metry],'po restarcie')
  })

test('limit na dobę, bieg sprzed akcji, rezygnacja i brak zgody działają także przy odejściu bez odczytu',async t=>{
  await t.test('limit i okno',async t=>{
    const w=await scena(t)
    await w.dolacz('zoe')
    await w.bieg('zoe','2026-11-20',10000);await w.bieg('zoe',D(3),42000);await w.bieg('zoe',D(4),5000)
    await w.odejscie.operator()
    assert.equal(w.odeszli().suma,35000)
  })
  await t.test('rezygnacja',async t=>{
    const w=await scena(t)
    await w.bieg('zoe',D(3),18000);await w.dolacz('zoe');await w.suma()
    await w.s.post('udzialUlica',{id:'fabianka',op:'wyjdz'},await w.x.wejdz('zoe'))
    await w.bieg('zoe',D(4),7000)
    await w.odejscie['utrata roli, potem sam']()
    assert.deepEqual([w.odeszli().suma,await w.suma()],[0,0])
  })
  await t.test('nigdy nie dołączyła',async t=>{
    const w=await scena(t)
    await w.bieg('zoe',D(3),18000)
    await w.odejscie.operator()
    assert.equal(w.odeszli().suma,0)
  })
})
test('serwer staje między usunięciem konta a czyszczeniem danych: po starcie liczy się dziennik, raz, choć konta już nie ma',async t=>{
  const w=await scena(t)
  await w.dolacz('zoe');await w.bieg('zoe',D(3),18000)
  w.x.g.usunKonto(SYSTEM,{konto:'zoe',powod:'decyzja-operatora'})
  assert.equal(w.odeszli().suma,0,'kontrola dodatnia: czyszczenie jeszcze nie ruszyło')
  await w.x.restart()
  assert.deepEqual([await w.suma(),w.odeszli().suma],[18000,18000])
  const {ulica}=w.s.wnetrze()
  ulica.przedUsunieciem('zoe');ulica.przedUsunieciem('zoe')
  await w.x.restart()
  assert.deepEqual([await w.suma(),w.odeszli().suma],[18000,18000],'ponowienie')
})
test('sieć ulic Miasta Dobra: usunięcie przez operatora liczy dopisany bieg tą samą drogą',async t=>{
  const w=await scena(t,siec)
  await w.dolacz('zoe');await w.bieg('zoe',D(3),18000)
  await w.odejscie.operator()
  assert.equal(w.odeszli().suma,18000)
  await w.x.restart()
  assert.equal(await w.suma(),18000)
})
