import test from 'node:test'
import assert from 'node:assert/strict'
import {wymowa} from './wymowa.mjs'
import {polecenie,lokalnie} from './mowa.mjs'
// Oczekiwania z 29.12.2026: polecenie Dyrektora „bez »przecinek« przy dystansach”. Pełna lista w wymowa.test.mjs.
for(const [x,y] of Object.entries({
 '5:30 min/km':'Pięć minut i trzydzieści sekund na kilometr',
 '4:05 min/km':'Cztery minuty i pięć sekund na kilometr',
 '10,5 km':'Dziesięć i pół kilometra',
 '21,0975 km':'Dwadzieścia jeden kilometrów, dziewięćdziesiąt siedem i pół metra',
 '0,0001 km':'Jedna dziesiąta metra',
 '6 × 1000 m':'Sześć razy kilometr',
 '145 bpm':'Sto czterdzieści pięć uderzeń na minutę',
 '1:42:35':'Godzina, czterdzieści dwie minuty i trzydzieści pięć sekund',
 '+12%':'Wzrost o dwanaście procent',
 '2 km/h':'Dwa kilometry na godzinę',
 '12 W':'Dwanaście watów','-4°C':'Minus cztery stopnie Celsjusza',
 '172 kroków/min':'Sto siedemdziesiąt dwa kroki na minutę',
 '0:00:00':'Zero sekund','wt. 2026-12-22':'wtorek dwudziestego drugiego grudnia dwa tysiące dwudziestego szóstego roku',
 'Z3 HRV':'strefa trzecia ha er fał',
 '**Plan** https://example.com/abc ID: 123abc':'Plan',
 '0,05 km':'Pięćdziesiąt metrów'
}))test(x,()=>assert.equal(wymowa(x),y))
test('Odmowa bez lokalnego silnika i bez potwierdzenia języka',async()=>{
 assert.equal(await lokalnie(),'unavailable')
 class S{static available(){throw Error()}}
 assert.equal(await lokalnie(S),'unavailable')
 S.prototype.processLocally=false
 assert.equal(await lokalnie(S),'unavailable')
 S.available=o=>{assert.deepEqual(o,{langs:['pl-PL'],processLocally:true});return 'downloadable'}
 assert.equal(await lokalnie(S),'downloadable')
})
test('Wyłącznie nawigacja i odczyt, bez decyzji',()=>{
 assert.equal(polecenie('Wiesiek, stop.'),'stop')
 assert.equal(polecenie('Tak!'),'recznie')
 assert.equal(polecenie('Wiesiek, mów trochę wolniej.'),'wolniej')
 assert.equal(polecenie('Zmień mi plan'),null)
 assert.deepEqual(polecenie('Pokaż kalendarz.'),{strona:'Kalendarz'})
})
