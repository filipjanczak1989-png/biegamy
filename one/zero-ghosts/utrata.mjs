import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,renameSync,existsSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'
import {pathToFileURL} from 'node:url'

const modul=n=>import(pathToFileURL(join(process.cwd(),'one',n+'.mjs')))
const {srodowisko}=await modul('convergence/srodowisko')
const {SYSTEM}=await modul('genesis/genesis')
const {POTWIERDZENIE}=await modul('convergence/tozsamosc')
const {glowa}=await modul('hosting/usuniecia')
const {zrobKopie,plikiW,odtworz,sprawdzKopie,zapiszRejestr,czytajRejestr}=await modul('hosting/kopie')

for(const podpis of [false,true])test('ZG7 • utrata baz • '+(podpis?'podpisana kopia':'laboratorium'),async t=>{
  const dir=mkdtempSync(join(tmpdir(),'zg7-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const klucz=podpis?randomBytes(32).toString('hex'):null
  const s=srodowisko(t,{docelowy:true}),g=await s.start()
  const z={},usuniete=['ewa','ola']
  for(const id of [...usuniete,'jan'])z[id]=await s.zarejestruj(id,'QA '+id,'qa-'+id)
  const pliki=plikiW(s.katalog),cel=join(dir,'kopie')
  const kopia=zrobKopie({pliki,cel,klucz}).katalog
  const rejestry=join(dir,'oddzielny-rejestr')
  let stary,dowod
  for(const konto of usuniete){
    const r=await s.wejscie({typ:'usunKonto',konto,zeton:z[konto],dostawca:'test',
      dowod:s.dowod('qa-'+konto),klucz:'usun-'+konto,potwierdzenie:POTWIERDZENIE})
    assert.deepEqual([r.s,r.j.gotowe],[200,true])
    zapiszRejestr(rejestry,g.usuniecia(SYSTEM),{klucz})
    const stan=czytajRejestr(rejestry,{klucz})
    if(konto==='ewa')stary=stan
    else dowod=glowa(stan)
  }
  assert.deepEqual([glowa(stary).numer,dowod.numer],[1,2])
  await s.stop()
  // Wyłącznie własny tymczasowy katalog środowiska syntetycznego.
  // Manifest nadal wskazuje oryginalną, już nieistniejącą ścieżkę.
  renameSync(s.katalog,join(dir,'offline'))
  assert.ok(Object.values(pliki).every(p=>!existsSync(p)))
  assert.deepEqual(readdirSync(cel),[kopia.split('/').at(-1)])
  const kontrola=sprawdzKopie(kopia,{klucz})
  assert.ok(kontrola.ok)
  assert.equal(kontrola.manifest.zrodlo,pliki.genesis)
  const aktualny=czytajRejestr(rejestry,{klucz})
  for(const swiadek of [false,true]){
    for(const [wariant,q] of Object.entries({aktualny:{rejestr:aktualny},pominiety:{},pusty:{rejestr:[]},starszy:{rejestr:stary}})){
      await t.test((swiadek?'ze świadkiem':'bez świadka')+' • '+wariant,async u=>{
        const r=srodowisko(u,{docelowy:true})
        const opcje={cel:r.katalog,kopia,klucz,...q,...(swiadek?{dowod}:{})}
        assert.deepEqual(readdirSync(r.katalog),[])
        assert.ok(!existsSync(pliki.genesis))
        if(!swiadek||wariant!=='aktualny'){
          assert.throws(()=>odtworz(opcje),e=>e.kod===409&&/rejestr/i.test(e.message))
          assert.deepEqual(readdirSync(r.katalog),[])
          return
        }
        const wynik=odtworz(opcje)
        assert.equal(wynik.ponowioneUsuniecia,2)
        assert.equal(wynik.kwarantanna,false)
        for(let i=0;i<2;i++){
          const baza=await r.start()
          assert.ok(baza.sprawdz().ok)
          for(const id of usuniete){
            assert.equal(baza.kontekst(id).stan,'usuniete')
            const login=await r.wejscie({typ:'zaloguj',dostawca:'test',dowod:r.dowod('qa-'+id)})
            assert.equal(login.s,401)
          }
          assert.ok(await r.zetonDla('qa-jan'))
          await r.stop()
        }
      })
    }
  }
})
