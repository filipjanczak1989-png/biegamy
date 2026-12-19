import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {klub} from './klub.mjs'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
function proba(t){
  const dir=mkdtempSync(join(tmpdir(),'one-klub-'))
  const plik=join(dir,'klub.db')
  let k=klub(plik)
  t.after(()=>{k.zamknij();rmSync(dir,{recursive:true})})
  const p=platforma(dane,()=>Date.parse('2026-01-01T10:00Z'))
  const a=p.otworz('b2','bm','zawodnik')
  const c=p.otworz('demo','bm','trener')
  const b=p.otworz('demo','bm','zawodnik')
  const obcy=p.otworz('f1','fit','zawodnik')
  return {p,a,b,c,obcy,api:(s,typ,q={})=>k.wykonaj(p,s,typ,q),restart(){k.zamknij();k=klub(plik)}}
}
test('posiłki zachowują dzień i konto po restarcie i ponowieniu',t=>{
  const {a,b,c,obcy,api,restart}=proba(t)
  const q={pora:0,kcal:300,klucz:'a'.repeat(32),data:'2026-01-01'}
  assert.equal(api(a,'posilek',q).powtorzenie,false)
  restart()
  assert.equal(api(a,'posilek',q).powtorzenie,true)
  assert.equal(api(a,'dzien').kcal,300)
  for(const s of [b,obcy])assert.equal(api(s,'dzien').kcal,0)
  assert.throws(()=>api(c,'dzien',{cel:'b2'}),{kod:403})
  for(const z of [{kcal:301},{kcal:NaN},{konto:'demo'},{data:'2025-12-31'}]){
    assert.throws(()=>api(a,'posilek',{...q,...z}))
  }
})
test('obie strony rozmowy wymagają nadal aktywnego przypisania',t=>{
  const {a,b,c,api,p}=proba(t)
  api(a,'wiadomosc',{klucz:'1'.repeat(32),wybor:1})
  assert.equal(api(c,'skrzynka',{cel:'b2'}).wiadomosci[0].wlasna,false)
  api(c,'wiadomosc',{cel:'b2',klucz:'2'.repeat(32),wybor:2})
  assert.equal(api(a,'skrzynka').wiadomosci.length,2)
  assert.equal(api(b,'skrzynka').wiadomosci.length,0)
  p.wykonaj(a,'zgoda',{tak:false})
  assert.throws(()=>api(c,'skrzynka',{cel:'b2'}),{kod:403})
  assert.throws(()=>api(a,'skrzynka'),{kod:403})
})
test('plan, ręczne potwierdzenia, raport, decyzja o publikacji, zmiana planu',t=>{
  const {p,a,b,c,obcy,api}=proba(t)
  const zmien=(wersja,trening)=>{
    p.wykonaj(c,'szkic',{cel:'b2',z:'b2',dzien:0,wersja,wersjaZ:wersja,trening})
    p.wykonaj(c,'zatwierdz',{cel:'b2',wersja:wersja+1})
  }
  zmien(1,'Mobilność')
  const q={dzien:0,tydzien:'2025-12-29',wersja:3}
  assert.throws(()=>api(a,'publikacja',q),{kod:409})
  const przed=p.wykonaj(a,'wlasne')
  for(let i=0;i<16;i++)p.wykonaj(a,'krok',{...q,plan:3,wersja:i})
  assert.equal(p.wykonaj(c,'raportSerii',{cel:'b2'}).serie[0],16)
  assert.equal(api(a,'dzien').wykonane,1)
  assert.equal(api(a,'dzien').doAkcji,false)
  assert.deepEqual(p.wykonaj(a,'wlasne'),przed)
  assert.equal(api(b,'tablica').length,0)
  api(a,'publikacja',q)
  assert.ok(api(a,'publikacja',q).powtorzenie)
  assert.deepEqual(api(b,'tablica'),[{moja:false,dzien:0}])
  assert.equal(api(obcy,'tablica').length,0)
  zmien(3,'Rytmy')
  assert.equal(api(b,'tablica').length,0)
  assert.equal(api(a,'dzien').wykonane,0)
})
test('tylko autor wycofuje wpis, stara publikacja po restarcie nie przywraca widoczności',t=>{
  const {p,a,b,c,api,restart}=proba(t)
  p.wykonaj(c,'szkic',{cel:'b2',z:'b2',dzien:0,wersja:1,wersjaZ:1,trening:'Mobilność'})
  p.wykonaj(c,'zatwierdz',{cel:'b2',wersja:2})
  const q={dzien:0,tydzien:'2025-12-29',wersja:3}
  for(let i=0;i<16;i++)p.wykonaj(a,'krok',{...q,plan:3,wersja:i})
  assert.throws(()=>api(a,'wycofaj',q),{kod:409})
  api(a,'publikacja',q)
  assert.throws(()=>api(b,'wycofaj',{...q,konto:'b2'}))
  assert.throws(()=>api(c,'wycofaj',{...q,cel:'b2'}))
  assert.equal(api(b,'tablica').length,1)
  api(a,'wycofaj',q)
  restart()
  assert.ok(api(a,'wycofaj',q).powtorzenie)
  assert.throws(()=>api(a,'publikacja',q),{kod:409})
  assert.deepEqual(api(b,'tablica'),[])
  assert.deepEqual(api(a,'tablica'),[{moja:true,dzien:0,wycofany:true}])
  assert.equal(api(a,'dzien').wykonane,1)
  assert.equal(api(a,'dzien').wyzwanie.opis,globalThis.BM_CEGIELKI.wyzwanieDnia('2026-01-01').opis)
})
