import {schedule,ids} from './season.mjs'
import {zestaw,sezon} from '../../../one/rekordy.mjs'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const dec='2026-12-31',jan='2027-01-01'
assert.deepEqual(['2026-10-31','2026-11-01',dec,jan].map(sezon),['2025/2026','2026/2027','2026/2027','2026/2027'])
const rows=['i,decYear,janYearBeforeStart,janSeasonBeforeStart,janYear,janSeason,lifetime']
for(const i of ids.keys()){
 const {races}=schedule(i)
 const get=(r,d)=>zestaw(r,d).find(w=>w.metry===5000).klasy.zawody
 const a=get(races,dec),b=get(races,jan),old=1540+i
 const next=old+(i%2?10:-10)
 const c=get([...races,{metry:5000,setne:next*100,dzien:jan,zrodlo:'zawody'}],jan)
 const got=[a.rok,b.rok,b.sezon,c.rok,c.sezon,c.zyciowy].map(x=>x?x.setne/100:null)
 assert.deepEqual(got,[old,null,old,next,Math.min(next,old),Math.min(next,old)])
 rows.push([i,...got].join(','))
}
writeFileSync('records.csv',rows.join('\n')+'\n')
console.log('PASS',rows.length-1)
