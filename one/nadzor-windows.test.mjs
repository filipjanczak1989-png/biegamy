import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {przebieg} from './genesis/przebieg.mjs'
import {izolowane} from './convergence/siec.mjs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

test('Niepełny zestaw FIT zatrzymuje próbę przed startem Node z testami',()=>{
  const skrypt=fileURLToPath(new URL('./convergence/proba-kontraktu-fit.mjs',import.meta.url))
  const pusty=mkdtempSync(join(tmpdir(),'bm-brak-fit-'))
  // Bez --allow-child-process próba uruchomienia testów dałaby ERR_ACCESS_DENIED.
  const r=spawnSync(process.execPath,['--permission','--allow-fs-read=*',skrypt,'--zestaw',pusty],
    {windowsHide:true,encoding:'utf8',timeout:8000})
  assert.ifError(r.error)
  assert.equal(r.status,1)
  assert.match(r.stderr,/Brak pliku próby FIT: .*kontrakty\.mjs/)
  assert.doesNotMatch(r.stderr,/ERR_ACCESS_DENIED/)
})

test('Izolacja POSIX na Windows odmawia przed przygotowaniem Chrome i procesu',{skip:process.platform!=='win32'},async()=>{
  await assert.rejects(izolowane([],{chrome:''}),/Linux/)
})

test('Bez podwójnego startu, po limicie następna jawna próba jest możliwa',async()=>{
  const katalog=mkdtempSync(join(tmpdir(),'bm-nadzor-'))
  const plik=join(katalog,'proba.mjs')
  writeFileSync(plik,'import test from "node:test";test("wisi",()=>new Promise(ok=>setTimeout(ok,5000)))')
  const pierwsza=przebieg([plik],{limit:350})
  await assert.rejects(przebieg([plik]),/nadal działa/)
  await assert.rejects(pierwsza,/limit czasu/)
  writeFileSync(plik,'import test from "node:test";test("próba",()=>{})')
  assert.equal((await przebieg([plik],{limit:8000})).czysty,true)
  await assert.rejects(przebieg([]),/zakres/)
})
test('Dziewięć wejść do mutacji sprawdza platformę przed ładowaniem sterownika',async()=>{
  for(const f of ['mutacje','mutacje-akcji','mutacje-ix','genesis/mutacje','convergence/mutacje','convergence/mutacje-zgod','heritage/mutacje','migracja/mutacje','migracja/mutacje-kilometrow']){
    assert.match(readFileSync(new URL(f+'.mjs',import.meta.url),'utf8'),/^import '[.]{1,2}\/bramka-mutacji.mjs'/)
  }
  if(process.platform==='win32')await assert.rejects(import('./bramka-mutacji.mjs'),/Linux/)
})
