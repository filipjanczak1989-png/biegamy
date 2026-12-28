import {info} from './rejestr.mjs'
import {personal} from './rc2.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pakiet} from '../pwa/pakiet.mjs'
import {magazyn,katalog,qr} from './wydania.mjs'
import {centrum} from './centrum.mjs'
const root=mkdtempSync(join(tmpdir(),'bm-panel-'))
for(const [k,r] of Object.entries(katalog)){
  const dir=join(root,r.folder)
  mkdirSync(dir)
  pakiet(join(dir,'www'),k==='live')
}
test('Kontrola pakietów, odrębny zapis wyboru, konflikt, restart i powrót',async()=>{
  const dane=join(root,'odbior')
  const m=magazyn(root,dane)
  assert.equal(m.kontrola('one').n,31)
  assert.throws(()=>m.zmien(0,'kopia'))
  assert.equal((await m.pobierz()).n,51)
  assert.equal((await m.pobierz()).n,51)
  assert.equal(m.stan().aktywny,'one')
  m.zmien(0,'kopia')
  assert.throws(()=>m.zmien(0,'one'))
  const n=magazyn(root,dane)
  assert.equal(n.stan().aktywny,'kopia')
  writeFileSync(join(n.sciezka('kopia'),'live.mjs'),'uszkodzony')
  assert.throws(()=>n.kontrola('kopia'),/live.mjs/)
  n.zmien(1,'one')
  assert.throws(()=>n.zmien(2,'kopia'))
  assert.equal(m.stan().aktywny,'one')
  assert.equal(m.kontrola('live').n,51)
  writeFileSync(join(n.sciezka('kopia'),'sw.js'),'obcy')
  await assert.rejects(m.pobierz(),/sw.js/)
})
test('Odmowa obcego źródła, błędnej sesji i komendy. Start na stałym porcie i zachowanie ścieżek',async t=>{
  const profil=join(root,'profil')
  const adresy=[]
  const c=await centrum({root,profil,start:a=>adresy.push(a),refs:async online=>{if(online)throw Error();return []}})
  t.after(()=>c.zamknij())
  const html=await (await fetch(c.adres)).text()
  const token=html.match(/name="sesja" content="(.*?)"/)[1]
  function post(path,rev=0,origin=c.adres,key=token){
    return fetch(c.adres+'/'+path,{method:'POST',headers:{Origin:origin,'X-Centrum':key,'X-Rev':String(rev)}})
  }
  if(personal&&info){
    const {produkt}=await (await post('stan')).json()
    assert.equal(produkt.sha,info.sha)
    assert.equal(produkt.rejestr.rev,info.rev)
    assert.equal(produkt.druga,false)
    assert.equal(produkt.alpha,true)
    assert.equal(produkt.rejestr.kandydat,info.kandydat)
    assert.match(html,/id="alpha-ii" hidden>Kandydat do oceny/)
    assert.equal((await post('alpha-ii',0,c.adres,'obcy')).status,403)
    assert.equal((await post('alpha-ii',99)).status,409)
  }
  assert.equal((await post('one',0,'https://example.invalid')).status,403)
  assert.equal((await post('one',0,c.adres,'obcy')).status,403)
  assert.equal((await post('shell')).status,404)
  assert.equal((await post('prototyp')).status,404)
  assert.equal((await post('sprawdz')).status,503)
  assert.equal((await post('zatwierdz')).status,409)
  assert.equal(adresy.length,0)
  assert.equal((await post('one')).status,200)
  assert.equal((await post('live')).status,200)
  assert.equal((await post('world')).status,200)
  assert.equal(new URL(adresy[2]).pathname,'/world/index.html')
  assert.equal(new URL(adresy[2]).origin,new URL(adresy[1]).origin)
  assert.notEqual(adresy[0],adresy[1])
  for(const a of adresy)assert.equal((await fetch(a)).status,200)
  assert.equal((await post('pobierz')).status,200)
  assert.equal((await post('zatwierdz')).status,409)
  assert.equal((await post('przeglad')).status,200)
  const decyzje=await Promise.all([post('zatwierdz'),post('zatwierdz')])
  assert.deepEqual(decyzje.map(x=>x.status).sort(),[200,409])
  await post('one',1)
  assert.equal(adresy.at(-1),adresy[1]+'dzien.html')
  assert.equal((await post('przywroc',1)).status,200)
  await post('one',2)
  assert.equal(adresy.at(-1),adresy[0])
})
test('Przerwany i zmieniony transfer HTTPS nie stają się aktywnym wydaniem',async()=>{
  const m=magazyn(root,join(root,'zdalny'))
  const host='https://example.invalid/'
  const get=async(u,opts)=>{
    assert.equal(opts.redirect,'error')
    return new Response(readFileSync(join(m.sciezka('live'),new URL(u).pathname)))
  }
  await assert.rejects(m.pobierz(host,async()=>new Response('obcy')))
  await assert.rejects(m.pobierz(host,async(u,o)=>u.endsWith('live.mjs')?Promise.reject(Error('offline')):get(u,o)),/offline/)
  assert.equal(m.gotowa(),false)
  assert.equal(m.stan().aktywny,'one')
  assert.equal((await m.pobierz(host,get)).n,51)
  assert.equal(m.stan().aktywny,'one')
})
test('QR wyłącznie do samodzielnego hosta HTTPS',()=>{
  assert.throws(()=>qr('http://127.0.0.1/'))
  assert.throws(()=>qr('https://example.invalid/?token=x'))
  const p=qr('https://example.invalid/')
  assert.ok(p.length>=21&&p.every(row=>row.length===p.length))
})
