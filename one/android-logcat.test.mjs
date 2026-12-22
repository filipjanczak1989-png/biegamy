import test from 'node:test'
import assert from 'node:assert/strict'
import {wynik} from './android/logcat.mjs'

test('Instalator • filtr zachowuje kod i czas, bez prywatnej treści',()=>{
  assert.deepEqual(wynik('12-22 12:34:12.123 run.biegamy.one.lab: INSTALL_FAILED_UPDATE_INCOMPATIBLE prywatne'),
    ['ONE 12-22 12:34:12.123 INSTALL_FAILED_UPDATE_INCOMPATIBLE'])
  assert.deepEqual(wynik('run.biegamy.one.lab bez kodu'),[])
  assert.deepEqual(wynik('run.biegamy.one.lab STATUS_PENDING_USER_ACTION'),['ONE - STATUS_PENDING_USER_ACTION'])
})
test('Instalator • osobna linia i podobne pakiety nie potwierdzają przyczyny',()=>{
  for(const prefiks of ['','run.biegamy.one.lab.beta','inne.run.biegamy.one.lab','run.biegamy.one.lab2']){
    assert.deepEqual(wynik(prefiks+' INSTALL_PARSE_FAILED_BAD_MANIFEST'),['NIEPRZYPISANY - INSTALL_PARSE_FAILED_BAD_MANIFEST'])
  }
  assert.deepEqual(wynik('STATUS_FAILURE_BLOCKED INSTALL_FAILED_ABORTED'),
    ['NIEPRZYPISANY - STATUS_FAILURE_BLOCKED','NIEPRZYPISANY - INSTALL_FAILED_ABORTED'])
})
