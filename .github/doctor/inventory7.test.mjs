import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const text=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const rows=name=>text(name).split('\n').filter(l=>/^[A-Z]+\d+ \| /.test(l)).map(l=>l.split(' | '))
test('Każda z dawnych czynności ma zachowane ID i opis. Każda nowa ma dowód',()=>{
 const old=rows('MACIERZ133.md'),now=rows('MACIERZ7.md')
 assert.equal(old.length,161)
 assert.equal(now.length,196)
 assert.equal(new Set(now.map(r=>r[0])).size,196)
 for(const [id,title] of old)assert.equal(now.find(r=>r[0]===id)?.[1],title,id)
 for(const r of now){
  assert.equal(r.length,13,r[0])
  assert.ok(r.every(s=>s.trim()))
  assert.ok(['?','wył. Beta'].includes(r[5]))
  if(r[0].startsWith('Z')){
   const log=r[11].split(/[ ,]/)[0]
   if(log.startsWith('METRY'))assert.ok(text(log+'.md').includes(r[11].split(' ')[1]))
   else assert.ok(text('PROBY6.txt').includes('### '+log+'\n'),r[0])
  }
 }
})
test('30 osobnych śladów pominięcia w mapie importu',()=>{
 const evidence=text('PROBY6.txt').split('### gaps30\n')[1].split('### status')[0].trim().split('\n').map(l=>JSON.parse(l))
 assert.equal(new Set(evidence.map(x=>x.id)).size,30)
 for(const e of evidence){
  assert.ok(e.match&&e.reason)
  const row=text('PRZEWAGI6.md').split('\n').find(l=>l.startsWith(e.id+' | ')).split(' | ')
  assert.deepEqual(row.slice(2,4),[e.loc,e.field])
  assert.ok(row.length===7&&row.slice(4).every(Boolean))
 }
})
