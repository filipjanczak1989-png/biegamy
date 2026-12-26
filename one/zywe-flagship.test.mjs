import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {fileURLToPath} from 'node:url'
import {ORG,OSOBY,KLIENCI,PERSONEL,MASZYNY,SILA,EKRANY} from './zywe/flagship-obsada.mjs'
import {kontaOsob,otworz} from './zywe/serwer.mjs'
import {ruchy,klubNaZywo} from './zywe/ruch.mjs'

test('Flagship: obsada zgodna z zamówieniem, bez powtórzonych nazwisk',()=>{
  const ile=f=>PERSONEL.filter(o=>f.includes(o.funkcja)).length
  assert.deepEqual([KLIENCI.length,new Set(OSOBY.map(o=>o.nazwa)).size,ile(['trener','instruktor']),ile(['recepcja']),ile(['manager']),PERSONEL.length],[500,OSOBY.length,15,5,2,27])
  // Dwudziestu sześciu ludzi klubu i administratorka: to rola systemu, bez funkcji w klubie i bez kartotek.
  assert.deepEqual(PERSONEL.filter(o=>!o.funkcja).map(o=>o.role[0]),['wlasciciel','administrator'])
  assert.deepEqual([...MASZYNY.map(m=>m[2]),SILA.length,EKRANY.length],[12,10,6,4,4,20,5])
})
test('Flagship: mały klub z tej samej budowy żyje, a dostawca dowodów znika razem z ruchem',async t=>{
  const katalog=mkdtempSync(join(tmpdir(),'one-flagship-'))
  let L,K
  // Windows nie kasuje katalogu z otwartą bazą, więc najpierw staje ruch i serwer.
  t.after(async()=>{
    await K?.stop()
    await L?.zamknij()
    rmSync(katalog,{recursive:true,force:true})
  })
  const b=spawnSync(process.execPath,['--no-warnings',fileURLToPath(new URL('zywe/zbuduj-flagship.mjs',import.meta.url)),katalog],{encoding:'utf8',timeout:120000,env:{...process.env,BM_FLAGSHIP_OSOB:'40',BM_FLAGSHIP_DNI:'9'}})
  // Budowa sama wybiera wolne stanowiska i ważne karnety, więc nie ma ani jednej odmowy.
  assert.deepEqual([b.status,b.stdout.split('\n').filter(l=>/^\d+× /.test(l))],[0,[]],b.stdout+b.stderr)
  const osoby=[...PERSONEL,...KLIENCI.slice(0,40)],konta=kontaOsob(katalog,osoby)
  L=await otworz(katalog,konta)
  assert.equal(L.testowy,null,'zwykły start nie ma dostawcy testowego')
  await L.zamknij()
  L=await otworz(katalog,konta,{ruch:true})
  const R=ruchy({adres:L.adres,wystaw:id=>L.testowy.wystaw('sub-'+id,{waznosc:3600000}),org:ORG,osoby})
  K=klubNaZywo(R,{urzadzenia:JSON.parse(readFileSync(join(katalog,'urzadzenia.json'),'utf8')),klienci:osoby.filter(o=>o.role[0]==='zawodnik').slice(1).map(o=>o.id),cel:4})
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
const plik=n=>fileURLToPath(new URL('zywe/'+n,import.meta.url))
test('Flagship: trening siłowy w historii klubu i raport bez nazw osób',t=>{
  const tmp=mkdtempSync(join(tmpdir(),'one-flagship-'));t.after(()=>rmSync(tmp,{recursive:true,force:true}))
  const env={...process.env,TZ:'Europe/Warsaw',BM_FLAGSHIP_DNI:'16',BM_FLAGSHIP_OSOB:'70'},uruchom=(...a)=>spawnSync(process.execPath,['--no-warnings',...a],{env,encoding:'utf8',timeout:120000})
  const b=uruchom(plik('zbuduj-flagship.mjs'),tmp)
  assert.equal(b.status,0,b.stdout+b.stderr);assert.doesNotMatch(b.stdout,/→ \d{3}/,'konflikt albo odmowa w budowie')
  const db=new DatabaseSync(join(tmp,'klub.sqlite'),{readOnly:true}),ile=s=>db.prepare(s).get().n
  assert.ok(ile('SELECT COUNT(*) AS n FROM studio_sila_sesje WHERE koniec IS NOT NULL')>=4);assert.ok(ile('SELECT COUNT(*) AS n FROM studio_sila_przypisania WHERE zajecia IS NOT NULL')===1)
  db.close()
  const r=uruchom(plik('raport-flagship.mjs'),tmp,join(tmp,'raport.md'));assert.equal(r.status,0,r.stdout+r.stderr)
  const tekst=readFileSync(join(tmp,'raport.md'),'utf8');assert.match(tekst,/zmyślone/);assert.match(tekst,/Należności brutto/);assert.doesNotMatch(tekst,/undefined|NaN|Świetlik,|Lena|Sowa/)
})
