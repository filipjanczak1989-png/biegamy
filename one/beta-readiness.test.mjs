import test from 'node:test'
import assert from 'node:assert/strict'
import {karta} from './convergence/beta-readiness.mjs'
import {BRAMKI} from './convergence/kandydat.mjs'
test('Beta • brak, obcy SHA, błąd, duplikat i sam opis sukcesu nie uprawniają do wydania',()=>{
  const nazwa=BRAMKI[0].nazwa,w={nazwa,ok:true}
  for(const [commit,bramki,oczekiwany] of [['a',[],'BLOCKED'],['b',[w],'BLOCKED'],['a',[w],'BLOCKED'],['a',[w,w],'FAIL'],['a',[{nazwa,ok:false}],'FAIL']]){
    const wyniki=karta({commit,node:'24',bramki},'a','24',()=>'',true,true)
    assert.equal(wyniki.length,4)
    for(const v of wyniki){
      assert.ok(v.otwarte.length>0&&v.procent<100)
      assert.equal(new Map(v.oceny).get(nazwa),oczekiwany)
    }
    assert.equal(new Map(wyniki[0].oceny).get('instalator serwera'),'NOT APPLICABLE')
    assert.equal(new Map(wyniki[1].oceny).get('instalator serwera'),'BLOCKED')
  }
})
