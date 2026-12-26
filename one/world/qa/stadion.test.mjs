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
