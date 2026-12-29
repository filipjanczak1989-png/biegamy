import test from 'node:test'
import assert from 'node:assert/strict'
import {sekundy,oblicz,km,minuty,odcinki,opisOdcinka} from '../wartosci-treningu.mjs'
import {podglad} from './kontrakt.mjs'
import {porownaj} from '../ten-sam-bieg.mjs'

test('każda para, zaokrąglenie przed formatowaniem, ochrona trzeciej wartości',()=>{
  const dane={metry:7500,czas:2475,tempo:sekundy('5:30')}
  for(const k of Object.keys(dane))assert.deepEqual(oblicz({...dane,[k]:null}),{...dane,wyliczone:k})
  assert.equal(minuty(dane.czas),'41:15')
  assert.equal(km(7315),'7,315 km')
  assert.equal(minuty(oblicz({metry:5000,czas:1799}).tempo),'6:00')
  assert.equal(sekundy('1:02:03'),3723)
  for(const s of ['1:60','1.5','2:3','-1:00'])assert.ok(Number.isNaN(sekundy(s)))
  for(const w of [{},{metry:0,tempo:330},{metry:1.5,czas:2},{czas:172801,tempo:500},{...dane,czas:2500}])assert.throws(()=>oblicz(w))
})
test('przerwy stojące nie otrzymują tempa, suma kontrolowana względem biegu',()=>{
  const seria=[{rodzajOdcinka:'powtorzenie',ile:4,metry:400,czas:100},{rodzajOdcinka:'przerwa',ile:3,metry:0,czas:45},{rodzajOdcinka:'miedzyczas',ile:1,metry:1000,czas:329}]
  assert.deepEqual(odcinki(seria),{wiersze:seria,metry:2600,czas:864})
  assert.match(opisOdcinka(seria[0]),/4:10 min/)
  assert.doesNotMatch(opisOdcinka(seria[1]),/min/)
  assert.throws(()=>odcinki(seria,{metry:2600,czas:863}))
  for(const v of [[],[{}],[{...seria[0],plik:true}],Array(101).fill(seria[0]),[{...seria[1],ile:0}]])assert.throws(()=>odcinki(v))
})
test('podgląd, metry, strefy, niedostępne dane, linki i parametry urządzenia',()=>{
  const w={sport:'Bieg',dzien:'2026-10-25',start:'02:10',utc:Date.parse('2026-10-25T01:10Z'),strefa:'Europe/Warsaw',metry:7315,
    czas:2500,ruch:2400,hr:155,max:180,kcal:525,wznios:10,kadencja:180,moc:261,link:'https://example.org/a'}
  for(const z of ['ocr','fit','gpx','tcx','zegarek','reczny']){
    const p=podglad(z,w,{moc:'niepewne'})
    assert.deepEqual(p.bledy,[])
    assert.deepEqual(p.dane,{...w,km:7.315})
    assert.equal(p.pochodzenie.moc,'niepewne')
    assert.deepEqual(p.wyliczone,{tempoCalkowite:342,tempoRuchu:328})
    assert.equal(p.dane.tempo,undefined)
  }
  for(const v of [{hr:200},{start:'03:10'},{ruch:2700},{km:7.32},{link:'https://user:pass@example.org'},{link:'https://example.org/?token=a'},{link:'javascript:alert(1)'}])
    assert.ok(podglad('zegarek',{...w,...v}).bledy.length)
  assert.throws(()=>podglad('ocr',{obraz:'x'}))
})
test('kolizje we wszystkich kierunkach, 6 źródeł, osobna sesja kolejnego dnia',()=>{
  const baza={utc:Date.parse('2026-12-11T12:15:00Z'),metry:7315,czas:2500,strefa:'Europe/Warsaw'}
  const wpisy=['ocr','fit','gpx','intervals','strava','reczny'].map(k=>({...baza,dostawca:k==='ocr'?'reczny':k,zrodloImportu:k}))
  for(const a of wpisy)for(const b of wpisy){
    assert.equal(porownaj(a,b),[a,b].some(w=>w.dostawca==='reczny')?'moze':'ten sam')
    assert.equal(porownaj(a,{...b,utc:b.utc+86400000}),'inny')
  }
})

import {zPrzebiegu} from './kontrakt.mjs'
import {czytajPrzebieg,przebieg,miary} from '../przebieg.mjs'
import {swiatPrzebiegu,doFit,doGpx,doTcx} from '../swiat-przebieg.mjs'

test('wspólny podgląd pełnego treningu z trzech formatów, bez przesyłania punktów',()=>{
  const dane=swiatPrzebiegu([{s:420,v:3},{s:65,stop:true},{s:360,v:3.3}],{moc:true})
  for(const gen of [doFit,doGpx,doTcx]){
    const p=przebieg(czytajPrzebieg(gen(dane)))
    const w=zPrzebiegu(p,miary(p))
    assert.deepEqual(w.bledy,[])
    assert.equal(w.dane.czas,845)
    assert.ok(w.dane.ruch<w.dane.czas)
    assert.ok(w.dane.metry>2300)
    assert.ok(!('probki' in w.dane))
    assert.throws(()=>zPrzebiegu(p,miary(p,0,60)))
  }
})
