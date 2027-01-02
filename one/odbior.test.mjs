import {test} from 'node:test'
import assert from 'node:assert/strict'
import {serwer} from './serwer.mjs'
import {stanModulow} from './odbior.mjs'
test('Odbiór rozlicza wymagania bez podwójnego liczenia',()=>{
  const a='APP-001 | Dzień | P0 | A | B | Przetestowano integracyjnie • plan | T | F | dalej'
  const b=a.replace('001','002').replace('Przetestowano integracyjnie','Demonstrator')
  assert.throws(()=>stanModulow(a+'\n'+a))
  assert.equal(stanModulow(a+'\n'+b)[0].procent,50)
})
test('Odbiór udostępnia tylko rejestr i galerię, bez baz i pakietów', async t=>{
  const s=serwer()
  await new Promise(resolve=>s.listen(0,'127.0.0.1',resolve))
  t.after(()=>s.close())
  const pobierz=u=>fetch('http://127.0.0.1:'+s.address().port+'/odbior'+u)
  const {galeria,moduly}=await (await pobierz('.json')).json()
  assert.equal(moduly.reduce((n,m)=>n+m.liczba,0),179)
  assert.ok(galeria.includes('mobile-dzien.jpg'))
  for(const plik of galeria){
    const r=await pobierz('/'+plik)
    assert.equal(r.headers.get('content-type'),'image/jpeg')
    assert.equal(new DataView(await r.arrayBuffer()).getUint16(0),0xffd8)
  }
  for(const p of ['/app-debug.apk','/klub-lokalny.sqlite','/%2e%2e%2fpanel.mjs','/WERSJA.txt'])assert.equal((await pobierz(p)).status,404)
})
