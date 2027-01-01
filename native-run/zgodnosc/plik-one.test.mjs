// Plik zapisany przez telefon trafia do BiegaMy One: dziennik, analiza, plan, powtórka, poprawka i usunięcie. Prawdziwe One przez HTTP, konta zmyślone.
// PLIK=<plik z telefonu albo emulatora> node --test native-run/zgodnosc/plik-one.test.mjs    bez PLIK: plik zmyślony w tym samym kształcie
import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {srodowisko} from '../../one/convergence/srodowisko.mjs'

const zmyslony=()=>JSON.stringify({v:1,typ:'biegamy-podsumowanie',trening:{sesja:randomUUID(),utc:Date.parse('2026-12-30T06:00:00Z'),strefa:'Europe/Warsaw',rodzaj:'Spokojny bieg',metry:5000,szacowaneM:60,czas:1700,aktywny:1650,ruch:1640,przerw:0,przerwyS:0,jakosc:'pełna',aplikacja:'0.3-lab'}})
const tekst=process.env.PLIK?readFileSync(process.env.PLIK,'utf8'):zmyslony(),{trening:b}=JSON.parse(tekst),DOBA=86400000
const dzien=new Date(b.utc).toLocaleDateString('sv-SE',{timeZone:b.strefa})

test('droga pliku: telefon → One → dziennik → analiza → plan, a potem powtórka, poprawka i usunięcie',async t=>{
  t.mock.timers.enable({apis:['Date'],now:b.utc+b.czas*1000+60000})
  const s=srodowisko(t,{docelowy:true,telefonBiegu:{zegar:()=>Date.now(),laczenie:false}}),zetony={}
  await s.start()
  for(const id of ['aga','tom','ola'])zetony[id]=await s.zarejestruj(id,id[0].toUpperCase()+id.slice(1))
  await s.toz(zetony.aga,{typ:'zaloz',id:'studio',nazwa:'Studio',rodzaj:'studio',klucz:'o'})
  for(const [konto,rola] of [['tom','trener'],['ola','zawodnik']]){
    await s.cmd(zetony.aga,'studio','wlasciciel',{typ:'zapros',konto,rola,klucz:'z'+konto})
    await s.toz(zetony[konto],{typ:'odpowiedz',org:'studio',rola,tak:true,klucz:'o'+konto})
  }
  await s.cmd(zetony.aga,'studio','wlasciciel',{typ:'polacz',zawodnik:'ola',trener:'tom',klucz:'rel'})
  await s.cmd(zetony.ola,'studio','zawodnik',{typ:'udziel',odbiorca:'tom',zakresy:['plan','treningi'],klucz:'zg'})
  const wejdz=async(id,rola='zawodnik')=>(await s.toz(zetony[id],{typ:'wejdz',org:'studio',rola})).sesja,ola=await wejdz('ola'),tom=await wejdz('tom','trener')
  await s.ok('zlecBieg',{cel:'ola',id:null,data:dzien,typ:'Spokojny bieg',metry:Math.max(100,Math.round(b.metry/100)*100),wersja:0},tom)
  const stan=()=>s.ok('telefonBiegu',{typ:'stan'},ola),plik=(t=tekst)=>s.post('telefonBiegu',{typ:'plik',tekst:t},ola),dziennik=()=>s.ok('porownaj',{},ola)
  const tydzien=async()=>(await s.ok('analiza',{},ola)).tygodnie.at(-1).metry,plan=async()=>(await s.ok('mojKalendarz',{od:dzien},ola)).wpisy.find(c=>c.co==='trening')

  const z=await stan();assert.deepEqual([z.wlaczone,z.laczenie],[true,false],'One nie udaje łączenia kodem')
  assert.notEqual((await plan()).stan,'wykonany')
  const r=await s.ok('telefonBiegu',{typ:'plik',tekst},ola);assert.equal(r.stan,'zapisany')
  const [w]=(await dziennik()).wpisy
  assert.deepEqual([w.dostawca,w.metry,w.czas,w.utc,w.dzien],['telefon',b.metry,b.czas,b.utc,dzien],'liczby z telefonu bez zmian')
  assert.equal(await tydzien(),b.metry,'analiza liczy bieg raz');assert.equal((await plan()).stan,'wykonany','plan tego dnia jest wykonany')
  assert.deepEqual((await s.ok('treningi',{cel:'ola'},tom)).wpisy.map(x=>x.metry),[b.metry],'trener ze zgodą widzi ten sam bieg')

  // Ponowienie, zmieniona treść i uszkodzony plik.
  assert.equal((await s.ok('telefonBiegu',{typ:'plik',tekst},ola)).powtorzenie,true)
  assert.equal((await s.ok('telefonBiegu',{typ:'plik',tekst:JSON.stringify({v:1,typ:'biegamy-podsumowanie',trening:{...b,metry:b.metry+10}})},ola)).stan,'inna-tresc')
  for(const zly of ['',tekst.slice(0,-9),'{"v":1}',JSON.stringify({v:1,typ:'biegamy-podsumowanie',trening:{...b,metry:-1}})])assert.equal((await plik(zly)).s,400)
  assert.deepEqual([(await dziennik()).wpisy.length,await tydzien()],[1,b.metry])

  // Poprawka człowieka zostaje także po ponownym wczytaniu tego samego pliku.
  await s.ok('koryguj',{operacja:'dystans',dostawca:'telefon',id:w.id,wersja:(await dziennik()).wersja,metry:b.metry+50},ola)
  await s.ok('telefonBiegu',{typ:'plik',tekst},ola)
  assert.deepEqual([(await dziennik()).wpisy.map(x=>x.metry),await tydzien()],[[b.metry+50],b.metry+50])

  // Usunięty bieg znika z sum i nie wraca po cichu z pliku. Przywraca go tylko osoba.
  const zmien=async operacja=>s.ok('koryguj',{operacja,dostawca:'telefon',id:w.id,wersja:(await dziennik()).wersja},ola)
  await zmien('wycofaj');assert.deepEqual([(await dziennik()).wpisy.length,await tydzien()],[0,0]);assert.notEqual((await plan()).stan,'wykonany')
  assert.equal((await s.ok('telefonBiegu',{typ:'plik',tekst},ola)).powtorzenie,true)
  assert.equal((await dziennik()).wpisy.length,0,'ponowne wczytanie nie wskrzesza usuniętego')
  await zmien('przywroc');assert.equal(await tydzien(),b.metry+50)
})
