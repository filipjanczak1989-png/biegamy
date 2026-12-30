// Dowód do RC XVI: to samo zdanie na silniku One (tylko odczyt, własny świat testowy One) i na module laboratoryjnym.
//   ONE=/sciezka/do/checkoutu-one node --test wieslaw-lab/kontrola4/odtworzenie-one.mjs
// ONE wskazuje checkout repozytorium na badanym SHA (na przykład git worktree add --detach /tmp/one143 c9ed0b92). Niczego w nim nie zmienia.
import test from 'node:test'
import {wieslaw} from '../wieslaw.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
const ZDANIA=['Przebiegnij 400 metrów w tempie 4:30/km','ile zajmie 400 m po 5:00/km?']
test('odtworzenie zgłoszenia',{skip:!process.env.ONE&&'brak zmiennej ONE'},async t=>{
  const {dziennik}=await import(process.env.ONE+'/one/convergence/swiat-dziennik.mjs'),{pyta}=await dziennik(t)
  const r=wieslaw({zrodlo:zrodloSyntetyczne(),zegar:()=>Date.parse('2026-12-30T08:00:00Z'),konta:{filip:['filip']},siec:()=>false}).rozmowa('filip','s')
  for(const z of ZDANIA){
    console.log('ZDANIE  ',z)
    console.log('ONE     ',String((await pyta(z)).tresc).replace(/\n/g,' ').slice(0,160))
    console.log('WIESŁAW ',(await r.powiedz(z)).tresc)
  }
})
