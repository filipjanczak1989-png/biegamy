// Egzamin 9: koszty i skuteczność pamięci podręcznej. Koszt liczony według cennika z liczby tokenów zgłoszonej przez SYMULATOR, nic nie zostało zapłacone.
import test from 'node:test'
import assert from 'node:assert/strict'
import {pomiarEkonomii} from './pomiary.mjs'
import {nowy} from './narzedzia.mjs'
import {adapter,CENNIKI,kosztUSD,tokeny,MIN_PAMIECI_TOKENOW,zadanieRozumienia,zadanieWypowiedzi} from '../adapter/modele.mjs'
import {symulatorModelu} from '../adapter/symulator.mjs'
import {budzet,LIMITY} from '../ekonomia/budzet.mjs'
import {koszt,SCENARIUSZE,UZYTKOWNICY,TOKENY,ZALOZENIA,raport} from '../ekonomia/koszty.mjs'
import {CENNIK} from '../../one/modele/koszt.mjs'

const e=await pomiarEkonomii()
test('powtórzone pytania: większość odpowiedzi z pamięci podręcznej, model wołany raz na pytanie i konto',()=>{
  assert.equal(e.wypowiedzi,56)
  assert.ok(e.wywolanModelu<=14,String(e.wywolanModelu))
  assert.ok(e.skutecznoscPamieci>=.7,String(e.skutecznoscPamieci))
  assert.ok(e.usdNaWypowiedz<.0001,String(e.usdNaWypowiedz))
})
test('do modelu nie idzie historia rozmowy ani dane: zapytanie ma ograniczony rozmiar',()=>{
  assert.ok(e.najdluzszeZapytanieZnakow<6000,String(e.najdluzszeZapytanieZnakow))
  for(const x of e.dziennik)assert.ok(x.uzytkownik.length<1500)
})
test('proste pytania nie wołają modelu do zrozumienia: rozumienie lokalne wystarcza',()=>assert.equal(e.dziennik.filter(x=>x.cel==='rozumienie').length,0))
test('cennik adaptera jest tym samym cennikiem co w One',()=>{
  const c=CENNIKI['claude-haiku']
  assert.equal(c.wejscie,CENNIK.wejscie);assert.equal(c.wyjscie,CENNIK.wyjscie);assert.equal(c.kursNBP,CENNIK.kursNBP)
  assert.equal(kosztUSD({wejscie:1e6,wyjscie:1e6},c),c.wejscie+c.wyjscie)
  assert.ok(c.pamiecOdczyt<c.wejscie&&c.pamiecZapis>c.wejscie)
})
test('stała część rozumienia mieści się w pamięci dostawcy, stała część wypowiedzi nie (znany brak)',()=>{
  assert.ok(TOKENY.rozumienieStale>=MIN_PAMIECI_TOKENOW);assert.ok(TOKENY.wypowiedzStale<MIN_PAMIECI_TOKENOW)
  const a=adapter('claude-haiku'),z=a.podglad(zadanieRozumienia([],'co tam')),w=a.podglad(zadanieWypowiedzi('co tam',['Fakt.']))
  assert.ok(z.system[0].cache_control&&w.system[0].cache_control)
  assert.equal(z.model,'claude-haiku-5-5')
})
test('limity na osobę: po wyczerpaniu budżetu dziennego rozmowa działa dalej lokalnie',async()=>{
  const sym=symulatorModelu(),{w,zegar}=nowy({adapter:adapter('claude-haiku',{transport:sym.transport,symulacja:true}),limity:{...LIMITY,dzienneUSD:.0005}}),r=w.rozmowa('filip')
  const pytania=['ile km w tym tygodniu','ile km w grudniu','ile km w listopadzie','jak mi poszło ostatnio','kiedy mam start','rekordy','co jutro w planie','plan na ten tydzień']
  for(const p of pytania){zegar.przesun(20000);const k=await r.powiedz(p);assert.ok(k.tresc.length>10)}
  assert.ok(sym.stan.wywolania<pytania.length,String(sym.stan.wywolania))
  assert.ok(w.budzet.stat.odmowy['limit-dzienny']>=1)
  assert.ok(w.budzet.stan('filip').usdDzien<=.0005)
  // Limit jednego konta nie zabiera budżetu drugiemu.
  zegar.przesun(20000)
  assert.equal((await w.rozmowa('kasia').powiedz('ile km w grudniu')).zrodlo,'model')
})
test('ochrona przed powtarzaniem: to samo wywołanie równolegle i w krótkim oknie wykonuje się raz',async()=>{
  let t=0,ile=0
  const b=budzet({zegar:()=>t}),praca=async()=>{ile++;await new Promise(r=>setTimeout(r,5));return {usd:.0001}}
  await Promise.all([b.raz('filip','k',praca),b.raz('filip','k',praca),b.raz('filip','k',praca)])
  assert.equal(ile,1);assert.equal(b.stat.zlaczone,2)
  t=5000;await b.raz('filip','k',praca);assert.equal(ile,1);assert.equal(b.stat.powtorki,1)
  t=LIMITY.oknoPowtorki+6000;await b.raz('filip','k',praca);assert.equal(ile,2)
  await b.raz('kasia','k',praca);assert.equal(ile,3)
})
test('limit częstości: najwyżej kilka wywołań na minutę na konto',()=>{
  let t=0
  const b=budzet({zegar:()=>t})
  for(let i=0;i<LIMITY.naMinute;i++){assert.equal(b.powod('filip',.0001),null);b.raz('filip','k'+i,async()=>({usd:.0001}))}
  assert.equal(b.powod('filip',.0001),'za-czesto');assert.equal(b.powod('kasia',.0001),null)
  t=61000;assert.equal(b.powod('filip',.0001),null)
})
test('kalkulator: 2, 10, 100, 1000 i 10 000 osób, koszt rośnie z liczbą osób, bieg kosztuje zero',()=>{
  assert.deepEqual([...UZYTKOWNICY],[2,10,100,1000,10000]);assert.equal(ZALOZENIA.wywolanWBiegu,0)
  for(const s of Object.values(SCENARIUSZE)){
    let poprz=0
    for(const o of UZYTKOWNICY){
      const k=koszt(o,s)
      assert.ok(k.usd>poprz);poprz=k.usd
      assert.ok(k.usd<k.naiwnieUSD,'ekonomia ma być tańsza niż wysyłanie wszystkiego')
      assert.ok(Math.abs(k.pln-k.usd*CENNIK.kursNBP)<1e-9)
      assert.ok(k.bezModelu>0&&k.bezModelu<1)
    }
  }
  const r=raport()
  for(const o of [/\| 2 \|/,/\| 10 \|/,/\| 100 \|/,/\| 1000 \|/,/\| 10\s000 \|/])assert.match(r,o)
  assert.match(r,/platform\.claude\.com\/docs\/en\/about-claude\/pricing/);assert.match(r,/nie pomiar/)
})
test('szacunek tokenów jest ostrożny: polski tekst liczony gęściej niż angielska reguła czterech znaków',()=>assert.ok(tokeny('x'.repeat(220))>=100))
