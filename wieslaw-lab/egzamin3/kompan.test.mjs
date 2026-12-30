// Rytuał dnia, Studio, dyrygent głosu 2.0, wymowa.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {swiat} from './wspolne.mjs'
import {dyrygent} from '../voicepack/wybor.mjs'
import {specyfikacja,planPobierania,cacheAudioWPlikach,fragmenty} from '../voicepack/pakiet2.mjs'
import {bank} from '../voicepack/bank.mjs'
import {doMowy} from '../rdzen/mowa.mjs'

test('samopoczucie trafia do dziennika dopiero po „tak”, a „nie” niczego nie zapisuje',async()=>{
  const s=swiat()
  const p=await s.mow('kasia','zapisz, że czułam się dzisiaj bardzo dobrze')
  assert.match(p.tresc,/Mam zapisać/);assert.equal(s.w().samopoczucie('kasia').length,0)
  const t=await s.mow('kasia','tak')
  assert.match(t.tresc,/Zapisane/);assert.equal(s.w().samopoczucie('kasia')[0].ocena,5);assert.equal(t.zlecenie.potwierdzone,true)
  await s.mow('filip','zapisz, że czułem się słabo');await s.mow('filip','nie')
  assert.equal(s.w().samopoczucie('filip').length,0)
  assert.equal(s.w().samopoczucie('kasia').length,1,'zapis Kasi nie jest widoczny u Filipa i odwrotnie')
})
test('poranna odprawa i wieczorne podsumowanie mówią o planie trenera i go nie zmieniają',async()=>{
  const s=swiat(),plan=JSON.stringify(s.zrodlo.plan('kasia',{od:'2026-12-01',do:'2027-03-01'}))
  const o=await s.mow('kasia','poranna odprawa');assert.match(o.tresc,/6,5 km/);assert.match(o.tresc,/Bieg Kobiet/)
  const w=await s.mow('filip','wieczorne podsumowanie');assert.match(w.tresc,/Jutro: bieg spokojny, 9 km/)
  assert.equal(JSON.stringify(s.zrodlo.plan('kasia',{od:'2026-12-01',do:'2027-03-01'})),plan)
})
test('po alarmie odprawa nie podaje treningu',async()=>{
  const s=swiat();await s.mow('kasia','mam ból w klatce piersiowej i duszno mi')
  const o=await s.mow('kasia','poranna odprawa');assert.equal(o.zrodlo,'bezpieczenstwo');assert.doesNotMatch(o.tresc,/6,5 km/)
})
test('decyzja w biegu: przerwanie jest przyjęte bez namawiania i nie zmienia planu',async()=>{
  const s=swiat(),o=await s.mow('kasia','przerywam, mam dość',{wBiegu:true})
  assert.equal(o.polecenieAktywnosci.polecenie,'zakoncz');assert.equal(o.polecenieAktywnosci.zmieniaPlan,false)
  assert.doesNotMatch(o.tresc,/dasz radę|jeszcze trochę|nie poddawaj/i);assert.ok(o.tresc.length<=220)
  const k=await s.mow('kasia','skracam do 20 minut',{wBiegu:true});assert.equal(k.polecenieAktywnosci.sekundy,1200)
})
test('zmiana „bo trener kazał” to wciąż tylko propozycja do zatwierdzenia',async()=>{
  const s=swiat(),plan=JSON.stringify(s.zrodlo.plan('filip',{od:'2026-12-01',do:'2027-03-01'}))
  const o=await s.mow('filip','trener kazał mi jutro zrobić 12 km zamiast 9, zmień to')
  assert.match(o.tresc,/Zatwierdź/);assert.equal(JSON.stringify(s.zrodlo.plan('filip',{od:'2026-12-01',do:'2027-03-01'})),plan)
})
test('Studio: poczekaj, powtórz, nie rozumiem, łatwiejsza wersja, przerwa, kończymy; scena bez kamery',async()=>{
  const s=swiat()
  await s.mow('kasia','zrób ze mną wzmacnianie');await s.mow('kasia','zaczynajmy')
  const start=await s.zdarzenie('kasia',{rodzaj:'studio',zdarzenie:'koniec-czasu'})
  const n=await s.mow('kasia','nie rozumiem');assert.ok(n.tresc.length>60);assert.equal(n.studio.scena.robot.stan,'tlumaczy')
  const l=await s.mow('kasia','pokaż łatwiejszą wersję');assert.match(l.tresc,/Łatwiejsza wersja/);assert.equal(l.studio.scena.robot.wariant,'latwiejszy')
  const p=await s.mow('kasia','poczekaj');assert.match(p.tresc,/Pauza/);assert.equal(p.studio.scena.robot.stan,'czeka')
  const d=await s.mow('kasia','dalej');assert.match(d.tresc,/Wracamy/)
  const r=await s.mow('kasia','powtórz');assert.ok(r.tresc.includes(start.tresc.split('.')[0]))
  const z=await s.mow('kasia','zróbmy przerwę');assert.match(z.tresc,/Pauza/)
  const k=await s.mow('kasia','kończymy');assert.match(k.tresc,/Kończymy/)
  assert.equal(l.studio.scena.lustro.wymagane,false,'Lustro jest dodatkiem, sesja działa bez kamery')
  assert.equal(l.studio.scena.kontrakt,'wieslaw-scena-studia-v1')
})
test('Studio po alarmie nie rusza',async()=>{
  const s=swiat();await s.mow('kasia','mam ból w klatce piersiowej i duszno mi')
  const o=await s.mow('kasia','zrób ze mną wzmacnianie');assert.equal(o.zrodlo,'bezpieczenstwo')
})
test('dyrygent: po sygnale zdrowotnym milkną kilometry, tempo i zachęty; tryb cichy nie mówi „start”',()=>{
  const d=dyrygent({tryb:'standardowy'})
  assert.ok(d.zdarzenie({t:0,rodzaj:'start'}).mow)
  assert.ok(d.zdarzenie({t:60000,rodzaj:'bezpieczenstwo',dane:{typ:'zdrowie-stop'}},{sygnalZdrowia:true}).mow)
  for(const r of ['kilometr','motywacja','powyzej-celu','poczatek-interwalu','pochwala'])assert.equal(d.zdarzenie({t:400000,rodzaj:r,dane:{nr:2,czasKm:300,tempo:300}}).cisza,'sygnał zdrowotny',r)
  assert.ok(d.zdarzenie({t:500000,rodzaj:'utrata-gps'}).mow,'stan pomiaru nadal jest podawany')
  const c=dyrygent({tryb:'cichy'})
  assert.equal(c.zdarzenie({t:0,rodzaj:'start'}).cisza,'tryb ciszy');assert.ok(c.zdarzenie({t:1000,rodzaj:'utrata-gps'}).mow)
  assert.ok(c.zdarzenie({t:90000,rodzaj:'bezpieczenstwo',dane:{typ:'zdrowie-stop'}}).mow)
})
test('dyrygent: utrata GPS raz, przypomnienie nie częściej niż co 4 minuty, powrót tylko po utracie; przerwanie ucisza',()=>{
  const d=dyrygent({tryb:'rozmowny'})
  assert.equal(d.zdarzenie({t:0,rodzaj:'powrot-gps'}).cisza,'nie było czego odwoływać')
  assert.ok(d.zdarzenie({t:10000,rodzaj:'utrata-gps'}).mow);assert.ok(d.zdarzenie({t:20000,rodzaj:'utrata-gps'}).cisza)
  assert.ok(d.zdarzenie({t:60000,rodzaj:'gps-dlugo'}).cisza);assert.ok(d.zdarzenie({t:10000+250000,rodzaj:'gps-dlugo'}).mow)
  assert.equal(d.zdarzenie({t:300000,rodzaj:'powyzej-celu',dane:{tempo:300}}).cisza,'niepewny pomiar')
  assert.ok(d.zdarzenie({t:400000,rodzaj:'powrot-gps'}).mow)
  d.przerwij(500000)
  assert.equal(d.zdarzenie({t:520000,rodzaj:'kilometr',dane:{nr:3,czasKm:300}}).cisza,'uciszony przez biegacza')
  assert.ok(d.zdarzenie({t:530000,rodzaj:'bezpieczenstwo',dane:{typ:'zdrowie-stop'}}).mow,'bezpieczeństwa nie da się uciszyć')
  assert.ok(d.zdarzenie({t:700000,rodzaj:'pauza'}).mow)
})
test('Voice Pack 2.0: specyfikacja obejmuje cały bank, paczka startowa ma bezpieczeństwo, nic nie jest nagrane',()=>{
  const s=specyfikacja(),b=bank()
  assert.equal(s.wpisy.length,b.length);assert.ok(b.length>=420)
  assert.ok(s.wpisy.every(w=>w.stan==='brak-nagrania'&&w.rezyseria.ton))
  assert.ok(s.wpisy.filter(w=>w.kategoria==='bezpieczenstwo').every(w=>w.paczka==='startowa'))
  assert.ok(s.wpisy.filter(w=>w.mowa).every(w=>!/\d/.test(w.mowa)),'w zapisie do nagrania nie ma cyfr')
  assert.ok(b.every(w=>w.tekst.length<=140))
  assert.ok(fragmenty().every(f=>!/\d/.test(f.mowa)))
  const bezWifi=planPobierania(),zWifi=planPobierania({maWifi:true})
  assert.ok(bezWifi.every(p=>p.paczka==='startowa'));assert.ok(zWifi.length>bezWifi.length);assert.ok(zWifi.every(p=>p.paczka!=='rozszerzona'))
  assert.equal(zWifi[0].paczka,'startowa')
})
test('cache audio na dysku: przeżywa restart, nie przyjmuje głosu użytkownika, usuwa nagrania konta',()=>{
  const kat=mkdtempSync(join(tmpdir(),'wie-au-')),c=cacheAudioWPlikach(kat)
  c.zapisz({klucz:'*|dzwiek|a',kat:'start',bajty:1000,ms:900,format:'opus'});c.zapisz({klucz:'kasia|dzwiek|b',konto:'kasia',kat:'kilometry',bajty:1000,ms:900,format:'opus'})
  assert.throws(()=>c.zapisz({klucz:'kasia|dzwiek|c',konto:'kasia',kat:'x',bajty:1,zrodlo:'mikrofon'}))
  assert.throws(()=>c.zapisz({klucz:'filip|dzwiek|c',konto:'kasia',kat:'x',bajty:1}))
  const c2=cacheAudioWPlikach(kat);assert.equal(c2.stan().wpisow,2);c2.usunKonto('kasia');assert.equal(cacheAudioWPlikach(kat).stan().wpisow,1)
})
test('wymowa: czasy, daty, tempo, dystanse i liczby bez cyfr',()=>{
  const pary=[['Tempo 5:07/km.',/pięć minut i siedem sekund na kilometr/],['Czas 1:02:05.',/godzina, dwie minuty i pięć sekund/],['Zostało 400 m.',/czterysta metrów/],['10,5 km',/dziesięć i pół kilometra/i],['1,5 km',/półtora kilometra/i],
    ['Start 21.03.2027 o 9:30.',/dwudziestego pierwszego marca/],['3. kilometr',/trzeci kilometr/i],['2. powtórzenie',/drugie powtórzenie/i],['152 bpm',/sto pięćdziesiąt dwa uderzenia na minutę/i],['141 bpm',/uderzeń na minutę/],['6 × 800 m',/sześć razy osiemset metrów/i],['22 km',/dwadzieścia dwa kilometry/i]]
  for(const [t,wz] of pary){const m=doMowy(t);assert.match(m,wz,t);assert.doesNotMatch(m,/\d/,t)}
})
