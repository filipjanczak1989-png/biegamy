import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {startCentrum,jedenStart} from './start-centrum.mjs'

const folder=()=>mkdtempSync(join(tmpdir(),'bm-start-'))
test('Dwa skróty, jeden serwer i jedno otwarcie, powrót po zamknięciu',async t=>{
  const profil=folder()
  let starty=0,okna=0,czas=0
  const panel={adres:'http://127.0.0.1:12345',zamknij(){}}
  const opcje={profil,utworz:async()=>{starty++;return panel},otworz:async()=>{okna++},teraz:()=>czas}
  const pierwszy=await startCentrum(opcje)
  t.after(()=>pierwszy.zwolnij())
  assert.equal(pierwszy.kod,0)
  assert.equal((await startCentrum(opcje)).kod,0)
  assert.deepEqual([starty,okna],[1,1])
  czas=10000
  assert.equal((await startCentrum(opcje)).kod,0)
  assert.deepEqual([starty,okna],[1,2])
  await pierwszy.zwolnij()
  const drugi=await startCentrum(opcje)
  t.after(()=>drugi.zwolnij())
  assert.equal(starty,2)
})
test('Błąd przeglądarki zamyka panel, zwalnia blokadę i nie powtarza startu',async()=>{
  const profil=folder()
  let proby=0,zamkniecia=0
  const utworz=async()=>({adres:'x',zamknij(){zamkniecia++}})
  const wynik=await startCentrum({profil,utworz,otworz:async()=>{proby++;throw Error('prywatny tekst')}})
  assert.equal(wynik.kod,12)
  assert.deepEqual([proby,zamkniecia],[1,1])
  assert.doesNotMatch(readFileSync(join(profil,'start.log'),'utf8'),/prywatny tekst/)
  assert.equal((await startCentrum({profil,utworz:async()=>{throw Error('start')}})).kod,11)
})
test('Awaria wydania blokuje kolejne wywołania aż do świadomego wznowienia',async()=>{
  let n=0
  const start=jedenStart(async()=>{n++;throw Error('awaria')})
  await assert.rejects(start(),/awaria/)
  await assert.rejects(start(),{code:'WSTRZYMANO'})
  assert.equal(n,1)
})
test('Błąd blokuje start przez HTTP, /stan i błędna sesja go nie wznawiają',async t=>{
  const {centrum}=await import('./centrum.mjs')
  let proby=0
  const w={dziala:()=>false,otworz:async()=>{proby++;throw Error('błąd')}}
  const c=await centrum({profil:folder(),wybor:w,refs:async()=>[]})
  t.after(()=>c.zamknij())
  const token=(await (await fetch(c.adres)).text()).match(/name="sesja" content="(.*?)"/)[1]
  const post=async (id,k=token)=>(await fetch(c.adres+'/'+id,{method:'POST',headers:{Origin:c.adres,'X-Centrum':k,'X-Rev':'0'}})).status
  assert.equal(await post('wybor'),422)
  assert.equal(await post('stan'),200)
  assert.equal(await post('diagnostyka','x'),403)
  assert.equal(await post('wybor'),423)
  assert.equal(proby,1)
  assert.equal(await post('diagnostyka'),200)
  assert.equal(proby,1)
  assert.equal(await post('wybor'),422)
  assert.equal(proby,2)
})
test('Osobny proces skrótu korzysta ze wspólnej blokady, nie otwiera drugiej instancji',async t=>{
  const {execFile}=await import('node:child_process')
  const {promisify}=await import('node:util')
  const profil=folder()
  let okna=0,czas=0
  const glowny=await startCentrum({profil,teraz:()=>czas,utworz:async()=>({adres:'test'}),otworz:async()=>{okna++}})
  assert.equal(glowny.kod,0)
  t.after(()=>glowny.zwolnij())
  const kod=`import {startCentrum} from ${JSON.stringify(new URL('./start-centrum.mjs',import.meta.url).href)}
    const wynik=await startCentrum({profil:process.argv[1],utworz:async()=>{throw Error('druga instancja')}})
    process.exitCode=wynik.kod`
  const skrot=()=>promisify(execFile)(process.execPath,['--input-type=module','-e',kod,profil],{windowsHide:true,timeout:6000})
  await skrot()
  assert.equal(okna,1)
  czas=8000
  await skrot()
  assert.equal(okna,2)
  assert.equal(readFileSync(join(profil,'start.log'),'utf8').match(/ start\n/g).length,1)
})
