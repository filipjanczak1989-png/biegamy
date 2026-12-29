import test from 'node:test'
import assert from 'node:assert/strict'
import {chwila,czytajDzien,czytajGodzine,czytajMiesiac,dzienKrotko,dzienSlownie,godzina,jestDniem,miesiacSlownie,uwaga,zdania,zdanie} from './polski.mjs'
const DZIS='2026-12-29'
test('godzina jest zawsze w zapisie dwudziestoczterogodzinnym, także o północy i w południe',()=>{
  for(const [t,g] of [['2026-12-28T17:30:00Z','18:30'],['2026-12-28T06:05:00Z','07:05'],['2026-12-27T23:00:00Z','00:00'],['2026-12-28T11:00:00Z','12:00'],['2026-07-01T16:05:00Z','18:05'],['2026-03-29T01:00:00Z','03:00']])assert.equal(godzina(Date.parse(t)),g)
  assert.equal(chwila(Date.parse('2026-12-28T17:30:00Z')),'28 grudnia 2026, 18:30')
  // Po północy w Polsce jest już następny dzień.
  assert.equal(chwila(Date.parse('2026-12-28T23:05:00Z'),{rok:false,dzien:true}),'wtorek, 29 grudnia, 00:05')
})
test('daty po polsku: krótko, słownie, z dniem tygodnia i z rokiem tylko wtedy, gdy jest inny',()=>{
  assert.deepEqual([dzienKrotko('2026-12-28'),dzienSlownie('2026-12-28'),dzienSlownie('2026-12-28',{dzien:true})],['28.12.2026','28 grudnia 2026','poniedziałek, 28 grudnia 2026'])
  assert.deepEqual([dzienSlownie('2026-05-01',{rok:'inny',dzis:DZIS}),dzienSlownie('2027-01-05',{rok:'inny',dzis:DZIS})],['1 maja','5 stycznia 2027'])
  assert.deepEqual([miesiacSlownie('2026-02'),miesiacSlownie('2026-13'),dzienKrotko('2026-02-30'),dzienSlownie('x')],['luty 2026','','',''])
  assert.deepEqual(['2024-02-29','2026-02-29','2026-1-1',null].map(jestDniem),[true,false,false,false])
})
test('zdanie z datą dla komputera czyta się po polsku, a sama dana zostaje daną',()=>{
  assert.equal(zdanie('Najbliższy start: Bieg nad Wartą, 2027-03-21, 10 km. Trening z 2026-12-28.',DZIS),'Najbliższy start: Bieg nad Wartą, 21 marca 2027, 10 km. Trening z 28 grudnia.')
  for(const t of ['2026-12-28','start:2026-12-28:7','wersja 2026-12-28T10:00:00Z zapisu','numer 12026-12-280','kod 1-2026-12-28 x'])assert.equal(zdanie(t,DZIS),t)
  assert.deepEqual(zdania({tresc:'Dziś 2026-12-29.',dzien:'2026-12-29',lista:[{tekst:'Z 2026-10-04 (49:00)'},7,null]},DZIS),{tresc:'Dziś 29 grudnia.',dzien:'2026-12-29',lista:[{tekst:'Z 4 października (49:00)'},7,null]})
})
test('człowiek wpisuje dzień, godzinę i miesiąc tak, jak mu wygodnie, a dane dostają jeden zapis',()=>{
  for(const [t,d] of [['28.12.2026','2026-12-28'],['28 12 2026','2026-12-28'],['28/12/2026','2026-12-28'],['5.1.27','2027-01-05'],['28.12','2026-12-28'],['28122026','2026-12-28'],['28 grudnia 2026','2026-12-28'],['1 maja','2026-05-01'],['2026-12-28','2026-12-28'],['12/28/2026',''],['31.02.2026',''],['29.2.2027',''],['jutro',''],['','']])assert.equal(czytajDzien(t,DZIS),d,t)
  for(const [t,g] of [['18:30','18:30'],['18.30','18:30'],['1830','18:30'],['7:05','07:05'],['7','07:00'],['0:00','00:00'],['00:00:00','00:00'],['6:30 PM','18:30'],['12:00 AM','00:00'],['12:15 pm','12:15'],['24:00',''],['18:60',''],['13:00 PM',''],['rano','']])assert.equal(czytajGodzine(t),g,t)
  for(const [t,m] of [['12.2026','2026-12'],['grudzień 2026','2026-12'],['grudnia 2026','2026-12'],['2026-12','2026-12'],['13.2026','']])assert.equal(czytajMiesiac(t),m,t)
})
test('uwagi do pola mówią po polsku, co poprawić',()=>{
  assert.equal(uwaga('date','28.12.2026',{max:'2026-12-29'}),'')
  assert.equal(uwaga('date','30.12.2026',{max:'2026-12-29'}),'Najpóźniej 29.12.2026.')
  assert.equal(uwaga('date','',{wymagane:true}),'Uzupełnij to pole.')
  assert.equal(uwaga('date',''),'')
  assert.match(uwaga('time','25:00'),/od 00:00 do 23:59/)
  assert.equal(uwaga('month','11.2026',{min:'2026-12'}),'Najwcześniej grudzień 2026.')
})
