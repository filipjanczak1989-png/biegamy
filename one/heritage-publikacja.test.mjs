import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {swiat,utc} from './convergence/swiat-fit.mjs'

// Reality Check V p. 5 i RC6-04: korekta i wycofanie biegu nie zmieniają po cichu tego, co osoba pokazała znajomym. Autor widzi różnicę i decyduje.
async function scena(t,pola='dystans-czas'){
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,ania=await x.wejdz('ania'),ela=await x.wejdz('ela')
  for(const [z,n] of [[ania,'Ania'],[ela,'Ela']])await s.her(z,{typ:'profil',nazwa:n,widok:'znajomi',klucz:'p'+n})
  await s.her(ania,{typ:'profil',nazwa:'Ania',widok:'publiczny',klucz:'pp'});await s.her(ela,{typ:'profil',nazwa:'Ela',widok:'publiczny',klucz:'pe'})
  const kto=(await s.her(ania,{typ:'stan'})).kto,druga=(await s.her(ela,{typ:'stan'})).kto
  await s.her(ania,{typ:'zapros',id:druga,klucz:'z'});await s.her(ela,{typ:'akceptuj',id:kto,klucz:'a'})
  let wersja=(await s.ok('porownaj',{},ania)).wersja
  const {id}=await s.ok('zapiszReczny',{utc:utc('2026-12-21T07:00:00Z'),metry:18000,czas:6000,wersja,potwierdzam:true},ania)
  await s.ok('zapiszReczny',{utc:utc('2026-12-20T07:00:00Z'),metry:5000,czas:1700,wersja:(await s.ok('porownaj',{},ania)).wersja,potwierdzam:true},ania)
  const sport=await s.her(ania,{typ:'sport'}),bieg=sport.biegi.find(b=>b.metry===18000)
  await s.her(ania,{typ:'udostepnij',id:bieg.id,wersja:sport.wersja,widok:'znajomi',pola,klucz:'u',zgoda:true})
  const wpis=async z=>(await s.her(z,{typ:'strona',lista:'wpisy'})).wpisy.find(w=>w.rodzaj==='trening')
  const koryguj=async q=>s.ok('koryguj',{id,dostawca:'reczny',...q,wersja:(await s.ok('porownaj',{},ania)).wersja},ania)
  return {x,s,ania,ela,wpis,koryguj}
}
test('po korekcie znajomi widzą to, co autor pokazał, a autor widzi różnicę i decyduje',async t=>{
  const w=await scena(t),{s,ania,ela}=w
  assert.equal((await w.wpis(ania)).zmiana,undefined,'bez zmiany nie ma pytania')
  await w.koryguj({operacja:'dystans',metry:12000})
  let moj=await w.wpis(ania)
  assert.deepEqual([moj.tresc,moj.zmiana.tresc],['Trening · 18 km · 1:40:00','Trening · 12 km · 1:40:00'])
  const cudzy=await w.wpis(ela)
  assert.deepEqual([cudzy.tresc,cudzy.zmiana,cudzy.zrodlo],['Trening · 18 km · 1:40:00',undefined,undefined])
  const {id}=moj,q={typ:'poprawWynik',id,wersja:moj.zmiana.wersja}
  assert.equal((await s.post('heritage',{...q,klucz:'e'},ela)).s,404,'cudzego wpisu nikt nie poprawi')
  assert.equal((await s.post('heritage',{...q,wersja:0,klucz:'s'},ania)).s,409,'stara wersja dziennika')
  await s.her(ania,{...q,klucz:'d'});await s.her(ania,{...q,klucz:'d'})
  for(const z of [ania,ela])assert.deepEqual([(await w.wpis(z)).tresc,(await w.wpis(z)).zmiana],['Trening · 12 km · 1:40:00',undefined])
  assert.equal((await s.post('heritage',{...q,klucz:'d2'},ania)).s,409,'nie ma już czego poprawiać')
})
test('zostawienie wpisu kończy pytanie, a kolejna korekta pyta od nowa',async t=>{
  const w=await scena(t),{s,ania}=w
  await w.koryguj({operacja:'dystans',metry:12000})
  let p=await w.wpis(ania)
  await s.her(ania,{typ:'zostawWynik',id:p.id,wersja:p.zmiana.wersja,klucz:'z1'})
  p=await w.wpis(ania)
  assert.deepEqual([p.tresc,p.zmiana],['Trening · 18 km · 1:40:00',undefined])
  await w.koryguj({operacja:'dystans',metry:11000})
  assert.equal((await w.wpis(ania)).zmiana.tresc,'Trening · 11 km · 1:40:00')
})
test('wycofany bieg: znajomi nadal widzą wpis, autor dostaje pytanie, cofnięcie publikacji działa, a stan jest po restarcie',async t=>{
  const w=await scena(t),{s,x}=w
  await w.koryguj({operacja:'wycofaj'})
  let ania=await x.wejdz('ania'),p=await w.wpis(ania)
  assert.equal(p.zmiana.wycofany,true)
  assert.equal((await s.post('heritage',{typ:'poprawWynik',id:p.id,wersja:p.zmiana.wersja,klucz:'n'},ania)).s,409,'nie ma nowego wyniku')
  await x.restart()
  ania=await x.wejdz('ania');p=await w.wpis(ania)
  assert.equal(p.zmiana.wycofany,true)
  await s.her(ania,{typ:'cofnij',id:p.id,klucz:'c'})
  assert.equal(await w.wpis(await x.wejdz('ela')),undefined)
  assert.equal((await w.wpis(ania)).zmiana,undefined,'wpis widoczny tylko dla autora o nic nie pyta')
})
test('wpis z samym dystansem nie zdradza zmiany czasu, a dawny wpis bez źródła o nic nie pyta',async t=>{
  const w=await scena(t,'dystans'),{s,ania}=w
  await w.koryguj({operacja:'opis',opis:{czas:6600,ruch:null,nazwa:''}}).catch(()=>{})
  assert.equal((await w.wpis(ania)).zmiana,undefined)
  const db=new DatabaseSync(s.pliki.heritage);db.exec("UPDATE hv_wpisy SET dane=json_remove(dane,'$.zrodlo')");db.close()
  await w.koryguj({operacja:'dystans',metry:9000})
  assert.equal((await w.wpis(ania)).zmiana,undefined)
})
