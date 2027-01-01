import test from 'node:test'
import assert from 'node:assert/strict'
import {jedenPlik} from './jeden-plik.mjs'
import {czytajFit,bezPomiarow,podsumujFit} from './lapy.mjs'
import {przebieg} from './przebieg.mjs'
import {swiatPrzebiegu,doFit,doTcx} from './swiat-przebieg.mjs'
import {probaFit} from './syntetyczny-fit.mjs'

const UTC=Date.UTC(2026,11,20,7)
const bieg=()=>swiatPrzebiegu([{s:900,v:3},{s:60,stop:true},{s:600,v:3.4}],{utc:UTC})
const telefon=(slad)=>new TextEncoder().encode(JSON.stringify({v:1,typ:slad?'biegamy-trening':'biegamy-podsumowanie',trening:{sesja:'5b1f0c52-7c2e-4a70-9a55-0a4c1d3f7e10',utc:UTC,strefa:'Europe/Warsaw',rodzaj:'Bieg',metry:300,szacowaneM:12,czas:100,aktywny:100,ruch:100,przerw:0,przerwyS:0,jakosc:'pełna',aplikacja:'t'},...(slad?{slad}:{})}))

test('FIT: dziennik i mapa z jednego odczytu, a liczby do zapisu takie jak z samego czytnika okrążeń',()=>{
  const b=doFit(bieg()),w=jedenPlik(b,'a.fit'),d=w.doDziennika(0)
  assert.equal(w.format,'fit')
  assert.deepEqual(d.lapy,bezPomiarow(czytajFit(b)))
  assert.deepEqual(d.w,podsumujFit(bezPomiarow(czytajFit(b))))
  assert.ok(Math.abs(przebieg(w.plik,0).metry-d.w.metry)<=10)
  assert.equal(w.telefon,null)
})
test('FIT z samymi okrążeniami, bez próbek: nie ma mapy ani wykresów, ale do dziennika wchodzi jak dotąd',()=>{
  const b=new Uint8Array(probaFit({})),w=jedenPlik(b,'a.fit'),d=w.doDziennika(0)
  assert.deepEqual([w.format,w.plik,w.telefon],['fit',null,null])
  assert.deepEqual(d.lapy,bezPomiarow(czytajFit(b)))
  assert.deepEqual(w.podsumowanie,d.w)
})
test('TCX: dziennik liczy ze śladu, a licznik sprzeczny ze śladem zostawia znak',()=>{
  const dobry=jedenPlik(doTcx(bieg()),'a.tcx').doDziennika(0),p=bieg()
  p.probki.forEach(x=>{x.d*=1.5})
  const zly=jedenPlik(doTcx(p),'b.tcx').doDziennika(0)
  assert.equal(dobry.obok.jakosc,undefined)
  assert.equal(zly.obok.jakosc.slad.zeSladu,true)
  assert.equal(zly.w.metry,dobry.w.metry)
})
test('telefon bez trasy: samo podsumowanie, nic do narysowania i nic dopisanego',()=>{
  const w=jedenPlik(telefon(null),'b.json')
  assert.equal(w.plik,null)
  assert.deepEqual([w.telefon.metry,w.telefon.szacowane,w.telefon.jakosc],[300,12,'pełna'])
})
test('telefon z trasą: na serwer idzie samo podsumowanie, bez ani jednego punktu',()=>{
  const slad={v:1,probki:Array.from({length:101},(_,t)=>[t,t*3,52.1+t/1e5,17.25,70]),przerwy:[],okrazenia:[]},w=jedenPlik(telefon(slad),'c.json')
  assert.equal(przebieg(w.plik,0).metry,300)
  assert.ok(!w.tekst.includes('52.1')&&!w.tekst.includes('probki')&&!w.tekst.includes('slad'))
  assert.equal(JSON.parse(w.tekst).typ,'biegamy-podsumowanie')
})
test('obcy albo uszkodzony plik dostaje polskie wyjaśnienie, a nie pustą mapę',()=>{
  for(const b of [new Uint8Array(3),new TextEncoder().encode('{"v":1,"typ":"cos-innego","trening":{}}        '),new TextEncoder().encode('{"v":1,"typ":"biegamy-tren'+' '.repeat(40)),doFit(bieg()).slice(0,400)])
    assert.throws(()=>jedenPlik(b,'x'),e=>/[ąćęłńóśźż]|plik|Plik/.test(e.message)&&!/undefined|null|JSON|Unexpected/.test(e.message))
  assert.throws(()=>jedenPlik(telefon({v:1,probki:[[0,0,999,17,null],[5,10,52,17,null]],przerwy:[],okrazenia:[]}),'x'))
})
