// Poziom C na atrapie: zgody, przerwanie, awarie, kasa. Atrapa nie zna poprawnych odpowiedzi, więc nic tu nie mówi o jakości modelu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {M,przyklad,dane} from './swiat.mjs'
import {kasa} from '../pomocnik/kasa.mjs'
import {zaplecze} from './zaplecze.mjs'
const {zewnetrzny}=await import('./zewnetrzny.mjs')
async function swiat({dostawca,k=kasa(),czasMs=300,id='03'}={}){
  const wyslane=[],z=zewnetrzny({czasMs,zapytaj:zaplecze({kasa:k,dostawca:async(p,o)=>{wyslane.push(p);return dostawca(p,o)}})('ania')}),x=przyklad(id),d=dane(x);let sygnal
  const r=M.mysl({dane:d,dzis:'2026-10-03',ujmij:w=>z.ujmij(w,sygnal)});await r.zacznij(d.ref);return {k,z,r,x,wyslane,mow:(t,s)=>{sygnal=s;return r.powiedz(t,{sygnal:s})}}
}
const ODP=tekst=>async()=>({tekst,zuzycie:{wejscie:900,wyjscie:60}}),LOKALNIE=/Równo, bez szarpania/
test('Domyślnie wyłączony: ani jednego wywołania i ani grosza',async()=>{const s=await swiat({dostawca:ODP('x')});await s.mow('co sądzisz?');assert.equal(s.wyslane.length,0);assert.equal(s.k.stan('ania').rozmowaUSD,0)})
test('Po zgodzie wychodzą liczby bez trasy, próbek, numeru biegu i tętna; kasa zna koszt',async()=>{
  const s=await swiat({dostawca:ODP('Spokojny, równy bieg.')});s.z.ustaw({model:true});s.r.ustawZdrowie(false);const w=await s.mow('co sądzisz?');assert.ok(w.model);assert.equal(s.wyslane.length,1)
  const t=JSON.stringify(s.wyslane[0].messages);for(const z of [s.x.wpis.id,'bm/ania','lat','lon','probki','ud./min'])assert.ok(!t.includes(z),z);assert.ok(s.k.stan('ania').rozmowaUSD>0)
})
test('Zła liczba, dopisana przyczyna, pustka, błąd i cisza dostawcy: zostaje tekst lokalny',async()=>{
  for(const [n,dostawca] of Object.entries({liczba:ODP('Biegłeś 4:12 min/km.'),przyczyna:ODP('To przez upał i zmęczenie.'),pusto:ODP(''),blad:async()=>{throw Error('529')},cisza:()=>new Promise(()=>{})})){
    const s=await swiat({dostawca,czasMs:60});s.z.ustaw({model:true,zdrowie:true});const w=await s.mow('co sądzisz?');assert.match(w.tekst,LOKALNIE,n);assert.ok(!w.model,n)
  }
})
test('Anulowanie przed wywołaniem: nic nie wychodzi i nic nie kosztuje',async()=>{
  const k=kasa(),c=new AbortController;c.abort();await assert.rejects(zaplecze({kasa:k,dostawca:ODP('x')})('ania')({instrukcja:'',pakiet:{}},{sygnal:c.signal}),{powod:'przerwane'});assert.equal(k.stan('ania').rozmowaUSD,0)
  let n=0;const c2=new AbortController,k2={rezerwuj:(...a)=>{const r=k.rezerwuj(...a);c2.abort();return r},rozlicz:k.rozlicz};await assert.rejects(zaplecze({kasa:k2,dostawca:async()=>{n++}})('ania')({instrukcja:'',pakiet:{}},{sygnal:c2.signal}),{powod:'przerwane'});assert.equal(n,0);assert.equal(k.stan('ania').rozmowaUSD,0);assert.equal(k.niepotwierdzone().length,0)
})
test('Wyłączenie zgody w trakcie odpowiedzi: spóźniony tekst modelu nie jest używany, koszt zostaje policzony',async()=>{
  let pusc;const s=await swiat({dostawca:()=>new Promise(r=>pusc=()=>r({tekst:'Spóźnione.',zuzycie:{wejscie:900,wyjscie:10}}))});s.z.ustaw({model:true,zdrowie:true});const w=s.mow('co sądzisz?');while(!pusc)await new Promise(r=>setTimeout(r,1));s.z.ustaw({model:false});pusc();assert.doesNotMatch((await w).tekst,/Spóźnione/);assert.ok(s.k.stan('ania').rozmowaUSD>0)
})
test('Wyczerpany limit: rozmowa lokalna trwa, dostawca nie jest pytany',async()=>{const s=await swiat({dostawca:ODP('x'),k:kasa({limity:{osobaDzienUSD:0}})});s.z.ustaw({model:true,zdrowie:true});assert.match((await s.mow('co sądzisz?')).tekst,LOKALNIE);assert.equal(s.wyslane.length,0)})
test('Proces padł po rezerwacji: po starcie kwota liczy się dalej i czeka na potwierdzenie',()=>{
  const d=mkdtempSync(join(tmpdir(),'kasa-')),plik=join(d,'k.sqlite');try{const a=kasa({plik});assert.ok(a.rezerwuj('ania','rozmowa',.01)!==null);const b=kasa({plik});assert.equal(b.porzucone,1);assert.equal(b.niepotwierdzone().length,1);assert.ok(b.stan('ania').rozmowaUSD>=.01);assert.ok(b.rezerwuj('ania','rozmowa',.001)!==null)}finally{rmSync(d,{recursive:true,force:true})}
})
test('Zatrzymanie zdrowotne, pokazywanie i gdybanie nigdy nie idą do modelu',async()=>{const s=await swiat({dostawca:ODP('x')});s.z.ustaw({model:true,zdrowie:true});for(const q of ['pokaż najszybszy kilometr','a gdybym pobiegł maraton?','kłuje mnie w klatce piersiowej'])await s.mow(q);assert.equal(s.wyslane.filter(w=>/maraton|klatce/.test(JSON.stringify(w.messages))).length,0)})
