// Kopie modułów One 1.4.5 muszą być identyczne z zamrożonym wydaniem: skrót każdego pliku to skrót obiektu git z wykazu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
const tu=n=>new URL(n,import.meta.url),wykaz=JSON.parse(readFileSync(tu('./ZRODLO.json'),'utf8'))
test('kopie zamrożonego One 1.4.5 są nietknięte i nie ma wśród nich nic spoza wykazu',()=>{
  for(const [plik,skrot] of Object.entries(wykaz.pliki)){
    const b=readFileSync(tu('./'+plik))
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),skrot,plik)
  }
  const sa=readdirSync(tu('./one'),{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).length
  assert.equal(sa,Object.keys(wykaz.pliki).length)
})
