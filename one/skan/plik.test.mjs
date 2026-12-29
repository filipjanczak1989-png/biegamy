import test from 'node:test'
import assert from 'node:assert/strict'
import {czytajFit} from '../lapy.mjs'
import {probaFit} from '../syntetyczny-fit.mjs'
import {swiat,utc} from '../convergence/swiat-fit.mjs'
import {plik,zlecenie,zatwierdzenie} from '../convergence/fit-probny.mjs'

test('od binarnego FIT bez GPS do jednej realizacji po restarcie i kolizji z formularzem',async t=>{
 const x=await swiat(t),{s}=x
 const sesja=await x.wejdz('ania')
 const dzien='2026-12-23',poczatek=utc(dzien+'T08:00:00Z')
 const b=probaFit({dni:(poczatek-utc('2026-03-03T08:00:00Z'))/86400000})
 const lapy=czytajFit(b)
 assert.ok(lapy.length>6)
 await s.ok('zlecBieg',zlecenie('ania',dzien),await x.wejdz('piotr','trener'))
 await s.ok('importFit',plik(lapy),sesja)
 const [w]=(await s.ok('rejestrFit',{},sesja)).wpisy
 assert.equal((await x.dziennik(sesja)).wpisy.length,0)
 const q=zatwierdzenie(w,'jeden')
 await s.her(sesja,q)
 await s.her(sesja,q)
 await x.restart()
 const z=await x.wejdz('ania')
 const d=await x.dziennik(z)
 assert.deepEqual(d.wpisy.map(e=>[e.dostawca,e.metry,e.czas,e.utc]),[['fit',12000,3398,poczatek]])
 assert.equal((await s.ok('historiaSerii',{},z)).realizacja[0].wykonanie.procent,100)
 assert.equal(await x.st('zapiszReczny',{utc:poczatek,metry:12000,czas:3398,wersja:d.wersja,potwierdzam:true},z),409)
 assert.equal((await x.dziennik(z)).wpisy.length,1)
})
