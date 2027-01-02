import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,mkdirSync,readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {kopiujZaleznosci} from './kopiuj-zaleznosci.mjs'
test('Kopia do testów i odbioru pomija bazy i odrzuca wyjście z katalogu oraz nadpisanie',()=>{
  const kopia=mkdtempSync(join(tmpdir(),'bm-pliki-'))
  const zrodlo=mkdtempSync(join(tmpdir(),'bm-zrodlo-'))
  for(const plik of ['next-lokalny/czeslaw-next.html','world/node_modules/three/package.json','world/node_modules/three/LICENSE','klub.sqlite']){
    const p=join(zrodlo,'one',plik)
    mkdirSync(join(p,'..'),{recursive:true})
    writeFileSync(p,'próba')
  }
  const cel=join(kopia,'one')
  mkdirSync(cel)
  const wersje=join(cel,'wersje.json')
  writeFileSync(wersje,JSON.stringify({'next-lokalny/../../dane':1}))
  assert.throws(()=>kopiujZaleznosci(zrodlo,kopia),/ścieżkę/)
  writeFileSync(wersje,JSON.stringify({'next-lokalny/czeslaw-next.html':1,'klub.sqlite':1}))
  kopiujZaleznosci(zrodlo,kopia)
  const stary=join(cel,'next-lokalny','czeslaw-next.html')
  writeFileSync(join(zrodlo,'one','next-lokalny','czeslaw-next.html'),'inna')
  assert.throws(()=>kopiujZaleznosci(zrodlo,kopia),{code:'EEXIST'})
  assert.equal(readFileSync(stary,'utf8'),'próba')
  assert.equal(existsSync(join(cel,'klub.sqlite')),false)
})
