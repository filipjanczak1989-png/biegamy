import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {klub} from './klub.mjs'
import {dane} from './dane.mjs'
import {platforma} from './platforma.mjs'
import {napisy} from './odcinek.mjs'

test('Odcinek po restarcie wymaga zgody, zatwierdzenia po edycji i aktualnej wersji',t=>{
  const plik=join(mkdtempSync(join(tmpdir(),'podcast-')),'klub.db')
  let k=klub(plik)
  t.after(()=>k.zamknij())
  const p=platforma(dane)
  const s=p.otworz('demo','bm','wlasciciel')
  const go=(q={},id=s)=>k.wykonaj(p,id,'odcinek',q)
  const zmien=(akcja,q)=>go({wersja:go().wersja,akcja,...q})
  assert.throws(()=>go({},p.otworz('demo','bm','trener')),{kod:403})
  assert.throws(()=>go({},p.otworz('recepcja','bm','pracownik')),{kod:403})
  zmien('zatwierdz',{i:0})
  assert.throws(()=>zmien('napis',{i:0}),{kod:403})
  zmien('zgoda',{tak:true})
  zmien('wyzej',{i:1})
  zmien('pytanie',{i:1,tekst:'Jak minął bieg?',gest:'brawo'})
  assert.throws(()=>zmien('napis',{i:1}),{kod:403})
  assert.throws(()=>zmien('pytanie',{i:0,tekst:'tekst',gest:'silnik'}),{kod:400})
  const wersja=zmien('zatwierdz',{i:1}).wersja
  const q={wersja,akcja:'napis',i:1}
  go(q)
  k.zamknij()
  k=klub(plik)
  assert.equal(go().dziennik[0].tekst,'Jak minął bieg?')
  assert.throws(()=>go(q),{kod:409})
  assert.equal(go({},p.otworz('fit','fit','wlasciciel')).dziennik.length,0)
  zmien('zatwierdz',{i:0})
  zmien('profil',{profil:'Fikcyjny debiutant'})
  assert.equal(go().zgoda,false)
  assert.equal(go().pytania[0].gotowe,false)
})
test('Tekst w VTT zachowuje granice planszy',()=>{
  const v=napisy([{tekst:'<b> --> &'}, {tekst:'Koniec'}])
  assert.match(v,/&lt;b&gt; --&gt; &amp;/)
  assert.match(v,/00:00:06.000 --> 00:00:12.000/)
})
