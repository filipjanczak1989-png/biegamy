import test from 'node:test'
import assert from 'node:assert/strict'
import {ostrzezenieSzkicu} from './kontrakt.mjs'

test('Przed powrotem ostrzegamy o szkicach także bez dostępu do danych konta',()=>{
  for(const version of ['1.3.3','1.3.2','1.2.10']){
    const tekst=ostrzezenieSzkicu({rollback:true,version})
    assert.ok(tekst.includes(version))
    assert.match(tekst,/nie otworzy.*szkicu.*odcinkami.*tempem.*czasem w ruchu/)
    assert.match(tekst,/Dokończ/)
  }
  for(const version of ['1.3.4','1.3.5','1.3.6','1.3.10','1.10.0'])
    assert.equal(ostrzezenieSzkicu({rollback:true,version}),'')
  assert.equal(ostrzezenieSzkicu({version:'1.3.3'}),'')
})
