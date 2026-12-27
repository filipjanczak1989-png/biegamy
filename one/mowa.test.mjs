import test from 'node:test'
import assert from 'node:assert/strict'
import {wymowa} from './wymowa.mjs'
import {polecenie,lokalnie} from './mowa.mjs'
for(const [x,y] of Object.entries({
 '5:30 min/km':'pięć minut i trzydzieści sekund na kilometr',
 '4:05 min/km':'cztery minuty i pięć sekund na kilometr',
 '10,5 km':'dziesięć i pół kilometra',
 '21,0975 km':'dwadzieścia jeden kilometrów i dziewięćdziesiąt siedem i pół metra',
 '0,0001 km':'zero przecinek jeden metra',
 '6 × 1000 m':'sześć razy tysiąc metrów',
 '145 bpm':'sto czterdzieści pięć uderzeń na minutę',
 '1:42:35':'godzina, czterdzieści dwie minuty i trzydzieści pięć sekund',
 '+12%':'wzrost o dwanaście procent',
 '2 km/h':'dwa kilometry na godzinę',
 '12 W':'dwanaście watów','-4°C':'minus cztery stopnie Celsjusza',
 '172 kroków/min':'sto siedemdziesiąt dwa kroki na minutę',
 '0:00:00':'zero sekund','wt. 2026-12-22':'wtorek 22 grudnia 2026',
 'Z3 HRV':'strefa trzy ha er fał',
 '**Plan** https://example.com/abc ID: 123abc':'Plan',
 '0,05 km':'zero przecinek zero pięć kilometra'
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
