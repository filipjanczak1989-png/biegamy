import test from 'node:test'
import assert from 'node:assert/strict'
import {kontekst,nowyKod,sejf,sprzataj} from './szkic.mjs'
const osoba=(konto='f',org='x')=>kontekst({konto,org,rola:'zawodnik'})
const pola=['2026-03-01','09:00','12.7','88','50','','prywatny tekst']
function pamiec(){
 return {getItem(k){return this[k]??null},setItem(k,v){this[k]=v},removeItem(k){delete this[k]}}
}
test('JAN-003 • właściciel odzyska po 30 minutach i następnego dnia, po 48 godzinach odmowa',async()=>{
 const p=pamiec(),kod=nowyKod()
 let t=0
 const otworz=()=>sejf(kod,osoba(),p,()=>t)
 await (await otworz()).zapisz(pola)
 assert.ok(!JSON.stringify(p).includes(kod.replaceAll('-','')))
 for(const x of ['prywatny tekst','12.7','2026-03-01'])assert.ok(!JSON.stringify(p).includes(x))
 for(const h of [.5,24]){t=h*3600000;assert.deepEqual(await (await otworz()).czytaj(),pola)}
 t=48*3600000
 await assert.rejects((await otworz()).czytaj())
 sprzataj(p,t)
 assert.equal(JSON.stringify(p),'{}')
})
test('JAN-003 • zły kod, inne konto, organizacja, rola, podmiana treści',async()=>{
 const p=pamiec(),kod=nowyKod()
 await (await sejf(kod,osoba(),p)).zapisz(pola)
 for(const [k,o] of [[nowyKod(),osoba()],[kod,osoba('k')],[kod,osoba('f','y')]])await assert.rejects((await sejf(k,o,p)).czytaj())
 assert.throws(()=>kontekst({rola:'trener',konto:'f',org:'x'}))
 const id=Object.keys(p).find(x=>x.startsWith('one-szkic-'))
 p[id]=p[id].replace(/"dane":"./,s=>s.slice(0,-1)+(s.endsWith('f')?'0':'f'))
 await assert.rejects((await sejf(kod,osoba(),p)).czytaj())
})
test('JAN-003 • konflikt kart, brak miejsca i usunięcie',async()=>{
 const p=pamiec(),kod=nowyKod(),a=await sejf(kod,osoba(),p)
 await a.zapisz(pola)
 const b=await sejf(kod,osoba(),p)
 await a.zapisz(pola)
 await assert.rejects(b.zapisz(pola))
 assert.throws(()=>b.usun())
 p.setItem=()=>{throw Error('limit')}
 await assert.rejects(a.zapisz(pola))
 a.usun()
 assert.equal(JSON.stringify(p),'{}')
})

import {kluczSzkicu} from './klucz.mjs'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'
test('Prywatny profil • aktualna rewizja, rola, oddzielne klucze i czasy',async t=>{
 const d=mkdtempSync(join(tmpdir(),'szkic-')),plik=join(d,'test')
 t.after(()=>rmSync(d,{recursive:true}))
 writeFileSync(plik,randomBytes(32),{mode:0o600})
 const osoba={org:'x',konto:'k',rola:'zawodnik',rewizja:1}
 const otworz=(p={})=>kluczSzkicu({...osoba,...p},1,plik)
 const {kod,owner}=otworz()
 assert.equal(kontekst(osoba),owner)
 for(const p of [{rewizja:2},{rola:'trener'},{konto:''}])assert.throws(()=>otworz(p))
 const store=pamiec()
 await (await sejf(kod,owner,store,()=>0)).zapisz(pola)
 for(const p of [{konto:'f'},{org:'y'}]){
   const obcy=otworz(p)
   await assert.rejects((await sejf(obcy.kod,obcy.owner,store,()=>1)).czytaj())
 }
 for(const s of [30,300,310,900,1800,3600,86400]){
   assert.deepEqual(await (await sejf(otworz().kod,owner,store,()=>s*1000)).czytaj(),pola)
 }
})

test('kluczSzkicu nie zwraca treści ani metryk, odmawia bez rewizji i przy błędnej konfiguracji',t=>{
 const dir=mkdtempSync(join(tmpdir(),'one-profil-')),plik=join(dir,'klucz')
 t.after(()=>rmSync(dir,{recursive:true}))
 const k={org:'lab',konto:'test',rola:'zawodnik',rewizja:2,notatka:'syntetyczna',tetno:143}
 assert.throws(()=>kluczSzkicu(k,null,plik),{kod:403})
 writeFileSync(plik,randomBytes(31),{mode:0o600})
 assert.throws(()=>kluczSzkicu(k,2,plik),{kod:503})
 writeFileSync(plik,randomBytes(32))
 const wynik=kluczSzkicu(k,2,plik)
 assert.deepEqual(Object.keys(wynik).sort(),['kod','owner'])
 assert.equal(wynik.owner,kontekst(k))
 assert.match(wynik.kod,/^[a-f0-9]{32}$/)
})
