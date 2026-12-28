import test from 'node:test'
import assert from 'node:assert/strict'
import {miary,zgodnosc} from './lapy.mjs'
import {okresy} from './nauka-okresow.mjs'
test('Międzyczasy, ruch, pauza, dystans i zgodność',()=>{
  for(const [cm,ms,czas,tempo] of [[40000,84000,112000,210],[2109750,5400960,5510000,256],[100000,330000,344000,330],[0,0,5000,null],[100000,null,480000,null]]){
    const l=[0,czas,ms,cm,null,null,null,0,0]
    const m=miary(l)
    assert.deepEqual([m.metry,m.sekundy,m.czasLapu,m.tempo],[cm/100,ms===null?null:ms/1000,czas/1000,tempo])
    assert.equal(zgodnosc(l,{pauza:true,sekundy:czas/1000}),0)
    if(cm)assert.equal(zgodnosc(l,{metry:cm/100}),0)
  }
})
test('Pełne lata i miesiące z 29 lutego, pustym kwietniem i inną dyscypliną',()=>{
  const wpisy=[]
  for(let i=0;i<731;i++){
    const d=new Date(Date.UTC(2023,0,1+i))
    if(d.getMonth()===3)continue
    for(const grupa of ['bieg','inne'])wpisy.push({id:wpisy.length,dzien:d.toISOString().slice(0,10),grupa,rodzaj:grupa==='bieg'?'Spokojny bieg':'Trening siłowy',metry:1000,czas:400,ruch:330})
  }
  for(const skala of ['miesiac','rok']){
    const dni=skala==='rok'?[335,336]:[31,28,31,0,31,30,31,31,30,31,30,31,31,29,31,0,31,30,31,31,30,31,30,31]
    const lista=okresy({wpisy,dzis:'2024-12-31',skala,ile:dni.length})
    assert.deepEqual(lista.map(r=>[r.bieg.ile,r.bieg.metry,r.bieg.czas,r.inne.ile,r.bieg.najdluzszy]),dni.map(d=>[d,d*1000,d*330,d,d?1000:null]))
  }
})
