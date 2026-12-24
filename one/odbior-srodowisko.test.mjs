import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {join} from 'node:path'
import {sprawdz,WYMAGANIA} from './odbior-srodowisko.mjs'

const skrypt=join(import.meta.dirname,'odbior-srodowisko.mjs')

test('kontrola środowiska: brak programu daje kod 1 i słowo NIEWAŻNE, nigdy cichy sukces',()=>{
  // Pusty PATH i nieistniejąca przeglądarka: tak wygląda kontener, w którym nikt niczego nie doinstalował.
  const r=spawnSync(process.execPath,[skrypt],{encoding:'utf8',env:{PATH:'/nonexistent',TZ:'UTC',BM_CHROMIUM:'/nonexistent/chrome'}})
  assert.equal(r.status,1)
  assert.match(r.stderr,/NIEWAŻNE/)
  for(const brak of ['rsync','caddy 2.10.x','age','BM_CHROMIUM','strefa Europe/Warsaw','python3 z Pillow','python3 z playwright'])assert.match(r.stdout,new RegExp('BRAK  '+brak.replace(/[.]/g,'\\.')))
  assert.doesNotMatch(r.stdout,/Środowisko kompletne/)
})

test('kontrola środowiska: wymaganie, które rzuca wyjątek, liczy się jako brak',()=>{
  const w=sprawdz([['zepsute',()=>{throw new Error('bum')},'próba'],['dobre',()=>({ok:true,opis:'jest'}),'próba']])
  assert.deepEqual(w.map(x=>[x.nazwa,x.ok]),[['zepsute',false],['dobre',true]])
})

test('kontrola środowiska: lista obejmuje wszystko, czego zabrakło w fazie III i w pierwszym przebiegu CI',()=>{
  const nazwy=WYMAGANIA.map(w=>w[0]).join(' | ')
  for(const n of ['Node.js 24.12.0','instaluj.mjs','rsync','caddy','Postgres','BM_CHROMIUM','Pillow','playwright','Europe/Warsaw'])assert.ok(nazwy.includes(n),n)
})
