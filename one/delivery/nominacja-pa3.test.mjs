import test from 'node:test'
import assert from 'node:assert/strict'
import {zgodnyPakiet,przygotujNominacje} from './nominacja-pa3.mjs'
const sha='a'.repeat(40)
const database={read:'director-iii',write:'director-iii',migration:'none'}
const m={sha,schema:1,api:1,minClient:1,maxClient:1,approved:true,channel:'personal-alpha',sequence:1,database}
test('Centrum dopuszcza do przygotowania zgodny kontrakt bez migracji',()=>{
 assert.ok(zgodnyPakiet(m,sha))
 for(const z of [{sha:'b'.repeat(40)},{schema:2},{api:2},{minClient:2},{maxClient:2},{approved:false},{channel:'beta'},{sequence:0},
  {database:null},{database:{...database,read:'stare'}},{database:{...database,write:'nowe'}},{database:{...database,migration:'required'}}])
  assert.equal(zgodnyPakiet({...m,...z},sha),false)
})
test('Brak pełnego SHA z okna zatrzymuje przygotowanie przed zapisem',async()=>{
 await assert.rejects(przygotujNominacje(null,'abc'),{code:'NIEPELNE'})
})
