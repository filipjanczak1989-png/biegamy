import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {ORG,OSOBY,KLIENCI,PERSONEL,MASZYNY,SILA,EKRANY} from './zywe/flagship-obsada.mjs'
import {kontaOsob,otworz} from './zywe/serwer.mjs'
import {ruchy,klubNaZywo} from './zywe/ruch.mjs'

test('Flagship: obsada zgodna z zamówieniem, bez powtórzonych nazwisk',()=>{
  const ile=f=>PERSONEL.filter(o=>f.includes(o.funkcja)).length
  assert.deepEqual([KLIENCI.length,new Set(OSOBY.map(o=>o.nazwa)).size,ile(['trener','instruktor']),ile(['recepcja']),ile(['manager'])],[500,OSOBY.length,15,5,1])
  assert.deepEqual([...MASZYNY.map(m=>m[2]),SILA.length,EKRANY.length],[12,10,6,4,4,20,5])
})
test('Flagship: mały klub z tej samej budowy żyje, a dostawca dowodów znika razem z ruchem',async t=>{
  const katalog=mkdtempSync(join(tmpdir(),'one-flagship-'))
  t.after(()=>rmSync(katalog,{recursive:true,force:true}))
  const b=spawnSync(process.execPath,['--no-warnings',fileURLToPath(new URL('zywe/zbuduj-flagship.mjs',import.meta.url)),katalog],{encoding:'utf8',timeout:120000,env:{...process.env,BM_FLAGSHIP_OSOB:'40',BM_FLAGSHIP_DNI:'9'}})
  // Zajęte miejsce i kończący się karnet zdarzają się w każdym klubie. Innych odmów budowa nie ma.
  assert.deepEqual([b.status,b.stdout.split('\n').filter(l=>/^\d+× /.test(l)&&!/ (przydzielTrening|rezerwujDla|obecnosc|zarezerwujStanowisko) → 409$/.test(l))],[0,[]],b.stdout+b.stderr)
  const osoby=[...PERSONEL,...KLIENCI.slice(0,40)],konta=kontaOsob(katalog,osoby)
  let L=await otworz(katalog,konta)
  assert.equal(L.testowy,null,'zwykły start nie ma dostawcy testowego')
  await L.zamknij()
  L=await otworz(katalog,konta,{ruch:true})
  const R=ruchy({adres:L.adres,wystaw:id=>L.testowy.wystaw('sub-'+id,{waznosc:3600000}),org:ORG,osoby})
  const K=klubNaZywo(R,{urzadzenia:JSON.parse(readFileSync(join(katalog,'urzadzenia.json'),'utf8')),klienci:osoby.filter(o=>o.role[0]==='zawodnik').slice(1).map(o=>o.id),cel:4})
  t.after(async()=>{await K.stop();await L.zamknij()})
  for(let i=0;i<200&&!K.ilu();i++)await new Promise(ok=>setTimeout(ok,50))
  assert.ok(K.ilu()>0)
  const m=await R.os('flora','mapa',{lokalizacja:'a'}),stany=m.stanowiska.map(s=>s.stan)
  assert.equal(m.stanowiska.length,56)
  assert.ok(stany.some(s=>['uzywane','oczekuje'].includes(s)))
  const c=await R.os('flora','centralaUrzadzen')
  assert.ok((c.urzadzenia??c).filter(u=>u.adapter).every(u=>/^symulator/.test(u.adapter)),'żadna maszyna nie udaje prawdziwej')
  assert.ok(!JSON.stringify(await R.os('fela','analizaFinansow',{od:new Date(Date.now()-864e6).toISOString().slice(0,10),do:new Date().toISOString().slice(0,10)})).includes(KLIENCI[0].nazwa))
  assert.equal(await R.os('fela','klienci'),null,'księgowość nie widzi kartotek')
})
