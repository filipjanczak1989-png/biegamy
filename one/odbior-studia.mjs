// Próba usług bez serwera HTTP i bez urządzeń. Uruchom node one/odbior-studia.mjs.
import assert from 'node:assert/strict'
import {mkdtempSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
import {seriaSQLite} from './seria-sqlite.mjs'

const plik=join(mkdtempSync(join(tmpdir(),'one-recepcja-')),'proba.sqlite')
const wzor=structuredClone(dane)
const o=wzor.organizacje.find(x=>x.id==='bm')
const klienci=['b2','b3','b4','b5','b6']
for(const id of klienci.slice(1)){
  wzor.konta.push({id,role:[{org:'bm',rola:'zawodnik',miejsca:['a']}]})
  const nazwa='Gość '+id
  o.osoby.push({...structuredClone(o.osoby[1]),id,nazwa})
  o.klienci.push({id,miejsce:'a',wejscia:1,nazwa})
}
const maszyny=o.stanowiska.map(x=>x.id)
assert.equal(new Set(maszyny).size,5)
const czas=Date.parse('2026-03-03T16:00:00Z')
const pomiary=[]
function etap(t,fn){
  const od=performance.now()
  const db=seriaSQLite(plik)
  try{
    const p=platforma(wzor,()=>t,undefined,db)
    const r=p.otworz('recepcja','bm','pracownik')
    const s=klienci.map(id=>p.otworz(id,'bm','zawodnik'))
    const klient=(i,typ='mojeWizyty',q={})=>p.wykonaj(s[i],typ,q)
    const recepcja=(i,typ,stanowisko)=>p.wykonaj(r,typ,{klient:klienci[i],zajecia:'wieczor',...(stanowisko?{stanowisko}:{})})
    const stan=()=>p.wykonaj(r,'studio')
    fn({klient,recepcja,stan})
    const obcy=p.otworz('fit','fit','wlasciciel')
    assert.deepEqual(p.wykonaj(obcy,'studio').zajecia[1].lista,[])
    const trener=p.otworz('solo','klub','trener')
    assert.throws(()=>p.wykonaj(trener,'studio'),{kod:403})
    assert.throws(()=>klient(0,'mojeWizyty',{cel:klienci[1]}),{kod:400})
  }finally{db.zamknij()}
  pomiary.push(Math.round(performance.now()-od))
}

etap(czas,({klient,stan})=>{
  for(const [i] of klienci.entries()){
    const q={zajecia:'wieczor',cykl:0}
    klient(i,'zapiszMnie',q)
    assert.throws(()=>klient(i,'zapiszMnie',q),{kod:409})
    assert.equal(klient(i).wejscia,i?1:4)
    assert.equal(klient(i).wpisy[0].start,null)
  }
  assert.deepEqual(stan().zajecia[1].lista,klienci)
})
etap(czas+60000,({klient,recepcja,stan})=>{
  for(const [i,id] of maszyny.entries()){
    assert.throws(()=>recepcja(i,'rozpocznij',id),{kod:409})
    recepcja(i,'obecnosc')
    assert.throws(()=>recepcja(i,'obecnosc'),{kod:409})
    if(i)assert.throws(()=>recepcja(i,'rozpocznij',maszyny[0]),{kod:409})
    recepcja(i,'rozpocznij',id)
    assert.equal(klient(i).wejscia,i?0:3)
  }
  assert.equal(stan().stanowiska.filter(x=>x.wolne).length,0)
})
etap(czas+1200000,({klient,recepcja,stan})=>{
  for(const [i] of klienci.entries()){
    assert.equal(klient(i).wpisy[0].koniec,null)
    assert.throws(()=>recepcja(i,'obecnosc'),{kod:409})
    recepcja(i,'zakoncz')
  }
  assert.equal(stan().stanowiska.filter(x=>x.wolne).length,5)
})
etap(czas+1300000,({klient,recepcja,stan})=>{
  assert.equal(stan().zajecia[1].sesje.length,5)
  for(const [i] of klienci.entries()){
    assert.throws(()=>recepcja(i,'zakoncz'),{kod:409})
    assert.equal(klient(i).wejscia,i?0:3)
    const wpisy=klient(i).wpisy
    assert.equal(wpisy.length,1)
    assert.equal(wpisy[0].stanowisko,o.stanowiska[i].nazwa)
    assert.equal(wpisy[0].start,czas+60000)
    assert.equal(wpisy[0].koniec,czas+1200000)
  }
})
console.log('Studio • 5 wizyt i 5 stanowisk, 4 otwarcia SQLite',{ms:pomiary,bajty:statSync(plik).size})
