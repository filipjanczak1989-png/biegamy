import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
import {seriaSQLite} from './seria-sqlite.mjs'

test('Stanowisko jest dobrowolne, zajmowane tylko na aktywną sesję, odporne na ponowienie i restart',async t=>{
  const plik=join(mkdtempSync(join(tmpdir(),'one-studio-')),'wizyty.sqlite')
  function otworz(t,czas){
    const db=seriaSQLite(plik)
    t.after(()=>db.zamknij())
    const p=platforma(dane,()=>czas,undefined,db)
    const r=p.otworz('recepcja','bm','pracownik')
    const s=p.otworz('b2','bm','zawodnik')
    const drugi=p.otworz('demo','bm','zawodnik')
    const run=(typ,klient,inne={})=>p.wykonaj(r,typ,{zajecia:'wieczor',klient,...inne})
    return {p,r,s,drugi,run}
  }
  const sprzet={stanowisko:'rower-01'}
  await t.test('dwa wejścia, jeden rower',async t=>{
    const {p,r,s,run}=otworz(t,1000)
    const st=()=>p.wykonaj(r,'studio').stanowiska
    assert.equal(st().length,5)
    assert.ok(st().every(x=>x.wolne&&x.tryb==='ręczny'))
    assert.throws(()=>run('rozpocznij','b2',sprzet),{kod:409})
    for(const k of ['b2','demo']){
      run('rezerwuj',k)
      run('obecnosc',k)
    }
    assert.throws(()=>run('rozpocznij','b2',{stanowisko:'obce'}))
    assert.throws(()=>run('rozpocznij','b2',{...sprzet,predkosc:5}),{kod:400})
    assert.throws(()=>p.wykonaj(s,'rozpocznij',{...sprzet,klient:'b2',zajecia:'wieczor'}),{kod:403})
    const wyniki=await Promise.allSettled(['b2','demo'].map(async k=>run('rozpocznij',k,sprzet)))
    assert.equal(wyniki[0].status,'fulfilled')
    assert.equal(wyniki[1].reason.kod,409)
    assert.equal(st().filter(x=>!x.wolne).length,1)
  })
  await t.test('restart, izolacja, zakończenie i ponowne użycie',t=>{
    const {p,r,s,drugi,run}=otworz(t,2000)
    const fit=p.otworz('fit','fit','wlasciciel')
    assert.deepEqual(p.wykonaj(fit,'studio').stanowiska,[])
    const moje=id=>p.wykonaj(id,'mojeWizyty')
    assert.equal(moje(s).wpisy[0].stanowisko,'Rower spinningowy 01')
    assert.equal(moje(drugi).wpisy[0].stanowisko,undefined)
    assert.throws(()=>run('rozpocznij','demo',sprzet),{kod:409})
    run('zakoncz','b2')
    assert.throws(()=>run('zakoncz','b2'),{kod:409})
    assert.equal(p.wykonaj(r,'studio').stanowiska.every(x=>x.wolne),true)
    run('rozpocznij','demo',sprzet)
    assert.equal(moje(s).wejscia,3)
  })
  const {p,s,drugi}=otworz(t,3000)
  assert.equal(p.wykonaj(s,'mojeWizyty').wpisy[0].koniec,2000)
  assert.equal(p.wykonaj(drugi,'mojeWizyty').wpisy[0].koniec,null)
})

test('Dwa połączenia do bazy nie nadpisują sobie wejść i nie zwracają obcej wersji migawki',t=>{
  const plik=join(mkdtempSync(join(tmpdir(),'one-konflikt-')),'wizyty.sqlite')
  const otworz=()=>{
    const db=seriaSQLite(plik)
    t.after(()=>db.zamknij())
    return db
  }
  const a=otworz(),b=otworz()
  assert.equal(b.migawka,null)
  const wpis={wizyty:[{org:'bm',typ:'obecnosc',klient:'b2',czas:1000,zajecia:'rano'}]}
  a.utrwal(wpis)
  assert.deepEqual(a.migawka,wpis)
  for(const stare of [()=>b.aktualna(),()=>b.migawka,()=>b.utrwal({wizyty:[]})])
    assert.throws(stare,{kod:503})
  assert.deepEqual(otworz().migawka,wpis)
})
