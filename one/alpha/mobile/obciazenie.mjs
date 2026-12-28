// Uruchom jawnie z node --test. Syntetyczne konta, prawdziwy HTTP i SQLite.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,SRODA} from '../../convergence/swiat-fit.mjs'
for(let seria=0;seria<20;seria++)test('Zapis • seria '+(seria+1),async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}})
  const {ok,post}=x.s,k=await x.wejdz('ania')
  const ids=new Set(),plan=[]
  for(let i=0;i<50;i++){
    const q={utc:SRODA-(60-i)*86400000-seria*60000,metry:7310+i,czas:2580+i,wersja:(await ok('porownaj',{},k)).wersja,potwierdzam:true,rodzaj:'Spokojny'}
    plan.push(q)
    const zapis=()=>ok('zapiszReczny',q,k)
    let w
    switch(i%5){
      case 0: // klient nie dostał wyniku, ponawia ten sam wpis
        await zapis()
        w=await zapis()
        assert.equal(w.powtorzenie,true)
        break
      case 1:{
        const a=await Promise.all([zapis(),zapis()])
        assert.equal(a[0].id,a[1].id)
        assert.deepEqual(a.map(o=>o.powtorzenie).sort(),[false,true])
        w=a[0]
        break
      }
      case 2:
        assert.equal((await post('zapiszReczny',{...q,wersja:q.wersja+1},k)).s,409)
        w=await zapis()
        break
      case 3:
        assert.equal((await post('zapiszReczny',{...q,czas:0},k)).s,400)
        w=await zapis()
        break
      case 4:
        assert.notEqual((await post('zapiszReczny',q,null)).s,200)
        w=await zapis()
    }
    assert.ok(w.id&&!ids.has(w.id))
    ids.add(w.id)
  }
  const wpisy=[]
  for(let od=0;od!==undefined;){
    const strona=await ok('treningi',{od},k)
    wpisy.push(...strona.wpisy)
    od=strona.dalej
  }
  assert.equal(wpisy.length,50)
  for(const q of plan)assert.equal(wpisy.filter(w=>w.utc===q.utc&&w.metry===q.metry&&w.czas===q.czas&&w.rodzaj===q.rodzaj).length,1)
  assert.equal((await ok('treningi',{},await x.wejdz('ela'))).wpisy.length,0)
})
