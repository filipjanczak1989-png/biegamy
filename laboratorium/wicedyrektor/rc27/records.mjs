import {field} from './field.mjs'
import {zestaw} from '../../../one/rekordy.mjs'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const rows=['i,finish,meters,time,oldPB,official,trainingMarathon']
const summary={finish:0,pb:0,training:0,dnf:0,short:0}
for(const {i,t,kind,metry} of field){
 const finished=!['dnf','battery'].includes(kind)
 const prior=t.czas+(i%2?-60:60)
 const old={metry:42195,setne:prior*100,dzien:'2025-09-28',zrodlo:'zawody'}
 const entry={metry:t.metry,setne:t.czas*100,dzien:'2026-09-27',zrodlo:'trening'}
 const official={...entry,metry:42195,zrodlo:'zawody'}
 const m=zestaw([old,entry,...(finished?[official]:[])],entry.dzien).find(x=>x.metry===42195).klasy
 assert.equal(m.zawody.zyciowy.setne,100*(finished?Math.min(prior,t.czas):prior))
 assert.equal(m.zawody.rok?.setne,finished?t.czas*100:undefined)
 if(finished)summary.finish++
 else summary.dnf++
 if(m.zawody.zyciowy.setne<prior*100)summary.pb++
 if(m.trening)summary.training++
 if(finished&&t.metry<42195)summary.short++
 rows.push([i,+finished,t.metry,t.czas,prior,m.zawody.rok?.setne/100||'',+!!m.trening].join(','))
}
writeFileSync('records.csv',rows.join('\n')+'\n')
console.log(summary)
