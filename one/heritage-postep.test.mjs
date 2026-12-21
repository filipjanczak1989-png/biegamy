import test from 'node:test'
import assert from 'node:assert/strict'
import {postep,wynik,zwyciezca,miasto,licznik} from './heritage/postep.mjs'
import {aktywnosci} from './heritage/reguly.mjs'
const t=Date.parse('2027-01-01T10:00Z')
const a={id:'a',typ:'Spokojny',metry:5000,sekundy:1500,wersja:1,zrodlo:'gps',ext:'Run',utc:t,aktywna:true}
test('piątek 1 stycznia należy do nowego miesiąca i poprzedniego tygodnia kalendarzowego',()=>{
  const b={...a,id:'b',utc:t-86400000}
  const cele={metry:10000,sekundy:3000,dni:2}
  const p=postep([a,b,a,{...a,id:'c',zrodlo:'world'}],t,cele)
  assert.equal(p.dystans.suma,10000)
  assert.ok(p.czas.osiagnieto&&p.regularnosc.osiagnieto)
  for(const k of p.miesiac)assert.equal(k.wynik,k.kind==='mkm'?5:1)
  assert.equal(postep([a,b],t+3*86400000,cele).dystans.suma,0)
  assert.equal(postep([{...a,sekundy:null}],t,cele).czas,null)
  assert.equal(postep([a,{...a,wersja:2,utc:t-7*86400000}],t,cele).regularnosc.wynik,0)
})
test('pojedynek, dwie domknięte granice i brak tempa',()=>{
  const lista=[a,{...a,id:'b',utc:t-1,metry:4999},{...a,id:'c',typ:'Rower'}]
  assert.deepEqual(['km','count','pace_5k'].map(k=>wynik(k,lista,t-1,t,t)),[9.999,2,300])
  assert.equal(zwyciezca('pace_5k',0,300),'adresat')
  assert.equal(zwyciezca('pace_5k',300,301),'autor')
  assert.equal(zwyciezca('count',2,2),null)
})
test('akcja, dzienny limit na osobę, korekta po progu, zamknięcie i oryginalna suma miasta',()=>{
  const o={start:'2026-12-30',koniec:'2027-01-02',zamknieta:false,wystartowala:true,limitM:6000,celM:11000}
  const osoby=new Map([['a',[a,a,{...a,id:'b'},{...a,id:'c',zrodlo:'symulacja'}]],['b',[a]]])
  const p=licznik(o,osoby,t)
  assert.deepEqual(p,{stan:'otwarte',metry:11000,progi:[11000]})
  osoby.get('a').push({...a,wersja:2,aktywna:false})
  assert.deepEqual(licznik(o,osoby,t,p.progi),{stan:'otwarte',metry:10000,progi:[11000]})
  assert.equal(licznik({...o,zamknieta:true},osoby,t).metry,null)
  assert.equal(licznik(o,osoby,t+2*86400000).metry,null)
  const u={id:'x',prawdziwa:true,status:'zakonczona',suma_km:10}
  assert.deepEqual(miasto([u,{id:'y',przyklad:true,suma_km:45}]),{km:10,prawdziwe_n:1,przyklady_n:1,poziomy:[5,1]})
  assert.throws(()=>miasto([u,u]))
})
test('ziarno 61023, 30 tys. korekt i powtórek względem modelu ostatniej wersji',()=>{
  let seed=61023
  const los=()=>seed=Math.imul(seed,1664525)+1013904223>>>0
  const oracle=new Map(),seq=[]
  for(let i=0;i<30000;i++){
    const id=String(los()%4093),p=oracle.get(id)
    const z={...a,id,wersja:(p?.wersja??0)+1,metry:los()%30000,aktywna:los()%7!==0}
    oracle.set(id,z)
    seq.push(z)
    if(i%4===0)seq.push(p??z)
  }
  const suma=lista=>lista.reduce((s,x)=>s+x.metry,0)
  assert.equal(suma(aktywnosci(seq,t)),suma([...oracle.values()].filter(z=>z.aktywna)))
  for(const z of [{metry:null},{wersja:3},{zrodlo:'world',wersja:2},{utc:t+1},{metry:1}]){
    assert.throws(()=>aktywnosci([a,{...a,...z}],t))
  }
})
test('archiwum stosuje reguły biegu i nie zalicza gry, ulic pokazowych ani otwartych zapisów',async()=>{
  const {archiwumBiegu,dziedzictwo}=await import('./heritage/wydarzenia.mjs')
  const b={nazwa:'Test',faza:'zakonczony',dystanse_km:[5],regulamin_wersja:'2026-11-v8'}
  const u={ukonczony_at:'2026-01-02',zrodlo:'gps',wynik_trening_km:10,wynik_dystans_km:5,z_tempa:true,czas_biegu_s:1500}
  assert.deepEqual(archiwumBiegu(b,u).wynik,{km:5,s:1500,z_tempa:true})
  assert.equal(archiwumBiegu(b,{zrodlo:'gps',wynik_usuniety:true}).stan,'usuniety')
  assert.throws(()=>archiwumBiegu({...b,faza:'wyniki'},u))
  assert.throws(()=>archiwumBiegu(b,{...u,zrodlo:'world'}))
  assert.equal(dziedzictwo().mikolajki.zapisy,false)
  assert.equal(dziedzictwo().przyklady.length,4)
})
