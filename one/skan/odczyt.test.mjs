import test from 'node:test'
import assert from 'node:assert/strict'
import {odczyt,sprawdz,polacz} from './odczyt.mjs'
const v=s=>Object.fromEntries(Object.entries(odczyt(s).dane).map(([k,x])=>[k,x.v]))
test('odrębne czasy, liczby polskie, średnia i maksimum',()=>{
 assert.deepEqual(v('Bieganie\nDystans 7,31 km\nCzas całkowity 43:00\nCzas ruchu 42:45\nTętno średnie 143 bpm\nTętno maksymalne 165 bpm\nTempo 5:53 /km'),{sport:'Bieg',km:7.31,czas:2580,ruch:2565,hr:143,max:165,tempo:353})
})
test('mile, godziny, osobna etykieta, data angielska i czas 12 h',()=>{
 assert.deepEqual(v('Running\nDistance\n5.00 mi\nPace 8:00 /mi\nSpeed 7.5 mph\nMay 9, 2026\nStart 6:25 PM\nElapsed time 1:02:08'),{sport:'Bieg',km:8.047,tempo:298,predkosc:12.07,dzien:'2026-05-09',start:'18:25',czas:3728})
 assert.equal(v('Czas całkowity 1 h 3 min 5 s').czas,3785)
 assert.equal(v('19 grudnia 2025').dzien,'2025-12-19')
})
test('bez zgadywania daty, tempa, jednostki, dystansu okrążenia i separatorów',()=>{
 for(const s of ['11/12/2025','Distance 10','Dystans 1,2,3 km','Tempo 4:00','Czas całkowity 5:21 /km','Pace 4:75 /km','Distance -1 km','Duration 2:14.6','Splits\nDistance 1 km','lap 1 Distance 10 km'])assert.deepEqual(v(s),{},s)
 assert.deepEqual(v('Moving time 36:00\nLap 1 4:19\nLap 2 4:23'),{ruch:2160,lapy:'1 4:19 · 2 4:23'})
})
test('sprzeczności oraz niemożliwe wartości',()=>{
 for(const w of [{ruch:601,czas:600},{hr:155,max:122},{hr:300},{km:0},{dzien:'2025-02-29'},{start:'28:61'},{km:6,czas:1800,tempo:480},{km:7,czas:5,sport:'Bieg'}])assert.ok(sprawdz(w).length)
 assert.deepEqual(sprawdz({km:6,czas:2200,ruch:1800,tempo:300}),[])
})
test('jeden trening z kilku zdjęć, duplikat, konflikt',()=>{
 const a=odczyt('Run\n5 km'),b=odczyt('Run\n8 km')
 assert.equal(polacz([a,a]).dane.km.v,5)
 assert.ok(polacz([a,a]).uwagi.some(x=>x.includes('Powtórzony')))
 assert.equal(polacz([a,b]).konflikty.length,1)
 assert.equal(polacz([a,odczyt('Power 231 W')]).dane.moc.v,231)
})
test('nominał zawodów nie zastępuje dystansu zmierzonego i nie wywołuje fałszywego konfliktu',()=>{
 for(const naglowek of ['Race distance 21.0975 km','Dystans nominalny 21097,5 m']){
  assert.deepEqual(v(naglowek),{})
  const w=odczyt(naglowek+'\nDistance 21.122 km')
  assert.equal(w.dane.km.v,21.122)
  assert.deepEqual(w.uwagi,[])
 }
})
