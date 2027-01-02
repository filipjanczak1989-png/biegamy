import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {kontrola,poPrzegladzie,wersje,produkcja} from './przypiecia.mjs'

test('Przygotowanie odmawia zmiany, braku pliku lub usunięcia przypięcia',()=>{
  const nazwa='zawodnik.html'
  const czytaj=f=>readFileSync(new URL('../'+f,import.meta.url))
  const podmiana=f=>f===nazwa?Buffer.from('inna treść'):czytaj(f)
  assert.deepEqual(kontrola(wersje,czytaj),[])
  const [blad]=kontrola(wersje,podmiana)
  assert.equal(blad.plik,nazwa)
  assert.equal(blad.stara,wersje[nazwa])
  assert.equal(kontrola({...wersje,[nazwa]:undefined},czytaj)[0].plik,nazwa)
  assert.equal(kontrola(wersje,f=>{if(f===nazwa)throw Error();return czytaj(f)})[0].nowa,null)
  for(const z of [{stara:'x'},{nowa:'0'.repeat(64)},{plik:'../zawodnik.html'},{decyzja:''}]){
    assert.throws(()=>poPrzegladzie(wersje,podmiana,{...blad,decyzja:'sprawdzono-reguly',...z}))
  }
  const poprawne=poPrzegladzie(wersje,podmiana,{...blad,decyzja:'sprawdzono-reguly'})
  assert.deepEqual(kontrola(poprawne,podmiana),[])
  assert.deepEqual(Object.keys(wersje).filter(f=>poprawne[f]!==wersje[f]),[nazwa])
  assert.deepEqual(produkcja.toSorted(),Object.keys(wersje).filter(f=>!f.startsWith('next-lokalny/')&&!f.startsWith('world/')).sort())
})
