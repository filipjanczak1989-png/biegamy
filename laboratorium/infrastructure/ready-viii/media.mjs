import './offline.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const [app,dir,mode]=process.argv.slice(2)
const {swiat,znajomosc}=await import(app+'/one/convergence/swiat-fit.mjs')
test('message and JPEG '+mode,async t=>{
 const x=await swiat(t,{srodowisko:{katalogProby:dir,beta:'Zamknięta Beta',wieslaw:false}})
 const {s}=x,a=await x.wejdz('ania'),e=await x.wejdz('ela')
 if(mode==='base')return znajomosc(x,a,e)
 if(mode==='write'){
  await s.ok('napisz',{do:'ela',klucz:'a'.repeat(32),tekst:'Kontrola po kopii'},a)
  const jpeg=readFileSync(app+'/one/widoki/konta.jpg').toString('base64')
  const k=await s.ok('kontekst',{},a)
  const r=await fetch(s.adres()+'/v1/foto',{method:'POST',headers:{origin:s.adres(),'content-type':'application/json'},body:JSON.stringify({typ:'wyslijZdjecie',q:{do:'ela',klucz:'b'.repeat(32),tekst:'Załącznik',jpeg},sesja:a,rewizja:k.rewizja})})
  assert.equal(r.status,200)
 }
 const m=(await s.ok('rozmowa',{z:'ania'},e)).wiadomosci
 assert.equal(m.length,2)
 assert.ok(m.some(v=>v.tekst==='Kontrola po kopii'))
 const id=m.find(v=>v.tekst==='Załącznik').zdjecie.id
 const q={id,mini:false}
 const {jpeg}=await s.ok('zdjecieRozmowy',q,e)
 assert.equal((await s.post('zdjecieRozmowy',q,await x.wejdz('piotr','trener'))).s,404)
 console.log('JPEG',createHash('sha256').update(jpeg).digest('hex'))
})
