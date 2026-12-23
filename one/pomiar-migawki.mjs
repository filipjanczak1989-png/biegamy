// Pomiar kosztu kontroli wersji. Izolowana baza, bez plików i prawdziwych wizyt.
import {seriaSQLite} from './seria-sqlite.mjs'
const db=seriaSQLite(':memory:')
try{
  for(const n of [10,10000]){
    const wizyty=Array.from({length:n},(_,i)=>({org:'bm',klient:'b2',zajecia:'wieczor',typ:'rezerwuj',czas:i}))
    db.utrwal({wizyty})
    const czasy=[]
    for(let i=0;i<105;i++){
      const t=performance.now()
      db.aktualna()
      if(i>=5)czasy.push(performance.now()-t)
    }
    czasy.sort((a,b)=>a-b)
    console.log({n,bajty:Buffer.byteLength(JSON.stringify({wizyty})),p50ms:czasy[49],p95ms:czasy[94]})
  }
}finally{db.zamknij()}
