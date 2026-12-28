import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {dzielnice} from './miasto/siec.mjs'
import {proba} from './miasto/fabianka.mjs'
test('Brak miejsca w SQLite • zachowaj powód błędu, starą ulicę i możliwość ponowienia po otwarciu',t=>{
  const dir=mkdtempSync(join(tmpdir(),'limit-one-')),plik=join(dir,'ulice.sqlite')
  let db=new DatabaseSync(plik)
  t.after(()=>{db.close();rmSync(dir,{recursive:true,force:true})})
  db.exec('PRAGMA page_size=512')
  const dodaj=n=>dzielnice(db,{opis:{siec:Array.from({length:n},(_,i)=>proba(i))}})
  dodaj(1)
  const odczyt=()=>db.prepare('SELECT * FROM heritage_ulice ORDER BY slot').all()
  const stan=odczyt()
  db.exec('PRAGMA max_page_count='+db.prepare('PRAGMA page_count').get().page_count)
  assert.throws(()=>dodaj(20),e=>e.errcode===13)
  assert.equal(db.isTransaction,false)
  assert.deepEqual(odczyt(),stan)
  db.close()
  db=new DatabaseSync(plik)
  assert.deepEqual(odczyt(),stan)
  dodaj(20);dodaj(20)
  assert.equal(odczyt().length,20)
  assert.deepEqual(odczyt()[0],stan[0])
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
})

import '../js/odznaki-akcji.mjs'
test('Dzień w Warszawie • stały format bez zapamiętywania dnia, północ, zmiana czasu i przełom roku',()=>{
  const {dzienWaw}=globalThis.BM_ODZNAKI_AKCJI
  const proby=[
    ['2026-03-29T21:59Z','2026-03-29'],['2026-03-29T22:00Z','2026-03-30'],
    ['2026-10-25T22:59Z','2026-10-25'],['2026-10-25T23:00Z','2026-10-26'],
    ['2026-12-31T23:00Z','2027-01-01'],['2024-02-28T23:00Z','2024-02-29']]
  for(const [utc,d] of [...proby,...proby.reverse()])assert.equal(dzienWaw(Date.parse(utc)),d)
})

import {rozlicz} from './akcje.mjs'
import {kluczDaty} from './heritage/dzien.mjs'
test('Puste ulice • stan i brak nagród zgodne z oryginalnym oknem Warszawy także na granicach',()=>{
  const r=globalThis.BM_ODZNAKI_AKCJI
  for(const start of ['2026-03-29','2026-10-25','2027-01-01','2024-02-29']){
    for(const wystartowala of [true,false]){
      const okno={start,koniec:start,wystartowala,limitM:100000}
      for(const h of [-2,-1,0,21,22,23,24]){
        const t=Date.parse(start+'T00:00Z')+h*3600000,d=new Date(t)
        assert.equal(kluczDaty(t),r.dzienWaw(d))
        const stan=r.dzienWaw(d)>start?'archiwum':r.oknoOtwarte(okno,d)?'otwarte':'przed'
        assert.deepEqual(rozlicz(okno,[],t),{stan,metry:stan==='otwarte'?0:null,nowe:r.doPrzyznania(okno,{km:0},[],d)})
      }
    }
  }
})
