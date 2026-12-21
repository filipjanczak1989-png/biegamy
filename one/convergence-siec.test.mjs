import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {once} from 'node:events'
import {readFileSync,writeFileSync,chmodSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {posrednik,klasyfikuj,izolowane} from './convergence/siec.mjs'

test('pośrednik izolacji blokuje i zapisuje każde żądanie, CONNECT i zwykłe',async()=>{
  const p=await posrednik()
  const zapytaj=(opcje)=>new Promise(ok=>{
    const r=http.request({host:'127.0.0.1',port:p.port,...opcje})
    r.on('response',res=>{res.resume();ok(res.statusCode)})
    r.on('connect',res=>ok(res.statusCode))
    r.on('error',()=>ok(0))
    r.end()
  })
  assert.equal(await zapytaj({method:'GET',path:'http://przyklad.test/dane?x=1'}),403)
  assert.equal(await zapytaj({method:'CONNECT',path:'afqojgkaveykxbltxzwm.supabase.co:443'}),403)
  assert.deepEqual(p.zadania,[{metoda:'GET',host:'przyklad.test'},{metoda:'CONNECT',host:'afqojgkaveykxbltxzwm.supabase.co'}])
  await p.zamknij()
})

test('klasyfikacja hostów: produkcja i CDN są nieoczekiwane, lista dozwolonych jest jawna',()=>{
  assert.equal(klasyfikuj('afqojgkaveykxbltxzwm.supabase.co'),'nieoczekiwany')
  assert.equal(klasyfikuj('cdn.jsdelivr.net'),'nieoczekiwany')
  assert.equal(klasyfikuj('biegamy.run'),'nieoczekiwany')
  assert.equal(klasyfikuj('redirector.gvt1.com'),'przegladarka')
  assert.equal(klasyfikuj('appassets.androidplatform.net'),'wirtualny')
  assert.equal(klasyfikuj('cdn.jsdelivr.net',['cdn.jsdelivr.net']),'dozwolony')
  assert.equal(klasyfikuj('zlygoogle.com.example'),'nieoczekiwany')
})

test('polecenie pod izolacją: ruch na zewnątrz jest odnotowany, lokalny omija pośrednika',async t=>{
  const lokalny=http.createServer((q,r)=>r.end('ok')).listen(0,'127.0.0.1')
  await once(lokalny,'listening')
  const dir=mkdtempSync(join(tmpdir(),'siec-test-'))
  t.after(()=>{lokalny.close();rmSync(dir,{recursive:true,force:true})})
  // Atrapa przeglądarki: pobiera adres lokalny bezpośrednio, a zewnętrzny przez wskazanego pośrednika.
  writeFileSync(join(dir,'klient.cjs'),`const http=require('node:http')
    const p=process.argv.find(a=>a.startsWith('--proxy-server=')).split(':').at(-1),lok=process.argv.at(-1)
    http.get('http://127.0.0.1:'+lok+'/',r=>{r.resume()
      const q=http.request({host:'127.0.0.1',port:p,method:'CONNECT',path:'cdn.jsdelivr.net:443'})
      q.on('connect',()=>process.exit(0));q.end()})`)
  const atrapa=join(dir,'chrome.sh')
  writeFileSync(atrapa,'#!/bin/sh\nexec "'+process.execPath+'" "'+join(dir,'klient.cjs')+'" "$@"\n')
  chmodSync(atrapa,0o755)
  const w=await izolowane(['sh','-c','"$BM_CHROMIUM" '+lokalny.address().port],{chrome:atrapa})
  assert.equal(w.kod,0)
  assert.deepEqual(w.nieoczekiwane,[{host:'cdn.jsdelivr.net',ile:1,rodzaj:'nieoczekiwany'}])
  // Próby w Pythonie (Heritage) szukają przeglądarki po nazwie w PATH i dostają to samo opakowanie.
  const poNazwie=await izolowane(['sh','-c','chromium '+lokalny.address().port],{chrome:atrapa})
  assert.equal(poNazwie.kod,0)
  assert.deepEqual(poNazwie.nieoczekiwane,[{host:'cdn.jsdelivr.net',ile:1,rodzaj:'nieoczekiwany'}])
})

test('lista prób pod izolacją obejmuje One, Heritage i Control Center',()=>{
  const proby=readFileSync(new URL('./convergence/proby.mjs',import.meta.url),'utf8')
  for(const wzor of ["['--world']","['heritage']","['control-center']","['fit']","['beta-relacje']","['beta-foto']","one/heritage/proba.py","one/convergence/proba.py","one/convergence/proba-fit.py","one/heritage/izolacja-beta.py"])assert.ok(proby.includes(wzor),wzor)
  for(const n of ['proba.py','proba-fit.py'])assert.match(readFileSync(new URL('./convergence/'+n,import.meta.url),'utf8'),/executable_path=os\.environ\.get\('BM_CHROMIUM'\)/)
  assert.match(readFileSync(new URL('./heritage/proba.py',import.meta.url),'utf8'),/shutil\.which\('chromium'\)/,'próba Heritage nadal szuka przeglądarki po nazwie')
})

test('kopia oryginalnego wejścia podawana próbie nie zawiera wskazówek połączeń',()=>{
  const zrodlo=readFileSync(new URL('../index.html',import.meta.url),'utf8')
  const wzor=/<link\b[^>]*\brel=["'](?:preconnect|dns-prefetch|preload|prefetch)["'][^>]*>/gi
  const hosty=[...zrodlo.matchAll(wzor)].map(m=>m[0].match(/href=["']https?:\/\/([^"'/]+)/)?.[1]).filter(Boolean)
  assert.deepEqual(hosty.sort(),['afqojgkaveykxbltxzwm.supabase.co','cdn.jsdelivr.net'],'źródło żądań z poprzedniego odbioru')
  assert.ok(!wzor.test(zrodlo.replace(wzor,'')))
  assert.match(readFileSync(new URL('./oryginal.mjs',import.meta.url),'utf8'),/preconnect\|dns-prefetch\|preload\|prefetch/)
})
