// Próba Astry Cloud (Universe 4, 614023d0), bez zmian w treści. Kopia danych, usunięcie i starsza kopia zapasowa z danymi Atlasu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {szlakiOne} from './szlaki.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'
import {POTWIERDZENIE} from './convergence/tozsamosc.mjs'
import {pozostalosci} from './convergence/dane-osobowe.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
import {czytajRejestr,zapiszRejestr,odtworz,plikiW,zrobKopie} from './hosting/kopie.mjs'
import {glowa} from './hosting/usuniecia.mjs'
test('Genesis • eksport, usunięcie, starsza kopia z Atlasem, świadek i druga osoba',async t=>{
  const s=srodowisko(t,{docelowy:true}),g=await s.start()
  const katalog=mkdtempSync(join(tmpdir(),'odtworz-atlas-'))
  t.after(()=>rmSync(katalog,{recursive:true,force:true}))
  const konto='kaaaaaaaaaaa2',inne='kbbbbbbbbbbb2'
  const zeton=await s.zarejestruj(konto,'Osoba A','sub-a')
  await s.zarejestruj(inne,'Osoba B','sub-b')
  const osoba=(typ,extra={})=>s.wejscie({typ,zeton,konto,dostawca:'test',dowod:s.dowod('sub-a'),...extra})
  const db=new DatabaseSync(s.pliki.heritage)
  try{
    const atlas=szlakiOne(db)
    for(const id of [konto,inne]){
      const k={org:'bm',konto:id,rola:'zawodnik'}
      atlas(k,{op:'ulubione',droga:[1,0,1]})
      atlas(k,{op:'duch',klucz:'polska/trening/symulator/false',slad:Array.from({length:161},(_,i)=>i)})
    }
  }finally{db.close()}
  const kopia=await osoba('kopiaDanych')
  assert.equal(kopia.s,200)
  assert.match(JSON.stringify(kopia.j),/Atlas World/)
  const pliki={genesis:join(s.katalog,'genesis.sqlite'),...s.pliki}
  const przed=zrobKopie({pliki,cel:katalog}).katalog
  assert.deepEqual((await osoba('usunKonto',{klucz:'usun',potwierdzenie:POTWIERDZENIE})).j,{usuniete:true,gotowe:true})
  zapiszRejestr(katalog,g.usuniecia(SYSTEM))
  const rejestr=czytajRejestr(katalog)
  assert.deepEqual(pozostalosci(pliki,konto),[])
  await s.stop()
  const cel=join(katalog,'odzyskane')
  odtworz({kopia:przed,cel,rejestr,dowod:glowa(rejestr)})
  assert.deepEqual(pozostalosci(plikiW(cel),konto),[])
  const r=new DatabaseSync(plikiW(cel).heritage,{readOnly:true})
  try{
    for(const t of ['u3_stan','u3_czas','u3_odcinki'])
      assert.deepEqual(r.prepare('SELECT DISTINCT konto FROM '+t).all().map(w=>w.konto),[inne])
  }finally{r.close()}
})
