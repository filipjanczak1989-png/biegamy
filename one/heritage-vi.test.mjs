import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {spolecznosc} from './heritage/spolecznosc.mjs'
import {publikacje,nadzor} from './heritage/publikacje.mjs'

const jpeg=readFileSync(new URL('./widoki/konta.jpg',import.meta.url)).toString('base64')
const wpis=kto=>({kto,org:'bm'})
function start(t){
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  const grupa=spolecznosc(db,{logi:()=>[{id:'t',wersja:1,typ:'Spokojny',metry:1200,utc:1,zrodlo:'gps',aktywna:true}]})
  const a=wpis('a'),b=wpis('b')
  for(const p of [a,b])grupa.zmien(p,{typ:'profil',klucz:'p',nazwa:'Ola',widok:'publiczny'})
  const id=grupa.zmien(a,{typ:'post',tresc:'Park',widok:'publiczny',klucz:'q'}).wpisy[0].id
  let przydzial=true
  const wygasa=Date.now()+360000
  const kontekst=konto=>({org:'bm',konto,rewizja:1,wygasa,rola:konto==='mod'?'wlasciciel':'zawodnik'})
  const p=nadzor({moze:()=>({ok:true})},{oslona:()=>({kontekst,genesis:{sprawdz:kontekst}})},()=>przydzial).oslona()
  const one={dostep:s=>kontekst(s.id),odczyt:()=>({})}
  const api=publikacje(db,p,one,grupa)
  const h=(k,q)=>api.wykonaj({id:k,rewizja:1},q)
  const wyslij=(klucz='foto',dane=jpeg)=>h('a',{typ:'dodajFoto',id,klucz,jpeg:dane})
  return {a,b,id,h,db,grupa,wyslij,odwolaj:()=>{przydzial=false}}
}
test('VI • odrzucony JPEG nie blokuje poprawki, moderacja i usunięcie obu formatów',async t=>{
  const {id,h,wyslij,db,a,grupa}=start(t)
  await assert.rejects(wyslij('zly','abcd'),{kod:415})
  await Promise.all([wyslij(),wyslij()])
  const pokaz={typ:'pokazFoto',id}
  await assert.rejects(h('b',pokaz))
  await assert.rejects(h('b',{typ:'kolejka'}))
  await assert.rejects(h('b',{typ:'pokazFoto',id,konto:'a'}))
  const {zdjecia}=await h('mod',{typ:'kolejka'})
  assert.equal(zdjecia.length,1)
  await h('mod',{typ:'ocenFoto',id:zdjecia[0].id,tak:true})
  assert.ok((await h('b',pokaz)).jpeg.length)
  grupa.zmien(a,{typ:'blok',id:'b',klucz:'bb'})
  await assert.rejects(h('b',{...pokaz,mini:true}))
  grupa.zmien(a,{typ:'usun',id,klucz:'u'})
  assert.equal(db.prepare('SELECT count(*) n FROM hv_media WHERE obraz IS NOT NULL OR mini IS NOT NULL').get().n,0)
})
test('VI • zgłoszenie, cofnięcie przydziału, stara decyzja i wersja publikacji',async t=>{
  const {id,h,grupa,a,b,odwolaj}=start(t)
  grupa.zmien(b,{typ:'zglos',id,powod:'spam',klucz:'z'})
  const r=(await h('mod',{typ:'kolejka'})).zgloszenia[0]
  assert.equal(r.tresc,'Park')
  const d={typ:'decyzja',id,wersja:r.wersja,nr:0,powod:'spam',ukryty:true}
  await h('mod',d)
  assert.equal(grupa.czytaj(b).wpisy.length,0)
  await assert.rejects(h('mod',d),{kod:409})
  await h('mod',{...d,nr:1,ukryty:false})
  grupa.zmien(a,{typ:'cofnij',id,klucz:'c'})
  assert.throws(()=>grupa.zmien(a,{typ:'edytuj',id,widok:'publiczny',rewizja:0,tresc:'Stary',klucz:'e'}))
  await assert.rejects(h('mod',{...d,nr:2}))
  odwolaj()
  await assert.rejects(h('mod',{typ:'kolejka'}))
})
import {dziennikOne} from './heritage/one.mjs'
test('VI • wprowadzenie czasu One, niezmienny prefiks, tylko jawna korekta opisu',t=>{
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  const w={id:'b',dostawca:'telefon',zrodlo:'gps',dzien:'2026-01-01',utc:1767250800000,metry:5000,czas:1670,ruch:1500,strefa:'Europe/Warsaw'}
  const z={wersja:1,typ:'import',metry:5000,aktywny:true}
  const a={id:w.id,dzien:w.dzien,dostawca:w.dostawca,zrodlo:w.zrodlo,wersje:[z]}
  const m={wpisy:[w],historia:[a],wersja:2,cel:30000}
  const port=dziennikOne(db,{kontekst:()=>({org:'bm',konto:'a',rewizja:0,rola:'zawodnik',wygasa:Date.now()+1000}),wykonaj:()=>m})
  const odczyt=()=>port.odczyt({rewizja:0}).zmiany
  const stare=odczyt()
  Object.assign(z,{czas:1670,ruch:1500,nazwa:''})
  assert.deepEqual(odczyt(),stare)
  m.wersja++
  z.czas=w.czas=1800
  assert.throws(odczyt)
  z.czas=1670
  const nowa={...z,wersja:2,typ:'dystans',czas:1800}
  a.wersje.push(nowa)
  assert.throws(odczyt)
  nowa.typ='opis'
  assert.deepEqual(odczyt().map(z=>z.sekundy),[1670,1800])
  m.wersja++
  nowa.czas=w.czas=1900
  assert.throws(odczyt)
  nowa.czas=w.czas=1800
  w.utc++
  assert.throws(odczyt)
})
