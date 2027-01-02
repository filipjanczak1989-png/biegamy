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

import {weryfikacja} from './android/logcat.mjs'
test('VerifyApps • przypisanie wyboru do zlecenia One, bez dopisywania intencji i obcych wyników',()=>{
  const sprawdz=weryfikacja()
  const wpis=(tekst,pid=5716)=>sprawdz('12-22 01:42:20.457  '+pid+'  6046 I Finsky  : [7012] VerifyApps: '+tekst)
  const poczatek='Install-time verification requested for package run.biegamy.one.lab, PackageManager id = 163, Verifier id = prywatne'
  const koniec='Returning package verification result id=163, result=REJECT'
  assert.deepEqual(wpis(koniec),[])
  wpis(poczatek)
  assert.deepEqual(wpis(koniec,8000),[])
  assert.deepEqual(wpis('User selected REJECT for id=163'),['ONE 12-22 01:42:20.457 VerifyApps 163 · zarejestrowano wybór REJECT'])
  assert.deepEqual(wpis(koniec),['ONE 12-22 01:42:20.457 VerifyApps 163 · wynik REJECT'])
  assert.deepEqual(wpis(koniec),[])
  wpis(poczatek)
  wpis(poczatek.replace('lab,','lab.beta,'))
  assert.deepEqual(wpis(koniec),[])
})
