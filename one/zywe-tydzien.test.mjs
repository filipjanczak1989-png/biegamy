// Prawdziwy tydzień BiegaMy (zywe/tydzien.mjs): dwóch trenerów, pięcioro biegaczy, studio, World, Arena, ulica, Wiesław, zmiana planu, cofnięta zgoda
// i usunięte konto. Kartka z tym, co się wydarzyło, i wszystkie moduły mają mówić to samo.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {tydzien,raport} from './zywe/tydzien.mjs'

test('tydzień platformy: każdy moduł pokazuje to samo, a zgoda i usunięcie konta działają od razu',async t=>{
  const katalog=mkdtempSync(join(tmpdir(),'biegamy-tydzien-'))
  t.after(()=>rmSync(katalog,{recursive:true,force:true,maxRetries:5,retryDelay:200}))
  t.mock.timers.enable({apis:['Date'],now:Date.parse('2027-01-03T12:00:00+01:00')})
  const w=await tydzien({katalog,ustaw:ms=>t.mock.timers.setTime(ms)})
  assert.deepEqual(w.roznice,[])
  assert.ok(w.porownan>3000,'porównań '+w.porownan)
  assert.deepEqual([w.nieprzewidziane.rodzajow,w.nieprzewidziane.zgubione],[0,0],'żadnego nieprzewidzianego błędu serwera')
  // Tydzień ma to, czego szukamy: wykonane, opuszczone i nierozliczone, siłę, wolny dzień z planu i bieg ponad limit ulicy.
  const o=Object.fromEntries(Object.entries(w.koncowe.osoby).map(([id,{kartka:k}])=>[id,[k.biegow,k.sila,k.jednostek,k.wykonane,k.niewykonane,k.brakDanych]]))
  assert.deepEqual(o,{ania:[4,0,4,4,0,0],bartek:[2,0,3,2,1,0],hania:[2,0,3,2,0,1],zosia:[2,1,3,3,0,0],marta:[3,0,3,3,0,0]})
  assert.equal(w.koncowe.dni.at(-1).ulica.zrodla.ponadLimity,1200)
  assert.deepEqual(w.koncowe.dni.map(d=>d.nazwa),['poniedziałek','wtorek','środa','czwartek','piątek','sobota','niedziela'])
  assert.deepEqual(w.cofniecie,{odmowy:[['treningi',403],['analiza',403],['odpowiedzTreningu',403]],wyciek:[],historiaCala:true})
  assert.deepEqual(w.usuniecie,{wejscie:401,slady:[],zespol:['hania','ania'],pojedynki:0,zetony:0})
  const tekst=raport(w)
  assert.match(tekst,/Rozbieżności: 0/)
  assert.doesNotMatch(tekst,/undefined|NaN|\[object/)
})
