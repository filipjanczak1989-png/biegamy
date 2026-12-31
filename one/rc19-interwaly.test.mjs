// ESC-04, 05 i 06 z odbioru Cloud II (fa615914): rozgrzewka w tempie zbliżonym do powtórzeń, przerwa z zatrzymanym stoperem i przerwa z dwóch okrążeń.
import test from 'node:test'
import assert from 'node:assert/strict'
import {czytajPrzebieg,przebieg} from './przebieg.mjs'
import {podzial} from './interwaly.mjs'
import {doFit,swiatPrzebiegu} from './swiat-przebieg.mjs'
const tempo=(m,s)=>1000/(m*60+s),srednia=l=>l.reduce((a,x)=>a+x,0)/l.length
const seria=(ile,s,po,przerwa,rozgrzewka=tempo(7,0))=>[{s:900,v:rozgrzewka},...Array.from({length:ile},(_,i)=>[{s,v:po},...(i<ile-1?przerwa:[])]).flat(),{s:600,v:rozgrzewka*.98}]
const wynik=kroki=>{const d=podzial(przebieg(czytajPrzebieg(doFit(swiatPrzebiegu(kroki.map(x=>({...x,lap:true})),{ziarno:11})),'bieg.fit')));return d&&[d.powtorzenia.length,Math.round(srednia(d.powtorzenia.map(x=>x.czas))),d.powtorzenia.slice(0,-1).map(x=>x.przerwa&&Math.round(x.przerwa.czas))]}

test('ESC-04: rozgrzewka 9% wolniejsza od powtórzeń nie wchodzi do powtórzeń',()=>{
  const w=wynik(seria(5,180,tempo(5,45),[{s:90,v:0}],tempo(6,15)))
  assert.deepEqual(w,[5,180,[90,90,90,90]])
})
test('ESC-05: przerwa z zatrzymanym stoperem dalej dzieli powtórzenia',()=>{
  const w=wynik(seria(5,240,tempo(4,0),[{s:90,stop:true}]))
  assert.deepEqual(w.slice(0,2),[5,240])
  assert.ok(w[2].every(x=>x>=85&&x<=95),JSON.stringify(w))
})
test('ESC-06: stanie i marsz w dwóch okrążeniach to jedna przerwa',()=>{
  assert.deepEqual(wynik(seria(5,240,tempo(4,0),[{s:45,v:0},{s:45,v:1.5}])),[5,240,[90,90,90,90]])
})
test('przerwa w staniu i trucht dalej dają ten sam podział co w 1.4.5',()=>{
  assert.deepEqual(wynik(seria(5,240,tempo(4,0),[{s:90,v:0}])),[5,240,[90,90,90,90]])
  assert.deepEqual(wynik(seria(6,240,tempo(4,0),[{s:120,v:tempo(7,0)}])),[6,240,[120,120,120,120,120]])
})
