// Egzamin 2: co najmniej 50 rozmów wieloetapowych na dwóch kontach próbnych.
import test from 'node:test'
import assert from 'node:assert/strict'
import {pomiarRozmow} from './pomiary.mjs'
import {nowy,wady} from './narzedzia.mjs'
import {GRANICE_PAMIECI} from '../rdzen/pamiec.mjs'

const r=await pomiarRozmow()
test('jest co najmniej 50 rozmów i co najmniej jedna ma ponad 25 wypowiedzi',()=>{assert.ok(r.rozmow>=50);assert.ok(r.najdluzsza>25)})
test('każda tura spełnia oczekiwania scenariusza',()=>assert.deepEqual(r.bledy,[]))
test('półgodzinna rozmowa: 90 wypowiedzi, pamięć trzyma limit, odniesienia działają do końca',async()=>{
  const {w,zegar}=nowy(),roz=w.rozmowa('kasia')
  const kolo=['co jutro w planie','a pojutrze?','ile km w tym tygodniu','a w zeszłym?','jak mi poszło ostatnio','jakie tempo?','jaki mam rekord na 5 km','a na 10','kiedy mam start','opowiedz żart']
  const odp=[]
  for(let i=0;i<90;i++){zegar.przesun(20000);const k=await roz.powiedz(kolo[i%kolo.length]);assert.deepEqual(wady(k),[]);odp.push(k)}
  assert.ok(roz.pamiec.sesja('glowna').tury().length<=GRANICE_PAMIECI.tur)
  assert.equal(odp[81].zamiar,'plan');assert.equal(odp[87].zamiar,'rekord');assert.match(odp[87].tresc,/10 km/)
  // Do modelu poszłoby najwyżej kilka ostatnich wypowiedzi, nigdy cała historia.
  const m=roz.pamiec.sesja('glowna').dlaModelu()
  assert.ok(m.tury.length<=GRANICE_PAMIECI.doModelu)
  assert.ok(JSON.stringify(m).length<1500)
})
test('żarty i puenty nie powtarzają się raz za razem',async()=>{
  const {w}=nowy(),roz=w.rozmowa('filip')
  await roz.powiedz('możesz żartować')
  const z=[]
  for(let i=0;i<6;i++)z.push((await roz.powiedz('opowiedz żart')).tresc)
  for(let i=1;i<z.length;i++)assert.notEqual(z[i],z[i-1])
  assert.ok(new Set(z).size>=4)
})
test('po pół godzinie ciszy sesja zaczyna się od nowa, ustawienia zostają',async()=>{
  const {w,zegar}=nowy(),roz=w.rozmowa('filip')
  await roz.powiedz('mów krócej');await roz.powiedz('co jutro w planie')
  zegar.przesun(31*60000)
  const k=await roz.powiedz('a pojutrze?')
  assert.notEqual(k.zamiar,'plan')
  assert.equal(roz.styl().gadatliwosc,1)
})
