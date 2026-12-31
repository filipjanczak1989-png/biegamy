import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const lines=f=>readFileSync(f,'utf8').trim().split('\n')
const [h,...data]=lines('pelne.csv').map(l=>l.split(','))
const rows=data.map(v=>Object.fromEntries(h.map((k,i)=>[k,v[i]])))
assert.equal(new Set(rows.map(r=>r.cel)).size,500)
assert.equal(rows.length,500)
for(const key of h.slice(4)){
 const counts={}
 for(const r of rows)counts[r[key]]=(counts[r[key]]??0)+1
 console.log(key,JSON.stringify(counts))
}
const conflicts=lines('konflikt.jsonl').map(JSON.parse),watch=lines('eksport.jsonl').map(JSON.parse)
assert.equal(conflicts.length,4)
assert.equal(watch.length,5)
const risk=(name,n)=>{console.log(name,n);if(n)process.exitCode=1}
risk('Dostęp bez zgody lub po odejściu',rows.filter(r=>['old','before','sub','back'].some(k=>r[k]!=='403')).length)
risk('Nieodrzucony zapis po cofnięciu',rows.filter(r=>r.i%10===0&&[7,14,20].some(d=>r['write'+d]!=='403')).length)
risk('9 km zastąpione przez 8 km',rows.filter(r=>r.sun==='9000'&&r.active==='8000').length)
risk('Zapis 12 km z dawnej wersji po 9 km',rows.filter(r=>r.sun==='9000'&&r.stale==='200'&&r.calendar==='12000').length)
risk('Wolne zmienione na interwały',conflicts.filter(c=>c.variant==='wolne'&&c.after.calendar.some(([name])=>name==='Interwały')).length)
risk('Nowy eksport po alarmie',watch.filter(w=>['alarm','uraz'].includes(w.mode)&&w.first>0).length)
