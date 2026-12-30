import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const load=name=>import(pathToFileURL(resolve('one',name+'.mjs')))
const {zestaw,sezon}=await load('rekordy'), {dzienW}=await load('dzien-polski')
const t=Date.parse('2026-12-31T23:00Z')
const dec=dzienW(t-1),jan=dzienW(t)
assert.deepEqual([dec,jan],['2026-12-31','2027-01-01'])
assert.deepEqual(['2026-10-31','2026-11-01',dec,jan].map(sezon),['2025/2026','2026/2027','2026/2027','2026/2027'])
const race=(dzien,setne)=>({metry:5000,dzien,setne,zrodlo:'zawody'})
const rows=[race('2026-10-31',148003),race(dec,154027)]
function check(list,date,expected){
 const r=zestaw(list,date).find(x=>x.metry===5000).klasy.zawody
 const actual=[r.rok,r.sezon,r.zyciowy].map(x=>x?.setne??null)
 console.log({date,actual,expected})
 assert.deepEqual(actual,expected)
}
check(rows,dec,[148003,154027,148003])
check(rows,jan,[null,154027,148003])
for(const n of [154028,154026,148002])check([...rows,race(jan,n)],jan,[n,Math.min(n,154027),Math.min(n,148003)])
