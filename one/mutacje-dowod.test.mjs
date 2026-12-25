import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {przebieg,sprawdz,usterka} from './genesis/przebieg.mjs'

// Zestaw mutacji ma mówić „wykryta” tylko wtedy, gdy nazwany test zawiódł na kodzie. Sześć przypadków z niezależnego odbioru 11ab4418 (GC-03)
// i dowód, że wyjątek liczy się dopiero po kontroli: ten sam zestaw przechodzi bez usterki i jeszcze raz zawodzi z usterką.
test('mutację wykrywa porównanie w nazwanym teście, a nie limit czasu, brak pliku ani zestaw, który się nie uruchomił',{skip:process.platform==='win32'&&'zestawy usterek działają tylko na Linuksie'},async t=>{
  const k=mkdtempSync(join(tmpdir(),'dowod-'));t.after(()=>rmSync(k,{recursive:true,force:true}))
  const plik=(nazwa,tresc)=>{writeFileSync(join(k,nazwa+'.test.mjs'),"import test,{before} from 'node:test'\nimport assert from 'node:assert/strict'\nimport {createServer} from 'node:http'\nimport {execFileSync} from 'node:child_process'\nimport {readFileSync} from 'node:fs'\n"+tresc);return join(k,nazwa+'.test.mjs')}
  const dobry=plik('dobry',"test('dobry',()=>{})"),wisi=plik('wisi',"test('wisi',()=>new Promise(ok=>setTimeout(ok,1e6)))")
  const zly=plik('zly',"test('zły z otwartym serwerem',async()=>{await new Promise(ok=>createServer().listen(0,ok));assert.equal(1,2)})")
  const wyjatek=plik('wyjatek',"test('wyjątek',()=>{null.x})"),nieczytelny=plik('nieczytelny',"import './nie-ma-takiego.mjs'"),pusty=plik('pusty','// ani jednego testu')
  const przygotowanie=plik('przygotowanie',"before(()=>execFileSync('narzedzie-ktorego-nie-ma'));test('nie wykonano',()=>assert.equal(1,1))"),brakPliku=plik('brakPliku',"test('brak danych pomocniczych',()=>readFileSync('nie-ma-takiego-pliku'))")
  const wPodtescie=plik('wPodtescie',"test('cały',async t=>{await t.test('część',()=>assert.deepEqual({a:1},{a:2}))})"),wPrzygotowaniu=plik('wPrzygotowaniu',"before(()=>assert.equal(1,2));test('stan początkowy',()=>{})")
  const o={limit:20000,test:1500},wynik=async p=>{const {czysty,dowod,powod}=await przebieg([p],o);return [czysty,dowod,powod?.test??null]}
  assert.deepEqual(await wynik(dobry),[true,null,null])
  assert.deepEqual(await wynik(wisi),[false,null,null],'test zawieszony: ani czysty, ani dowód')
  const od=Date.now()
  assert.deepEqual(await wynik(zly),[false,'porownanie','zły z otwartym serwerem'],'zostawiony serwer nie zasłania asercji')
  assert.ok(Date.now()-od<10000)
  assert.deepEqual(await wynik(wPodtescie),[false,'porownanie','część'])
  assert.deepEqual(await wynik(wPrzygotowaniu),[false,'porownanie','stan początkowy'])
  assert.deepEqual(await wynik(wyjatek),[false,'wyjatek','wyjątek'])
  // Stan komputera i zestaw, który się nie uruchomił, nie są dowodem. Dotąd każdy z tych przypadków liczył się jako wykrycie albo przeżycie.
  assert.deepEqual(await wynik(przygotowanie),[false,null,'nie wykonano'])
  assert.deepEqual(await wynik(brakPliku),[false,null,'brak danych pomocniczych'])
  assert.deepEqual((await wynik(nieczytelny)).slice(0,2),[false,null])
  assert.deepEqual(await wynik(pusty),[false,null,'plik bez testów'])
  await assert.rejects(przebieg([wisi],{limit:1200,test:60000}),/limit czasu/)
  const osad=async(...p)=>{const w=await sprawdz(p.map(x=>()=>przebieg([x],o)));return [w.wykryta,w.opis.replace(/”: .*/,'”')]}
  assert.deepEqual(await osad(wisi,dobry),[false,'NIEROZSTRZYGNIĘTA (tylko limit czasu)'])
  const poLimicie=await sprawdz([()=>przebieg([wisi],{limit:1200,test:60000}),()=>przebieg([dobry],o)])
  assert.deepEqual([poLimicie.wykryta,poLimicie.opis],[false,'NIEROZSTRZYGNIĘTA (tylko limit czasu)'],'limit całego przebiegu')
  await assert.rejects(sprawdz([()=>przebieg([],o)]),/zakres/,'błąd środowiska przerywa serię')
  assert.deepEqual(await osad(dobry),[false,'PRZEŻYŁA'])
  assert.deepEqual(await osad(wisi,zly),[true,'wykryta przez „zły z otwartym serwerem” '],'po zawieszonym zestawie szukamy dowodu w następnym')
  assert.deepEqual(await osad(przygotowanie,dobry),[false,'NIEROZSTRZYGNIĘTA („nie wykonano”'])
  assert.deepEqual(await osad(wyjatek),[false,'NIEROZSTRZYGNIĘTA („wyjątek”'],'wyjątek bez kontroli to za mało')
})
test('usterka z wyjątkiem: liczy się dopiero wtedy, gdy ten sam zestaw przechodzi bez niej i znowu zawodzi z nią, a plik zawsze wraca do oryginału',{skip:process.platform==='win32'&&'zestawy usterek działają tylko na Linuksie'},async t=>{
  const k=mkdtempSync(join(tmpdir(),'usterka-'));t.after(()=>rmSync(k,{recursive:true,force:true}))
  const kod=join(k,'kod.mjs'),proba=join(k,'kod.test.mjs'),oryginal='export const f=x=>x.a\n',o={limit:20000,test:3000},raz=[()=>przebieg([proba],o)]
  writeFileSync(kod,oryginal)
  const test_=tresc=>writeFileSync(proba,"import test from 'node:test'\nimport assert from 'node:assert/strict'\nimport {readFileSync,writeFileSync,existsSync} from 'node:fs'\nimport {f} from './kod.mjs'\n"+tresc)
  test_("test('odczyt pola',()=>{f({a:1}).toFixed()})")
  const w=await usterka(kod,oryginal,'export const f=x=>x.b\n',raz)
  assert.deepEqual([w.wykryta,w.opis],[true,'wykryta przez „odczyt pola”, bez usterki przechodzi '])
  assert.equal(readFileSync(kod,'utf8'),oryginal)
  // Awaria, która zdarza się raz i nie ma nic wspólnego z usterką, nie zostaje wykryciem.
  const slad=join(k,'slad')
  test_("test('kapryśne przygotowanie',()=>{if(!existsSync("+JSON.stringify(slad)+")){writeFileSync("+JSON.stringify(slad)+",'x');readFileSync('nie-ma-takiego-pliku')}})")
  assert.deepEqual((await usterka(kod,oryginal,'export const f=x=>x.b\n',raz)).wykryta,false)
  // Zestaw, który nie przechodzi także bez usterki, niczego o niej nie mówi.
  test_("test('zepsuty zawsze',()=>{null.x})")
  assert.match((await usterka(kod,oryginal,'export const f=x=>x.b\n',raz)).opis,/^NIEROZSTRZYGNIĘTA \(„zepsuty zawsze”/)
  assert.equal(readFileSync(kod,'utf8'),oryginal)
})
