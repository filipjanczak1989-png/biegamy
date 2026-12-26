import './bramka-mutacji.mjs'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {samWzorce} from './wzorce-usterek.mjs'
const katalog=new URL('./',import.meta.url)
const kod=readFileSync(new URL('akcje.mjs',katalog),'utf8')
function proba(z,na){
  const opcje=['--test','--test-reporter=spec','--test-isolation=none','akcje.test.mjs']
  if(z){
    assert.equal(kod.split(z).length,2)
    const zmiana=`import {registerHooks} from 'node:module'
registerHooks({load(url,c,next){
  const w=next(url,c)
  if(url.endsWith('/akcje.mjs'))return {...w,source:String(w.source).replace(${JSON.stringify(z)},${JSON.stringify(na)})}
  return w
}})`
    opcje.unshift('--import','data:text/javascript;base64,'+Buffer.from(zmiana).toString('base64'))
  }
  return spawnSync(process.execPath,opcje,{cwd:katalog,encoding:'utf8',timeout:20000})
}
const mutacje=[
  ['d<okno.start','d<=okno.start'],
  ['dzis>okno.koniec','dzis>=okno.koniec'],
  ['okno.zamknieta===true','false'],
  ['z.utc>teraz','false'],
  ['Math.min(okno.limitM,','Math.min(Infinity,'],
  ["'gps','sprzet','recznie'","'gps','sprzet','recznie','symulacja'"],
  ['!z.aktywna','false'],
  ['!zewnetrzne.has(z.ext)','false'],
  ['przed.zrodlo===z.zrodlo','true'],
  ['!zdobyte.includes(id)','true']
]
samWzorce(mutacje.map(([z])=>[new URL('akcje.mjs',katalog),z]))
assert.equal(proba().status,0)
for(const [z,na] of mutacje){
  const r=proba(z,na)
  assert.ok(r.status===1&&r.stdout.includes('ERR_ASSERTION'),z+' • brak potwierdzonego odrzucenia')
  console.log('Wykryto',z)
}
console.log('Wykryto wszystkie',mutacje.length)
