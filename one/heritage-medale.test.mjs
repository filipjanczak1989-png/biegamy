import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {definicje,ocena} from './heritage/reguly.mjs'
import {historia} from './heritage/historia.mjs'
import {ocena as oryginal} from './odznaki.mjs'
const t=Date.parse('2026-09-10T12:00Z')
const a={id:'a',wersja:1,typ:'Spokojny',metry:100000,utc:t,zrodlo:'gps',aktywna:true}
test('144 identyfikatory, źródło decyzji i oryginalne grafiki',()=>{
  assert.equal(new Set(definicje.map(b=>b.id)).size,144)
  assert.equal(definicje.length,144)
  const grupy=Object.groupBy(definicje,b=>b.regula)
  assert.deepEqual(Object.fromEntries(Object.entries(grupy).map(([k,v])=>[k,v.length])),{strona:109,okno:2,brak:31,baza:2})
  assert.equal(definicje.filter(b=>b.lokalna).length,47)
  for(const b of definicje){
    assert.ok(b.name&&b.cat&&b.desc&&b.rarity,b.id)
    if(b.lokalna)assert.equal(readFileSync(new URL('../'+b.src,import.meta.url)).toString('ascii',8,12),'WEBP')
    else assert.ok(b.src.endsWith(encodeURIComponent(b.id)+'.webp'))
  }
})
test('zgodność z One, zamknięcie okna, kontekst relacji i zakaz medali World',async()=>{
  assert.deepEqual(await ocena([a,a],t),await oryginal([a],t))
  assert.ok(!(await ocena([a],Date.parse('2026-09-20T22:00Z'))).includes('100km_wrzesien_2026'))
  assert.deepEqual(await ocena(['world','symulacja'].map((zrodlo,i)=>({...a,id:String(i),zrodlo})),t),[])
  const ids=await ocena([],t,{znajomi:5,obserwowani:1,zaakceptowane:1})
  assert.deepEqual(ids,['krag_5','pierwszy_fan','pierwszy_kumpel','pliszka'])
  assert.deepEqual(await ocena([],t,{id:'pionier_biegamy',przyznaj:true}),[])
})
test('SQLite wycofuje przerwane przyznanie, zachowuje historię po korekcie i restarcie',async()=>{
  const plik=join(mkdtempSync(join(tmpdir(),'heritage-')),'proba.db')
  let db=new DatabaseSync(plik)
  const zakres={org:'studio',konto:'a'}
  const h=historia(db,zakres)
  const q={nr:1,teraz:t,zmiany:[a]}
  db.exec("CREATE TRIGGER przerwij BEFORE INSERT ON heritage_medale WHEN new.id='pierwszy_krok' BEGIN SELECT RAISE(ABORT,'stop'); END")
  await assert.rejects(h.ocen(q),/stop/)
  assert.equal(h.odczyt().nr,0)
  assert.equal(h.odczyt().lista.length,0)
  db.exec('DROP TRIGGER przerwij')
  const pierwsze=await h.ocen(q)
  assert.deepEqual(await h.ocen(q),pierwsze)
  await assert.rejects(h.ocen({...q,zmiany:[]}))
  q.zmiany.push({...a,wersja:2,utc:t-40*86400000,metry:5000})
  assert.ok(!(await h.ocen({...q,nr:2})).spelnione.includes('100km_wrzesien_2026'))
  q.zmiany.push({...a,wersja:3,aktywna:false})
  assert.deepEqual((await h.ocen({...q,nr:3})).spelnione,[])
  q.zmiany.push({...a,wersja:4})
  await h.ocen({...q,nr:4})
  db.close()
  db=new DatabaseSync(plik)
  assert.ok(historia(db,zakres).odczyt().lista.some(b=>b.id==='pierwszy_krok'&&b.nr===1))
  assert.equal(historia(db,{...zakres,org:'inne'}).odczyt().lista.length,0)
  db.close()
})
