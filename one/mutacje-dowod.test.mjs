import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {przebieg,sprawdz} from './genesis/przebieg.mjs'

// Zestaw mutacji ma mówić „wykryta” tylko wtedy, gdy test zawiódł na kodzie. Sam limit czasu nie jest wynikiem.
test('mutację wykrywa asercja albo wyjątek, a nie limit czasu',{skip:process.platform==='win32'&&'zestawy usterek działają tylko na Linuksie'},async t=>{
  const k=mkdtempSync(join(tmpdir(),'dowod-'));t.after(()=>rmSync(k,{recursive:true,force:true}))
  const plik=(nazwa,tresc)=>{writeFileSync(join(k,nazwa+'.test.mjs'),"import test from 'node:test'\nimport assert from 'node:assert/strict'\nimport {createServer} from 'node:http'\n"+tresc);return join(k,nazwa+'.test.mjs')}
  const dobry=plik('dobry',"test('dobry',()=>{})"),wisi=plik('wisi',"test('wisi',()=>new Promise(ok=>setTimeout(ok,1e6)))")
  const zly=plik('zly',"test('zły z otwartym serwerem',async()=>{await new Promise(ok=>createServer().listen(0,ok));assert.equal(1,2)})")
  const wyjatek=plik('wyjatek',"test('wyjątek',()=>{null.x})"),nieczytelny=plik('nieczytelny',"import './nie-ma-takiego.mjs'")
  const o={limit:20000,test:1500},wynik=async p=>{const {czysty,dowod}=await przebieg([p],o);return [czysty,dowod]}
  assert.deepEqual(await wynik(dobry),[true,false])
  assert.deepEqual(await wynik(wisi),[false,false],'test zawieszony: ani czysty, ani dowód')
  const od=Date.now()
  assert.deepEqual(await wynik(zly),[false,true],'zostawiony serwer nie zasłania asercji')
  assert.ok(Date.now()-od<10000)
  assert.deepEqual([await wynik(wyjatek),await wynik(nieczytelny)],[[false,true],[false,true]])
  await assert.rejects(przebieg([wisi],{limit:1200,test:60000}),/limit czasu/)
  const osad=async(...p)=>{const w=await sprawdz(p.map(x=>()=>przebieg([x],o)));return [w.wykryta,w.opis]}
  assert.deepEqual(await osad(wisi,dobry),[false,'NIEROZSTRZYGNIĘTA (tylko limit czasu)'])
  const poLimicie=await sprawdz([()=>przebieg([wisi],{limit:1200,test:60000}),()=>przebieg([dobry],o)])
  assert.deepEqual([poLimicie.wykryta,poLimicie.opis],[false,'NIEROZSTRZYGNIĘTA (tylko limit czasu)'],'limit całego przebiegu')
  await assert.rejects(sprawdz([()=>przebieg([],o)]),/zakres/,'błąd środowiska przerywa serię')
  assert.deepEqual(await osad(dobry),[false,'PRZEŻYŁA'])
  assert.deepEqual(await osad(wisi,zly),[true,'wykryta '],'po zawieszonym zestawie szukamy dowodu w następnym')
})
