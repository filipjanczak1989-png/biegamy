import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
import assert from 'node:assert/strict'
// Pomiar lokalny algorytmu, bez HTTP, bazy i prawdziwych użytkowników.
for(const n of [100,1000,10000]){
  const d=structuredClone(dane)
  const wzor=d.organizacje[0].osoby[0]
  for(let i=0;i<n;i++){
    const id='proba'+i
    d.konta.push({id,role:[{org:'bm',rola:'zawodnik'}]})
    d.organizacje[0].osoby.push({...wzor,id,trener:'zespol'+Math.floor(i/50)})
  }
  const p=platforma(d)
  const start=performance.now()
  const czasy=[]
  const cpu=process.cpuUsage()
  for(let i=0;i<1000;i++){
    const t=performance.now()
    const konto='proba'+(i*7919%n)
    const s=p.otworz(konto,'bm','zawodnik')
    const w=p.wykonaj(s,'wlasne')
    assert.equal(w.id,konto)
    p.zamknij(s)
    czasy.push(performance.now()-t)
  }
  czasy.sort((a,b)=>a-b)
  const koszt=process.cpuUsage(cpu)
  console.log({n,ms:performance.now()-start,p95:czasy[949],cpuMs:(koszt.user+koszt.system)/1000,stertaMiB:process.memoryUsage().heapUsed/2**20})
}
