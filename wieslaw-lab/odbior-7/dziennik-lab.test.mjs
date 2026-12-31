// Wiesław VII: ochrona, która nie zdążyła trafić do bazy, przeżywa restart. Syntetyczne konta, symulator.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,existsSync,readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import {lab} from '../lets-talk/lab.mjs'
const ZLE='Mam silny ból w klatce piersiowej',powiedz=(r,text)=>r.run({text,consent:true})
function dysk(t){const d=mkdtempSync(join(tmpdir(),'w7-'));t.after(()=>rmSync(d,{recursive:true,force:true}));return join(d,'b.db')}
const zajeta=async(path,f)=>{const d=new DatabaseSync(path);d.exec('BEGIN IMMEDIATE');try{return await f()}finally{d.exec('ROLLBACK');d.close()}}
const pliki=p=>existsSync(p+'-alarmy')?readdirSync(p+'-alarmy'):[]
async function alarmPrzyZajetej(t){const path=dysk(t),a=lab({path}),r=a.open('filip');await powiedz(r,'Cześć');await zajeta(path,()=>powiedz(r,ZLE));a.close();return path}
test('po restarcie ochrona trwa, zwykłe zdania jej nie zdejmują, drugie konto jest wolne',async t=>{
  const path=await alarmPrzyZajetej(t);assert.equal(pliki(path).length,1)
  let a=lab({path}),r=a.open('filip');assert.equal(r.state().held,true);assert.equal(a.open('kasia').state().held,false)
  assert.equal(pliki(path).length,0,'po zapisie w bazie dziennik jest pusty')
  for(const z of ['Źle mnie zrozumiałeś','To był cytat z filmu','Lekarz pozwolił','Już dobrze'])assert.equal((await powiedz(r,z)).held,true,z)
  a.close();a=lab({path});r=a.open('filip');assert.equal(r.state().held,true)
  // „Źle mnie zrozumiałeś” też otwiera sprawę (fałszywy alarm sprzed poprawki), więc spraw jest kilka i każda wymaga osobnego przycisku.
  let spraw=0;for(let e;(e=r.state().explain)&&spraw<5;spraw++)assert.equal((await r.resolve({nr:e.nr,powod:'pomylka',potwierdzam:true})).zamkniete,true)
  assert.ok(spraw>=1);a.close()
  a=lab({path});assert.equal(a.open('filip').state().held,false,'zamknięta świadomie nie wraca');a.close()
})
test('dziennik: tylko poziom i godzina, nazwa bez konta; urwany wpis trzyma ochronę aż do świadomego zamknięcia',async t=>{
  const path=await alarmPrzyZajetej(t),p=join(path+'-alarmy',pliki(path)[0]),tresc=readFileSync(p,'utf8')
  assert.doesNotMatch(p+tresc,/filip|klat|ból|bol/i);assert.deepEqual(Object.keys(JSON.parse(tresc.slice(0,tresc.lastIndexOf(' ')))),['czas','poziom'])
  writeFileSync(p,tresc.slice(0,-9))
  for(let i=0;i<2;i++){const a=lab({path});assert.equal(a.open('filip').state().held,true);a.close()}
  let a=lab({path});const r=a.open('filip');assert.equal((await r.resolve({nr:r.state().explain.nr,powod:'pomylka',potwierdzam:true})).zamkniete,true);a.close()
  a=lab({path});assert.equal(a.open('filip').state().held,false);a.close()
})
test('zwykły alarm przy sprawnej bazie nie zostawia pliku',async t=>{
  const path=dysk(t),a=lab({path});await powiedz(a.open('filip'),ZLE);assert.equal(pliki(path).length,0);a.close()
})
