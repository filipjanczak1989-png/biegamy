import {rejestr} from './heritage/ciaglosc.mjs'
import {probaMigracji} from './heritage/proba-migracji.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {archiwum} from './heritage/przeniesienie.mjs'
import {przyklad,zgodnosc} from './heritage/przyklad-archiwum.mjs'
import {most} from './heritage/most.mjs'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'

test('Beta • przerwanie procesu po trzecim zapisie, spójność, ponowienie i odtworzenie',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'archiwum-')),plik=join(dir,'a.db'),kopia=join(dir,'b.db')
  const z=przyklad()
  const wynik=spawnSync(process.execPath,['--input-type=module','-e',`
    import {archiwum} from '${new URL('./heritage/przeniesienie.mjs',import.meta.url)}'
    import {przyklad} from '${new URL('./heritage/przyklad-archiwum.mjs',import.meta.url)}'
    const a=archiwum(process.argv[1])
    a.schemat(2)
    a.przenies('beta',przyklad(),n=>{if(n===3)process.exit(72)})
  `,plik])
  assert.equal(wynik.status,72)
  const a=archiwum(plik)
  t.after(()=>a.zamknij())
  assert.equal(a.porownaj(z).brak.length,16)
  assert.equal(a.przenies('beta',z),16)
  assert.equal(a.przenies('beta',{...z,zdarzenia:z.zdarzenia.toReversed()}),0)
  assert.deepEqual(a.porownaj(z),zgodnosc)
  await a.kopia(kopia)
  await assert.rejects(a.kopia(kopia))
  const b=archiwum(kopia)
  b.schemat(1)
  b.schemat(2)
  assert.deepEqual(b.porownaj(z),zgodnosc)
  b.zamknij()
  const db=new DatabaseSync(kopia)
  db.exec("UPDATE archiwum SET dane='{}'")
  db.close()
  assert.throws(()=>archiwum(kopia))
  const inna=structuredClone(z)
  inna.zdarzenia[1].autor='ktos'
  assert.equal(a.porownaj(inna).inne.length,1)
  assert.throws(()=>a.przenies('beta',inna))
  assert.throws(()=>a.przenies('inna',z))
  assert.equal(a.cofnij('inna'),0)
  assert.equal(a.cofnij('beta'),16)
  assert.equal(a.cofnij('beta'),0)
})

test('Beta • jawny wybór kolekcji, prywatność, blokada, brak zgody domyślnej i ochrona bez importu',async t=>{
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  const p=platforma(dane,Date.now)
  const sesja=konto=>{
    const id=p.otworz(konto,'bm','zawodnik')
    return {id,rewizja:p.kontekst(id).rewizja}
  }
  const a=sesja('b2'),b=sesja('demo'),h=most(db,p)
  const profil=(s,widok,klucz,kolekcja=false)=>h(s,{typ:'profil',widok,nazwa:'Biegacz',klucz,kolekcja})
  const widok=async()=>{const r=await h(b,{typ:'strona',lista:'osoby'});return r.osoby.find(o=>o.id!==r.kto)}
  await profil(a,'publiczny','p')
  await profil(b,'publiczny','p')
  p.wykonaj(a.id,'importuj')
  p.wykonaj(a.id,'rozstrzygnij',{wersja:1,decyzja:'duplikat'})
  const sport=await h(a,{typ:'sport'})
  assert.equal((await widok()).odznaki,undefined)
  await profil(a,'publiczny','tak',true)
  const jawne=(await widok()).odznaki
  assert.ok(jawne.length>0&&jawne.length<=3)
  for(const id of jawne)assert.ok(sport.katalog.some(o=>o.id===id&&!o.hidden))
  // Odznaka z samopoczucia, zdobyta wcześniej, zostaje w gablocie osoby, ale nie trafia do kolekcji widocznej dla innych.
  const k=p.kontekst(a.id);db.prepare("DELETE FROM heritage_medale WHERE org=? AND konto=?").run(k.org,k.konto);for(const [i,id] of ['kiepski_dzien','7_usmiechow','pierwszy_koment'].entries())db.prepare('INSERT INTO heritage_medale VALUES(?,?,?,?,?)').run(k.org,k.konto,id,2,Date.now()+i)
  assert.ok((await h(a,{typ:'sport'})).historia.some(x=>x.id==='kiepski_dzien'))
  const inni=(await widok()).odznaki;assert.ok(inni.length>0);assert.ok(inni.every(id=>!['kiepski_dzien','7_usmiechow','wieczny_optymista','pierwszy_koment'].includes(id)),inni.join())
  // Odznaki bez reguły nikt nie zdobędzie, więc katalog ich nie obiecuje. Zostają tylko u tego, kto już je ma.
  const maja=new Set(sport.historia.map(h=>h.id));assert.ok(sport.katalog.every(b=>!b.bez_reguly||maja.has(b.id)))
  p.wykonaj(a.id,'rozstrzygnij',{wersja:2,decyzja:'cofnij'})
  await assert.rejects(h(a,{typ:'sport'}),{kod:409})
  await profil(a,'prywatny','nie')
  assert.equal(await widok(),undefined)
  await profil(a,'publiczny','znowu')
  assert.equal((await widok()).odznaki,undefined)
  await h(a,{typ:'blok',id:'demo',klucz:'blok'})
  assert.equal(await widok(),undefined)
})
test('Korekta jednego źródła nie usuwa drugiej podstawy tego samego dnia',()=>{
  const id='pierwszy_krok'
  const z={id,zrodlo:'import',data:'2026-03-29',status:'przyznana',wersja:1}
  for(const osobne of [{...z,zrodlo:'mobilność'},{...z,data:'2026-03-30'}]){
    const zmiany=[z,osobne,{...z,status:'unieważniona',wersja:2}]
    const r=rejestr({historia:[{id,dzien:z.data}],zmiany},[])
    assert.equal(r.proby[0].stan,'przyznana')
    assert.deepEqual(r.proby[0].zmiany,zmiany)
  }
})
test('Odrzuć stratny zapis również dla pierwszego rekordu bez konfliktu kluczy',()=>{
  const a={org:'a',uid:'test',athlete:'z',proba:true}
  for(const x of [NaN,Infinity,undefined,-0,new Date(0)]){
    const z={...a,id:'pierwszy',rodzaj:'aktywność',dane:{wersja:1,metry:1234,pola:{x}}}
    assert.throws(()=>probaMigracji([a],[z]),RangeError)
  }
})
