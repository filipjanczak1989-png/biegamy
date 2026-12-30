import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const rows=file=>readFileSync(file,'utf8').trim().split('\n').slice(1).map(l=>l.split(','))
const log=rows('requests.csv'),ledger=rows('ledger.csv')
const wave=name=>log.filter(r=>r[0]===name)
assert.equal(ledger.length,600)
assert.equal(new Set(ledger.map(r=>r[0]+r[1])).size,600)
for(const [i,op,status,found,retry] of ledger){
 assert.equal(wave('crash').filter(r=>r[1]===i&&r[2]===op&&r[3]===status).length,1)
 if(status==='200')assert.equal(found,'1')
 assert.equal(Number(retry)+Number(found),1)
 assert.equal(wave('retry').filter(r=>r[1]===i&&r[2]===op&&r[3]==='200').length,Number(retry))
}
for(const name of ['alone','parallel','serial']){
 const times=wave(name).filter(r=>r[3]==='200').map(r=>Number(r[4])).sort((a,b)=>a-b)
 assert.equal(times.length,30)
 console.log(name,'p95',times[28])
}
for(const n of ['revoked','stillRevoked'])assert.equal(wave(n).filter(r=>r[3]==='403').length,20)
for(const n of ['owner','restore','seed'])assert.equal(wave(n).filter(r=>r[3]==='200').length,500)
console.log('Ledger OK')
