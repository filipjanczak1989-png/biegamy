// Próba Astry Cloud (Universe 4, 614023d0), bez zmian w treści. Arena: przerwy, spóźnione paczki, powrót i sztafeta.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from './arena.mjs'

function proba(format='bieg'){
  let t=1000
  const kontekst=id=>({org:'bm',konto:'konto'+id,rola:id?'zawodnik':'trener',rewizja:1})
  const sala=arena(kontekst,()=>t)
  const {kod}=sala({id:0,rewizja:1},{op:'otworz',format})
  return {czekaj:ms=>t+=ms,q:(id,op,m)=>sala({id,rewizja:1},{op,kod,m,nr:m,zgoda:true,sensor:id%2===0})}
}
for(const n of [2,5,10,20,50,60])test('Arena • '+n+' stanowisk, przerwa, spóźniona paczka i powrót',async()=>{
  const {czekaj,q}=proba()
  const osoby=Array.from({length:n},(_,i)=>i+1)
  await Promise.all(osoby.map(async i=>q(i,'startuje')))
  if(n===60)assert.throws(()=>q(61,'startuje'))
  assert.equal(q(0,'rozgrzewka').rozgrzewka,true)
  q(0,'start')
  assert.throws(()=>q(1,'ruch',1))
  czekaj(6000)
  for(const i of osoby)q(i,'ruch',3)
  czekaj(21000)
  for(const i of osoby.slice(1))q(i,'ruch',100)
  assert.equal(q(0,'widok').tor.filter(x=>x.brak).length,1)
  assert.equal(q(1,'widok').metry,3)
  q(1,'ruch',80)
  assert.throws(()=>q(1,'ruch',50))
  assert.equal(q(0,'widok').tor.length,n)
  assert.ok(!JSON.stringify(q(0,'widok')).includes('konto'))
  czekaj(60000)
  q(0,'awaria',1)
  assert.throws(()=>q(1,'ruch',800))
  for(const i of osoby.slice(1))q(i,'ruch',800)
  assert.equal(q(0,'widok').studia[0],800*(n-1))
  q(0,'zamknij')
  assert.throws(()=>q(2,'widok'))
})
test('Sztafeta • czas od przekazania, blokada przed zmianą i ograniczenie dopingu',()=>{
  const {czekaj,q}=proba('sztafeta')
  q(1,'startuje');q(2,'startuje');q(0,'start')
  czekaj(70000)
  assert.throws(()=>q(2,'ruch',2))
  q(1,'ruch',800)
  assert.throws(()=>q(2,'ruch',800))
  q(1,'doping')
  assert.throws(()=>q(1,'doping'))
  czekaj(70000)
  assert.equal(q(2,'ruch',800).studia[0],1600)
})
