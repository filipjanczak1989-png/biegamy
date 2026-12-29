import test from 'node:test'
import assert from 'node:assert/strict'
import {reference} from './sport8.mjs'
import {readFileSync} from 'node:fs'
const example=JSON.parse(readFileSync(new URL('sample8.json',import.meta.url)))
const entry=(id,day,m,cs,more={})=>({id,person:'A',state:'confirmed',kind:'run',effort:id,version:1,source:'FIT',day,m,cs,...more})
const check=(entries,extra={})=>reference({...example,entries,...extra}).periods
test('Granice wszystkich okien, poniedziałek po zmianie czasu i dzień przed nim',()=>{
 const p=reference(example).periods
 for(const [k,v] of Object.entries({today:1,yesterday:2,thisWeek:1,previousWeek:14,last7:7,last14:31,last30:127,last90:511,'2026-03':127,'2026-02':128,'2025':768,'2026':255,custom:12,history:1023})){
  assert.equal(p[k].m,v*100,k)
 }
 assert.equal(p.last90.from,'2025-12-31')
 assert.equal(p.history.count,10)
})
test('Powtórzona godzina, dwa różne biegi, inna strefa, przyszłość',()=>{
 const entries=['00:15','01:15','22:59','23:01'].map((h,i)=>entry('a'+i,undefined,1000,30000,{utc:'2026-10-25T'+h+'Z'}))
 const p=check(entries,{asOf:'2026-10-25T23:00Z'})
 assert.equal(p.yesterday.count,3)
 assert.equal(p.today.count,0)
 assert.equal(check(entries,{asOf:'2026-10-25T23:30Z',zone:'UTC'}).today.count,4)
})
test('29 lutego i poprzedni rok',()=>{
 const p=check([entry('a','2024-02-29',4257,133700)],{asOf:'2025-01-01T00:00Z',months:['2024-02']})
 assert.equal(p['2024-02'].to,'2024-02-29')
 assert.equal(p['2024'].m,4257)
 assert.equal(p['2025'].m,0)
})
test('Czas ważony odległością, brak czasu nie staje się zerem',()=>{
 const a=entry('a','2026-03-30',1000,30000),b=entry('b','2026-03-30',3000,120000)
 assert.equal(check([a,b]).today.secondsPerKm,375)
 assert.equal(check([a,{...b,cs:null}]).today.secondsPerKm,null)
})
test('Korekta, ponowienie, usunięcie, cofnięcie, odrębna osoba',()=>{
 const a=entry('a','2026-03-29',4257,133700),b={...a,version:2,day:'2026-03-30',m:5021}
 const c={...b,version:3,state:'deleted'}
 assert.equal(check([a,b,b,{...b,person:'B',m:1234}]).today.m,5021)
 assert.equal(check([c,b,a]).history.m,0)
 assert.equal(check([{...b,version:4},c,b,a]).yesterday.m,0)
 assert.equal(check([{...b,version:4},c,b,a]).today.m,5021)
 assert.throws(()=>check([a,{...a,m:4258}]))
})
test('Trzy źródła i nierozwiązane decyzje',()=>{
 const a=entry('a','2026-03-29',4257,133700)
 const b={...a,source:'manual'},c={...a,source:'Strava'}
 assert.throws(()=>check([a,b,c]))
 assert.equal(check([a,{...b,state:'pending'},{...c,state:'duplicate'}]).history.m,4257)
})
test('Półmaraton, rekordy wg źródeł, dystans zawodów nie mnoży dziennika',()=>{
 const data=['run','race','world','treadmill','split'].map((kind,i)=>entry(kind,'2026-03-30',21097,700000+i,{kind,effort:'jedno'}))
 const p=check([...data,entry('short','2026-03-30',21096,660000),entry('long','2026-03-30',21520,670000)]).today
 assert.equal(p.records['training/21097.5'].id,'run')
 assert.equal(p.records['race/21097.5'].cs,700001)
 assert.equal(p.records['race/21097.5'].seconds,7001)
 assert.equal(p.records['world/21097.5'].kind,'world')
 assert.equal(p.records['treadmill/21097.5'].kind,'treadmill')
 assert.equal(p.count,3)
})
test('Limit 2%, korekta rekordu oraz DNF',()=>{
 const a=entry('a','2026-03-30',5100,142000),b=entry('b','2026-03-30',5101,139000)
 assert.equal(check([a,b]).today.records['training/5000'].id,'a')
 assert.deepEqual(Object.keys(check([a,b,{...a,version:2,state:'DNF'}]).today.records),[])
})
test('Odmowa dat sprzecznych i czasu bez strefy, niedozwolone zakresy',()=>{
 const a=entry('a','2026-03-30',5000,135000)
 for(const utc of ['2026-03-30T00:00','2026-03-29T04:00Z','2026-02-30T10:00Z'])assert.throws(()=>check([{...a,utc}]))
 assert.throws(()=>check([],{ranges:[{name:'a',from:'2026-01-10',to:'2026-01-01'}]}))
})
