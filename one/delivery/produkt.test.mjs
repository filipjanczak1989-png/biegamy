import test from 'node:test'
import assert from 'node:assert/strict'
import {produktSha,zgodnyPF} from './rc2.mjs'
import {konfiguracja} from './glos-pf.mjs'
test('PF • tylko pełne lokalne wydanie z pasującym manifestem',()=>{
 const skladniki={razem:39,brak:[],zmienione:[],rozbieznosci:0}
 const m={wydanie:produktSha,czyste:true,node:process.versions.node,three:'0.180.0',skladniki}
 assert.ok(zgodnyPF(m))
 for(const v of [{wydanie:'fe62012a'},{czyste:false},{node:'18'},{three:'0.170.0'},{skladniki:null}])assert.equal(zgodnyPF({...m,...v}),false)
 for(const v of [{razem:38},{brak:['x']},{zmienione:['y']},{rozbieznosci:1}])assert.equal(zgodnyPF({...m,skladniki:{...skladniki,...v}}),false)
})
test('PF • adapter nie obsługuje hosta zewnętrznego',()=>{
 for(const u of ['https://example.org','http://127.0.0.1:20.example.org','http://192.168.0.1:123'])assert.throws(()=>konfiguracja(u))
})
