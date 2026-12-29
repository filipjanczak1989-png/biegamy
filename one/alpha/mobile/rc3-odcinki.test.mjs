import test from 'node:test'
import assert from 'node:assert/strict'
import {zapakujOdcinki,rozpakujOdcinki,sejf,nowyKod} from './szkic.mjs'
import {odcinki,sekundy,opisOdcinka} from '../../wartosci-treningu.mjs'

const wiersze=[
  {rodzajOdcinka:'powtorzenie',ile:'4',metry:'400',czas:'1:40'},
  {rodzajOdcinka:'przerwa',ile:'3',metry:'0',czas:'0:45'},
  {rodzajOdcinka:'miedzyczas',ile:'1',metry:'1000',czas:'5:29'}
]
test('RC3-03 • szyfrowanie, kolejność i odtworzenie tempa',async()=>{
  const p={getItem(k){return this[k]??null},setItem(k,v){this[k]=v}}
  const kod=nowyKod(),a=await sejf(kod,'A',p)
  const dane=zapakujOdcinki({tempo:'5:30',wiersze,opis:'sekret'})
  assert.ok(!dane.includes('sekret'))
  await a.zapisz([...Array(10).fill(''),dane])
  assert.doesNotMatch(JSON.stringify(p),/1:40|przerwa|5:30|sekret/)
  await assert.rejects((await sejf(kod,'B',p,Date.now,a.id)).czytaj())
  const z=rozpakujOdcinki((await (await sejf(kod,'A',p)).czytaj())[10])
  assert.deepEqual(z,{tempo:'5:30',wiersze})
  const wynik=odcinki(z.wiersze.map(x=>({...x,ile:+x.ile,metry:+x.metry,czas:sekundy(x.czas)})))
  assert.deepEqual([wynik.metry,wynik.czas],[2600,864])
  assert.match(opisOdcinka(wynik.wiersze[0]),/4:10 min\/km/)
  assert.doesNotMatch(opisOdcinka(wynik.wiersze[1]),/min\/km/)
  assert.match(opisOdcinka(wynik.wiersze[2]),/5:29 min\/km/)
})
test('RC3-03 • wolno przerwać w połowie wpisywania, 100 wierszy, bez tekstu',()=>{
  const w={...wiersze[0],metry:'',czas:'1:'}
  const x={tempo:'',wiersze:Array(100).fill(w)}
  assert.deepEqual(rozpakujOdcinki(zapakujOdcinki(x)),x)
  for(const z of [{wiersze:Array(101).fill(w)},{wiersze:[{...w,czas:'notatka'}]},{wiersze:[{...w,rodzajOdcinka:'opis'}]}])
    assert.throws(()=>zapakujOdcinki(z))
  assert.throws(()=>rozpakujOdcinki('[2,"",[]]'))
})
