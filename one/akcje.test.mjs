import test from 'node:test'
import assert from 'node:assert/strict'
import {rozlicz} from './akcje.mjs'
const okno={start:'2026-03-26',koniec:'2026-04-02',wystartowala:true,limitM:100000}
const teraz=Date.parse('2026-04-02T21:59:59Z')
const wpis={id:'a',wersja:1,metry:1000,typ:'Spokojny',ext:'Run',utc:Date.parse('2026-03-25T23:00Z'),aktywna:true,zrodlo:'gps'}
test('obie granice doby warszawskiej, zmiana czasu i brak ponownego otwarcia',()=>{
  const suma=w=>rozlicz(okno,[{...wpis,...w}],teraz).metry
  assert.equal(suma({utc:wpis.utc-1}),0)
  assert.equal(suma({}),1000)
  assert.equal(suma({utc:teraz}),1000)
  assert.equal(suma({utc:teraz+1000}),0)
  assert.equal(rozlicz(okno,[wpis],teraz+1000).metry,null)
  assert.equal(rozlicz(okno,[wpis],wpis.utc-1).stan,'przed')
  assert.doesNotThrow(()=>rozlicz({...okno,zamknieta:true},[wpis],teraz))
  assert.deepEqual(rozlicz({...okno,zamknieta:true},[wpis],teraz),{stan:'archiwum',metry:null,nowe:[]})
})
test('limit dobowy, identyczny import, korekta, wycofanie i przywrócenie',()=>{
  const a={...wpis,metry:99000}
  const b={...wpis,id:'b',metry:2000}
  const suma=lista=>rozlicz(okno,lista,teraz).metry
  assert.equal(suma([]),0)
  assert.equal(suma([a,b,a]),100000)
  const c={...a,wersja:2,metry:100}
  assert.equal(suma([a,b,c]),2100)
  const d={...c,wersja:3,aktywna:false}
  assert.equal(suma([a,b,c,d]),2000)
  assert.equal(suma([a,b,c,d,{...c,wersja:4}]),2100)
  for(const z of [{...c,wersja:1},{...c,wersja:3},{...c,zrodlo:'gra'},{...c,metry:Infinity}])assert.throws(()=>suma([a,z]))
})
test('siedem dni bez podwójnego nadania i bez deklaracji sponsorskiej',()=>{
  const dni=Array.from({length:7},(_,i)=>({...wpis,id:'a'+i,utc:wpis.utc+86400000*i}))
  const w=rozlicz(okno,dni,teraz)
  assert.deepEqual(w.nowe,['akcja-1km','akcja-co-tydzien'])
  assert.deepEqual(rozlicz(okno,dni,teraz,w.nowe).nowe,[])
  assert.deepEqual(rozlicz(okno,dni.slice(1),teraz).nowe,['akcja-1km'])
})
test('World, symulator, wyniki organizatora i rower nie wchodzą do licznika',()=>{
  for(const z of [{zrodlo:'gra'},{zrodlo:'symulacja',ext:'VirtualRun'},{zrodlo:'organizator'},{ext:'Ride'},{typ:'Rower'},{typ:'Mobilność'},{typ:'__badge__'}]){
    assert.equal(rozlicz(okno,[{...wpis,...z}],teraz).metry,0)
  }
  assert.equal(rozlicz(okno,[{...wpis,typ:'Marsz',ext:'Walk'}],teraz).metry,1000)
})
test('opóźniona kopia nie cofa korekty, przyszły pomiar nie trafia do wyniku',()=>{
  const b={...wpis,wersja:2,metry:500}
  assert.equal(rozlicz(okno,[wpis,b,wpis],teraz).metry,500)
  assert.throws(()=>rozlicz(okno,[wpis,b,{...wpis,metry:501}],teraz))
  assert.equal(rozlicz(okno,[{...wpis,utc:teraz+1}],teraz).metry,0)
  assert.throws(()=>rozlicz({...okno,start:'2026-02-29'},[],teraz))
  assert.throws(()=>rozlicz({...okno,zamknieta:'false'},[],teraz))
})
