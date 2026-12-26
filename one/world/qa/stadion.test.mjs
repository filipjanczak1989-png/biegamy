import test from 'node:test'
import assert from 'node:assert/strict'
import {R,L,B,punkt,obwod,linia,przesuniecie,przesun,konkurencja,odsun} from '../bieznia.mjs'

const blad=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' ≠ '+b)
function dlugosc(f,d,krok=.02){
  let a=f(0),s=0,n=Math.ceil(d/krok)
  for(let i=1;i<=n;i++){
    const b=f(i*d/n)
    s+=Math.hypot(a.x-b.x,a.z-b.z)
    a=b
  }
  return s
}
for(let i=1;i<=8;i++)test('Tor '+i+' • całkowanie 3D i starty WA',()=>{
  const d=obwod(i),m=dlugosc(t=>linia(t,i),d)
  console.log({tor:i,d,m,blad:m-d})
  blad(m,d,.00001)
  blad(przesuniecie(800,i),[0,3.526,7.384,11.259,15.151,19.060,22.987,26.930][i-1],.003)
  for(const n of [100,200,400,800,1000,1500,1609.344,3000,5000,10000]){
    const f=konkurencja(n,i),p=f(n)
    blad(dlugosc(f,n,.05),n,.001)
    blad(p.x,R+(n<=400?odsun(i):0))
    blad(p.z,-L/2)
  }
})
test('Pozycje i powroty po kolejnych kilometrach',()=>{
  blad(linia(100,1).x,R*Math.cos(100/R))
  blad(linia(200,1).z,L/2)
  for(const m of [400,800,1000,5000,10000]){
    const p=linia(m,1),b=m%400?-1:1
    blad(p.x,b*R);blad(p.z,-b*L/2)
  }
})
test('Swobodna droga przez łuk, prostą i zmianę torów',()=>{
  const s={u:0,x:0,tor:1}
  const d=dlugosc(t=>{
    s.tor=t>20&&t<160?8:1
    if(t)przesun(s,.01)
    return punkt(s.u,s.x)
  },400,.01)
  blad(d,400,.001)
  assert.ok(s.u<400&&s.u>B)
})

import {bieg,domyslne,wskaznik,serie} from '../lekko.mjs'
test('9800 m · wszystkie odcinki i dziewięć przerw',()=>{
 const g=bieg({...domyslne,typ:1})
 for(let i=0;i<10000&&!g.s.meta;i++)g.krok(.37,4)
 assert.equal(g.s.etapy.length,21)
 let m=0,t=0
 for(const [i,[end,czas]] of g.s.etapy.entries()){
   const d=i===0||i===20?2000:i%2?400:200
   blad(end-m,d);blad(czas-t,d/4)
   console.log(i+1,g.kroki[i].nazwa,d,end.toFixed(2),czas.toFixed(2))
   m=end;t=czas
 }
 blad(g.s.m,9800);blad(g.s.t,2450);assert.equal(g.s.kola.length,24)
})
test('Położenie lampy 4:00, pauza, restart, 500 ms i granica sektora',()=>{
 let g=bieg(domyslne)
 for(const m of [100,200,400,800,1000,5000,10000]){
   while(g.s.t<m*.24-1e-7)g.krok(.25,1000/240)
   blad(g.s.lamp,m);blad(g.s.m,m);blad(g.s.u,m)
   assert.equal(g.s.kola.length,Math.floor(m/400))
   assert.equal(g.s.splity.length,m/100)
   g.krok(.501,4);assert.ok(g.stoi());g.krok(.3,4);blad(g.s.m,m)
   g.wznow();g=bieg(domyslne,[],JSON.parse(JSON.stringify(g.s)))
 }
 blad(g.s.kola[24],2400)
})
test('Sprawdziany, pełny międzyczas, FPS, Cooper i osiem torów',()=>{
 for(const d of [100,200,400,800,1000,1500,1609.344,3000,5000,10000,0]){
   for(const fps of [8,30,59])for(const tor of [1,8]){
     const g=bieg({...domyslne,typ:3,d,tor})
     for(let i=0;i<fps*2600&&!g.s.meta;i++)g.krok(1/fps,4)
     blad(g.s.m,d||2880);blad(g.s.t,d?d/4:720)
     if(d)blad(g.pozycja().z,-L/2)
     if(fps===30&&tor===1)console.log(d||'Cooper',g.s.m.toFixed(3),g.s.t.toFixed(3),g.s.kola.length)
   }
 }
})
test('Programy, plan mieszany, postój i ochrona po zmianie planu',()=>{
 for(const zestaw of serie.keys()){
   const g=bieg({...domyslne,typ:1,zestaw})
   for(let i=0;i<15000&&!g.s.meta;i++)g.krok(.4,4)
   assert.equal(g.s.nr,g.kroki.length)
 }
 const c={...domyslne,typ:2},one=[{rodzaj:'Bieg',metry:111,powtorzenia:2,postojSek:10}]
 const g=bieg(c,one)
 for(let i=0;i<200;i++)g.krok(.5,4)
 blad(g.s.m,222);blad(g.s.t,65.5)
 assert.throws(()=>bieg(c,[{rodzaj:'Bieg',metry:10}],g.s))
})

import {DatabaseSync} from 'node:sqlite'
import {szlakiOne} from '../../szlaki.mjs'
test('Atlas · 400 m przed końcem sektora, wznowienie i zapis bez punktów',()=>{
 const db=new DatabaseSync(':memory:'),k={konto:'A',org:'demo',rola:'zawodnik'}
 try{
   const atlas=szlakiOne(db),c={...domyslne,typ:1}
   const g=bieg(c)
   for(let j=0;j<200;j++)g.krok(.5,4)
   const z={...g.s,sym:[0,18]}
   assert.throws(()=>atlas(k,{op:'stadion',z:{...z,punkty:45}}))
   assert.throws(()=>atlas(k,{op:'stadion',z:{...z,sym:[0,999]}}))
   assert.throws(()=>atlas(k,{op:'stadion',z:{...z,splity:[]}}))
   const zapis=atlas(k,{op:'stadion',z}).biegStadionu
   assert.deepEqual(zapis.kola,[100])
   assert.deepEqual(zapis.splity,[25,50,75,100])
   assert.equal(atlas({...k,konto:'B'},{op:'stan'}).biegStadionu,undefined)
   assert.equal(atlas({...k,org:'inne'},{op:'stan'}).biegStadionu,undefined)
   const h=bieg(c,[],szlakiOne(db)(k,{op:'stan'}).biegStadionu)
   for(let i=0;i<6000&&!h.s.meta;i++)h.krok(.5,4)
   const r=atlas(k,{op:'stadion',z:h.s})
   assert.equal(r.biegStadionu,null)
   const [koniec]=szlakiOne(db)(k,{op:'stan'}).probyStadionu
   blad(koniec.m,9800);blad(koniec.t,2450)
   assert.equal(koniec.splity.length,98);assert.equal(koniec.kola.length,24)
   assert.equal(koniec.etapy.length,21);assert.deepEqual(r.duchy,[])
 }finally{db.close()}
})
test('Po zmianie toru 400 m drogi nie zalicza mety. Zawody blokują zmianę',()=>{
 for(const tor of [2,3,4,5,6,7,8]){
   const g=bieg({...domyslne,tor})
   for(let i=0;i<200;i++)g.krok(.5,4)
   assert.equal(g.s.kola.length,0)
   for(let i=0;i<30;i++)g.krok(.5,4)
   blad(g.s.kola[0],obwod(tor)/4)
   const h=bieg({...domyslne,typ:7,tor})
   h.zmien(1);assert.equal(h.s.tor,tor)
 }
})
test('Światła · 96 s na obieg, wynik 1500 m, wyłączenie i niezależny zegar planu',()=>{
 blad(wskaznik({...domyslne,lampa:2})*96,400)
 blad(wskaznik({...domyslne,lampa:3,d:1500,cel:360})*360,1500)
 blad(wskaznik({...domyslne,lampa:0}),0)
 const c={...domyslne,typ:1,zestaw:0,cieplo:0,koniec:0,przerwa:5,odp:3,przyspiesz:10,lampa:4}
 let g=bieg(c)
 for(let i=0;i<54;i++)g.krok(.5,3)
 blad(g.s.m,81);blad(g.s.lamp,100)
 g=bieg(c,[],g.s)
 for(let i=0;i<50;i++)g.krok(.5,3)
 blad(g.s.lamp,200)
 const h=bieg(c)
 for(let i=0;i<2000&&!h.s.meta;i++)h.krok(.393,2,true)
 blad(h.s.t,240-45+45);blad(h.s.lamp,1000);blad(h.s.m,1000)
})

import {miniete,obiegi} from '../stadion.mjs'
test('Duch • międzyczasy do 40 km, także na granicy i po wznowieniu',()=>{
 for(const a of [[],[5,5,10],Array.from({length:400},(_,i)=>(i+1)*25)]){
  for(const t of [-1,0,5,24.99,25,25.01,9999,10000,10001,300])assert.equal(miniete(a,t),a.filter(x=>x<=t).length)
 }
 assert.deepEqual([0,1,3,14,22].map(obiegi),['0 pełnych obiegów','1 pełny obieg','3 pełne obiegi','14 pełnych obiegów','22 pełne obiegi'])
})
