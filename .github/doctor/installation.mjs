import {createHash} from 'node:crypto'
import fs from 'node:fs'
import {join} from 'node:path'
import {station} from './assets.mjs'
import assert from 'node:assert/strict'
const [folder,source]=process.argv.slice(2)
const r=JSON.parse(fs.readFileSync(join(folder,'report.json'),'utf8'))
const text=fs.readFileSync(join(folder,'group-3.txt'),'utf8')
const ref=JSON.parse(text.split('\n').find(x=>x.startsWith('RD_REF '))?.slice(7)??'null')
assert.ok(ref&&ref.sha===r.sha&&r.rows[3].status==='PASS'&&r.rows[3].hash===createHash('sha256').update(text).digest('hex'),'Potrzebny nowy raport z udanego rozruchu')
const raw=source?JSON.parse(fs.readFileSync(source,'utf8')):{}
const result=station(ref,raw)
const missing=Object.entries(r.checks).filter(([k,v])=>v!=='PASS').map(([k])=>k)
const safe=!missing.length&&Object.values(result).every(x=>x==='ZGODNE')&&r.result==='PASS'&&r.mode==='RELEASE'
const user=[r.product.version+' • '+r.sha,safe?'Zgodność techniczna potwierdzona.':'Nie przełączaj aplikacji. Zachowaj poprzednią instalację.',
 ...Object.entries(result).map(([k,v])=>k+' — '+v),'Braki lub blokady odbioru — '+(missing.join(', ')||'brak'),'Zakres — '+r.mode+' • '+r.result].join('\n')
console.log(user)
fs.writeFileSync(join(folder,'instalacja.txt'),user+'\n')
fs.writeFileSync(join(folder,'instalacja.json'),JSON.stringify({ref,result,mode:r.mode,run:r.run,checks:r.checks,safe},null,2))
if(!safe)process.exitCode=1
