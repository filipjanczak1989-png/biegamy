// Port obliczeń gospodarza w kształcie One 1.4.5 (wartości bez zaokrąglenia) daje te same zdania co zastępnik laboratoryjny.
import test from 'node:test'
import assert from 'node:assert/strict'
import {wieslaw} from '../wieslaw.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {magazynWPamieci} from '../trwalosc/magazyn.mjs'
import {portLaboratoryjny} from '../inteligencja/odcinek.mjs'
const MILA=1609.344
const jakOne=Object.freeze({zrodlo:'one-rachunek',
  czasOdcinka:({metry,tempoS}={})=>metry>0&&tempoS>0?metry*tempoS/1000:null,
  tempoOdcinka:({metry,sekundy}={})=>metry>0&&sekundy>0?sekundy*1000/metry:null,
  dystans:({sekundy,tempoS}={})=>sekundy>0&&tempoS>0?sekundy/tempoS*1000:null,
  tempoNaKm:({tempoNaMile}={})=>tempoNaMile>0?tempoNaMile/(MILA/1000):null})
const pytaj=async(port,tekst)=>(await wieslaw({zrodlo:zrodloSyntetyczne(),konta:{filip:['filip']},siec:()=>false,magazyn:magazynWPamieci(),portObliczen:port}).rozmowa('filip','s').powiedz(tekst)).tresc
test('zdania z portem One są takie same jak z zastępnikiem i nie mają ułamków sekund ani metrów',async()=>{
  for(const z of ['Przebiegnij 400 metrów w tempie 4:30/km','ile zajmie 437 m w tempie 4:31/km?','ile to będzie 1000 sekund w tempie 4:31/km?','ile zajmie półmaraton w tempie 5:00/km?','10 km w 46:40, jakie to tempo?']){
    const a=await pytaj(portLaboratoryjny,z),b=await pytaj(jakOne,z)
    assert.equal(b,a,z)
    assert.doesNotMatch(b,/\d:\d\d,\d|\d,\d+ m\b/,z)
  }
  assert.match(await pytaj(jakOne,'Przebiegnij 400 metrów w tempie 4:30/km'),/1:48/)
})
test('zastępnik wywołany bez argumentów oddaje brak, a nie wyjątek',()=>{
  for(const f of ['czasOdcinka','tempoOdcinka','dystans','tempoNaKm'])assert.equal(portLaboratoryjny[f](),null,f)
})
