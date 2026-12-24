import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const ctx=createRequire(process.cwd()+'/tests/audit.cjs')('./_srodowisko.js').zaladujStrone('zawodnik.html')
ctx.sb={from:()=>({select(){return this},eq(){return {count:0,data:[]}}})}
const dataset=readFileSync(new URL('./k2.log',import.meta.url),'utf8').split('\n').filter(l=>l.startsWith('{')).map(l=>JSON.parse(l))
let fail=0
for(const x of dataset.filter(x=>['osobno-PM-AM','osobno-AM-PM','PM-potem-obydwa'].includes(x.name))){
 const prev=Array.from({length:7},(_,i)=>({id:'B'+i,logged_at:new Date(Date.parse(x.manual[0].logged_at)-(i+1)*864e5).toISOString(),duration:'30:00',training_type:'Spokojny',distance_km:5}))
 ctx.sample=[...prev,...x.logs]
 const earned=await vm.runInContext(`(async()=>{window._earnedBadges=new Set();_athleteId='A';_badgeKolejka=new Set();await _checkBadgeRules(sample,{follows:null,signups:null});return [..._badgeKolejka]})()`,ctx)
 const got=earned.includes('dystans_50')
 console.log(x.name,x.path,'km',x.km+35,'oczekiwano 45, dystans_50 oczekiwano false, jest',got)
 if(got)fail++
}
assert.equal(fail,0,'Przedwczesne zakwalifikowanie do odznaki dystans_50')
