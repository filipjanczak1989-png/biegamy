import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {sprawdzPlan} from '../kontrakt/zdarzenia.mjs'
const source=readFileSync(new URL('./most-lab.js',import.meta.url),'utf8')
test('Plan Filipa w kontrakcie v1, bez przerwy po szóstym',()=>{
 const plan=runInNewContext(source+'\nplanFilipa')
 sprawdzPlan(plan)
 assert.equal(plan.odcinki.map(x=>x.rodzaj).join(' '),'rozgrzewka '+'praca przerwa '.repeat(5)+'praca schlodzenie')
 assert.equal(plan.odcinki.reduce((sum,o)=>sum+o.metry,0),9800)
 for(const o of plan.odcinki.filter(o=>o.rodzaj==='praca')){
  assert.equal(o.metry,800)
  assert.equal(o.tempo.join(),'236,236')
 }
})
