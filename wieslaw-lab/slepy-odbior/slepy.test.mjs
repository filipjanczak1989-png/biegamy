import test from 'node:test'
import assert from 'node:assert/strict'
import {przebieg,arkusz,LIMIT_USD} from './uruchom.mjs'
import {policz} from './policz.mjs'
import {KONFIGURACJE} from '../dusza/pamiec.mjs'
import {dusza} from '../dusza/umysl.mjs'
test('arkusz nie zdradza wariantu, klucz działa w obie strony, brak oceny jest jawny',async()=>{
  let i=0;const r=await przebieg({losuj:()=>i++%2===0}),a=arkusz(r.pary,false);assert.doesNotMatch(a.md+a.csv,/dluga|zwiezla|zwięz/);assert.match(a.md,/NA SUCHO/)
  const punkty=a.csv.trim().split('\n').slice(1);assert.equal(punkty.length,14);const p=policz('punkt;wybor;uwaga\n'+punkty.map((x,n)=>x.split(';')[0]+';'+['L','P','=',''][n%4]+';').join('\n'),r.klucz)
  assert.equal(Object.values(p.suma).reduce((a,b)=>a+b),14);assert.equal(p.suma['bez różnicy'],3);assert.equal(p.suma['nie ocenione'],3)
  assert.equal(r.pomiar.dluga.wywolan,r.pomiar.zwiezla.wywolan);assert.ok(r.pomiar.dluga.wywolan+r.pomiar.zwiezla.wywolan<=100);assert.ok(r.pomiar.zwiezla.znakow<r.pomiar.dluga.znakow)
  assert.equal(r.pomiar.dluga.lokalnych,r.pomiar.zwiezla.lokalnych)
})
test('limit kosztu zatrzymuje przebieg przed wysłaniem; domyślny wariant pozostaje dluga',async()=>{
  let n=0;const r=await przebieg({engine:{model:'claude-haiku-5-5',live:true,left:()=>100,ask:async()=>{n++;return {text:'No i dobrze.',cost:.03,input:1,output:1}}}})
  assert.ok(n<=5,'wywołań: '+n);assert.ok(r.koszt<=LIMIT_USD+.03)
  assert.match(dusza.toString(),/konfiguracja='dluga'/);assert.equal(KONFIGURACJE.dluga.rdzen??KONFIGURACJE.dluga.zwiezle??KONFIGURACJE.dluga.cache,undefined)
})
