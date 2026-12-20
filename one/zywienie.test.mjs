import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {klub} from './klub.mjs'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
import {dniPosilkow,bilansPosilkow,przelicz} from './posilki.mjs'

test('Daty bez przesuwania dni przy zmianie czasu i roku',()=>{
  const dni=data=>dniPosilkow({data},data)
  assert.equal(dni('2026-01-05')[0],'2025-12-30')
  assert.equal(dni('2024-03-06')[0],'2024-02-29')
  for(const data of ['2026-03-29','2026-10-25']){
    assert.equal(new Set(dni(data)).size,7)
    assert.equal(dni(data)[6],data)
  }
  assert.throws(()=>dni('2025-02-29'))
  const daty=dni('2026-01-05')
  const wyniki=daty.map(data=>({data,...przelicz([])}))
  assert.equal(bilansPosilkow(daty,wyniki).kcal,null)
  assert.equal(bilansPosilkow(daty,wyniki).makro,null)
  assert.throws(()=>bilansPosilkow(daty,wyniki.reverse()),{kod:503})
})

test('Tydzień tylko własnych wpisów po restarcie, zero kcal różne od braku pomiaru',()=>{
  const plik=join(mkdtempSync(join(tmpdir(),'one-jedzenie-')),'klub.db')
  let k=klub(plik)
  let teraz=Date.parse('2025-12-29T11:00Z')
  const p=platforma(dane,()=>teraz)
  const sesja=()=>p.otworz('b2','bm','zawodnik')
  const dodaj=(data,n,kcal)=>{
    teraz=Date.parse(data+'T11:00Z')
    const q={data,klucz:String(n).repeat(32),pora:0,kcal}
    return k.wykonaj(p,sesja(),'porcja',{...q,gramy:100,bialko:0,tluszcz:0,wegle:kcal?1.1:0})
  }
  try{
    dodaj('2025-12-29',1,20)
    dodaj('2025-12-30',2,0)
    dodaj('2026-01-01',3,170)
    assert.ok(dodaj('2026-01-01',3,170).powtorzenie)
    const data='2026-01-05'
    dodaj(data,4,50)
    k.wykonaj(p,sesja(),'posilek',{data,kcal:300,pora:1,klucz:'a'.repeat(32)})
    const bilans=(s=sesja(),q={data})=>k.wykonaj(p,s,'tydzienPosilkow',q)
    const stan=bilans()
    assert.equal(stan.kcal,520)
    assert.equal(stan.wpisy,4)
    assert.equal(stan.porcje,3)
    assert.deepEqual(stan.makro,[0,0,2.2])
    assert.deepEqual(stan.dni.map(w=>w.kcal),[0,null,170,null,null,null,350])
    k.zamknij()
    k=klub(plik)
    assert.deepEqual(bilans(),stan)
    assert.equal(bilans(p.otworz('demo','bm','zawodnik')).kcal,null)
    assert.equal(bilans(p.otworz('f1','fit','zawodnik')).kcal,null)
    assert.throws(()=>bilans(p.otworz('demo','bm','trener'),{data,cel:'b2'}),{kod:403})
    assert.throws(()=>bilans(sesja(),{data,cel:'demo'}))
    assert.throws(()=>bilans(sesja(),{data:'2026-01-06'}))
  }finally{k.zamknij()}
})
