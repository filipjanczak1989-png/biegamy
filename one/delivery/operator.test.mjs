import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {operator,przygotuj} from './operator.mjs'
import {wspolneSha} from './rc2.mjs'
import {centrum} from './centrum.mjs'
const profil=()=>mkdtempSync(join(tmpdir(),'one-operator-'))
test('Nominacja, błąd przygotowania, powrót i restart',async()=>{
  const p=profil(),b='b'.repeat(40),lista=[{sha:wspolneSha},{sha:b}]
  await assert.rejects(przygotuj(b,p))
  let blad=true
  const otworz=()=>operator(p,lista,async()=>{},async()=>{if(blad)throw Error('Przerwano')})
  const o=otworz()
  await assert.rejects(o.wybierz(b))
  await assert.rejects(o.pobierz(b))
  assert.deepEqual(otworz().stan().gotowe,[wspolneSha])
  blad=false
  await o.pobierz(b)
  await assert.rejects(o.pobierz(b))
  await o.wybierz(b)
  const po=otworz()
  assert.equal(po.stan().sha,b)
  await po.wybierz(po.stan().poprzedni)
  assert.equal(otworz().stan().sha,wspolneSha)
})
test('Stop i restart tylko własnego okna z bieżącej sesji',async t=>{
  let start=0,stop=0
  const w={dziala:()=>start>stop,zegarek:()=>false,otworz:async()=>start++,zatrzymaj:async()=>stop++}
  const c=await centrum({profil:profil(),wspolne:w})
  t.after(()=>c.zamknij())
  const token=(await (await fetch(c.adres)).text()).match(/name="sesja" content="(.*?)"/)[1]
  const post=async(k,rev='0',Origin=c.adres)=> (await fetch(c.adres+'/'+k,{method:'POST',headers:{Origin,'X-Centrum':token,'X-Rev':'0','X-Lab':rev}})).status
  assert.equal(await post('wspolne'),200)
  assert.equal(await post('stop','1'),409)
  assert.equal(await post('stop','0','https://example.invalid'),403)
  assert.equal(await post('restart'),200)
  assert.deepEqual([start,stop],[2,1])
  assert.equal(await post('stop'),200)
  assert.equal(await post('stop'),409)
  assert.deepEqual([start,stop],[2,2])
})
import {wynik} from './pomiar-okna.mjs'
test('Odstępy klatek obejmują przestoje, pusta próbka nie ma wyniku',()=>{
  assert.throws(()=>wynik([]))
  assert.throws(()=>wynik(Array(15).fill(1)))
  assert.deepEqual(wynik([0,20,40,60,80,100,120,140,160,760]),['50.0','1.7','600.0'])
})
