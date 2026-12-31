import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {kasa} from './kasa.mjs'
import {zbudujPomocnika} from './silnik.mjs'
const T=Date.parse('2026-12-31T10:00:00Z'),blisko=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b)
function plikW(t){const d=mkdtempSync(join(tmpdir(),'kasa-'));t.after(()=>rmSync(d,{recursive:true,force:true}));return join(d,'k.sqlite')}

test('zabity proces zostawia rezerwację: po starcie jest niepotwierdzona, liczy się w swoim dniu, a operator zamyka ją raz kwotą z panelu',t=>{
  const plik=plikW(t),url=new URL('./kasa.mjs',import.meta.url).href
  const r=spawnSync(process.execPath,['--input-type=module','-e',`const {kasa}=await import(${JSON.stringify(url)});const k=kasa({plik:${JSON.stringify(plik)},zegar:()=>${T}});k.rezerwuj('a/filip','rozmowa',.007912);process.kill(process.pid,'SIGKILL')`]);assert.equal(r.signal,'SIGKILL')
  let teraz=T;const k=kasa({plik,zegar:()=>teraz});t.after(()=>k.zamknij())
  assert.equal(k.porzucone,1);const [w]=k.niepotwierdzone();blisko(w.goraUSD,.007912);assert.equal(w.osoba,'a/filip')
  blisko(k.zostalo('a/filip','rozmowa'),.06-.007912)
  assert.equal(k.potwierdz(w.nr,.0004),true);assert.equal(k.potwierdz(w.nr,0),false,'drugie rozliczenie nic nie zmienia');assert.equal(k.rozlicz(w.nr,0),false)
  blisko(k.zostalo('a/filip','rozmowa'),.06-.0004)
  teraz+=864e5;blisko(k.zostalo('a/filip','rozmowa'),.06)
})
test('niepotwierdzona rezerwacja nie blokuje na stałe: następnego dnia limit dzienny wraca bez niczyjej decyzji',t=>{
  const plik=plikW(t);let teraz=T;const a=kasa({plik,zegar:()=>teraz});assert.ok(a.rezerwuj('x/y','rozmowa',.06));a.zamknij()
  const b=kasa({plik,zegar:()=>teraz});t.after(()=>b.zamknij());assert.equal(b.rezerwuj('x/y','rozmowa',.001),null);teraz+=864e5;assert.ok(b.rezerwuj('x/y','rozmowa',.001))
})
test('limity: osobisty nie zjada cudzego, globalny zatrzymuje wszystkich, a część drugiego czytnika jest nietykalna dla rozmowy',()=>{
  const k=kasa({zegar:()=>T,limity:{dzienUSD:.1,osobaDzienUSD:.05,czytnikCzesc:.4}})
  assert.ok(k.rezerwuj('o/a','rozmowa',.03));assert.equal(k.rezerwuj('o/a','rozmowa',.001),null);assert.ok(k.rezerwuj('o/b','rozmowa',.03));assert.equal(k.rezerwuj('o/c','rozmowa',.001),null,'globalny')
  assert.ok(k.rezerwuj('o/c','czytnik',.02),'czytnik ma własną część')
  k.ustawOsobe('o/d',{dzienUSD:0});assert.equal(k.rezerwuj('o/d','czytnik',.0001),null);assert.throws(()=>k.ustawOsobe('o/d',{dzienUSD:-1}))
  assert.throws(()=>k.rezerwuj('o/a','rozmowa',NaN));assert.throws(()=>k.rezerwuj('o/a','inne',.1))
})
test('całkowite wyłączenie AI przeżywa restart i zatrzymuje rozmowę i czytnik; włączenie jest jawne',t=>{
  const plik=plikW(t),a=kasa({plik,zegar:()=>T});a.ustawAi(false);a.zamknij()
  const b=kasa({plik,zegar:()=>T});t.after(()=>b.zamknij());assert.equal(b.wlaczone(),false);for(const r of ['rozmowa','refleksja','czytnik'])assert.equal(b.rezerwuj('o/a',r,.001),null)
  assert.equal(b.dla('o/a').all(),Infinity);b.ustawAi(true);assert.ok(b.rezerwuj('o/a','rozmowa',.001))
  const c=kasa({plik,zegar:()=>T,ai:false});assert.equal(c.ustawAi(true),false,'wyłączenie z konfiguracji ma pierwszeństwo');c.zamknij()
})
test('cofnięty zegar komputera nie odnawia limitu; różne rodzaje kosztów stoją osobno',()=>{
  let teraz=T;const k=kasa({zegar:()=>teraz});k.rozlicz(k.rezerwuj('o/a','rozmowa',.06),.05);teraz-=3*864e5;assert.equal(k.rezerwuj('o/a','rozmowa',.02),null)
  k.rozlicz(k.rezerwuj('o/a','czytnik',.01),.002);const s=k.stan('o/a');blisko(s.rozmowaUSD,.05);blisko(s.czytnikUSD,.002);blisko(s.refleksjaUSD,0)
})
test('jeden silnik: rozmowa i drugi czytnik płacą z tej samej kasy, każde na konto osoby, która mówi; wyłączone AI nie dopuszcza żadnego',async t=>{
  const model={model:'claude-haiku-5-5',live:true,n:0,async ask(){this.n++;return {text:'Miło słyszeć.',cost:.00005}}}
  const p=zbudujPomocnika({engine:model,atrapaCzytnika:true,zegar:()=>T});t.after(()=>p.zamknij())
  const zapytaj=(k,x)=>{return p.app.open(k).run({text:x,consent:true,zgodaOchrony:true})}
  await zapytaj('o/a','Byłem dziś z córką w kinie.');const s=p.kasa.stan('o/a'),b=p.kasa.stan('o/b');assert.equal(model.n,1)
  blisko(s.rozmowaUSD,.00005);assert.equal(b.rozmowaUSD+b.czytnikUSD,0);assert.ok(s.czytnikUSD>0);assert.deepEqual(p.kasa.niepotwierdzone().map(x=>[x.osoba,x.rodzaj]),[['o/a','czytnik']],'atrapa nie podaje zużycia, więc zostaje górne oszacowanie')
  p.kasa.ustawAi(false);const r=await zapytaj('o/a','A wczoraj byłem w teatrze.');assert.equal(model.n,1);assert.ok(r.text)
})
