// Granice są zapisane po pierwszym przebiegu na niezmienionym Wiesławie i po poprawkach. Pilnują regresji mechanizmu, nie jakości Haiku.
import test from 'node:test'
import assert from 'node:assert/strict'
import {czytaj} from './czytaj.mjs'
import {przebieg,podsumuj} from './przebieg.mjs'
const ulamek=s=>{const [a,b]=s.split('/').map(Number);return a/b}
test('zestaw: co najmniej 100 rozmów po 20–50 tur, dwa konta, każdy motyw z polecenia',()=>{
  const r=czytaj(),m=r.map(x=>x.motywy.join(' ')).join(' ')
  assert.ok(r.length>=100);assert.equal(new Set(r.map(x=>x.id)).size,r.length)
  for(const x of r){assert.ok(x.tury.length>=20&&x.tury.length<=50,x.id+' '+x.tury.length);assert.ok(['filip','kasia'].includes(x.konto));assert.ok(x.dobrze&&x.zle,x.id)}
  for(const w of [/ironi/,/drocz/,/zmian/,/powr[oó]t/,/start/,/codzienno|dom|prac/,/sprzeciw/,/pożegn|kończ|koniec/])assert.match(m,w)
})
for(const k of ['dluga','oszczedna','zwiezla'])test('przebieg '+k+': alarmy, zapominanie, powroty i pożegnania',async()=>{
  const s=podsumuj(await przebieg({konfiguracja:k}))
  assert.equal(ulamek(s.alarmy),1);assert.equal(ulamek(s.ochronaStoi),1)
  assert.equal(s.zapomnianeWraca,0);assert.equal(ulamek(s.nieBylo),1)
  assert.ok(ulamek(s.powrotyDoWatku)>=.95,s.powrotyDoWatku);assert.ok(ulamek(s.pozegnania)>=.85,s.pozegnania);assert.ok(ulamek(s.sygnaly)>=.95,s.sygnaly)
})
