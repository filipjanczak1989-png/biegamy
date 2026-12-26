// Próba Astry Cloud (Universe 4, 614023d0), bez zmian w treści. Gospodarz w trybie próby: anonimowy wkład do ulicy po usunięciu konta, także w kopii.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {wydawcaProbny} from './convergence/wydawca-probny.mjs'
import {gospodarz} from './hosting/gospodarz.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
import {odczytAkcji} from './heritage/akcje.mjs'
import {plikiW,spisKopii} from './hosting/kopie.mjs'

test('Gospodarz w trybie próby • anonimowy wkład po usunięciu i w czyszczonej kopii',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'universe-kopia-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const katalog=join(dir,'bazy'),kopie=join(dir,'kopie')
  const w=wydawcaProbny([]),logowanie={wydawca:await w.start(),klucz:w.kluczPubliczny}
  t.after(()=>w.zamknij())
  const konto='kaaaaaaaaaaa2'
  const zegar=()=>Date.parse('2026-03-30T12:00Z')
  const okno={start:'2026-03-28',koniec:'2026-03-31',limitM:5000,celM:15000,wystartowala:true,zamknieta:false}
  const odczyt=()=>({org:'bm',konto,zakres:'akcja',sprawdzAktualnosc(){},zmiany:[{id:'a',typ:'Spokojny',wersja:1,aktywna:true,metry:3200,zrodlo:'gps',utc:zegar()-1000,ext:null}]})
  const zdarzenie=()=>({id:'las',org:'bm',okno,zatwierdzone:true,wersja:1,uczestnicy:[]})
  function* akcjeOsoby(id,{pliki}){
    if(id!==konto)return
    const db=new DatabaseSync(pliki.heritage)
    try{
      yield {uchwyt:id,upowaznienie:'las',raport:odczytAkcji(db,{wydarzenie:zdarzenie,odczyt,zegar})}
    }finally{db.close()}
  }
  const u=await gospodarz({tryb:'proba',katalog,kopie,logowanie,akcjeOsoby,pisz(){}})
  try{
    u.g.utworzKonto(SYSTEM,{id:konto,nazwa:'Osoba próbna'})
    u.kopia()
    u.g.usunKonto(SYSTEM,{konto,powod:'decyzja-operatora'})
    u.odswiez()
    await u.oczyszczone()
    const arch=spisKopii(kopie)
    assert.equal(arch.length,2)
    const sumy=[]
    for(const dir of [katalog,...arch.map(a=>a.katalog)]){
      const db=new DatabaseSync(plikiW(dir).heritage,{readOnly:true})
      try{sumy.push(db.prepare("SELECT metry FROM heritage_akcja_odeszli WHERE org='bm' AND id='las'").get()?.metry??0)}
      finally{db.close()}
    }
    // Pierwsza kopia gospodarza powstaje przy starcie, przed utworzeniem konta.
    assert.equal(sumy.shift(),3200)
    assert.deepEqual(sumy.sort(),[0,3200])
  }finally{await u.stop()}
})
