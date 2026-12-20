// Jedno lokalne studio z syntetycznymi kontami. Bez HTTP i bez pracy na bazie użytkownika.
import {strict as assert} from 'node:assert'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {grupa} from './zespol.mjs'
import {platforma} from './platforma.mjs'
import {klub} from './klub.mjs'

const katalog=mkdtempSync(join(tmpdir(),'one-terminy-'))
function sprawdz(n){
  const plik=join(katalog,n+'.sqlite')
  const d=grupa(n)
  const studio=d.organizacje[0]
  studio.pakiet='max'
  const osoby=studio.osoby
  assert.equal(osoby.length,n)
  // Lista pulpitu sama w sobie nie nadaje prawa odczytu kalendarza.
  for(const a of osoby.slice(2)){
    d.konta.push({id:a.id,role:[{org:'bm',rola:'zawodnik',miejsca:['a']}]})
  }
  const czas=[]
  function etap(zapis){
    const k=klub(plik)
    try{
      const p=platforma(d,Date.now,undefined,null,k.korekty)
      const trener=p.otworz('demo','bm','trener')
      const inny=p.otworz('solo','klub','trener')
      const z=k.terminy
      assert.throws(()=>z.czytaj(p,inny,osoby.at(-1).id),{kod:403})
      for(const [i,{id:cel}] of osoby.entries()){
        const s=p.otworz(cel,'bm','zawodnik')
        const q={cel,id:null,wersja:0,data:'2026-12-31',typ:'Spokojny bieg',metry:5000+i}
        const zmiana={cel,id:1,wersja:1,decyzja:'odwołano'}
        const poczatek=performance.now()
        if(zapis){
          assert.equal(z.zapisz(p,trener,q).ponowienie,false)
          assert.equal(z.zapisz(p,trener,q).ponowienie,true)
          if(i%2)z.decyzjaBiegu(p,trener,zmiana)
          else z.zapisz(p,trener,{...q,id:1,wersja:1,data:'2027-01-01'})
        }
        const stan=z.czytaj(p,s)
        if(zapis)czas.push(performance.now()-poczatek)
        assert.deepEqual(stan,z.czytaj(p,trener,cel))
        assert.deepEqual(stan.historia.map(w=>w.metry),[q.metry,q.metry])
        assert.equal(stan.plan.length,i%2?0:1)
        assert.equal(stan.odwolane.length,i%2)
        assert.equal(stan.historia[0].data,i%2?q.data:'2027-01-01')
        assert.throws(()=>z.czytaj(p,s,osoby[(i+1)%n].id),{kod:403})
        assert.throws(()=>z.decyzjaBiegu(p,s,zmiana),{kod:403})
        if(!zapis){
          assert.equal(z.powiadomienie(p,s).nieprzeczytane,2)
          assert.throws(()=>z.zapisz(p,trener,q),{kod:409})
        }
        p.zamknij(s)
      }
    }finally{
      k.zamknij()
    }
  }
  etap(true)
  etap(false)
  czas.sort((a,b)=>a-b)
  const kwantyl=p=>czas[Math.ceil(n*p)-1].toFixed(2)
  console.log(n,'kont, ms p50',kwantyl(.5),'p95',kwantyl(.95),'max',kwantyl(1))
}
for(const n of [5,25,100,500])sprawdz(n)
