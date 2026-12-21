import {DatabaseSync} from 'node:sqlite'
import {portAktywnosci} from './heritage/aktywnosci.mjs'
import {sprawdzPort} from './heritage/zgodnosc.mjs'
sprawdzPort(opcje=>portAktywnosci(new DatabaseSync(':memory:'),opcje))
import assert from 'node:assert/strict'
import test from 'node:test'
import {historia} from './heritage/historia.mjs'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const t=Date.parse('2026-09-10T12:00Z')
const p={org:'klub',konto:'a',uzytkownik:'a',rewizja:1,prawa:['sport']}
const z={org:'klub',konto:'a',zatwierdzona:true,id:'bieg',wersja:1,typ:'Spokojny',
  zrodlo:'gps',metry:100000,utc:t,aktywna:true}
test('pełny cykl korekt, brak cofania za zgodę trenera, restart i stara wersja',async()=>{
  const plik=join(mkdtempSync(join(tmpdir(),'heritage-stan-')),'proba.db')
  let db,port,h
  const zmiany=[z]
  const otworz=()=>{
    db=new DatabaseSync(plik)
    port=portAktywnosci(db,{autoryzuj:()=>p,pobierz:k=>({...k,zmiany,kompletna:true,wersja:zmiany.length})})
    h=historia(db,p)
  }
  otworz()
  const ocen=()=>h.ocenMigawke(port('ja','sport'),t,{})
  const pierwsza=await ocen()
  assert.ok(pierwsza.spelnione.includes('100km_wrzesien_2026'))
  assert.deepEqual(await ocen(),pierwsza)
  p.rewizja++
  assert.deepEqual(await ocen(),pierwsza)
  zmiany.push({...z,wersja:2,utc:t-40*86400000})
  const data=await ocen()
  assert.ok(!data.spelnione.includes('100km_wrzesien_2026')&&data.spelnione.includes('dystans_100'))
  zmiany.push({...z,wersja:3,metry:4999})
  assert.ok(!(await ocen()).spelnione.includes('pierwsza_5tka'))
  zmiany.push({...z,wersja:4,aktywna:false})
  const usunieta=await ocen()
  assert.deepEqual(usunieta.spelnione,[])
  assert.ok(pierwsza.lista.every(b=>usunieta.lista.some(x=>x.id===b.id&&x.nr===1)))
  db.close()
  otworz()
  assert.deepEqual(h.odczyt(),usunieta)
  const ostatni=zmiany.pop()
  assert.throws(()=>port('ja','sport'),{kod:409})
  zmiany.push(ostatni,{...z,wersja:5})
  const przywrocona=await ocen()
  assert.deepEqual(przywrocona.spelnione,pierwsza.spelnione)
  assert.deepEqual(przywrocona.lista,usunieta.lista)
  db.close()
})
test('zmiana wersji między oceną a zapisem nie wydaje medalu',async()=>{
  const db=new DatabaseSync(':memory:')
  let wersja=1
  const port=portAktywnosci(db,{autoryzuj:()=>p,pobierz:k=>({...k,wersja,kompletna:true,zmiany:[z]})})
  const h=historia(db,p)
  const wynik=h.ocenMigawke(port('ja','sport'),t,{})
  wersja++
  await assert.rejects(wynik,{kod:409})
  assert.equal(h.odczyt().nr,0)
  assert.deepEqual(h.odczyt().lista,[])
  db.close()
})
