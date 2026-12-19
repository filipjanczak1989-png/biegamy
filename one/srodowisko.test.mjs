import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {wymagajNode,zgodnoscThree} from './srodowisko.mjs'
test('odbiór na przypiętej wersji Node i oryginalnym Three',()=>{
  wymagajNode()
  assert.throws(()=>wymagajNode('22.0.0'),/24\.12\.0/)
  zgodnoscThree()
  const plik=f=>readFileSync(new URL(f,import.meta.url),'utf8')
  for(const f of ['skladniki.mjs','wersje.json','przygotuj.mjs']){
    assert.doesNotMatch(plik(f),/\.world01|\.czeslaw-next/)
  }
})
test('SQLite wycofuje przerwaną operację i respektuje unikatowość',()=>{
  const db=new DatabaseSync(':memory:')
  try{
    db.exec('CREATE TABLE wpis (id INTEGER PRIMARY KEY) STRICT; BEGIN; INSERT INTO wpis VALUES(1); ROLLBACK')
    const zapisz=db.prepare('INSERT INTO wpis VALUES(?) ON CONFLICT DO NOTHING')
    assert.equal(zapisz.run(1).changes,1)
    assert.equal(zapisz.run(1).changes,0)
    assert.throws(()=>zapisz.run('x'))
  }finally{db.close()}
})
