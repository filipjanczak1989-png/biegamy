// Przyspieszony odbiór. Bez zegara ściennego, WebGL i prawdziwych danych.
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {szlakiOne} from '../../szlaki.mjs'
import {bieg,domyslne} from '../lekko.mjs'
const db=new DatabaseSync(':memory:'),konto={org:'test',konto:'A',rola:'zawodnik'}
const atlas=szlakiOne(db),proby=[]
for(const d of [100,200,400,800,1500,3000,5000,10000,9800]){
  const inter=d===9800,c={...domyslne,typ:inter?1:3,d:inter?400:d,lampa:inter?4:1}
  let g=bieg(c),p=g.pozycja(),droga=0,nastepny=800,wznowienia=0
  for(let i=0;i<400000&&!g.s.meta;i++){
    g.krok(1/120,1000/240,inter)
    const q=g.pozycja()
    droga+=Math.hypot(p.x-q.x,p.z-q.z)
    p=q
    if(!g.s.meta&&g.s.m>=nastepny){
      atlas(konto,{op:'stadion',z:g.s})
      const z=szlakiOne(db)(konto,{op:'stan'}).biegStadionu
      g=bieg(c,[],z)
      assert.deepEqual(g.pozycja(),p)
      nastepny+=800;wznowienia++
    }
  }
  assert(g.s.meta)
  atlas(konto,{op:'stadion',z:g.s})
  const [z]=szlakiOne(db)(konto,{op:'stan'}).probyStadionu
  assert.deepEqual(z,g.s)
  assert(Math.abs(z.m-d)<.00001&&Math.abs(z.lamp-d)<.00001&&Math.abs(droga-d)<.001)
  assert(Math.abs(z.t-(inter?3102:d*.24))<1e-6)
  assert.equal(z.splity.length,d/100)
  assert.equal(z.kola.length,Math.floor(d/400))
  if(inter)assert.equal(z.etapy.length,21)
  proby.push({d,droga,blad_mm:(droga-d)*1000,wznowienia,z})
}
db.close()
console.log(JSON.stringify(proby,null,2))
