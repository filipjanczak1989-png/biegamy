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
test('Podróż • sam nagłówek, ponowienie albo luka nie zastąpią kroku',()=>{
  const b=BRAMKI.find(w=>w.nazwa.startsWith('23 kroki'))
  const lista=['One','World'].flatMap(n=>Array.from({length:23},(_,i)=>n+' '+(i+1)+' '))
  const log=w=>[...w,'ℹ tests 2','ℹ suites 0','ℹ pass 2','ℹ fail 0','ℹ cancelled 0','ℹ skipped 0','ℹ todo 0'].join('\n')
  assert.ok(b.dowod(log(lista)).ok)
  for(const w of [[],lista.slice(1),[lista[1],...lista.slice(1)],lista.concat('World 23 ')])assert.ok(!b.dowod(log(w)).ok)
})
